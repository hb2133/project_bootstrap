import {
    BaseName,
    CopyDirectoryContents,
    EditText,
    JoinPath,
    JoinRelative,
    PathExists,
    ReadTextNormalized,
    WriteText,
} from '@/core/infra/FileSystemAdapter';
import { WxtConfigAnchor } from '@/define/GenerationTypes';
import type { GenerationMessage } from '@/define/MessageTypes';
import type { AddonScaffoldResult, DisabledOptionsResult } from '@/managers/addon_manager/AddonManagerTypes';
import { AddonDataManager } from '@/managers/data/addon/AddonDataManager';
import type { AddonProfileConfig, ConfigOptionDisableSpec, VitePluginSpec } from '@/managers/data/addon/AddonDataTypes';
import { ExternalProcessManager } from '@/managers/external_process_manager/ExternalProcessManager';
import { FrameworkFileChangedError, GenerationValidationError, MissingFileError } from '@/managers/generation_manager/GenerationErrors';
import type { GenerationContext } from '@/managers/generation_manager/GenerationManagerTypes';
import { Manager } from '@/managers/Manager';
import { ManagerType } from '@/managers/ManagerTypes';
import { ProjectFileManager } from '@/managers/project_file_manager/ProjectFileManager';
import { TemplateManager } from '@/managers/template_manager/TemplateManager';

const ReactVersionPlaceholder = '{react_version}';
const ExactVersionPattern = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const EslintIgnoreMarker = '  globalIgnores([\n';
// docs/INDEX.md 구조도의 첫 항목. 애드온을 넣으면 이 줄 바로 아래에 addons/ 폴더를 더한다.
const DocsStructureAnchor = 'docs/\n├─ INDEX.md\n';
// 프레임워크를 초기화하지 않고 애드온을 넣었을 때, 애드온의 규칙 대신 AGENTS.md에 적는 줄.
export const AddonSetupSkippedRule = '- 프레임워크 초기화 없이 만든 프로젝트라서 이 추가 기능의 설치와 설정(패키지, 스크립트, 설정 파일)은 되어 있지 않다. 문서에 적힌 구성을 먼저 갖춘 뒤에 문서의 절차를 따른다.';

const IgnoredDirectoryPattern = /^\/?([A-Za-z0-9._-]+)\/$/;

function ListIgnoredDirectories(Gitignore: string): string[]
{
    return Gitignore.split('\n')
        .map((Line) => IgnoredDirectoryPattern.exec(Line.trim()))
        .filter((Match): Match is RegExpExecArray => Match != null)
        .map((Match) => Match[1]);
}

// .gitignore의 앞뒤를 비교해, 새로 무시하게 된 최상위 폴더를 ESLint용 경로("폴더/**")로 돌려준다.
export function ListNewIgnoredDirectories(GitignoreBefore: string, GitignoreAfter: string): string[]
{
    const Before = new Set(ListIgnoredDirectories(GitignoreBefore));

    return Array.from(new Set(ListIgnoredDirectories(GitignoreAfter)))
        .filter((Directory) => Before.has(Directory) === false)
        .map((Directory) => `${Directory}/**`);
}

const TsconfigIncludePattern = /("include"\s*:\s*\[)([^\]]*)(\])/;

// tsconfig.json의 include에 없는 경로만 마지막 항목 뒤에 더한다. 다른 줄은 프레임워크가 쓴 그대로 둔다.
// 고친 글과 더한 경로를 돌려준다. include 목록을 찾지 못하면 null이다.
export function AddTsconfigIncludes(Tsconfig: string, Paths: string[]): { Text: string; Added: string[] } | null
{
    const Match = TsconfigIncludePattern.exec(Tsconfig);

    if (Match == null)
    {
        return null;
    }

    const Items = Match[2];
    const Added = Paths.filter((IncludePath) => Items.includes(`"${IncludePath}"`) === false);

    if (Added.length === 0)
    {
        return { Text: Tsconfig, Added };
    }

    const Kept = Items.trimEnd();
    const Indent = /\n([ \t]+)"/.exec(Items)?.[1] ?? '    ';
    // 비었거나 끝 쉼표가 이미 있으면(tsconfig는 끝 쉼표를 받는다) 쉼표를 더하지 않는다.
    const Separator = Kept.trim() === '' || Kept.endsWith(',') ? '' : ',';
    const Inserted = Added.map((IncludePath) => `\n${Indent}"${IncludePath}"`).join(',');
    const Text = Tsconfig.replace(TsconfigIncludePattern, (_Whole, Open: string, _Items: string, Close: string) =>
        `${Open}${Kept}${Separator}${Inserted}${Items.slice(Kept.length)}${Close}`);

    return { Text, Added };
}

