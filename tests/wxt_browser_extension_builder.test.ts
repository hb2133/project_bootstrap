// 브라우저 확장(WXT) 프로젝트를 만든 뒤의 정리: 고른 화면의 시작점, 예제 파일, 애드온이 요구하는 manifest 권한.
// 프레임워크 초기화는 네트워크가 필요하므로, WXT 예제와 같은 모양의 폴더를 만들어 놓고 정리 단계만 돌린다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { CommandFailedError, RunCancelledError } from '@/core/infra/ProcessErrors';
import type { CommandRunner } from '@/core/infra/ProcessRunner';
import { AddonManager } from '@/managers/addon_manager/AddonManager';
import { WxtUiEntryChoices } from '@/managers/bootstrap_task_manager/BootstrapTaskManager';
import { AddonDataManager } from '@/managers/data/addon/AddonDataManager';
import { GenerationValidationError } from '@/managers/generation_manager/GenerationErrors';
import type { GenerationContext } from '@/managers/generation_manager/GenerationManagerTypes';
import { WxtBrowserExtension } from '@/managers/project_builder_manager/builders/WxtBrowserExtension';
import {
    BuildUiEntryHtml,
    WxtEslintConfig,
} from '@/managers/project_builder_manager/builders/WxtBrowserExtensionSupport';
import { CreateRequest, EngineRoot, ListFiles, ListScaffoldPaths, RunScaffoldStep, WithTempDirectory } from './EngineTestSupport';

const AddonData = AddonDataManager.GetInstance();
const Wxt = new WxtBrowserExtension();
const StarterConfig = "import { defineConfig } from 'wxt';\n\n// See https://wxt.dev/api/config.html\nexport default defineConfig({\n  modules: ['@wxt-dev/module-react'],\n});\n";

// `wxt init --template react`가 만드는 것과 같은 모양.
function WriteStarter(Root: string): void
{
    const Files: Record<string, string> = {
        'package.json': JSON.stringify({
            name: 'wxt-react-starter',
            scripts: { dev: 'wxt' },
            devDependencies: { '@types/react': '^19.2.14', typescript: '^5.9.3', wxt: '^0.21.3' },
        }),
        'wxt.config.ts': StarterConfig,
        'entrypoints/background.ts': 'export default defineBackground(() => {});\n',
        'entrypoints/content.ts': "export default defineContentScript({ matches: ['*://*.google.com/*'], main() {} });\n",
        'entrypoints/popup/index.html': '<title>Default Popup Title</title>\n<meta name="manifest.type" content="browser_action" />\n',
        'entrypoints/popup/main.tsx': "import App from './App.tsx';\n",
        'entrypoints/popup/App.tsx': 'export default function App() { return null; }\n',
        'entrypoints/popup/App.css': '#root {}\n',
        'entrypoints/popup/style.css': ':root {}\n',
        'assets/react.svg': '<svg />',
        'public/wxt.svg': '<svg />',
        'public/icon/16.png': '',
    };

    Object.entries(Files).forEach(([relativePath, content]) =>
    {
        fs.mkdirSync(path.dirname(path.join(Root, relativePath)), { recursive: true });
        fs.writeFileSync(path.join(Root, relativePath), content);
    });
}

const LintNames = ['@eslint/js', 'eslint', 'eslint-plugin-react-hooks', 'globals', 'typescript-eslint'];
const BaseInstall = ['npm', 'install'];
const LatestInstall = ['npm', 'install', '-D', ...LintNames.map((Name) => `${Name}@latest`)];
const VerifiedInstall = ['npm', 'install', '-D', ...Wxt.VerifiedLintTools];
const LintCheck = ['npm', 'run', 'lint'];

function IsSameCommand(Left: string[], Right: string[]): boolean
{
    return Left.join(' ') === Right.join(' ');
}

