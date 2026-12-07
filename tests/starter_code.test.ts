// 새 프로젝트에 넣는 Manager 바탕 클래스와 CSV 파서 (templates/starter).
// 표(행과 열)는 DataTableManager가, 키 하나에 묶음이 붙는 JSON은 JsonDataManager가 맡는다. 웹 앱은 표도 JSON으로 읽어서 파서가 없다.
// 시작 코드는 이 도구의 코드가 아니라 새 프로젝트의 코드다. 그래서 임시 폴더에 시작 파일을 실제로 만들어 놓고,
// 그 프로젝트의 설정으로 컴파일하고 실행해서 본다. TypeScript와 Dart가 같은 입력에 같은 답을 내는지도 여기서 본다.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import type { GenerationContext } from '@/managers/generation_manager/GenerationManagerTypes';
import { ProjectNamePlaceholder, ScaffoldManager } from '@/managers/scaffold_manager/ScaffoldManager';
import { CreateRequest, EngineRoot, ListFiles, RunScaffoldStep, WithTempDirectory } from './EngineTestSupport';

const TypeData = ProjectTypeDataManager.GetInstance();
const TypeScriptTypes = ['nodejs-front', 'wxt-browser-extension', 'electron-desktop'];
const DartTypes = ['flutter-desktop', 'flutter-mobile'];
const ProbeRoot = path.join(EngineRoot, 'tests', 'starter_probe');
// 두 언어가 함께 내야 하는 답. 입력은 probe_ts.txt와 probe_dart.txt에 같은 이름으로 적혀 있다.
const Expected: Record<string, unknown> = JSON.parse(fs.readFileSync(path.join(ProbeRoot, 'expected.json'), 'utf8'));
// 명령 계통이 내야 하는 답. 명령 계통은 데스크톱 앱(Electron, Flutter 데스크톱)에만 있고, 두 언어가 같은 답을 내야 한다.
// 통로와 입구는 Electron이나 Flutter가 있어야 해서, 요청을 계통에 직접 건네 본다 (probe_ts_command.txt, probe_dart_command.txt).
const ExpectedCommand: Record<string, unknown> = JSON.parse(fs.readFileSync(path.join(ProbeRoot, 'expected_command.json'), 'utf8'));
// process bridge가 내야 하는 답. 타입마다 입력과 답이 따로 있다.
// Electron은 preload.ts와 메인 쪽 연결이 Electron을 요구해서 그 자리를 대역으로 채운다 (probe_ts_bridge.txt).
// 브라우저 확장은 양쪽 끝이 모두 시작 파일 그대로이고, 'wxt/browser'만 대역이다 (probe_wxt_bridge.txt, wxt_browser_standin.txt).
const BridgeProbes: Record<string, { Probe: string; Expected: Record<string, unknown> }> = {
    'electron-desktop': { Probe: 'probe_ts_bridge.txt', Expected: JSON.parse(fs.readFileSync(path.join(ProbeRoot, 'expected_bridge.json'), 'utf8')) },
    'wxt-browser-extension': { Probe: 'probe_wxt_bridge.txt', Expected: JSON.parse(fs.readFileSync(path.join(ProbeRoot, 'expected_wxt_bridge.json'), 'utf8')) },
};
// 같은 폴더가 아닌 곳을 상대 경로로 가져오는 줄. 규칙 문서는 별칭 경로(@/, package:)를 쓰라고 한다.
const OutsideFolderImport = /(?:from|import)\s+'(?:\.\.\/|\.\/[^']*\/)/;
const IsDartAvailable = spawnSync('dart --version', { shell: true }).status === 0;

// 타입 데이터가 가리키는 파일로 내용을 주는 시작 파일. 프로젝트 안의 경로와 원본의 경로를 짝지어 돌려준다.
function ListStarterFiles(ProjectType: string): string[]
{
    return TypeData.GetInfo(ProjectType).ScaffoldFiles
        .filter((Spec) => Spec.content_file != null)
        .map((Spec) => `${Spec.path} <- ${Spec.content_file}`);
}

