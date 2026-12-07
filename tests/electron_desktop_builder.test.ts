// 데스크톱 앱(Electron) 프로젝트를 만든 뒤의 정리.
// Electron Forge는 항상 최신으로 받으므로, 템플릿에서 꼭 필요한 곳만 건드리고 그 자리를 찾지 못하면 그 일만 건너뛰어 경고로 남긴다.
// 프레임워크 초기화는 네트워크가 필요하므로, Forge 템플릿과 같은 모양의 폴더를 만들어 놓고 정리 단계만 돌린다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import { SayMessage } from '@/core/localization/MessageTable';
import { Strings } from '@/core/localization/Strings';
import type { GenerationWarning } from '@/define/MessageTypes';
import type { GenerationContext } from '@/managers/generation_manager/GenerationManagerTypes';
import { ElectronDesktop } from '@/managers/project_builder_manager/builders/ElectronDesktop';
import {
    AddCsvModuleDeclaration,
    AddCsvRule,
    AddWebpackAlias,
    ElectronLinterConfig,
    FindInstalledDevVersion,
    UpdateElectronPackage,
} from '@/managers/project_builder_manager/builders/ElectronDesktopSupport';
import {
    CreateRequest,
    EngineRoot,
    ListFiles,
    ListScaffoldPaths,
    RunGeneration,
    RunScaffoldStep,
    WithTempDirectory,
} from './EngineTestSupport';

const TypeData = ProjectTypeDataManager.GetInstance();
const ElectronType = 'electron-desktop';
const Electron = new ElectronDesktop();
// 같은 폴더가 아닌 곳을 상대 경로로 가져오는 줄: 상위 폴더(../)와 하위 폴더(./a/b). from이 없는 import도 본다.
const OutsideFolderImport = /(?:from|import)\s+'(?:\.\.\/|\.\/[^']*\/)/;
const MainWebpackConfig = "import type { Configuration } from 'webpack';\n\nexport const mainConfig: Configuration = {\n  entry: './src/main.ts',\n  resolve: {\n    extensions: ['.js', '.ts'],\n  },\n};\n";
const RendererWebpackConfig = "import type { Configuration } from 'webpack';\n\nexport const rendererConfig: Configuration = {\n  resolve: {\n    extensions: ['.js', '.ts', '.css'],\n  },\n};\n";
const WebpackRules = "import type { ModuleOptions } from 'webpack';\n\nexport const rules: Required<ModuleOptions>['rules'] = [\n  // Add support for native node modules\n  {\n    test: /\\.tsx?$/,\n    use: 'ts-loader',\n  },\n];\n";
const ForgeConfig = "import { mainConfig } from './webpack.main.config';\nimport { rendererConfig } from './webpack.renderer.config';\n\nexport default {\n  plugins: [{\n    mainConfig,\n    renderer: {\n      config: rendererConfig,\n      entryPoints: [\n        {\n          html: './src/index.html',\n          js: './src/renderer.ts',\n          name: 'main_window',\n          preload: {\n            js: './src/preload.ts',\n          },\n        },\n      ],\n    },\n  }],\n};\n";