// npm을 흉내 낸다. 린트 도구를 설치하는 명령이면 node_modules에 그 버전을 적어 둔다 ("latest"는 아직 확인하지 않은 새 버전으로 친다).
// LatestIsVerified면 "latest"를 예비 버전과 같은 판으로 친다 (최신이 예비 버전과 같은 날).
// FindFailure가 오류를 돌려주면 그 명령은 그 오류로 실패한다.
function CreateRunner(Root: string, Commands: string[][], FindFailure: (Command: string[]) => Error | null, LatestIsVerified: boolean): CommandRunner
{
    return {
        Run: (Command: string[]) =>
        {
            const Failure = FindFailure(Command);

            Commands.push(Command);

            if (Failure != null)
            {
                return Promise.reject(Failure);
            }

            if (Command[1] === 'install' && Command[2] === '-D')
            {
                Command.slice(3).forEach((Spec) =>
                {
                    const Separator = Spec.lastIndexOf('@');
                    const Name = Spec.slice(0, Separator);
                    const Verified = Wxt.VerifiedLintTools.find((Tool) => Tool.startsWith(`${Name}@`)) ?? '';
                    const LatestVersion = LatestIsVerified ? Verified.slice(Verified.lastIndexOf('@') + 1) : '99.0.0';
                    const Version = Spec.slice(Separator + 1) === 'latest' ? LatestVersion : Spec.slice(Separator + 1);
                    const ManifestPath = path.join(Root, 'node_modules', Spec.slice(0, Separator), 'package.json');

                    fs.mkdirSync(path.dirname(ManifestPath), { recursive: true });
                    fs.writeFileSync(ManifestPath, JSON.stringify({ version: Version }));
                });
            }

            return Promise.resolve();
        },
        ThrowIfCancelled: () => undefined,
    };
}

function CreateContext(
    ProjectRoot: string,
    UiEntry: string,
    Commands: string[][],
    Failure: (Command: string[]) => Error | null = () => null,
    LatestIsVerified = false,
): GenerationContext
{
    return {
        EngineRoot,
        Request: CreateRequest({
            ProjectType: 'wxt-browser-extension', ProjectName: 'my-ext', TargetPath: path.dirname(ProjectRoot),
            InitFramework: true, WxtUiEntry: UiEntry,
        }),
        ProjectRoot,
        Runner: CreateRunner(ProjectRoot, Commands, Failure, LatestIsVerified),
        Log: () => undefined,
        Emit: () => undefined,
        Warn: () => undefined,
    };
}