function CreateContext(ProjectType: string, ProjectRoot: string): GenerationContext
{
    return {
        EngineRoot,
        Request: CreateRequest({ ProjectType, ProjectName: path.basename(ProjectRoot), TargetPath: path.dirname(ProjectRoot) }),
        ProjectRoot,
        Runner: { Run: () => Promise.resolve(), ThrowIfCancelled: () => undefined },
        Log: () => undefined,
        Emit: () => undefined,
        Warn: () => undefined,
    };
}

function Run(Command: string, Args: string[], Cwd: string, UseShell = false): string
{
    // 셸을 거칠 때는 명령을 한 줄로 넘긴다. 인자를 따로 넘기면 Node.js가 경고한다.
    const Result = UseShell
        ? spawnSync([Command, ...Args].join(' '), { cwd: Cwd, encoding: 'utf8', shell: true })
        : spawnSync(Command, Args, { cwd: Cwd, encoding: 'utf8' });

    assert.equal(Result.status, 0, `${Command} ${Args.join(' ')}\n${Result.stdout}\n${Result.stderr}`);

    return Result.stdout;
}

test('Manager와 Action의 바탕 클래스는 다섯 타입에 모두 들어 있고, CSV 파서는 웹 앱에만 없다', () =>
{
    const TypeScriptManagers = ['Manager.ts', 'ManagerTypes.ts', 'data/DataTableRecord.ts', 'data/DataTableRow.ts', 'data/DataTable.ts', 'data/DataTableManager.ts', 'data/JsonDataManager.ts']
        .map((File) => `src/managers/${File} <- templates/starter/typescript/managers/${File}`);
    const TypeScriptParser = 'src/core/services/CsvParser.ts <- templates/starter/typescript/core/services/CsvParser.ts';
    // Action의 바탕 클래스와 자료형. 타입 데이터의 맨 끝에 있다.
    const TypeScriptPanels = ['Action.ts', 'ActionTypes.ts'].map((File) => `src/panels/${File} <- templates/starter/typescript/panels/${File}`);
    const DartStarter = [
        'lib/core/services/csv_parser.dart <- templates/starter/dart/core/services/csv_parser.dart',
        ...['manager.dart', 'manager_types.dart', 'data/data_table_record.dart', 'data/data_table_row.dart', 'data/data_table.dart', 'data/data_table_manager.dart', 'data/json_data_manager.dart']
            .map((File) => `lib/managers/${File} <- templates/starter/dart/managers/${File}`),
        'lib/panels/action.dart <- templates/starter/dart/panels/action.dart',
    ];

    // 웹 앱은 표도 JSON으로 읽는다. 쓰지 않는 파서를 넣지 않는다.
    assert.deepEqual(ListStarterFiles('nodejs-front'), [...TypeScriptManagers, ...TypeScriptPanels]);
    // 화면과 다른 실행 환경이 있는 두 타입에는 그 사이의 길(process bridge)의 파일이 더 들어간다. 순서는 타입 데이터에 적힌 순서다.
    // 호출을 받아 넘기는 쪽의 네 파일은 두 타입이 함께 쓴다. 전송(Electron의 IPC, 확장의 메시지)을 맡는 파일만 타입마다 다르다.
    const ElectronFile = (File: string) => `src/${File} <- templates/starter/electron/${File}`;
    const WxtFile = (File: string) => `src/${File} <- templates/starter/wxt/${File}`;
    const SharedBridge = ['ProcessBridgeManager.ts', 'ProcessBridgeManagerMap.ts', 'ProcessBridgeCall.ts', 'ProcessBridgeRemote.ts']
        .map((File) => `src/managers/process_bridge/${File} <- templates/starter/process_bridge/${File}`);

    assert.deepEqual(ListStarterFiles('wxt-browser-extension'), [
        WxtFile('core/infra/ProcessBridgeContract.ts'),
        WxtFile('core/infra/ProcessBridgeClient.ts'),
        WxtFile('core/infra/ProcessBridgeHost.ts'),
        TypeScriptParser,
        ...TypeScriptManagers,
        ...SharedBridge,
        WxtFile('managers/process_bridge/RegisterProcessBridge.ts'),
        ...TypeScriptPanels,
    ]);

    // 데스크톱 앱에는 밖에서 명령으로 부르는 길(명령 계통)의 파일이 더 들어간다: 입구의 연결 둘, 통로와 화면 조작, 설정, 계통의 바탕과 화면 조작 Manager.
    assert.deepEqual(ListStarterFiles('electron-desktop'), [
        ElectronFile('preload.ts'),
        ElectronFile('app/desktop/RegisterProcessBridge.ts'),
        ElectronFile('app/desktop/RegisterCommandChannel.ts'),
        ElectronFile('app/desktop/CommandMode.ts'),
        ElectronFile('core/config/CommandProfile.ts'),
        ElectronFile('core/infra/ProcessBridgeContract.ts'),
        ElectronFile('core/infra/ProcessBridgeClient.ts'),
        ElectronFile('core/infra/CommandChannel.ts'),
        ElectronFile('core/infra/ScreenOperator.ts'),
        TypeScriptParser,
        ...TypeScriptManagers,
        ...SharedBridge,
        ...['CommandManager.ts', 'CommandManagerTypes.ts', 'CommandManagerMap.ts', 'CommandCall.ts', 'CommandArguments.ts', 'screen_command_manager/ScreenCommandManager.ts']
            .map((File) => ElectronFile(`managers/command/${File}`)),
        ...TypeScriptPanels,
    ]);
    // Flutter 두 타입은 Manager 바탕 클래스와 파서가 같은 파일이다. 한 타입만 다른 내용을 받지 않는다.
    assert.deepEqual(ListStarterFiles('flutter-mobile'), DartStarter);

    // 데스크톱 앱에는 명령 계통의 파일이 더 들어간다: 입구의 연결 둘, 설정, 통로와 화면 조작, 이벤트의 길, 계통의 바탕과 화면 조작 Manager.
    const FlutterDesktopFile = (File: string) => `lib/${File} <- templates/starter/flutter_desktop/${File}`;

    assert.deepEqual(ListStarterFiles('flutter-desktop'), [
        FlutterDesktopFile('app/command/command_mode.dart'),
        FlutterDesktopFile('app/command/register_command_channel.dart'),
        FlutterDesktopFile('core/config/command_profile.dart'),
        FlutterDesktopFile('core/infra/command_channel.dart'),
        FlutterDesktopFile('core/infra/screen_operator.dart'),
        ...DartStarter.slice(0, 3),
        FlutterDesktopFile('managers/manager_events.dart'),
        ...['command_manager.dart', 'command_manager_types.dart', 'command_manager_map.dart', 'command_call.dart', 'command_arguments.dart', 'screen_command_manager/screen_command_manager.dart']
            .map((File) => FlutterDesktopFile(`managers/command/${File}`)),
        ...DartStarter.slice(3),
    ]);
    assert.deepEqual(TypeScriptTypes.length + DartTypes.length, TypeData.Infos.length);
});