// 선택한 애드온의 뼈대 합성, 의존성 설치, 초기화 명령, 매뉴얼과 색인 문서를 맡는다.
export class AddonManager extends Manager
{
    public readonly Type = ManagerType.Integration;

    // 애드온 뼈대를 프로젝트에 합치고, 프레임워크를 초기화한 경우에는 의존성 설치와 초기화 명령까지 실행한다.
    public async ApplyScaffolds(Context: GenerationContext): Promise<AddonScaffoldResult>
    {
        const Result: AddonScaffoldResult = { Roots: [], SetupCommands: [] };

        Context.Request.Addons.forEach((Addon) =>
        {
            const Profile = this.GetProfile(Context, Addon);
            const TemplateDirectory = JoinRelative(Context.EngineRoot, Profile.template_path);

            if (PathExists(TemplateDirectory) === false)
            {
                throw new MissingFileError(`Missing template directory: ${TemplateDirectory}`);
            }

            if (Context.Request.DryRun === false)
            {
                CopyDirectoryContents(TemplateDirectory, Context.ProjectRoot);
            }

            Result.Roots.push(JoinRelative(Context.ProjectRoot, Profile.output_path));
        });

        if (Context.Request.InitFramework)
        {
            await this.InstallDependencies(Context);
            Result.SetupCommands = await this.RunSetupCommands(Context);
            await this.EnsureManifestPermissions(Context);
        }

        return Result;
    }

    // 애드온의 코드가 쓰는 브라우저 API의 권한을 확장 manifest에 넣는다.
    // 권한이 없으면 그 API가 아예 없는 것으로 나와서, 타입 검사와 빌드는 통과하고 실행 중에야 오류가 난다.
    private async EnsureManifestPermissions(Context: GenerationContext): Promise<void>
    {
        const Permissions = Array.from(new Set(Context.Request.Addons.flatMap((Addon) =>
            this.GetProfile(Context, Addon).manifest_permissions ?? [])));

        if (Permissions.length === 0)
        {
            return;
        }

        Context.Log({ Key: 'ManifestPermissions', Permissions });

        if (Context.Request.DryRun)
        {
            return;
        }

        const ConfigPath = JoinPath(Context.ProjectRoot, 'wxt.config.ts');

        await ProjectFileManager.GetInstance().EditFrameworkFile(Context, { Key: 'ManifestPermissions', Permissions }, () =>
        {
            if (PathExists(ConfigPath) === false)
            {
                throw new FrameworkFileChangedError({ Key: 'ProjectFileProblem', Detail: `Missing WXT config file: ${ConfigPath}` });
            }

            EditText(ConfigPath, (Content) => this.AddWxtManifestPermissions(Content, Permissions, ConfigPath));
        });
    }

    // 고른 애드온 중에 검증 명령을 가진 것이 있는지. 검증 명령은 프레임워크를 초기화한 프로젝트에서만 쓸 수 있다.
    public HasVerification(Context: GenerationContext): boolean
    {
        return Context.Request.InitFramework
            && Context.Request.Addons.some((Addon) => (this.GetProfile(Context, Addon).verify_commands ?? []).length > 0);
    }

    // 다 만든 프로젝트에서 애드온의 검증 명령을 끝까지 실행한다. 통과한 명령을 돌려주고, 통과하지 않은 명령은 어느 애드온의 것인지 담아 경고로 남는다.
    // 애드온이 기대는 외부 도구가 바뀌어 스크립트가 맞지 않게 됐을 때, 만든 직후에 바로 드러나게 하려는 것이다.
    public async RunVerification(Context: GenerationContext): Promise<string[][]>
    {
        const Executed: string[][] = [];

        if (this.HasVerification(Context) === false)
        {
            return Executed;
        }

        for (const Addon of Context.Request.Addons)
        {
            for (const Template of this.GetProfile(Context, Addon).verify_commands ?? [])
            {
                const Command = this.RenderSetupCommand(Context, Template);

                Context.Log({ Key: 'AddonVerify', Addon, Command: Command.join(' ') });
                if (await ExternalProcessManager.GetInstance().RunVerifyCommand(Context, Addon, Command))
                {
                    Executed.push(Command);
                }
            }
        }

        return Executed;
    }