for (const UiEntry of WxtUiEntryChoices)
{
    test(`화면을 ${UiEntry}로 고르면 그 화면의 시작점이 AppShell을 띄우고, 예제 파일은 남지 않는다`, async () =>
    {
        await WithTempDirectory(async (Directory) =>
        {
            const Root = path.join(Directory, 'my-ext');
            const Commands: string[][] = [];
            const Read = (File: string) => fs.readFileSync(path.join(Root, File), 'utf8');

            const Context = CreateContext(Root, UiEntry, Commands);

            WriteStarter(Root);
            RunScaffoldStep(Context);
            await Wxt.PostProcess(Context);

            // 남는 것은 WXT의 뼈대와 타입 데이터에 적힌 시작 파일뿐이다. AppShell은 타입 데이터에서 온다.
            assert.deepEqual(ListFiles(Root).filter((File) => File.startsWith('node_modules/') === false), [
                'eslint.config.mjs',
                'package.json',
                'public/icon/16.png',
                'src/entrypoints/background.ts',
                `src/entrypoints/${UiEntry}/index.html`,
                `src/entrypoints/${UiEntry}/main.tsx`,
                `src/entrypoints/${UiEntry}/style.css`,
                'wxt.config.ts',
                ...ListScaffoldPaths(Context),
            ].sort());
            assert.ok(ListScaffoldPaths(Context).includes('src/app/shell/AppShell.tsx'));

            // background의 시작점은 화면이 background의 Manager를 부르는 길을 main 안에서 잇는다.
            assert.match(Read('src/entrypoints/background.ts'), /from '@\/managers\/process_bridge\/RegisterProcessBridge';/);
            assert.match(Read('src/entrypoints/background.ts'), /defineBackground\(\(\) =>\n\{\n(?: {4}\/\/ .*\n)? {4}RegisterProcessBridge\(\);\n\}\);/);
            // 시작점은 AppShell만 연결한다. 예제의 App은 가져오지 않는다.
            assert.match(Read(`src/entrypoints/${UiEntry}/main.tsx`), /import \{ AppShell \} from '@\/app\/shell\/AppShell';/);
            assert.match(Read(`src/entrypoints/${UiEntry}/main.tsx`), /import '\.\/style\.css';/);
            assert.equal(Read(`src/entrypoints/${UiEntry}/main.tsx`).includes('App.tsx'), false);
            assert.match(Read('src/app/shell/AppShell.tsx'), /export function AppShell\(Props: PropsWithChildren\)/);
            assert.match(Read('src/app/shell/AppShell.tsx'), /if \(Props\.children == null\)/);

            // 제목은 프로젝트 이름이다. 팝업용 메타는 팝업에만 둔다.
            const Html = Read(`src/entrypoints/${UiEntry}/index.html`);

            assert.match(Html, /<title>my-ext<\/title>/);
            assert.equal(Html.includes('Default Popup Title'), false);
            assert.equal(Html.includes('manifest.type'), UiEntry === 'popup');

            assert.match(Read('wxt.config.ts'), /srcDir: 'src',/);
            assert.equal(JSON.parse(Read('package.json')).name, 'my-ext');

            // 린트 도구의 버전은 직접 적지 않는다. npm이 최신을 설치하면서 package.json에 적는다.
            assert.equal(Read('eslint.config.mjs'), WxtEslintConfig);
            assert.deepEqual(JSON.parse(Read('package.json')).scripts, { dev: 'wxt', lint: 'eslint .' });
            assert.deepEqual(Object.keys(JSON.parse(Read('package.json')).devDependencies), ['@types/react', 'typescript', 'wxt']);
            // 최신을 넣은 뒤에는 린트를 한 번 돌려, 새 버전이 이 프로젝트와 맞는지 본다.
            assert.deepEqual(Commands, [BaseInstall, LatestInstall, LintCheck]);
        });
    });
}

test('예제에 전역 스타일 파일이 없으면 시작점이 그것을 가져오지 않는다', async () =>
{
    // WXT 예제가 바뀌어 style.css가 없어져도 빌드가 깨지지 않게 한다.
    await WithTempDirectory(async (Directory) =>
    {
        const Root = path.join(Directory, 'my-ext');

        WriteStarter(Root);
        fs.rmSync(path.join(Root, 'entrypoints', 'popup', 'style.css'));
        await Wxt.PostProcess(CreateContext(Root, 'popup', []));

        assert.equal(fs.readFileSync(path.join(Root, 'src', 'entrypoints', 'popup', 'main.tsx'), 'utf8').includes('style.css'), false);
    });
});

test('ESLint 설정이 가져오는 패키지는 모두 설치 대상이고, 예비 버전은 정확한 버전이다', () =>
{
    // 설정 파일이 가져오는 패키지가 빠지면 만든 직후의 lint가 실패한다.
    const Imported = Array.from(WxtEslintConfig.matchAll(/ from '([^']+)';/g))
        .map((Match) => (Match[1].startsWith('@') ? Match[1] : Match[1].split('/')[0]));

    assert.deepEqual(Imported.sort(), LintNames);
    assert.deepEqual(Wxt.VerifiedLintTools.map((Tool) => Tool.slice(0, Tool.lastIndexOf('@'))).sort(), LintNames);
    // 예비 버전은 함께 통과를 확인한 조합이어야 하므로 범위가 아니라 버전 하나다.
    Wxt.VerifiedLintTools.forEach((Tool) => assert.match(Tool.slice(Tool.lastIndexOf('@') + 1), /^\d+\.\d+\.\d+$/));
    assert.ok(WxtEslintConfig.includes("globalIgnores(['.output/**', '.wxt/**'])"));
});