test('데이터 파일을 두는 폴더가 다섯 타입의 시작 파일에 들어 있다', () =>
{
    // 표는 table, 키에 묶음이 붙는 JSON은 json_data. TypeScript 타입은 src 아래에 두어 "@/assets/…"로 가져온다.
    // Flutter는 프로젝트의 맨 위 assets가 관례이고, 정리 단계가 pubspec.yaml에 등록한다.
    const ListDataFolders = (ProjectType: string) => TypeData.GetInfo(ProjectType).ScaffoldFiles
        .map((Spec) => Spec.path)
        .filter((File) => File.includes('/text_data/') || File.startsWith('assets/'));

    TypeScriptTypes.forEach((ProjectType) => assert.deepEqual(
        ListDataFolders(ProjectType),
        ['src/assets/text_data/table/.gitkeep', 'src/assets/text_data/json_data/.gitkeep'],
        ProjectType,
    ));
    DartTypes.forEach((ProjectType) => assert.deepEqual(
        ListDataFolders(ProjectType),
        ['assets/text_data/table/.gitkeep', 'assets/text_data/json_data/.gitkeep'],
        ProjectType,
    ));
});

test('타입 데이터가 가리키는 시작 파일은 모두 있고, templates/starter에 남는 파일도 없다', () =>
{
    const Referenced = new Set<string>();

    for (const Row of TypeData.Infos)
    {
        for (const Spec of Row.ScaffoldFiles)
        {
            // 내용은 한 가지 방법으로만 준다.
            assert.equal(Spec.content != null && Spec.content_file != null, false, `${Row.Key} / ${Spec.path}`);

            if (Spec.content_file != null)
            {
                assert.ok(fs.existsSync(path.join(EngineRoot, Spec.content_file)), `${Row.Key} / ${Spec.content_file}`);
                Referenced.add(Spec.content_file);
            }
        }
    }

    assert.deepEqual(
        ListFiles(path.join(EngineRoot, 'templates', 'starter')).map((File) => `templates/starter/${File}`),
        Array.from(Referenced).sort(),
    );
});

