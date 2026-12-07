import { EditText, JoinPath, PathExists, ReadTextNormalized } from '@/core/infra/FileSystemAdapter';
import { FrameworkFileChangedError } from '@/managers/generation_manager/GenerationErrors';
import { ProjectFileManager } from '@/managers/project_file_manager/ProjectFileManager';

// 데스크톱 앱(ElectronDesktop)이 starter를 정리할 때 쓰는 내용.

// Electron Forge는 항상 최신으로 받는다(ElectronDesktop.InitCommand의 create-electron-app@latest). 여기서는 템플릿에서 꼭 필요한 곳만 건드린다.
// 템플릿이 바뀌어 그 자리를 찾지 못하면 조용히 넘기지 않는다. 그 일만 건너뛰고, 하려던 일과 찾지 못한 것을 경고로 남긴다 (ElectronDesktop.PostProcess).
// 경고는 만든 프로젝트의 에이전트가 처리하고, 이 파일은 경고를 보고 새 템플릿에 맞춘다.

// 템플릿이 renderer의 시작점으로 두는 파일. 우리 구조의 시작점으로 바꾼다.
export const TemplateRendererEntry = './src/renderer.ts';
export const FrontendEntry = './src/app/frontend/main.tsx';
// Forge의 설정 파일. 큰 버전에 따라 확장자가 다르다.
const ForgeConfigNames = ['forge.config.mts', 'forge.config.ts', 'forge.config.js'];
// preload는 템플릿에서 renderer의 설정으로 묶인다. 개발 실행(npm start)에서는 개발 서버가 그 묶음에 새로고침 코드를 넣는데,
// 그 코드는 require('events')를 하고, Electron 45부터 sandbox의 preload는 Node 기본 모듈(events, timers, url)을 내주지 않아 preload가 뜨지 않는다.
// 그래서 preload만 renderer의 설정에 개발 서버를 끈 것(devServer: false)을 더한 설정으로 묶는다 (2026-10-24, Electron 44.7은 되고 45.0은 안 되는 것을 확인).
const TemplatePreloadEntry = /^([ \t]*)js: '\.\/src\/preload\.ts',[ \t]*$/m;
const TemplateRendererConfigImport = "import { rendererConfig } from './webpack.renderer.config';\n";
const PreloadConfigUse = 'config: preloadConfig,';
const PreloadConfigDeclaration = `import type { Configuration } from 'webpack';

// preload의 webpack 설정. renderer의 설정에 개발 서버를 끈 것(devServer: false)만 더한다.
// 개발 서버가 preload에 넣는 새로고침 코드는 require('events')를 하는데, sandbox의 preload는 'events'를 찾지 못해 preload가 뜨지 않는다.
// 대신 preload를 고치면 앱을 다시 띄워야 한다.
// webpack은 devServer: false를 받지만 webpack-dev-server의 타입은 그 자리를 설정 객체로만 적어 두어, 타입을 넓혀 적는다.
const preloadConfig = { ...rendererConfig, devServer: false } as unknown as Configuration;
`;
export const WebpackConfigNames = ['webpack.main.config.ts', 'webpack.renderer.config.ts'];
const WebpackResolveAnchor = 'resolve: {';
// 규칙 문서는 src 아래를 "@/" 경로로 가져오라고 한다. 타입 검사만이 아니라 webpack도 이 경로를 알아야 실행된다.
const WebpackAlias = `resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },`;
const PathImport = "import path from 'path';\n";
// 표의 원본인 CSV 파일을 글자 그대로 가져오게 하는 webpack 규칙과, 그 import가 타입 검사를 통과하게 하는 선언.
// 이 타입은 표를 CSV로 둔다. 데이터 Manager가 `import … from './x.csv'`로 읽는다.
export const WebpackRulesName = 'webpack.rules.ts';
const WebpackRulesStart = /export const rules\b[^=\n]*=\s*\[[ \t]*\n/;
const CsvRule = `  // 데이터 테이블이 CSV 파일을 글로 가져올 수 있게 한다.
  {
    test: /\\.csv$/,
    type: 'asset/source',
  },
`;
export const DeclarationsPath = 'src/declarations.d.ts';
const CsvModuleDeclaration = `declare module '*.csv'
{
    const Text: string;

    export default Text;
}
`;
// 템플릿의 예제 파일. 우리 구조의 파일로 바꾸므로 지운다. index.ts는 예전 템플릿의 main 진입점이다.
export const StarterOnlyFiles = ['renderer.ts', 'index.css', 'index.ts'];
// 템플릿에도 있는 파일. 타입 데이터에 적힌 우리 시작 파일로 덮어쓴다.
export const TemplateOwnedStarterFiles = ['src/preload.ts', 'src/index.html'];
// 포매터 검사. 규칙 문서의 코드 모양(Allman 중괄호, 4칸)을 전부 오류로 보므로 린트 스크립트에서 뺀다.
const FormatterPackage = 'oxfmt';
export const FormatterConfigName = '.oxfmtrc.json';
export const LinterConfigName = '.oxlintrc.json';

// 템플릿의 린트 설정은 문제를 경고로만 알려서 린트가 실패하지 않는다. 규칙 문서는 린트를 완료 기준으로 쓰므로 오류로 올린다.
// .webpack과 out은 빌드 결과물이라 검사하지 않는다.
export const ElectronLinterConfig = `{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["typescript", "react"],
  "categories": {
    "correctness": "error"
  },
  "rules": {
    "react/rules-of-hooks": "error"
  },
  "ignorePatterns": [".webpack/**", "out/**"]
}
`;

// main.ts만 여기에 둔다. Forge의 webpack이 넣어 주는 값(MAIN_WINDOW_WEBPACK_ENTRY)을 쓰는 파일이라, Forge 없이는 뜻이 없다.
// 나머지 시작 파일은 타입 데이터의 scaffold_files에 있고, 프레임워크 초기화를 껐을 때도 같은 내용으로 만들어진다.
export const MainTs = `import { app, BrowserWindow } from 'electron';
import Started from 'electron-squirrel-startup';
import { ReadCommandArguments, StartCommandMode } from '@/app/desktop/CommandMode';
import { CreateMainWindow } from '@/app/desktop/CreateMainWindow';
import { RegisterCommandChannel } from '@/app/desktop/RegisterCommandChannel';
import { RegisterProcessBridge } from '@/app/desktop/RegisterProcessBridge';

declare const MAIN_WINDOW_WEBPACK_ENTRY: string;
declare const MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY: string;

// "<앱> call ..."로 실행됐으면 창을 열지 않고 그 명령만 처리한다.
const CommandArguments = ReadCommandArguments();

if (Started)
{
    app.quit();
}
else if (CommandArguments != null)
{
    StartCommandMode(CommandArguments);
}
else
{
    app.on('ready', () =>
    {
        // 화면에서 managers/process_bridge에 등록된 Manager로 가는 길을 연다. 창이 뜨기 전에 한다.
        RegisterProcessBridge();
        // 밖에서 온 명령이 managers/command에 등록된 Manager로 가는 길을 연다.
        RegisterCommandChannel();
        CreateMainWindow({
            MainWindowEntry: MAIN_WINDOW_WEBPACK_ENTRY,
            PreloadEntry: MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY,
        });
    });

    app.on('window-all-closed', () =>
    {
        if (process.platform !== 'darwin')
        {
            app.quit();
        }
    });

    app.on('activate', () =>
    {
        if (BrowserWindow.getAllWindows().length === 0)
        {
            CreateMainWindow({
                MainWindowEntry: MAIN_WINDOW_WEBPACK_ENTRY,
                PreloadEntry: MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY,
            });
        }
    });
}
`;

function AsRecord(Value: unknown): Record<string, unknown>
{
    return typeof Value === 'object' && Value !== null ? Value as Record<string, unknown> : {};
}

// 스크립트에서 포매터를 부르는 단계만 뺀다. 포매터가 들어 있지 않은 스크립트는 글자 하나 바꾸지 않는다.
function RemoveFormatterSteps(Script: string): string
{
    if (Script.includes(FormatterPackage) === false)
    {
        return Script;
    }

    return Script.split('&&')
        .map((Step) => Step.trim())
        .filter((Step) => Step.split(' ')[0] !== FormatterPackage)
        .join(' && ');
}

export function DescribeTemplateChange(Detail: string): FrameworkFileChangedError
{
    return new FrameworkFileChangedError({ Key: 'TemplateChanged', Framework: 'Electron Forge', Detail });
}

// Forge 설정에서 renderer의 시작점을 우리 구조의 것으로 바꾼다.
export function PointRendererEntry(Root: string, DryRun: boolean): void
{
    const ConfigPath = ForgeConfigNames.map((Name) => JoinPath(Root, Name)).find((Candidate) => PathExists(Candidate));

    if (ConfigPath == null)
    {
        if (DryRun)
        {
            return;
        }

        throw DescribeTemplateChange(`No Forge config file (${ForgeConfigNames.join(', ')}).`);
    }

    if (ReadTextNormalized(ConfigPath).includes(TemplateRendererEntry) === false)
    {
        throw DescribeTemplateChange(`Renderer entry '${TemplateRendererEntry}' not found in ${ConfigPath}.`);
    }

    if (DryRun === false)
    {
        EditText(ConfigPath, (Content) => Content.split(TemplateRendererEntry).join(FrontendEntry));
    }
}

// Forge 설정에서 preload를 개발 서버를 끈 webpack 설정으로 묶게 한다. 이미 들어 있으면 그대로 둔다.
export function SeparatePreloadConfig(Root: string, DryRun: boolean): void
{
    const ConfigPath = ForgeConfigNames.map((Name) => JoinPath(Root, Name)).find((Candidate) => PathExists(Candidate));

    // 설정 파일이 없으면 이 일도 하지 못한다. 앞 단계(PointRendererEntry)와 따로 알려야 이 일이 경고에 남는다.
    if (ConfigPath == null)
    {
        if (DryRun)
        {
            return;
        }

        throw DescribeTemplateChange(`No Forge config file (${ForgeConfigNames.join(', ')}).`);
    }

    const Content = ReadTextNormalized(ConfigPath);

    if (Content.includes(PreloadConfigUse))
    {
        return;
    }

    if (TemplatePreloadEntry.test(Content) === false)
    {
        throw DescribeTemplateChange(`Preload entry "js: './src/preload.ts'," not found in ${ConfigPath}.`);
    }

    if (Content.includes(TemplateRendererConfigImport) === false)
    {
        throw DescribeTemplateChange(`Renderer config import "${TemplateRendererConfigImport.trim()}" not found in ${ConfigPath}.`);
    }

    if (DryRun === false)
    {
        EditText(ConfigPath, (Text) => Text
            .replace(TemplateRendererConfigImport, `${TemplateRendererConfigImport}${PreloadConfigDeclaration}`)
            .replace(TemplatePreloadEntry, `$1js: './src/preload.ts',\n$1${PreloadConfigUse}`));
    }
}

// webpack 설정에 "@/" 경로를 넣는다. 이미 들어 있으면 그대로 둔다.
export function AddWebpackAlias(Content: string, ConfigPath: string): string
{
    if (/\balias\s*:/.test(Content))
    {
        return Content;
    }

    if (Content.includes(WebpackResolveAnchor) === false)
    {
        throw DescribeTemplateChange(`'${WebpackResolveAnchor}' not found in ${ConfigPath}.`);
    }

    const WithAlias = Content.replace(WebpackResolveAnchor, WebpackAlias);

    return /^import path from ['"](?:node:)?path['"];/m.test(WithAlias) ? WithAlias : `${PathImport}${WithAlias}`;
}

// webpack 설정 파일 하나(Name은 WebpackConfigNames의 하나)에 "@/" 경로를 넣는다.
export function EnsureWebpackAlias(Root: string, Name: string, DryRun: boolean): void
{
    const ConfigPath = JoinPath(Root, Name);

    if (PathExists(ConfigPath) === false)
    {
        if (DryRun)
        {
            return;
        }

        throw DescribeTemplateChange(`No webpack config file ${Name}.`);
    }

    const Updated = AddWebpackAlias(ReadTextNormalized(ConfigPath), ConfigPath);

    if (DryRun === false)
    {
        EditText(ConfigPath, () => Updated);
    }
}

// webpack 규칙 목록의 맨 앞에 CSV 규칙을 넣는다. 이미 CSV를 다루는 규칙이 있으면 그대로 둔다.
export function AddCsvRule(Content: string, RulesPath: string): string
{
    if (Content.includes('.csv'))
    {
        return Content;
    }

    const Start = WebpackRulesStart.exec(Content);

    if (Start == null)
    {
        throw DescribeTemplateChange(`The start of the rule list (export const rules = [) not found in ${RulesPath}.`);
    }

    const InsertAt = Start.index + Start[0].length;

    return `${Content.slice(0, InsertAt)}${CsvRule}${Content.slice(InsertAt)}`;
}

// CSV 모듈 선언을 덧붙인다. 이미 있으면 그대로 둔다.
export function AddCsvModuleDeclaration(Content: string): string
{
    if (Content.includes("'*.csv'"))
    {
        return Content;
    }

    return Content.trim() === '' ? CsvModuleDeclaration : `${Content.trimEnd()}\n\n${CsvModuleDeclaration}`;
}

export function EnsureCsvImport(Root: string, DryRun: boolean): void
{
    const RulesPath = JoinPath(Root, WebpackRulesName);
    const DeclarationsFile = JoinPath(Root, DeclarationsPath);

    if (PathExists(RulesPath) === false)
    {
        if (DryRun)
        {
            return;
        }

        throw DescribeTemplateChange(`No webpack rules file ${WebpackRulesName}.`);
    }

    const UpdatedRules = AddCsvRule(ReadTextNormalized(RulesPath), RulesPath);

    if (DryRun)
    {
        return;
    }

    EditText(RulesPath, () => UpdatedRules);
    // 선언 파일은 템플릿에 없어도 된다. 없으면 새로 쓴다.
    ProjectFileManager.GetInstance().WriteProjectFile(DeclarationsFile, AddCsvModuleDeclaration(PathExists(DeclarationsFile) ? ReadTextNormalized(DeclarationsFile) : ''), DryRun);
}

export function UpdateTsconfig(Data: Record<string, unknown>): Record<string, unknown>
{
    const CompilerOptions = AsRecord(Data.compilerOptions);

    return {
        ...Data,
        compilerOptions: {
            ...CompilerOptions,
            jsx: 'react-jsx',
            paths: { ...AsRecord(CompilerOptions.paths), '@/*': ['./src/*'] },
        },
    };
}

// package.json: 앱 이름으로 보이는 값은 입력한 이름 그대로 두고, 스크립트에서 포매터 검사를 뺀다.
export function UpdateElectronPackage(Data: Record<string, unknown>, ProjectName: string): Record<string, unknown>
{
    const Scripts = Object.fromEntries(Object.entries(AsRecord(Data.scripts)).map(([name, script]) =>
        [name, typeof script === 'string' ? RemoveFormatterSteps(script) : script]));
    const DevDependencies = Object.fromEntries(Object.entries(AsRecord(Data.devDependencies))
        .filter(([name]) => name !== FormatterPackage));

    return { ...Data, productName: ProjectName, scripts: Scripts, devDependencies: DevDependencies };
}

// 개발 의존성으로 적혀 있고 깔려 있는 패키지의 판. package.json의 devDependencies에 없거나 깔려 있지 않으면 null.
export function FindInstalledDevVersion(Root: string, Name: string): string | null
{
    const PackageJson = AsRecord(JSON.parse(ReadTextNormalized(JoinPath(Root, 'package.json'))));

    if ((Name in AsRecord(PackageJson.devDependencies)) === false)
    {
        return null;
    }

    return ReadInstalledVersion(Root, Name);
}

// 프로젝트에 깔린 패키지의 판. 깔려 있지 않으면 null.
function ReadInstalledVersion(Root: string, Name: string): string | null
{
    const ManifestPath = JoinPath(Root, 'node_modules', ...Name.split('/'), 'package.json');

    if (PathExists(ManifestPath) === false)
    {
        return null;
    }

    const Version = AsRecord(JSON.parse(ReadTextNormalized(ManifestPath))).version;

    return typeof Version === 'string' ? Version : null;
}