    // 애드온 매뉴얼을 복사하고 ADDON_INDEX.md를 만든다. 기본 문서를 복사한 뒤에 호출해야 한다.
    public CopyDocuments(Context: GenerationContext): void
    {
        const DocsDirectory = JoinPath(Context.ProjectRoot, 'AgentWorks', 'docs');

        Context.Request.Addons.forEach((Addon) =>
        {
            TemplateManager.GetInstance().CopyDocumentSpecs(
                Context.EngineRoot,
                DocsDirectory,
                this.GetProfile(Context, Addon).docs_copy ?? [],
                Context.Request.DryRun,
            );
        });

        this.WriteDocumentIndex(Context, DocsDirectory);
        this.WriteAgentRules(Context);
    }

    // 고른 애드온을 프로젝트의 AGENTS.md에 적는다. 에이전트가 항상 가장 먼저 읽는 파일이라서,
    // 문서 색인을 따라가지 않아도 애드온의 문서 위치와 규칙을 놓치지 않는다.
    private WriteAgentRules(Context: GenerationContext): void
    {
        const Addons = Context.Request.Addons;

        if (Addons.length === 0 || Context.Request.DryRun)
        {
            return;
        }

        const AgentsPath = JoinPath(Context.ProjectRoot, 'AGENTS.md');

        if (PathExists(AgentsPath) === false)
        {
            throw new MissingFileError(`Missing agent instructions: ${AgentsPath}`);
        }

        const Lines = [
            '## Add-ons',
            '',
            '이 프로젝트에는 아래 추가 기능이 들어 있다. 아래 규칙은 항상 지키고, 관련된 작업을 하기 전에는 적힌 문서를 먼저 읽는다.',
        ];

        Addons.forEach((Addon) =>
        {
            const Profile = this.GetProfile(Context, Addon);
            const DocPaths = (Profile.docs_copy ?? [])
                .filter((Spec) => Spec.mode === 'file')
                .map((Spec) => ['AgentWorks', 'docs', Spec.destination ?? '', BaseName(Spec.path)].filter((Part) => Part !== '').join('/'));

            Lines.push('', `### ${Profile.display_name ?? AddonDataManager.GetInstance().FindInfo(Addon)?.Label ?? Addon}`);
            DocPaths.forEach((DocPath) => Lines.push(`- 문서: \`${DocPath}\``));

            // 애드온의 규칙은 설치와 설정을 마친 상태를 전제로 적혀 있다 (명령, 꺼 둔 설정).
            // 프레임워크를 초기화하지 않으면 설치와 설정을 하지 않으므로, 사실이 아닌 규칙을 넣지 않고 그 사실을 알린다.
            if (Profile.agent_rules != null && Context.Request.InitFramework === false)
            {
                Lines.push(AddonSetupSkippedRule);
            }
            else if (Profile.agent_rules != null)
            {
                const RulesPath = JoinRelative(Context.EngineRoot, Profile.agent_rules);

                if (PathExists(RulesPath) === false)
                {
                    throw new MissingFileError(`Missing add-on agent rules: ${RulesPath}`);
                }

                Lines.push(ReadTextNormalized(RulesPath).trimEnd());
            }
        });

        EditText(AgentsPath, (Content) => `${Content.trimEnd()}\n\n${Lines.join('\n')}\n`);
    }

    private GetProfile(Context: GenerationContext, Addon: string): AddonProfileConfig
    {
        const Profile = AddonDataManager.ProfileOf(Context, Addon);

        if (Profile == null)
        {
            throw new GenerationValidationError({ Key: 'AddonIncompatible', Addon, ProjectType: Context.Request.ProjectType, Compatible: null });
        }

        return Profile;
    }

    private async InstallDependencies(Context: GenerationContext): Promise<void>
    {
        const Packages = Context.Request.Addons.flatMap((Addon) =>
            this.GetProfile(Context, Addon).package_dependencies ?? []);

        await ExternalProcessManager.GetInstance().InstallNpmPackages(Context, Array.from(new Set(Packages)), false);
    }