test('타입 데이터가 가리키는 시작 파일이 없으면 무엇이 없는지 알리며 멈춘다', () =>
{
    assert.throws(
        () => ScaffoldManager.GetInstance().ReadScaffoldSource(EngineRoot, { path: 'src/x.ts', content_file: 'templates/starter/typescript/nope.ts' }),
        /Missing starter file: .*nope\.ts/,
    );
    assert.equal(ScaffoldManager.GetInstance().ReadScaffoldSource(EngineRoot, { path: 'src/x.ts', content: 'inline' }), 'inline');
    assert.equal(ScaffoldManager.GetInstance().ReadScaffoldSource(EngineRoot, { path: 'src/x.ts' }), '');
});

test('시작 코드는 규칙 문서의 import 규칙을 지킨다', () =>
{
    for (const Spec of TypeData.GetInfo('wxt-browser-extension').ScaffoldFiles.filter((Spec) => Spec.content_file != null))
    {
        const Content = ScaffoldManager.GetInstance().ReadScaffoldSource(EngineRoot, Spec);

        assert.equal(OutsideFolderImport.test(Content), false, `${Spec.path}가 하위나 상위 폴더를 상대 경로로 가져온다`);
        assert.equal(/:\s*any\b|<any>|\bas any\b/.test(Content), false, `${Spec.path}가 any를 쓴다`);
        // TypeScript 시작 파일에는 프로젝트 이름이 들어갈 자리가 없다. 있으면 엉뚱한 글자가 프로젝트 이름으로 바뀐다.
        assert.equal(Content.includes(ProjectNamePlaceholder), false, Spec.path);
    }

    for (const Spec of TypeData.GetInfo('flutter-desktop').ScaffoldFiles.filter((Spec) => Spec.content_file != null))
    {
        const Imports = ScaffoldManager.GetInstance().ReadScaffoldSource(EngineRoot, Spec).split('\n').filter((Line) => Line.startsWith('import '));

        // lib 아래의 다른 파일은 패키지 경로로 가져온다. 패키지 이름은 만들 때 프로젝트 이름으로 바뀐다. 밖의 패키지는 Flutter만 쓴다.
        Imports.forEach((Line) => assert.match(Line, /^import '(?:dart:[a-z]+|package:(?:flutter|\{project_name\})\/[a-z_/]+\.dart)';$/, `${Spec.path}: ${Line}`));
    }
});

// 파서가 있어야 나오는 답. 파서가 없는 타입(웹 앱)에서는 이 경우들을 빼고 본다.
const IsCsvCase = (Name: string) => Name.startsWith('csv.') || Name.startsWith('records.') || Name === 'table.csv.rows';

function PickCases(Source: Record<string, unknown>, Wanted: (Name: string) => boolean): Record<string, unknown>
{
    return Object.fromEntries(Object.entries(Source).filter(([name]) => Wanted(name)));
}