test('최신 린트 도구끼리 맞지 않아 설치가 실패하면 확인된 버전으로 넣는다', async () =>
{
    // 예: ESLint의 새 큰 버전이 나왔는데 플러그인이 아직 지원하지 않을 때.
    await WithTempDirectory(async (Directory) =>
    {
        const Root = path.join(Directory, 'my-ext');
        const Commands: string[][] = [];

        WriteStarter(Root);
        await Wxt.PostProcess(CreateContext(Root, 'popup', Commands, (Command) =>
            (IsSameCommand(Command, LatestInstall) ? new CommandFailedError(Command, 1) : null)));

        // 확인된 버전으로 넣었으면 더 볼 것이 없다. 맨 끝의 검증 단계가 린트를 돌린다.
        assert.deepEqual(Commands, [BaseInstall, LatestInstall, VerifiedInstall]);
    });
});

test('최신 린트 도구로 린트가 통과하지 않으면 확인된 버전으로 되돌린다', async () =>
{
    // 예: 새 큰 버전에서 설정 방식이 바뀌어 설정 파일을 읽지 못할 때.
    await WithTempDirectory(async (Directory) =>
    {
        const Root = path.join(Directory, 'my-ext');
        const Commands: string[][] = [];

        WriteStarter(Root);
        await Wxt.PostProcess(CreateContext(Root, 'popup', Commands, (Command) =>
            (IsSameCommand(Command, LintCheck) ? new CommandFailedError(Command, 2) : null)));

        assert.deepEqual(Commands, [BaseInstall, LatestInstall, LintCheck, VerifiedInstall]);
    });
});

test('확인된 버전으로 되돌리지 못해도 프로젝트 만들기는 멈추지 않는다', async () =>
{
    // 린트 도구만의 문제로 프로젝트 전체가 반쯤 만들어진 채 끝나면 안 된다. 린트 실패는 맨 끝의 검증 단계가 알린다.
    await WithTempDirectory(async (Directory) =>
    {
        const Root = path.join(Directory, 'my-ext');
        const Commands: string[][] = [];

        WriteStarter(Root);
        await Wxt.PostProcess(CreateContext(Root, 'popup', Commands, (Command) =>
            (IsSameCommand(Command, LintCheck) || IsSameCommand(Command, VerifiedInstall) ? new CommandFailedError(Command, 1) : null)));

        assert.deepEqual(Commands, [BaseInstall, LatestInstall, LintCheck, VerifiedInstall]);
    });
});

test('최신이 확인된 버전과 같으면 린트를 따로 돌리지 않는다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Root = path.join(Directory, 'my-ext');
        const Commands: string[][] = [];

        WriteStarter(Root);
        await Wxt.PostProcess(CreateContext(Root, 'popup', Commands, () => null, true));

        assert.deepEqual(Commands, [BaseInstall, LatestInstall]);
    });
});

test('애드온의 코드가 들어간 뒤에도 최신 린트 도구가 맞는지 한 번 더 본다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Root = path.join(Directory, 'my-ext');
        const Commands: string[][] = [];
        let LintFails = false;
        const Context = CreateContext(Root, 'popup', Commands, (Command) =>
            (LintFails && IsSameCommand(Command, LintCheck) ? new CommandFailedError(Command, 1) : null));

        WriteStarter(Root);
        await Wxt.PostProcess(Context);
        Commands.length = 0;

        // 애드온의 코드에서만 걸리는 경우. 되돌린 뒤에는 다시 불러도 아무것도 하지 않는다.
        LintFails = true;
        await Wxt.ApplyAddons(Context);
        await Wxt.ApplyAddons(Context);

        assert.deepEqual(Commands, [LintCheck, VerifiedInstall]);
    });
});