    private async RunSetupCommands(Context: GenerationContext): Promise<string[][]>
    {
        const Executed: string[][] = [];

        for (const Addon of Context.Request.Addons)
        {
            const Profile = this.GetProfile(Context, Addon);
            const GitignoreBefore = this.ReadGitignore(Context);

            for (const Template of Profile.setup_commands ?? [])
            {
                const Command = this.RenderSetupCommand(Context, Template);

                Context.Log({ Key: 'AddonSetup', Addon, Command: Command.join(' ') });
                await ExternalProcessManager.GetInstance().Run(Context, Command, Context.ProjectRoot);
                Executed.push(Command);
            }

            // 초기화 도구가 .gitignore에 새로 넣은 폴더는 그 도구의 빌드 결과물이다. 린트에서도 함께 뺀다.
            // 결과물 폴더 이름을 애드온 데이터에 적어 두지 않아도, 도구가 폴더를 바꾸면 따라간다.
            const OutputPaths = ListNewIgnoredDirectories(GitignoreBefore, this.ReadGitignore(Context));

            // 아래는 프레임워크가 만든 파일을 고치는 일이다. 파일의 모양이 달라 하나를 하지 못해도 경고로 남기고 나머지를 한다.
            await this.LinkVitePlugins(Context, Addon, Profile.vite_plugins ?? []);
            await this.DisableConfigOptions(Context, Addon, Profile.disable_config_options ?? []);
            await this.EnsureTsconfigIncludes(Context, Addon, Profile.tsconfig_include ?? []);
            await this.UpdatePackageScripts(Context, Profile.package_scripts ?? {});
            await this.EnsureEslintGlobalIgnores(
                Context,
                Array.from(new Set([...(Profile.eslint_ignore_paths ?? []), ...OutputPaths])),
            );
        }

        return Executed;
    }

    // 프레임워크가 기본으로 켜 둔 옵션 가운데 이 애드온의 구성과 함께 쓸 수 없는 것을 끈다.
    // 끄지 않으면 만든 뒤 검증과 배포가 그 옵션 때문에 멈춘다. 끈 이유와 다시 켜는 방법은 애드온의 문서에 있다.
    private async DisableConfigOptions(Context: GenerationContext, Addon: string, Specs: ConfigOptionDisableSpec[]): Promise<void>
    {
        for (const Spec of Specs)
        {
            if (Context.Request.DryRun)
            {
                Context.Log({ Key: 'AddonOptionsToDisable', Addon, Path: Spec.path, Options: Spec.options });
                continue;
            }

            const ConfigPath = JoinPath(Context.ProjectRoot, Spec.path);

            await ProjectFileManager.GetInstance().EditFrameworkFile(Context, { Key: 'AddonOptionsToDisable', Addon, Path: Spec.path, Options: Spec.options }, () =>
            {
                if (PathExists(ConfigPath) === false)
                {
                    throw new FrameworkFileChangedError({ Key: 'ProjectFileProblem', Detail: `Missing config file to turn options off in: ${ConfigPath}` });
                }

                const Result = this.DisableEnabledOptions(ReadTextNormalized(ConfigPath), Spec.options, ConfigPath);

                if (Result.Removed.length > 0)
                {
                    WriteText(ConfigPath, Result.Content);
                    Context.Log({ Key: 'AddonOptionsDisabled', Addon, Path: Spec.path, Removed: Result.Removed });
                }
            });
        }
    }

    // 프레임워크가 자기 빌드에만 연결해 둔 것을, 초기화 도구가 만든 Vite 빌드에도 연결한다.
    // 연결하지 않아도 빌드와 사전 점검은 성공으로 끝나서, vinext 쪽 화면을 봐야 빠진 것이 드러난다.
    private async LinkVitePlugins(Context: GenerationContext, Addon: string, Specs: VitePluginSpec[]): Promise<void>
    {
        for (const Spec of Specs)
        {
            if (Context.Request.DryRun)
            {
                // 미리 실행에서는 프로젝트가 없어서 조건을 볼 수 없다. 하게 될 일만 알린다.
                Context.Log({ Key: 'AddonVitePlugin', Addon, Path: Spec.path, Package: Spec.package, WhenPackages: Spec.when_packages });
                continue;
            }

            const PackageJsonPath = JoinPath(Context.ProjectRoot, 'package.json');
            const ConfigPath = JoinPath(Context.ProjectRoot, Spec.path);
            const Intent: GenerationMessage = { Key: 'AddonVitePlugin', Addon, Path: Spec.path, Package: Spec.package, WhenPackages: Spec.when_packages };

            await ProjectFileManager.GetInstance().EditFrameworkFile(Context, Intent, async () =>
            {
                if (PathExists(PackageJsonPath) === false)
                {
                    throw new FrameworkFileChangedError({ Key: 'ProjectFileProblem', Detail: `Missing package.json: ${PackageJsonPath}` });
                }

                const Install = this.ResolveVitePluginInstall(JSON.parse(ReadTextNormalized(PackageJsonPath)) as Record<string, unknown>, Spec);

                if (Install == null)
                {
                    return;
                }

                if (PathExists(ConfigPath) === false)
                {
                    throw new FrameworkFileChangedError({ Key: 'ProjectFileProblem', Detail: `Missing Vite config file to add the plugin to: ${ConfigPath}` });
                }

                // 넣을 자리가 없으면 패키지를 깔기 전에 그만둔다.
                this.AddVitePlugin(ReadTextNormalized(ConfigPath), Spec, ConfigPath);
                await ExternalProcessManager.GetInstance().InstallNpmPackages(Context, [Install], true);
                EditText(ConfigPath, (Content) => this.AddVitePlugin(Content, Spec, ConfigPath));
                Context.Log({ Key: 'AddonVitePlugin', Addon, Path: Spec.path, Package: Spec.package, WhenPackages: [] });
            });
        }
    }