for (const ProjectType of TypeScriptTypes)
{
    test(`${ProjectType}: 시작 코드는 엄격한 설정에서 컴파일되고, 정해 둔 대로 동작한다`, async () =>
    {
        await WithTempDirectory(async (Directory) =>
        {
            const Root = path.join(Directory, 'probe-app');
            const HasParser = ListStarterFiles(ProjectType).some((File) => File.startsWith('src/core/services/CsvParser.ts'));
            const Tsx = path.join(EngineRoot, 'node_modules', 'tsx', 'dist', 'cli.mjs');

            RunScaffoldStep(CreateContext(ProjectType, Root));
            // 웹 앱은 표도 JSON으로 읽는다. 파서가 없어야 하고, 그 상태로 아래의 컴파일과 실행이 되어야 한다.
            assert.equal(HasParser, ProjectType !== 'nodejs-front');
            assert.equal(fs.existsSync(path.join(Root, 'src', 'core', 'services', 'CsvParser.ts')), HasParser);
            fs.copyFileSync(path.join(ProbeRoot, 'probe_ts.txt'), path.join(Root, 'probe.ts'));

            // 브라우저 확장의 process bridge는 'wxt/browser'를 가져온다. 브라우저 없이 컴파일하고 돌리려고 대역을 둔다.
            if (ProjectType === 'wxt-browser-extension')
            {
                fs.copyFileSync(path.join(ProbeRoot, 'wxt_browser_standin.txt'), path.join(Root, 'wxt_browser.ts'));
            }

            // 데스크톱 앱의 통로와 화면 조작은 Electron과 Node.js를 가져온다. 둘 없이 컴파일하려고 쓰는 부분만 적은 대역을 둔다.
            if (ProjectType === 'electron-desktop')
            {
                fs.copyFileSync(path.join(ProbeRoot, 'electron_standin.txt'), path.join(Root, 'electron_standin.d.ts'));
            }

            if (HasParser)
            {
                fs.copyFileSync(path.join(ProbeRoot, 'probe_ts_csv.txt'), path.join(Root, 'probe_csv.ts'));
            }

            // 프레임워크 도구가 만드는 설정 가운데 가장 엄격한 쪽에 맞춘다. 지울 수 없는 문법(enum 등)을 막는 옵션도 켠다.
            fs.writeFileSync(path.join(Root, 'tsconfig.json'), JSON.stringify({
                compilerOptions: {
                    target: 'ESNext',
                    module: 'Preserve',
                    moduleResolution: 'Bundler',
                    strict: true,
                    noUncheckedIndexedAccess: true,
                    noImplicitOverride: true,
                    verbatimModuleSyntax: true,
                    erasableSyntaxOnly: true,
                    noUnusedLocals: true,
                    noUnusedParameters: true,
                    skipLibCheck: true,
                    noEmit: true,
                    types: [],
                    paths: { '@/*': ['./src/*'], 'wxt/browser': ['./wxt_browser.ts'] },
                },
                include: ['src/core/services', 'src/core/infra', 'src/managers', 'probe.ts', 'probe_csv.ts', 'probe_bridge.ts', 'probe_command.ts', 'wxt_browser.ts', 'electron_standin.d.ts'],
            }));

            Run(process.execPath, [path.join(EngineRoot, 'node_modules', 'typescript', 'bin', 'tsc'), '-p', '.'], Root);

            const Output: Record<string, unknown> = JSON.parse(Run(process.execPath, [Tsx, 'probe.ts'], Root));

            if (HasParser)
            {
                Object.assign(Output, JSON.parse(Run(process.execPath, [Tsx, 'probe_csv.ts'], Root)));
            }

            assert.deepEqual(Output, HasParser ? Expected : PickCases(Expected, (Name) => IsCsvCase(Name) === false));

            const HasBridge = ListStarterFiles(ProjectType).some((File) => File.startsWith('src/managers/process_bridge/'));

            const BridgeProbe = BridgeProbes[ProjectType];

            // 웹 앱에는 이 길이 없다 (서버 쪽의 자리가 정해지지 않았다).
            assert.equal(HasBridge, ProjectType !== 'nodejs-front');
            assert.equal(BridgeProbe != null, HasBridge);

            if (BridgeProbe != null)
            {
                // 위의 컴파일은 아무 Manager도 등록하지 않은 시작 코드 그대로를 봤다.
                // 여기서는 앱이 하듯 Manager 하나를 만들어 목록에 올리고, 화면 쪽 호출부터 반대쪽 Manager까지의 길을 밟는다.
                // Electron의 preload.ts와 app/desktop의 연결 파일은 Electron이 있어야 해서 여기서 보지 않는다.
                const BridgeRoot = path.join(Root, 'src', 'managers', 'process_bridge');

                fs.mkdirSync(path.join(BridgeRoot, 'echo_manager'));
                fs.copyFileSync(path.join(ProbeRoot, 'bridge_echo_manager.txt'), path.join(BridgeRoot, 'echo_manager', 'EchoManager.ts'));
                fs.copyFileSync(path.join(ProbeRoot, 'bridge_manager_map.txt'), path.join(BridgeRoot, 'ProcessBridgeManagerMap.ts'));
                fs.copyFileSync(path.join(ProbeRoot, BridgeProbe.Probe), path.join(Root, 'probe_bridge.ts'));
                Run(process.execPath, [path.join(EngineRoot, 'node_modules', 'typescript', 'bin', 'tsc'), '-p', '.'], Root);
                assert.deepEqual(JSON.parse(Run(process.execPath, [Tsx, 'probe_bridge.ts'], Root)), BridgeProbe.Expected);
            }

            const HasCommands = ListStarterFiles(ProjectType).some((File) => File.startsWith('src/managers/command/'));

            // 명령 계통은 데스크톱 앱에만 있다.
            assert.equal(HasCommands, ProjectType === 'electron-desktop');

            if (HasCommands)
            {
                // 위의 컴파일은 시작 코드 그대로(화면 조작 Manager만 등록된 상태)를 봤다.
                // 여기서는 앱이 하듯 명령 Manager 하나를 만들어 목록에 올리고, 요청이 그 명령까지 가는 길과 거절하는 경우를 밟는다.
                const CommandRoot = path.join(Root, 'src', 'managers', 'command');

                fs.mkdirSync(path.join(CommandRoot, 'echo_command_manager'));
                fs.copyFileSync(path.join(ProbeRoot, 'command_echo_manager.txt'), path.join(CommandRoot, 'echo_command_manager', 'EchoCommandManager.ts'));
                fs.copyFileSync(path.join(ProbeRoot, 'command_manager_map.txt'), path.join(CommandRoot, 'CommandManagerMap.ts'));
                fs.copyFileSync(path.join(ProbeRoot, 'probe_ts_command.txt'), path.join(Root, 'probe_command.ts'));
                Run(process.execPath, [path.join(EngineRoot, 'node_modules', 'typescript', 'bin', 'tsc'), '-p', '.'], Root);
                assert.deepEqual(JSON.parse(Run(process.execPath, [Tsx, 'probe_command.ts'], Root)), ExpectedCommand);
            }
        });
    });
}

