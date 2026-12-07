// 생성기 자신의 데이터 Manager. 생성기도 Electron 프로젝트이므로 새 프로젝트와 같은 바탕 클래스를 쓰고, 같은 자리에 데이터를 둔다.
// 바탕 클래스 자체의 동작은 tests/starter_code.test.ts가 본다. 여기서는 생성기의 사본이 시작 코드와 같은지와, 생성기의 데이터 둘을 본다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { AddonDataManager } from '@/managers/data/addon/AddonDataManager';
import { JsonDataError } from '@/managers/data/JsonDataManager';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import { ManagerType } from '@/managers/ManagerTypes';
import { CatalogManager } from '@/managers/process_bridge/catalog_manager/CatalogManager';
import { EngineRoot, ListFiles, WithTempDirectory } from './EngineTestSupport';

const DataRoot = path.join(EngineRoot, 'src', 'assets', 'text_data');
const ReadJson = (Name: string) => JSON.parse(fs.readFileSync(path.join(DataRoot, 'json_data', Name), 'utf8'));

test('생성기의 바탕 클래스와 파서는 시작 코드와 한 글자도 다르지 않다', () =>
{
    const StarterRoot = path.join(EngineRoot, 'templates', 'starter', 'typescript');
    const Files = ListFiles(StarterRoot);

    assert.deepEqual(Files, [
        'core/services/CsvParser.ts',
        'managers/Manager.ts',
        'managers/ManagerTypes.ts',
        'managers/data/DataTable.ts',
        'managers/data/DataTableManager.ts',
        'managers/data/DataTableRecord.ts',
        'managers/data/DataTableRow.ts',
        'managers/data/JsonDataManager.ts',
        'panels/Action.ts',
        'panels/ActionTypes.ts',
    ]);

    // 줄바꿈 방식은 체크아웃 설정에 따라 다를 수 있으므로 맞춰서 비교한다.
    const Read = (File: string) => fs.readFileSync(File, 'utf8').replace(/\r\n/g, '\n');

    Files.forEach((File) => assert.equal(Read(path.join(EngineRoot, 'src', File)), Read(path.join(StarterRoot, File)), File));
});

test('생성기의 process bridge와 명령 계통은 새 Electron 프로젝트의 시작 코드와 한 글자도 다르지 않다', () =>
{
    // 생성기도 Electron 프로젝트다. 화면과 메인 프로세스 사이의 길을 새 프로젝트와 같은 파일로 둔다.
    // 등록 목록(ProcessBridgeManagerMap.ts)은 앱마다 고치는 파일이라 여기서 보지 않는다.
    const Starter = path.join(EngineRoot, 'templates', 'starter');
    const Copies: Array<[string, string]> = [
        ['process_bridge/ProcessBridgeManager.ts', 'managers/process_bridge/ProcessBridgeManager.ts'],
        ['process_bridge/ProcessBridgeCall.ts', 'managers/process_bridge/ProcessBridgeCall.ts'],
        ['process_bridge/ProcessBridgeRemote.ts', 'managers/process_bridge/ProcessBridgeRemote.ts'],
        ['electron/core/infra/ProcessBridgeContract.ts', 'core/infra/ProcessBridgeContract.ts'],
        ['electron/core/infra/ProcessBridgeClient.ts', 'core/infra/ProcessBridgeClient.ts'],
        ['electron/app/desktop/RegisterProcessBridge.ts', 'app/desktop/RegisterProcessBridge.ts'],
        ['electron/preload.ts', 'preload.ts'],
        // 밖에서 명령으로 부르는 길(명령 계통)도 새 프로젝트와 같은 파일이다. 등록 목록(CommandManagerMap.ts)은 앱마다 고치는 파일이라 뺀다.
        ['electron/app/desktop/RegisterCommandChannel.ts', 'app/desktop/RegisterCommandChannel.ts'],
        ['electron/app/desktop/CommandMode.ts', 'app/desktop/CommandMode.ts'],
        ['electron/core/config/CommandProfile.ts', 'core/config/CommandProfile.ts'],
        ['electron/core/infra/CommandChannel.ts', 'core/infra/CommandChannel.ts'],
        ['electron/core/infra/ScreenOperator.ts', 'core/infra/ScreenOperator.ts'],
        ['electron/managers/command/CommandManager.ts', 'managers/command/CommandManager.ts'],
        ['electron/managers/command/CommandManagerTypes.ts', 'managers/command/CommandManagerTypes.ts'],
        ['electron/managers/command/CommandCall.ts', 'managers/command/CommandCall.ts'],
        ['electron/managers/command/CommandArguments.ts', 'managers/command/CommandArguments.ts'],
        ['electron/managers/command/screen_command_manager/ScreenCommandManager.ts', 'managers/command/screen_command_manager/ScreenCommandManager.ts'],
    ];
    const Read = (File: string) => fs.readFileSync(File, 'utf8').replace(/\r\n/g, '\n');

    Copies.forEach(([starterFile, ownFile]) => assert.equal(Read(path.join(EngineRoot, 'src', ownFile)), Read(path.join(Starter, starterFile)), ownFile));
});