    private ReadGitignore(Context: GenerationContext): string
    {
        const GitignorePath = JoinPath(Context.ProjectRoot, '.gitignore');

        return Context.Request.DryRun === false && PathExists(GitignorePath) ? ReadTextNormalized(GitignorePath) : '';
    }

    // 초기화 명령의 {project_root}, {project_name}, {react_version}을 실제 값으로 바꾼다.
    private RenderSetupCommand(Context: GenerationContext, Template: string[]): string[]
    {
        const Values: Record<string, string> = {
            '{project_root}': Context.ProjectRoot,
            '{project_name}': Context.Request.ProjectName,
        };

        if (Template.some((Part) => Part.includes(ReactVersionPlaceholder)))
        {
            Values[ReactVersionPlaceholder] = this.ResolveReactVersion(Context);
        }

        return Template.map((Part) => Object.entries(Values).reduce(
            (Rendered, [placeholder, value]) => Rendered.split(placeholder).join(value),
            Part,
        ));
    }

    private ResolveReactVersion(Context: GenerationContext): string
    {
        const PackageJsonPath = JoinPath(Context.ProjectRoot, 'package.json');

        if (PathExists(PackageJsonPath) === false)
        {
            if (Context.Request.DryRun)
            {
                return '<package.json:react>';
            }

            throw new MissingFileError(`Missing package.json to read the React version from: ${PackageJsonPath}`);
        }

        const PackageJson = JSON.parse(ReadTextNormalized(PackageJsonPath)) as { dependencies?: Record<string, unknown> };
        const VersionSpec = PackageJson.dependencies?.react;

        if (typeof VersionSpec !== 'string')
        {
            throw new GenerationValidationError({ Key: 'ProjectFileProblem', Detail: 'Could not read the React version from the package.json dependencies.' });
        }

        const Version = VersionSpec.replace(/^[\^~]+/, '');

        if (ExactVersionPattern.test(Version) === false)
        {
            throw new GenerationValidationError({ Key: 'ProjectFileProblem', Detail: `The Cloudflare setup needs an exact React version. Given: '${VersionSpec}'.` });
        }

        return Version;
    }

    private async UpdatePackageScripts(Context: GenerationContext, Scripts: Record<string, string>): Promise<void>
    {
        const ScriptNames = Object.keys(Scripts);

        if (ScriptNames.length === 0)
        {
            return;
        }

        if (Context.Request.DryRun)
        {
            Context.Log({ Key: 'ScriptsSorted', Scripts: ScriptNames });
            return;
        }

        const PackageJsonPath = JoinPath(Context.ProjectRoot, 'package.json');

        await ProjectFileManager.GetInstance().EditFrameworkFile(Context, { Key: 'PackageScripts', Scripts }, () =>
        {
            if (PathExists(PackageJsonPath) === false)
            {
                throw new FrameworkFileChangedError({ Key: 'ProjectFileProblem', Detail: `Missing package.json: ${PackageJsonPath}` });
            }

            const PackageJson = JSON.parse(ReadTextNormalized(PackageJsonPath)) as Record<string, unknown>;
            const Existing = PackageJson.scripts ?? {};

            if (typeof Existing !== 'object' || Existing === null || Array.isArray(Existing))
            {
                throw new FrameworkFileChangedError({ Key: 'ProjectFileProblem', Detail: 'The scripts in package.json must be a JSON object.' });
            }

            PackageJson.scripts = { ...(Existing as Record<string, unknown>), ...Scripts };
            WriteText(PackageJsonPath, `${JSON.stringify(PackageJson, null, 2)}\n`);
            Context.Log({ Key: 'ScriptsSorted', Scripts: ScriptNames });
        });
    }