for (const ProjectType of DartTypes)
{
    test(`${ProjectType}: 시작 코드는 분석을 통과하고, TypeScript와 같은 답을 낸다`, { skip: IsDartAvailable ? false : 'Dart가 없다' }, async () =>
    {
        await WithTempDirectory(async (Directory) =>
        {
            const Root = path.join(Directory, 'probe_app');

            RunScaffoldStep(CreateContext(ProjectType, Root));
            // Flutter를 쓰는 시작 파일(main, AppShell 등)은 여기서 보지 않는다. Manager와 파서는 Dart만으로 돈다.
            ListFiles(path.join(Root, 'lib'))
                .filter((File) => File.startsWith('core/services/') === false && File.startsWith('managers/') === false)
                .forEach((File) => fs.rmSync(path.join(Root, 'lib', File)));
            fs.mkdirSync(path.join(Root, 'bin'));
            fs.writeFileSync(
                path.join(Root, 'bin', 'probe.dart'),
                fs.readFileSync(path.join(ProbeRoot, 'probe_dart.txt'), 'utf8').split(ProjectNamePlaceholder).join('probe_app'),
            );

            const HasCommands = ListStarterFiles(ProjectType).some((File) => File.startsWith('lib/managers/command/'));
            const WriteProbeFile = (Source: string, Target: string) =>
            {
                fs.mkdirSync(path.dirname(path.join(Root, Target)), { recursive: true });
                fs.writeFileSync(path.join(Root, Target), fs.readFileSync(path.join(ProbeRoot, Source), 'utf8').split(ProjectNamePlaceholder).join('probe_app'));
            };

            // 명령 계통은 데스크톱 앱에만 있다.
            assert.equal(HasCommands, ProjectType === 'flutter-desktop');

            if (HasCommands)
            {
                // 화면 조작 Manager는 Flutter가 있어야 한다. 그 자리에 앱이 하듯 명령 Manager 하나를 만들어 목록에 올린다.
                // 이벤트의 길(manager_events.dart)이 Flutter에서 가져오는 것은 이름 하나여서, 그것만 적은 대역을 flutter라는 이름의 패키지로 둔다.
                fs.rmSync(path.join(Root, 'lib', 'managers', 'command', 'screen_command_manager'), { recursive: true });
                WriteProbeFile('command_echo_manager_dart.txt', 'lib/managers/command/echo_command_manager/echo_command_manager.dart');
                WriteProbeFile('command_manager_map_dart.txt', 'lib/managers/command/command_manager_map.dart');
                WriteProbeFile('probe_dart_command.txt', 'bin/probe_command.dart');
                WriteProbeFile('flutter_standin_dart.txt', 'flutter_standin/lib/foundation.dart');
                fs.writeFileSync(path.join(Root, 'flutter_standin', 'pubspec.yaml'), 'name: flutter\nenvironment:\n  sdk: ^3.0.0\n');
            }

            fs.writeFileSync(
                path.join(Root, 'pubspec.yaml'),
                `name: probe_app\nenvironment:\n  sdk: ^3.0.0\n${HasCommands ? 'dependencies:\n  flutter:\n    path: flutter_standin\n' : ''}`,
            );

            Run('dart', ['pub', 'get', '--offline'], Root, true);
            Run('dart', ['analyze', '--fatal-infos'], Root, true);

            if (HasCommands)
            {
                // 요청이 명령까지 가는 길과 거절하는 경우를 밟는다. Electron의 시작 코드와 같은 경우에 같은 답을 내야 한다.
                assert.deepEqual(JSON.parse(Run('dart', ['run', 'bin/probe_command.dart'], Root, true)), ExpectedCommand);
            }

            const Output = JSON.parse(Run('dart', ['run', 'bin/probe.dart'], Root, true));

            // Dart에만 있는 경우. asset을 읽는 데 시간이 걸려서 미리 읽어 두므로 읽기 전에 쓰면 알린다.
            // JSON 묶음의 모양도 Dart는 읽을 때 본다 (TypeScript는 컴파일할 때 본다).
            const DartOnly: Record<string, string> = {
                'table.error.beforeLoad': "ERROR Table 'fruits' is used before Load.",
                'json.error.beforeLoad': "ERROR Data 'drops' is used before Load.",
                'json.error.entryNotObject': "ERROR Data 'drops', key 'drop_basic' is not an object.",
            };

            for (const [Name, Message] of Object.entries(DartOnly))
            {
                assert.equal(Output[Name], Message, Name);
                delete Output[Name];
            }

            // 겹쳐 부른 Load는 한 번만 읽고, 실패한 읽기는 다음에 다시 읽는다.
            assert.equal(Output['load.overlap.readCount'], 1);
            assert.deepEqual(Output['load.retry'], ['failed', 2, 2]);
            delete Output['load.overlap.readCount'];
            delete Output['load.retry'];

            assert.deepEqual(Output, Expected);
        });
    });
}
