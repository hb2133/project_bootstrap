// 엔진 폴더를 환경 변수로 바꿔 실행하면, 그 폴더의 템플릿과 함께 그 폴더의 데이터 파일도 쓴다.
// 묶인 데이터로는 만들 수 없는 상황(만든 뒤 검증 실패, Node.js 요구 미달)을 화면과 명령에서 다시 만들어 볼 때 쓰는 길이다.
// 그 상황을 만드는 점검 스크립트 둘(WorkDocs의 tools)이 지금의 데이터 자리와 맞는지도 여기서 본다.
// 데이터 Manager는 처음 쓸 때 한 번만 읽으므로, 이 파일은 맨 위에서 환경 변수를 정하고 시작한다.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { EngineProfile } from '@/core/config/RuntimeProfile';
import { ReadEngineDataOverride, ReadEngineRootOverride } from '@/core/infra/EngineOverride';
import { ProcessRunner } from '@/core/infra/ProcessRunner';
import { AddonDataManager } from '@/managers/data/addon/AddonDataManager';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import type { ProjectTypeConfig } from '@/managers/data/project_type/ProjectTypeDataTypes';
import { GenerationManager } from '@/managers/generation_manager/GenerationManager';
import { CatalogManager } from '@/managers/process_bridge/catalog_manager/CatalogManager';
import { CreateRequest, EngineRoot } from './EngineTestSupport';

const ToolsRoot = path.join(EngineRoot, 'AgentWorks', 'WorkDocs', 'cooperation', 'PROJECT_Generation_Check', 'tools');
const HasTools = fs.existsSync(path.join(ToolsRoot, 'make_failing_engine.mjs')) && fs.existsSync(path.join(ToolsRoot, 'make_node_engine.mjs'));
const WorkRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pb-engine-override-'));
const FailingEngine = path.join(WorkRoot, 'failing');
const Wxt = 'wxt-browser-extension';
const LintProbePath = 'src/core/services/LintProbe.ts';
const BundledData = (Name: string) =>
    JSON.parse(fs.readFileSync(path.join(EngineRoot, EngineProfile.DataPath, `${Name}.json`), 'utf8')) as Record<string, ProjectTypeConfig>;

function RunTool(Script: string, Args: string[]): void
{
    const Result = spawnSync(process.execPath, [path.join(ToolsRoot, Script), ...Args], { encoding: 'utf8' });

    assert.equal(Result.status, 0, Result.stderr);
}

function WithEngineRoot<T>(EngineRoot: string | null, Work: () => T): T
{
    const Saved = process.env[EngineProfile.EngineRootVariable];

    if (EngineRoot == null)
    {
        delete process.env[EngineProfile.EngineRootVariable];
    }
    else
    {
        process.env[EngineProfile.EngineRootVariable] = EngineRoot;
    }

    try
    {
        return Work();
    }
    finally
    {
        if (Saved == null)
        {
            delete process.env[EngineProfile.EngineRootVariable];
        }
        else
        {
            process.env[EngineProfile.EngineRootVariable] = Saved;
        }
    }
}

if (HasTools)
{
    RunTool('make_failing_engine.mjs', [FailingEngine]);
    // 애드온 데이터는 사본에서 뺀다. 파일이 없는 데이터는 묶인 것을 쓰는지 보려는 것이다.
    fs.rmSync(path.join(FailingEngine, EngineProfile.DataPath, 'addons.json'));
    process.env[EngineProfile.EngineRootVariable] = FailingEngine;
}

test.after(() =>
{
    fs.rmSync(WorkRoot, { recursive: true, force: true });
});

test('엔진 폴더를 바꾸지 않으면 묶인 데이터를 쓴다', () =>
{
    WithEngineRoot(null, () =>
    {
        assert.equal(ReadEngineRootOverride(), null);
        assert.equal(ReadEngineDataOverride('project_types'), null);
    });
    WithEngineRoot('   ', () => assert.equal(ReadEngineRootOverride(), null));
});

test('바꾼 엔진 폴더에 데이터 파일이 없으면 묶인 데이터를 쓴다', () =>
{
    const Empty = path.join(WorkRoot, 'empty');

    fs.mkdirSync(Empty, { recursive: true });
    WithEngineRoot(Empty, () =>
    {
        assert.equal(ReadEngineRootOverride(), path.resolve(Empty));
        assert.equal(ReadEngineDataOverride('project_types'), null);
    });
});