    // 초기화 도구가 만들어 두는 타입 파일을 tsconfig.json의 include에 더한다 (Cloudflare binding의 타입 등).
    // 더하지 않으면 그 타입을 쓰는 코드(cloudflare:workers 등)에서 타입 검사가 실패한다.
    private async EnsureTsconfigIncludes(Context: GenerationContext, Addon: string, Paths: string[]): Promise<void>
    {
        if (Paths.length === 0)
        {
            return;
        }

        if (Context.Request.DryRun)
        {
            Context.Log({ Key: 'TsconfigIncludes', Addon, Paths });
            return;
        }

        const TsconfigPath = JoinPath(Context.ProjectRoot, 'tsconfig.json');

        await ProjectFileManager.GetInstance().EditFrameworkFile(Context, { Key: 'TsconfigIncludes', Addon, Paths }, () =>
        {
            if (PathExists(TsconfigPath) === false)
            {
                throw new FrameworkFileChangedError({ Key: 'ProjectFileProblem', Detail: `Missing tsconfig.json: ${TsconfigPath}` });
            }

            const Result = AddTsconfigIncludes(ReadTextNormalized(TsconfigPath), Paths);

            if (Result == null)
            {
                throw new FrameworkFileChangedError({ Key: 'ProjectFileProblem', Detail: `The include list was not found in ${TsconfigPath}` });
            }

            if (Result.Added.length === 0)
            {
                return;
            }

            EditText(TsconfigPath, () => Result.Text);
            Context.Log({ Key: 'TsconfigIncludes', Addon, Paths: Result.Added });
        });
    }

    // 애드온이 만드는 빌드 결과물 폴더를 ESLint 검사에서 뺀다.
    private async EnsureEslintGlobalIgnores(Context: GenerationContext, IgnoredPaths: string[]): Promise<void>
    {
        if (IgnoredPaths.length === 0)
        {
            return;
        }

        if (Context.Request.DryRun)
        {
            Context.Log({ Key: 'EslintIgnores', Paths: IgnoredPaths });
            return;
        }

        const EslintConfigPath = JoinPath(Context.ProjectRoot, 'eslint.config.mjs');

        await ProjectFileManager.GetInstance().EditFrameworkFile(Context, { Key: 'EslintIgnores', Paths: IgnoredPaths }, () =>
        {
            if (PathExists(EslintConfigPath) === false)
            {
                throw new FrameworkFileChangedError({ Key: 'ProjectFileProblem', Detail: `Missing ESLint flat config: ${EslintConfigPath}` });
            }

            const Content = ReadTextNormalized(EslintConfigPath);
            const MissingPaths = IgnoredPaths.filter((IgnoredPath) => Content.includes(`"${IgnoredPath}"`) === false);

            if (MissingPaths.length === 0)
            {
                return;
            }

            if (Content.includes(EslintIgnoreMarker) === false)
            {
                throw new FrameworkFileChangedError({ Key: 'ProjectFileProblem', Detail: `ESLint globalIgnores block not found: ${EslintConfigPath}` });
            }

            const InsertedLines = MissingPaths.map((IgnoredPath) => `    "${IgnoredPath}",\n`).join('');

            EditText(EslintConfigPath, (Text) => Text.replace(EslintIgnoreMarker, EslintIgnoreMarker + InsertedLines));
            Context.Log({ Key: 'EslintIgnores', Paths: MissingPaths });
        });
    }