test('취소처럼 명령 실패가 아닌 오류는 되돌리지 않고 그대로 올린다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Root = path.join(Directory, 'my-ext');
        const Commands: string[][] = [];

        WriteStarter(Root);
        await assert.rejects(
            Wxt.PostProcess(CreateContext(Root, 'popup', Commands, (Command) =>
                (IsSameCommand(Command, LatestInstall) ? new RunCancelledError() : null))),
            RunCancelledError,
        );

        assert.deepEqual(Commands, [BaseInstall, LatestInstall]);
    });
});

test('UI 엔트리의 HTML은 화면에 맞게 만든다', () =>
{
    assert.match(BuildUiEntryHtml('my-ext', 'popup'), /<meta name="manifest\.type" content="browser_action" \/>\n {2}<\/head>/);
    assert.match(BuildUiEntryHtml('my-ext', 'sidepanel'), /<title>my-ext<\/title>\n {2}<\/head>/);
    assert.match(BuildUiEntryHtml('my-ext', 'newtab'), /<script type="module" src="\.\/main\.tsx"><\/script>/);
});

test('템플릿의 assets는 데이터 폴더가 이미 있는 src/assets로 합쳐진다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Root = path.join(Directory, 'my-ext');
        const Context = CreateContext(Root, 'popup', []);

        WriteStarter(Root);
        // 템플릿의 그림 하나를 더 둔다. 예제 그림(react.svg)은 정리 단계가 지우고, 이것은 남아야 한다.
        fs.writeFileSync(path.join(Root, 'assets', 'logo.svg'), '<svg />');
        RunScaffoldStep(Context);
        await Wxt.PostProcess(Context);

        const Assets = ListFiles(path.join(Root, 'src', 'assets'));

        assert.deepEqual(Assets, ['logo.svg', 'text_data/json_data/.gitkeep', 'text_data/table/.gitkeep']);
        assert.equal(fs.existsSync(path.join(Root, 'assets')), false);
    });
});

test('Supabase 애드온은 브라우저 확장에서 storage 권한을 요구한다', () =>
{
    // 인증 저장소가 browser.storage.local을 쓴다. 권한이 없으면 실행 중에야 오류가 난다.
    assert.deepEqual(AddonData.FindInfo('supabase')?.FindProfile('wxt-browser-extension')?.manifest_permissions, ['storage']);
    assert.equal(AddonData.FindInfo('supabase')?.FindProfile('nodejs-front')?.manifest_permissions, undefined);
});

test('wxt.config.ts에 manifest 권한을 넣는다', () =>
{
    const WithSrcDir = StarterConfig.replace('export default defineConfig({', "export default defineConfig({\n  srcDir: 'src',");
    const Result = AddonManager.GetInstance().AddWxtManifestPermissions(WithSrcDir, ['storage'], 'wxt.config.ts');

    assert.ok(Result.includes("export default defineConfig({\n  manifest: {\n    permissions: ['storage'],\n  },\n  srcDir: 'src',"));
    // 이미 들어 있으면 그대로 둔다.
    assert.equal(AddonManager.GetInstance().AddWxtManifestPermissions(Result, ['storage'], 'wxt.config.ts'), Result);
    assert.equal(AddonManager.GetInstance().AddWxtManifestPermissions(WithSrcDir, [], 'wxt.config.ts'), WithSrcDir);
});

test('manifest 설정이 이미 있거나 설정 파일의 모양이 다르면 조용히 넘기지 않는다', () =>
{
    const WithManifest = StarterConfig.replace('export default defineConfig({', "export default defineConfig({\n  manifest: { name: 'x' },");

    assert.throws(() => AddonManager.GetInstance().AddWxtManifestPermissions(WithManifest, ['storage'], 'wxt.config.ts'), GenerationValidationError);
    assert.throws(() => AddonManager.GetInstance().AddWxtManifestPermissions('export default {};\n', ['storage'], 'wxt.config.ts'), GenerationValidationError);
});