test('바꾼 엔진 폴더의 데이터 파일이 JSON이 아니면 어느 파일인지 알리며 멈춘다', () =>
{
    const Broken = path.join(WorkRoot, 'broken');
    const FilePath = path.join(Broken, EngineProfile.DataPath, 'project_types.json');

    fs.mkdirSync(path.dirname(FilePath), { recursive: true });
    fs.writeFileSync(FilePath, '{ "wxt-browser-extension": ');
    WithEngineRoot(Broken, () =>
    {
        assert.throws(() => ReadEngineDataOverride('project_types'), (Problem: Error) =>
            Problem.message.startsWith('Engine data file is not valid JSON:') && Problem.message.includes('project_types.json'));
    });
});

test('검증이 실패하는 엔진 사본: 타입 데이터는 사본의 것을, 애드온 데이터는 묶인 것을 쓴다', { skip: HasTools === false }, () =>
{
    const Paths = (Config: ProjectTypeConfig) => (Config.scaffold_files ?? []).map((Spec) => Spec.path);
    const Bundled = BundledData('project_types');
    const Info = ProjectTypeDataManager.GetInstance().GetInfo(Wxt);

    assert.equal(Paths(Bundled[Wxt]).includes(LintProbePath), false);
    assert.deepEqual(Info.ScaffoldFiles.map((Spec) => Spec.path), [...Paths(Bundled[Wxt]), LintProbePath]);
    // 고치지 않은 타입은 묶인 것과 같다.
    assert.deepEqual(ProjectTypeDataManager.GetInstance().Get('nodejs-front'), Bundled['nodejs-front']);
    assert.deepEqual(AddonDataManager.GetInstance().Keys, Object.keys(BundledData('addons')));
});

test('검증이 실패하는 엔진 사본으로 만들면 린트에 걸리는 파일이 프로젝트에 들어간다', { skip: HasTools === false }, async () =>
{
    const Target = path.join(WorkRoot, 'projects');
    const Result = await GenerationManager.GetInstance().Run({
        EngineRoot: FailingEngine,
        Request: CreateRequest({ ProjectType: Wxt, TargetPath: Target }),
        Reporter: { Message: () => undefined, Say: () => '', StepStarted: () => undefined, StepFinished: () => undefined },
        Runner: new ProcessRunner(),
    });
    const ProbeFile = path.join(Target, 'probe', LintProbePath);

    assert.equal(Result.ExitCode, 0);
    assert.match(fs.readFileSync(ProbeFile, 'utf8'), /const Unused = 1;/);
    // 시작 코드는 사본의 템플릿에서 왔다.
    assert.ok(fs.existsSync(path.join(Target, 'probe', 'src', 'managers', 'Manager.ts')));
});

test('Node.js 요구를 올린 엔진 사본: 바닥 값과 물어볼 패키지가 사본의 데이터에서 온다', { skip: HasTools === false }, () =>
{
    const Bundled = BundledData('project_types')[Wxt];
    const Floor = path.join(WorkRoot, 'floor');
    const Raised = path.join(WorkRoot, 'raised');

    RunTool('make_node_engine.mjs', [Floor, 'floor']);
    RunTool('make_node_engine.mjs', [Raised, 'raised']);

    const FloorData = WithEngineRoot(Floor, () => ReadEngineDataOverride<ProjectTypeConfig>('project_types'));
    const RaisedData = WithEngineRoot(Raised, () => ReadEngineDataOverride<ProjectTypeConfig>('project_types'));

    assert.equal(FloorData?.[Wxt].node_minimum, '99.0.0');
    assert.deepEqual(FloorData?.[Wxt].node_requirement_packages, Bundled.node_requirement_packages);
    assert.equal(RaisedData?.[Wxt].node_minimum, Bundled.node_minimum);
    assert.deepEqual(RaisedData?.[Wxt].node_requirement_packages, [...(Bundled.node_requirement_packages ?? []), 'strapi@3.6.11']);
    // 사본에는 템플릿도 있어야 엔진을 찾은 것으로 본다.
    assert.equal(CatalogManager.GetInstance().IsEngineFound(Floor), true);
    assert.equal(CatalogManager.GetInstance().IsEngineFound(Raised), true);
});

test('방식을 잘못 주면 Node.js 엔진 사본을 만들지 않는다', { skip: HasTools === false }, () =>
{
    const Target = path.join(WorkRoot, 'wrong-mode');
    const Result = spawnSync(process.execPath, [path.join(ToolsRoot, 'make_node_engine.mjs'), Target, 'old'], { encoding: 'utf8' });

    assert.equal(Result.status, 2);
    assert.equal(fs.existsSync(Target), false);
});