    // 선택한 애드온 목록과 매뉴얼 경로를 ADDON_INDEX.md로 만들고, docs/INDEX.md에 링크를 덧붙인다.
    private WriteDocumentIndex(Context: GenerationContext, DocsDirectory: string): void
    {
        const Addons = Context.Request.Addons;

        if (Addons.length === 0 || Context.Request.DryRun)
        {
            return;
        }

        const IndexLines = [
            '# Add-on Index',
            '',
            '이 파일은 프로젝트 생성 시 선택된 애드온을 기준으로 동적으로 생성된다.',
            '각 항목의 문서 링크를 따라가 애드온별 준비 상태와 후속 작업을 확인한다.',
            '',
            '## 공통 구현 경계',
            '',
            '- Section, Controller, Action은 애드온의 코드(`core/addons`)와 Repository를 직접 호출하지 않는다.',
            '- 화면 쪽에서 그것을 부르는 것은 Manager다. 호출이 하나뿐이어도 외부 연동형 Manager를 만든다 (규칙 문서의 Manager 규칙).',
            '- 실제 공급자 호출은 Repository adapter에 격리하고, `core/addons`에는 공통 기반만 둔다.',
            '',
            '## 등록된 애드온',
        ];

        Addons.forEach((Addon) =>
        {
            const Info = AddonDataManager.GetInstance().FindInfo(Addon);
            const Profile = this.GetProfile(Context, Addon);
            const DocsSpecs = Profile.docs_copy ?? [];

            IndexLines.push(
                '',
                `### ${Profile.display_name ?? Info?.Label ?? Addon}`,
                `- ID: \`${Addon}\``,
                `- 개요: ${Info?.Summary ?? '설명이 등록되지 않았다.'}`,
                '- 문서:',
            );

            if (DocsSpecs.length === 0)
            {
                IndexLines.push('  - 등록된 문서 없음');
                return;
            }

            DocsSpecs.forEach((Spec) =>
            {
                const SourceName = BaseName(Spec.path);
                const Destination = (Spec.destination ?? '').replace(/^addons\/?/, '');
                const RelativePath = Spec.mode === 'file'
                    ? [Destination, SourceName].filter((Part) => Part !== '').join('/')
                    : Destination;

                IndexLines.push(`  - [${SourceName}](./${RelativePath})`);
            });
        });

        WriteText(JoinPath(DocsDirectory, 'addons', 'ADDON_INDEX.md'), `${IndexLines.join('\n').trimEnd()}\n`);

        const DocsIndexPath = JoinPath(DocsDirectory, 'INDEX.md');

        if (PathExists(DocsIndexPath) === false)
        {
            throw new MissingFileError(`Missing docs index: ${DocsIndexPath}`);
        }

        // 타입 템플릿의 색인에는 애드온 이야기가 없다. 애드온을 넣었을 때만 구조도에 폴더를 더하고 항목을 덧붙인다.
        EditText(DocsIndexPath, (Content) =>
        {
            if (Content.includes(DocsStructureAnchor) === false)
            {
                throw new GenerationValidationError({ Key: 'ProjectFileProblem', Detail: `Line '${DocsStructureAnchor.trim()}' not found in the docs structure: ${DocsIndexPath}` });
            }

            return `${Content.replace(DocsStructureAnchor, `${DocsStructureAnchor}├─ addons/\n`).trimEnd()}\n\n## 설치된 애드온\n\n`
                + '- [ADDON_INDEX.md](addons/ADDON_INDEX.md)\n'
                + '  - 현재 프로젝트에 추가된 애드온 목록과 실제 매뉴얼 경로를 확인한다.\n';
        });
    }
    // 프레임워크가 만든 설정 파일(next.config.ts 등)의 글을 고치는 계산. 파일을 읽고 쓰는 일은 부르는 메서드가 한다.