test('생성기의 데이터 파일은 규칙 문서가 말하는 자리에 있다', () =>
{
    // 타입과 애드온은 키 하나에 목록과 중첩된 값이 붙는 묶음 데이터다. 표는 없다.
    assert.deepEqual(ListFiles(DataRoot), ['json_data/addons.json', 'json_data/project_types.json', 'table/.gitkeep']);
});

test('데이터 Manager는 Manager 클래스마다 하나다', () =>
{
    assert.equal(ProjectTypeDataManager.GetInstance(), ProjectTypeDataManager.GetInstance());
    assert.equal(AddonDataManager.GetInstance(), AddonDataManager.GetInstance());
    assert.notEqual(ProjectTypeDataManager.GetInstance() as unknown, AddonDataManager.GetInstance() as unknown);
    assert.equal(ProjectTypeDataManager.GetInstance().Type, ManagerType.ReferenceData);
});

test('타입 데이터는 파일의 순서대로 읽고, 빠진 값은 빈 값으로 채운다', () =>
{
    const Raw = ReadJson('project_types.json');
    const Types = ProjectTypeDataManager.GetInstance();

    assert.deepEqual(Types.Keys, Object.keys(Raw));
    assert.deepEqual(Types.Infos.map((Info) => Info.Key), Object.keys(Raw));

    for (const Info of Types.Infos)
    {
        const Source = Raw[Info.Key];

        // 원본도 그대로 들고 있다.
        assert.deepEqual(Types.Get(Info.Key), Source);
        assert.equal(Types.GetInfo(Info.Key), Info);
        assert.deepEqual(Info.ScaffoldDirs, Source.scaffold_dirs ?? []);
        assert.deepEqual(Info.ScaffoldFiles, Source.scaffold_files ?? []);
        assert.deepEqual(Info.NodeRequirementPackages, Source.node_requirement_packages ?? []);
        assert.equal(Info.NodeMinimum, Source.node_minimum ?? null);
        assert.deepEqual(Info.PostCreateNotes, Source.post_create_notes ?? []);
    }

    // 적지 않은 값도 쓰는 쪽에서는 빈 목록으로 보인다.
    assert.equal(Raw['nodejs-front'].post_create_notes, undefined);
    assert.deepEqual(Types.GetInfo('nodejs-front').PostCreateNotes, []);
    assert.equal(Types.Has('nodejs-front'), true);
    assert.equal(Types.Has('constructor'), false);
    assert.equal(Types.FindInfo('no-such-type'), null);
    assert.throws(() => Types.GetInfo('no-such-type'), (Problem: unknown) =>
    {
        assert.ok(Problem instanceof JsonDataError);
        assert.match(Problem.message, /project_types/);
        assert.match(Problem.message, /no-such-type/);

        return true;
    });
});

test('애드온 데이터는 넣을 수 있는 타입과 타입별 구성을 알려 준다', () =>
{
    const Raw = ReadJson('addons.json');
    const Addons = AddonDataManager.GetInstance();

    assert.deepEqual(Addons.Keys, Object.keys(Raw));

    for (const Info of Addons.Infos)
    {
        const Source = Raw[Info.Key];

        assert.equal(Info.Label, Source.label ?? Info.Key);
        assert.equal(Info.Summary, Source.summary ?? null);
        assert.deepEqual(Info.ProjectTypes, Object.keys(Source.profiles ?? {}));
        Info.ProjectTypes.forEach((ProjectType: string) => assert.deepEqual(Info.FindProfile(ProjectType), Source.profiles[ProjectType]));
    }

    assert.equal(Addons.GetInfo('cloudflare-workers').FindProfile('flutter-desktop'), null);
    assert.equal(Addons.FindInfo('no-such-addon'), null);
});

test('템플릿이 없는 폴더는 엔진을 찾지 못한 것으로 알린다', async () =>
{
    const Catalog = CatalogManager.GetInstance();

    assert.equal(Catalog.IsEngineFound(EngineRoot), true);
    assert.equal(Catalog.BuildCatalog(EngineRoot, 'C:/unused').IsEngineFound, true);

    await WithTempDirectory(async (Directory) =>
    {
        const Empty = Catalog.BuildCatalog(Directory, 'C:/unused');

        // 타입과 애드온의 데이터는 코드와 함께 묶여 있어서 읽을 수 있다. 그래도 템플릿이 없으면 만들 수 없으므로 목록을 비워 알린다.
        assert.equal(Catalog.IsEngineFound(Directory), false);
        assert.equal(Empty.IsEngineFound, false);
        assert.deepEqual(Empty.ProjectTypes, []);
        assert.deepEqual(Empty.Addons, []);
    });
});