// `create-electron-app --template=webpack --typescript`가 만드는 것과 같은 모양.
function WriteStarter(Root: string, Overrides: Record<string, string | null> = {}): void
{
    const Files: Record<string, string | null> = {
        'package.json': JSON.stringify({
            name: 'myapp',
            productName: 'myapp',
            scripts: { start: 'electron-forge start', lint: 'oxlint && oxfmt --check', 'lint:fix': 'oxlint --fix && oxfmt --write', typecheck: 'tsc --noEmit' },
            devDependencies: { oxfmt: '^0.41.0', oxlint: '^1.86.0', typescript: '^6.0.3' },
        }),
        'forge.config.mts': ForgeConfig,
        'webpack.main.config.ts': MainWebpackConfig,
        'webpack.renderer.config.ts': RendererWebpackConfig,
        'webpack.rules.ts': WebpackRules,
        'tsconfig.json': JSON.stringify({ compilerOptions: { module: 'preserve', moduleResolution: 'bundler' }, include: ['src/**/*'] }),
        '.oxlintrc.json': '{ "categories": { "correctness": "warn" } }\n',
        '.oxfmtrc.json': '{ "singleQuote": true }\n',
        'src/main.ts': "import { app } from 'electron';\n",
        'src/preload.ts': '',
        'src/renderer.ts': "import './index.css';\n",
        'src/index.css': 'body {}\n',
        'src/index.html': '<title>Hello World!</title>\n',
        'src/declarations.d.ts': "declare module '*.css';\n",
        ...Overrides,
    };

    Object.entries(Files).forEach(([relativePath, content]) =>
    {
        if (content == null)
        {
            return;
        }

        fs.mkdirSync(path.dirname(path.join(Root, relativePath)), { recursive: true });
        fs.writeFileSync(path.join(Root, relativePath), content);
    });
}

function CreateContext(ProjectRoot: string, ProjectName: string, Commands: string[][], Warnings: GenerationWarning[] = []): GenerationContext
{
    return {
        EngineRoot,
        Request: CreateRequest({ ProjectType: ElectronType, ProjectName, TargetPath: path.dirname(ProjectRoot), InitFramework: true }),
        ProjectRoot,
        Runner: { Run: (Command: string[]) => { Commands.push(Command); return Promise.resolve(); }, ThrowIfCancelled: () => undefined },
        Log: () => undefined,
        Emit: () => undefined,
        Warn: (Warning) => { Warnings.push(Warning); },
    };
}

test('생성 도구와 React는 버전을 정해 두지 않고 최신을 받는다', () =>
{
    const Type = TypeData.GetInfo(ElectronType);

    // 큰 번호를 묶어 두면 그 번호가 낡았을 때 도구를 고쳐야 한다. 웹 앱, 브라우저 확장과 같게 최신을 따른다.
    assert.deepEqual(Electron.InitCommand.slice(0, 3), ['npx', '--yes', 'create-electron-app@latest']);
    assert.equal(/@\d/.test(JSON.stringify(Electron.InitCommand)), false);
    assert.deepEqual(Electron.VerifyCommands, [['npm', 'run', 'lint'], ['npx', 'tsc', '--noEmit']]);
    assert.deepEqual(Type.NodeRequirementPackages, ['@electron-forge/cli', 'electron']);
});