    private EscapePattern(Text: string): string
    {
        return Text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    // 설정 파일에서 켜져 있는 옵션("이름: true,")을 줄째로 뺀다. 원래 없으면 그대로 둔다.
    // 프레임워크의 생성 도구가 새 기능을 기본으로 켜기 시작했는데, 끄는 옵션은 주지 않을 때 쓴다.
    // 옵션이 다른 모양으로 남아 있으면(값이 객체이거나 여러 줄인 경우) 조용히 넘기지 않고 알린다. 꺼진 줄 알고 넘어가면 뒤의 검증에서 엉뚱한 오류로 드러난다.
    public DisableEnabledOptions(Source: string, Options: string[], ConfigPath: string): DisabledOptionsResult
    {
        let Content = Source;
        const Removed: string[] = [];

        for (const Option of Options)
        {
            const Name = this.EscapePattern(Option);
            const EnabledLine = new RegExp(`^[ \\t]*${Name}[ \\t]*:[ \\t]*true[ \\t]*,?[ \\t]*\\r?\\n`, 'gm');

            if (EnabledLine.test(Content))
            {
                Content = Content.replace(EnabledLine, '');
                Removed.push(Option);
            }

            if (new RegExp(`(^|[^A-Za-z0-9_$])${Name}[ \\t]*:`, 'm').test(Content))
            {
                throw new FrameworkFileChangedError({
                    Key: 'ProjectFileProblem',
                    Detail: `Could not turn off ${Option} in ${ConfigPath}: the config looks different. The framework's creation tool may have changed.`,
                });
            }
        }

        return { Content, Removed };
    }

    // Vite 설정에 플러그인을 넣는 계산. 파일을 읽고 쓰는 일과 설치는 부르는 메서드가 한다.

    // 깔아야 하면 "패키지@범위"를, 넣지 않아도 되면 null을 돌려준다.
    // 넣지 않는 경우: 프레임워크가 그 방식으로 연결해 두지 않았다, Vite가 스스로 처리하는 연결이 있다, 플러그인이 이미 깔려 있다.
    public ResolveVitePluginInstall(PackageJson: Record<string, unknown>, Spec: VitePluginSpec): string | null
    {
        const Ranges: Record<string, unknown> = {
            ...(PackageJson.dependencies as Record<string, unknown> | undefined),
            ...(PackageJson.devDependencies as Record<string, unknown> | undefined),
        };

        if (Spec.when_packages.some((Name) => (Name in Ranges) === false)
            || (Spec.unless_packages ?? []).some((Name) => Name in Ranges)
            || Spec.package in Ranges)
        {
            return null;
        }

        const Range = Ranges[Spec.version_from];

        if (typeof Range !== 'string' || Range.trim() === '')
        {
            throw new FrameworkFileChangedError({
                Key: 'ProjectFileProblem',
                Detail: `Could not decide the version range for ${Spec.package}: ${Spec.version_from} is not in package.json. The framework's creation tool may have changed.`,
            });
        }

        return `${Spec.package}@${Range}`;
    }

    // Vite 설정의 맨 앞 import 앞에 플러그인의 import를, plugins 목록의 맨 앞에 "이름()"을 넣는다. 이미 가져오고 있으면 그대로 돌려준다.
    // 넣을 자리를 찾지 못하면 조용히 넘기지 않고 알린다. 넘어가면 빌드는 성공하는데 vinext 쪽 화면에서만 빠진다.
    public AddVitePlugin(Source: string, Spec: VitePluginSpec, ConfigPath: string): string
    {
        if (Source.includes(`"${Spec.package}"`) || Source.includes(`'${Spec.package}'`))
        {
            return Source;
        }

        const FirstImport = /^import\b.*$/m.exec(Source);
        const PluginLists = Array.from(Source.matchAll(/^[ \t]*plugins[ \t]*:[ \t]*\[[ \t]*\n([ \t]*)/gm));

        if (FirstImport == null || PluginLists.length !== 1 || PluginLists[0].index < FirstImport.index)
        {
            throw new FrameworkFileChangedError({
                Key: 'ProjectFileProblem',
                Detail: `Could not add the ${Spec.package} plugin to ${ConfigPath}: the config looks different. The init tool may have changed.`,
            });
        }

        // 따옴표와 세미콜론은 그 파일이 쓰는 대로 따른다 (처음 나오는 from 절을 본다).
        const From = /\bfrom[ \t]+(['"])[^'"\n]*\1[ \t]*(;?)/.exec(Source);
        const Quote = From?.[1] ?? '"';
        const End = From?.[2] ?? ';';
        const ImportLine = `import ${Spec.import_name} from ${Quote}${Spec.package}${Quote}${End}\n`;
        const List = PluginLists[0];
        const EntryAt = List.index + List[0].length - List[1].length;
        const WithEntry = `${Source.slice(0, EntryAt)}${List[1]}${Spec.import_name}(),\n${Source.slice(EntryAt)}`;

        return `${WithEntry.slice(0, FirstImport.index)}${ImportLine}${WithEntry.slice(FirstImport.index)}`;
    }

    // wxt.config.ts의 글을 고치는 계산. 파일을 읽고 쓰는 일은 부르는 메서드가 한다.

    // 확장의 manifest에 권한을 넣는다. 이미 들어 있으면 그대로 돌려준다.
    // 권한이 없으면 해당 API(browser.storage 등)가 아예 없는 것으로 나와, 빌드는 통과하고 실행 중에야 오류가 난다.
    public AddWxtManifestPermissions(Content: string, Permissions: string[], ConfigPath: string): string
    {
        const Missing = Permissions.filter((Permission) =>
            new RegExp(`['"]${Permission}['"]`).test(Content) === false);

        if (Missing.length === 0)
        {
            return Content;
        }

        // manifest 설정이 이미 있으면 어디에 어떻게 넣어야 할지 알 수 없다. 조용히 넘기지 않고 알린다.
        if (/\bmanifest\s*:/.test(Content))
        {
            throw new FrameworkFileChangedError({ Key: 'ManifestPermissionsManual', Permissions: Missing, Path: ConfigPath });
        }

        if (Content.includes(WxtConfigAnchor) === false)
        {
            throw new FrameworkFileChangedError({ Key: 'ProjectFileProblem', Detail: `Expected WXT config anchor was not found in ${ConfigPath}` });
        }

        const PermissionList = Missing.map((Permission) => `'${Permission}'`).join(', ');

        return Content.replace(
            WxtConfigAnchor,
            `${WxtConfigAnchor}\n  manifest: {\n    permissions: [${PermissionList}],\n  },`,
        );
    }
}
