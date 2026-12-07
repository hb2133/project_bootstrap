// process bridge를 건너온 값을 받는 메서드가, 모양이 틀린 값으로는 일을 시작하지 않는지 확인한다.
// 올바른 값으로 실제로 실행하는 길은 Electron이 있어야 해서 여기서 보지 않는다 (묶은 앱의 화면 시나리오가 본다).
import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { DesktopShellManager } from '@/managers/process_bridge/desktop_shell_manager/DesktopShellManager';
import { GenerationRunManager } from '@/managers/process_bridge/generation_run_manager/GenerationRunManager';
import type { BootstrapRequest } from '@/managers/process_bridge/generation_run_manager/GenerationRunManagerTypes';
import { EngineRoot } from './EngineTestSupport';

const ValidRequest: BootstrapRequest = {
    RunId: 'run-1',
    ProjectType: 'electron-desktop',
    ProjectName: 'probe',
    TargetPath: 'C:/probe',
    InitFramework: false,
    Git: false,
    UseExistingRoot: false,
    WxtUiEntry: null,
    Addons: [],
    DryRun: true,
};

test('GenerationRunManager.Start는 모양이 틀린 요청을 시작하지 않는다', () =>
{
    const WithoutTargetPath: Record<string, unknown> = { ...ValidRequest };

    delete WithoutTargetPath.TargetPath;

    const BadRequests: unknown[] = [
        null,
        undefined,
        'create',
        3,
        [],
        {},
        WithoutTargetPath,
        { ...ValidRequest, RunId: 1 },
        { ...ValidRequest, ProjectName: null },
        { ...ValidRequest, DryRun: 'yes' },
        { ...ValidRequest, WxtUiEntry: 3 },
        { ...ValidRequest, Addons: 'supabase' },
        { ...ValidRequest, Addons: [1] },
    ];

    for (const BadRequest of BadRequests)
    {
        assert.deepEqual(
            GenerationRunManager.GetInstance().Start(BadRequest as BootstrapRequest),
            { IsStarted: false, Problem: { Key: 'BadRequest' } },
            JSON.stringify(BadRequest),
        );
    }
});

test('DesktopShellManager.RevealPath는 있는 폴더가 아니면 운영체제에 넘기지 않는다', async () =>
{
    // 운영체제에 넘기는 호출은 Electron이 없는 여기서는 오류가 난다. 오류 없이 끝나면 넘기지 않은 것이다.
    const BadPaths: unknown[] = [
        undefined,
        null,
        3,
        '',
        path.join(EngineRoot, 'no-such-folder'),
        path.join(EngineRoot, 'package.json'),
    ];

    for (const BadPath of BadPaths)
    {
        await assert.doesNotReject(DesktopShellManager.GetInstance().RevealPath(BadPath as string), String(BadPath));
    }
});