test('템플릿을 우리 구조로 바꾸고, 예제 파일은 남기지 않는다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Root = path.join(Directory, 'MyApp');
        const Commands: string[][] = [];
        const Read = (File: string) => fs.readFileSync(path.join(Root, File), 'utf8');

        const Context = CreateContext(Root, 'MyApp', Commands);

        WriteStarter(Root);
        RunScaffoldStep(Context);
        await Electron.PostProcess(Context);

        // 남는 것은 Forge의 설정 파일과 타입 데이터에 적힌 시작 파일뿐이다. 템플릿의 예제(renderer.ts, index.css)는 없다.
        assert.deepEqual(ListFiles(Root), [...new Set([
            '.oxlintrc.json',
            'forge.config.mts',
            'package.json',
            'src/declarations.d.ts',
            'tsconfig.json',
            'webpack.main.config.ts',
            'webpack.renderer.config.ts',
            'webpack.rules.ts',
            ...ListScaffoldPaths(Context),
        ])].sort());
        [
            'src/main.ts',
            'src/preload.ts',
            'src/index.html',
            'src/app/desktop/CreateMainWindow.ts',
            'src/app/desktop/RegisterProcessBridge.ts',
            'src/app/desktop/RegisterCommandChannel.ts',
            'src/app/desktop/CommandMode.ts',
            'src/core/infra/ProcessBridgeContract.ts',
            'src/managers/process_bridge/ProcessBridgeManagerMap.ts',
            'src/managers/command/CommandManagerMap.ts',
            'src/app/frontend/main.tsx',
            'src/app/frontend/App.tsx',
            'src/app/frontend/shell/AppShell.tsx',
        ].forEach((File) => assert.ok(ListScaffoldPaths(Context).includes(File), `${File}이 타입 데이터에 없다`));

        // renderer의 시작점은 우리 구조의 것이다.
        assert.match(Read('forge.config.mts'), /js: '\.\/src\/app\/frontend\/main\.tsx'/);
        assert.equal(Read('forge.config.mts').includes('renderer.ts'), false);
        // preload는 개발 서버를 끈 설정으로 묶는다. Electron 45부터 sandbox의 preload는 개발 서버가 넣는 코드의 require('events')를 풀지 못한다.
        assert.match(Read('forge.config.mts'), /\n( +)js: '\.\/src\/preload\.ts',\n\1config: preloadConfig,\n/);
        assert.match(Read('forge.config.mts'), /\nconst preloadConfig = \{ \.\.\.rendererConfig, devServer: false \} as unknown as Configuration;\n/);
        assert.match(Read('forge.config.mts'), /^import \{ rendererConfig \} from '\.\/webpack\.renderer\.config';\nimport type \{ Configuration \} from 'webpack';\n/m);

        // "@/" 경로는 타입 검사와 webpack 양쪽에 들어간다. 한쪽만 있으면 타입 검사는 통과하고 실행이 안 된다.
        ['webpack.main.config.ts', 'webpack.renderer.config.ts'].forEach((File) =>
        {
            assert.match(Read(File), /^import path from 'path';/);
            assert.match(Read(File), /alias: \{\n {6}'@': path\.resolve\(__dirname, 'src'\),\n {4}\},/);
        });
        assert.deepEqual(JSON.parse(Read('tsconfig.json')).compilerOptions, {
            module: 'preserve', moduleResolution: 'bundler', jsx: 'react-jsx', paths: { '@/*': ['./src/*'] },
        });

        // 시작 코드는 규칙 문서대로 "@/" 경로를 쓴다. 같은 폴더의 파일만 상대 경로로 가져온다.
        assert.match(Read('src/main.ts'), /from '@\/app\/desktop\/CreateMainWindow';/);
        // main.ts는 창을 띄우기 전에 화면 쪽과 메인 프로세스를 잇는 길, 밖에서 온 명령이 들어오는 길을 연다.
        assert.match(Read('src/main.ts'), /RegisterProcessBridge\(\);\n[^\n]*\n {8}RegisterCommandChannel\(\);\n {8}CreateMainWindow\(/);
        // 이 도구도 Electron 프로젝트다. 이 도구의 main.ts는 새 프로젝트가 받는 것과 한 글자도 다르지 않다.
        assert.equal(Read('src/main.ts'), fs.readFileSync(path.join(EngineRoot, 'src', 'main.ts'), 'utf8').replace(/\r\n/g, '\n'));
        // 명령으로 실행됐으면 창을 열지 않는다.
        assert.match(Read('src/main.ts'), /else if \(CommandArguments != null\)\n\{\n {4}StartCommandMode\(CommandArguments\);\n\}/);
        assert.match(Read('src/app/frontend/App.tsx'), /from '@\/app\/frontend\/shell\/AppShell';/);
        assert.match(Read('src/app/frontend/main.tsx'), /from '\.\/App';/);
        // 검사가 실제로 잡는지 먼저 본다. 전에는 한 단계 위(../App)와 from이 없는 import를 놓쳤다.
        ["from '../App'", "from '../shell/AppShell'", "from './shell/AppShell'", "import './sub/x.css'"]
            .forEach((Sample) => assert.equal(OutsideFolderImport.test(Sample), true, Sample));
        ["from './App'", "import './index.css'", "from '@/app/frontend/App'", "from 'react'"]
            .forEach((Sample) => assert.equal(OutsideFolderImport.test(Sample), false, Sample));
        ListFiles(path.join(Root, 'src')).forEach((File) =>
        {
            assert.equal(OutsideFolderImport.test(Read(`src/${File}`)), false, `${File}이 하위나 상위 폴더를 상대 경로로 가져온다`);
        });

        // 이 도구 자신의 이름이 넘어가지 않는다. 창 제목은 프로젝트 이름이다.
        assert.match(Read('src/preload.ts'), /exposeInMainWorld\(ProcessBridgeGlobalName, Bridge\);/);
        assert.equal(Read('src/preload.ts').includes('Workbench'), false);
        assert.match(Read('src/app/desktop/CreateMainWindow.ts'), /export function CreateMainWindow\(/);
        assert.match(Read('src/index.html'), /<title>MyApp<\/title>/);
        assert.match(Read('src/app/frontend/shell/AppShell.tsx'), /export function AppShell\(Props: PropsWithChildren\)/);
        // 디자인 파일은 자리만 만든다. 색과 간격의 값은 앱이 정한다.
        assert.equal(Read('src/design/GlobalDesign.global.tsx'), '// TODO: 전역 디자인 토큰과 스타일을 여기에 정의한다.\n');

        // React는 최신을 넣는다. 버전을 정해 두지 않는다.
        assert.deepEqual(Commands, [
            ['npm', 'install', 'react@latest', 'react-dom@latest'],
            ['npm', 'install', '-D', '@types/react@latest', '@types/react-dom@latest'],
        ]);
    });
});

test('프레임워크 초기화를 꺼도 시작 파일은 같다. main.ts만 다르다', async () =>
{
    // 시작 파일의 내용은 타입 데이터 한 곳에만 있다. 정리 코드가 같은 파일을 따로 적으면 켰을 때와 껐을 때의 결과가 갈린다.
    await WithTempDirectory(async (Directory) =>
    {
        const WithFramework = path.join(Directory, 'on', 'MyApp');
        const WithoutFramework = path.join(Directory, 'off', 'MyApp');
        const OnContext = CreateContext(WithFramework, 'MyApp', []);
        const OffContext = CreateContext(WithoutFramework, 'MyApp', []);

        WriteStarter(WithFramework);
        RunScaffoldStep(OnContext);
        await Electron.PostProcess(OnContext);
        RunScaffoldStep(OffContext);

        const Different = ListScaffoldPaths(OnContext).filter((File) =>
            fs.readFileSync(path.join(WithFramework, File), 'utf8') !== fs.readFileSync(path.join(WithoutFramework, File), 'utf8'));

        // main.ts는 Forge의 webpack이 넣어 주는 값을 쓰므로, Forge가 없을 때는 자리만 잡아 둔다.
        assert.deepEqual(Different, ['src/main.ts']);
        // 창 제목은 어느 쪽이든 프로젝트 이름이다.
        assert.match(fs.readFileSync(path.join(WithoutFramework, 'src', 'index.html'), 'utf8'), /<title>MyApp<\/title>/);
    });
});

test('린트에서 포매터 검사를 빼고, 문제를 오류로 알리게 한다', async () =>
{
    // 템플릿의 포매터는 규칙 문서의 코드 모양(Allman 중괄호)을 전부 오류로 본다.
    await WithTempDirectory(async (Directory) =>
    {
        const Root = path.join(Directory, 'MyApp');

        WriteStarter(Root);
        await Electron.PostProcess(CreateContext(Root, 'MyApp', []));

        const Package = JSON.parse(fs.readFileSync(path.join(Root, 'package.json'), 'utf8'));

        assert.deepEqual(Package.scripts, { start: 'electron-forge start', lint: 'oxlint', 'lint:fix': 'oxlint --fix', typecheck: 'tsc --noEmit' });
        assert.deepEqual(Package.devDependencies, { oxlint: '^1.86.0', typescript: '^6.0.3' });
        // 앱 이름으로 보이는 값은 입력한 이름 그대로다. Forge는 소문자로 바꿔 적는다.
        assert.equal(Package.productName, 'MyApp');
        assert.equal(Package.name, 'myapp');
        assert.equal(fs.existsSync(path.join(Root, '.oxfmtrc.json')), false);
        assert.equal(fs.readFileSync(path.join(Root, '.oxlintrc.json'), 'utf8'), ElectronLinterConfig);
        assert.equal(JSON.parse(ElectronLinterConfig).categories.correctness, 'error');
        assert.deepEqual(JSON.parse(ElectronLinterConfig).ignorePatterns, ['.webpack/**', 'out/**']);
    });
});

test('템플릿이 다른 린트 도구를 쓰면 린트 설정은 건드리지 않는다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Root = path.join(Directory, 'MyApp');

        WriteStarter(Root, {
            'package.json': JSON.stringify({ name: 'myapp', scripts: { lint: 'eslint .' }, devDependencies: { eslint: '^10.0.0' } }),
            '.oxlintrc.json': null,
            '.oxfmtrc.json': null,
        });
        await Electron.PostProcess(CreateContext(Root, 'MyApp', []));

        const Package = JSON.parse(fs.readFileSync(path.join(Root, 'package.json'), 'utf8'));

        assert.equal(Package.scripts.lint, 'eslint .');
        assert.deepEqual(Package.devDependencies, { eslint: '^10.0.0' });
        assert.equal(fs.existsSync(path.join(Root, '.oxlintrc.json')), false);
    });
});

test('템플릿의 모양이 달라지면 그 일만 건너뛰고, 하려던 일과 찾지 못한 것을 경고로 남긴 뒤 나머지를 한다', async () =>
{
    const Cases: Array<[string, Record<string, string | null>, string, RegExp]> = [
        ['Forge 설정이 없음', { 'forge.config.mts': null }, 'ElectronRendererEntry', /No Forge config file/],
        ['renderer 시작점이 다름', { 'forge.config.mts': "export default { js: './src/app.ts' };\n" }, 'ElectronRendererEntry', /Renderer entry/],
        ['preload 시작점이 다름', { 'forge.config.mts': ForgeConfig.replace("js: './src/preload.ts',", "js: './src/bridge.ts',") }, 'ElectronPreloadConfig', /Preload entry/],
        ['renderer 설정을 가져오는 줄이 다름', { 'forge.config.mts': ForgeConfig.replace("from './webpack.renderer.config'", "from './webpack.renderer.config.ts'") }, 'ElectronPreloadConfig', /Renderer config import/],
        ['webpack 설정이 없음', { 'webpack.renderer.config.ts': null }, 'ElectronWebpackAlias', /No webpack config file/],
        ['webpack 설정에 resolve가 없음', { 'webpack.main.config.ts': 'export const mainConfig = {};\n' }, 'ElectronWebpackAlias', /resolve: \{/],
        ['webpack 규칙 파일이 없음', { 'webpack.rules.ts': null }, 'ElectronCsvImport', /No webpack rules file/],
        ['webpack 규칙 목록의 모양이 다름', { 'webpack.rules.ts': 'export default [];\n' }, 'ElectronCsvImport', /start of the rule list/],
        ['tsconfig를 읽지 못함', { 'tsconfig.json': '{ // comment\n }' }, 'ElectronTsconfig', /tsconfig\.json/],
        ['tsconfig가 없음', { 'tsconfig.json': null }, 'ElectronTsconfig', /No tsconfig\.json/],
    ];

    for (const [Label, Overrides, IntentKey, Pattern] of Cases)
    {
        await WithTempDirectory(async (Directory) =>
        {
            const Root = path.join(Directory, 'MyApp');
            const Commands: string[][] = [];
            const Warnings: GenerationWarning[] = [];

            WriteStarter(Root, Overrides);
            await Electron.PostProcess(CreateContext(Root, 'MyApp', Commands, Warnings));

            const Skipped = Warnings.find((Warning) => Warning.Key === 'EditSkipped' && Warning.Intent.Key === IntentKey);

            assert.ok(Skipped != null && Skipped.Key === 'EditSkipped', Label);
            // 까닭은 값이다. 화면의 글로 바꿔 본다. 무엇을 찾지 못했는지(Detail)는 영어 기술 문장이다.
            assert.equal(Skipped.Reason.Key, 'TemplateChanged', Label);
            assert.match(SayMessage(Strings.GenerationMessages, Skipped.Reason), /Electron Forge 템플릿의 모양이 달라져/, Label);
            assert.match(SayMessage(Strings.GenerationMessages, Skipped.Reason), Pattern, Label);
            // 생성은 멈추지 않는다. 나머지 일(시작 파일, React 설치)은 한다.
            assert.ok(fs.existsSync(path.join(Root, 'src', 'main.ts')), Label);
            assert.ok(Commands.some((Command) => Command.includes('react@latest')), Label);
        });
    }
});

test('webpack 설정에 별칭을 넣는다', () =>
{
    const Result = AddWebpackAlias(MainWebpackConfig, 'webpack.main.config.ts');

    assert.ok(Result.startsWith("import path from 'path';\nimport type { Configuration } from 'webpack';"));
    assert.ok(Result.includes("  resolve: {\n    alias: {\n      '@': path.resolve(__dirname, 'src'),\n    },\n    extensions: ['.js', '.ts'],"));
    // 이미 들어 있으면 그대로 둔다. path를 이미 가져온 파일에는 import를 한 번 더 넣지 않는다.
    assert.equal(AddWebpackAlias(Result, 'webpack.main.config.ts'), Result);
    assert.equal(
        AddWebpackAlias(`import path from 'node:path';\n${MainWebpackConfig}`, 'x').split('import path from').length,
        2,
    );
});

test('표의 원본인 CSV를 글자로 가져올 수 있게 webpack 규칙과 선언을 넣는다', async () =>
{
    const Rules = AddCsvRule(WebpackRules, 'webpack.rules.ts');

    // 규칙 목록의 맨 앞에 넣는다. 템플릿의 규칙은 그대로 남는다.
    assert.ok(Rules.includes("['rules'] = [\n  // 데이터 테이블이 CSV 파일을 글로 가져올 수 있게 한다.\n  {\n    test: /\\.csv$/,\n    type: 'asset/source',\n  },\n  // Add support for native node modules\n"));
    assert.ok(Rules.includes("use: 'ts-loader'"));
    assert.equal(AddCsvRule(Rules, 'webpack.rules.ts'), Rules);

    const Declarations = AddCsvModuleDeclaration("declare module '*.css';\n");

    assert.equal(Declarations, "declare module '*.css';\n\ndeclare module '*.csv'\n{\n    const Text: string;\n\n    export default Text;\n}\n");
    assert.equal(AddCsvModuleDeclaration(Declarations), Declarations);
    assert.ok(AddCsvModuleDeclaration('').startsWith("declare module '*.csv'"));

    await WithTempDirectory(async (Directory) =>
    {
        const Root = path.join(Directory, 'MyApp');
        const Context = CreateContext(Root, 'MyApp', []);

        WriteStarter(Root, { 'src/declarations.d.ts': null });
        RunScaffoldStep(Context);
        await Electron.PostProcess(Context);

        assert.match(fs.readFileSync(path.join(Root, 'webpack.rules.ts'), 'utf8'), /test: \/\\\.csv\$\/,\n\s+type: 'asset\/source'/);
        // 템플릿에 선언 파일이 없어도 새로 쓴다.
        assert.match(fs.readFileSync(path.join(Root, 'src', 'declarations.d.ts'), 'utf8'), /^declare module '\*\.csv'/);
    });
});

test('package.json의 다른 값은 그대로 두고, 포매터가 없는 스크립트는 바꾸지 않는다', () =>
{
    const Updated = UpdateElectronPackage({ name: 'a', main: '.webpack/main', scripts: { lint: 'oxlint', make: 'electron-forge make' } }, 'A');

    assert.deepEqual(Updated, { name: 'a', main: '.webpack/main', productName: 'A', scripts: { lint: 'oxlint', make: 'electron-forge make' }, devDependencies: {} });
    // 포매터가 앞에 와도 뺀다.
    assert.deepEqual(
        UpdateElectronPackage({ scripts: { lint: 'oxfmt --check && oxlint', check: 'oxlint && oxfmt --check && tsc --noEmit' } }, 'A').scripts,
        { lint: 'oxlint', check: 'oxlint && tsc --noEmit' },
    );
});

test('Forge가 골라 깐 판을 읽어 그 판으로 고정한다 (판의 숫자를 적어 두지 않는다)', async () =>
{
    const Loader = '@vercel/webpack-asset-relocator-loader';

    await WithTempDirectory(async (Directory) =>
    {
        // package.json과 깔린 패키지를 그 내용으로 다시 놓는다.
        const Put = (PackageJson: Record<string, unknown>, Installed: Record<string, string>) =>
        {
            fs.rmSync(path.join(Directory, 'node_modules'), { recursive: true, force: true });
            fs.writeFileSync(path.join(Directory, 'package.json'), JSON.stringify(PackageJson));
            Object.entries(Installed).forEach(([Name, Version]) =>
            {
                const Manifest = path.join(Directory, 'node_modules', ...Name.split('/'), 'package.json');

                fs.mkdirSync(path.dirname(Manifest), { recursive: true });
                fs.writeFileSync(Manifest, JSON.stringify({ version: Version }));
            });
        };

        // package.json에 범위로 적혀 있어도, 깔린 판을 그대로 쓴다.
        Put({ devDependencies: { [Loader]: '^1.7.3', oxlint: '^1.0.0' } }, { [Loader]: '1.7.3', oxlint: '1.87.0' });
        assert.equal(FindInstalledDevVersion(Directory, Loader), '1.7.3');
        Put({ devDependencies: { [Loader]: '^1.7.3' } }, { [Loader]: '9.9.9' });
        assert.equal(FindInstalledDevVersion(Directory, Loader), '9.9.9');
        // 깔려 있지 않거나 템플릿이 더는 쓰지 않으면 고정하지 않는다.
        Put({ devDependencies: { [Loader]: '^1.7.3' } }, {});
        assert.equal(FindInstalledDevVersion(Directory, Loader), null);
        Put({ devDependencies: { oxlint: '^1.0.0' } }, { [Loader]: '1.7.3' });
        assert.equal(FindInstalledDevVersion(Directory, Loader), null);
        Put({}, { [Loader]: '1.7.3' });
        assert.equal(FindInstalledDevVersion(Directory, Loader), null);
    });
});

test('만든 뒤 검증은 린트와 타입 검사를 차례로 돌린다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Outcome = await RunGeneration(CreateRequest({
            ProjectType: ElectronType, ProjectName: 'MyApp', TargetPath: Directory, DryRun: true, InitFramework: true, Git: true, Addons: ['supabase'],
        }));
        const Output = Outcome.Lines.join('\n');

        assert.equal(Outcome.Result.ExitCode, 0, Output);
        assert.deepEqual(Outcome.Steps.slice(-2), ['Verify:started', 'Verify:finished']);
        assert.match(Output, /프레임워크 초기화 실행: npx --yes create-electron-app@latest MyApp --template=webpack --typescript/);
        assert.match(Output, /프로젝트 검증 실행: npm run lint\n[\s\S]*프로젝트 검증 실행: npx tsc --noEmit/);
        assert.match(Output, /의존성 설치: npm install react@latest react-dom@latest/);
        // 미리 실행에서는 판을 모르므로 자리 표시로 알린다.
        assert.ok(Output.includes('의존성 설치: npm install -D --save-exact @vercel/webpack-asset-relocator-loader@<installed version>'), Output);
        // 화면의 실행 로그는 이 낱말이 든 줄을 빨갛게 보여 준다. 문제없이 끝나는 과정의 글에는 나오면 안 된다.
        assert.equal(/오류|실패/.test(Output), false, Output);
    });
});
