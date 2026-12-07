// 도구 찾기(1단계)를 임시 폴더의 가짜 명령으로 실제로 해 본다: PATH에서 찾아 실행해 보고, 답이 없으면 그것을, PATH에 없으면 설치돼 있을 만한 폴더를 본다.
// 다른 테스트를 위해 도구를 있는 척 없는 척 만드는 것이 아니다. 찾기 자체를 본다. 가짜 명령이 배치 파일이라 Windows에서만 돈다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { FindExecutable } from '@/core/infra/ProcessRunner';
import { ResolveEnvironmentPath } from '@/core/infra/WindowsUserPath';
import { SayMessage } from '@/core/localization/MessageTable';
import { Strings } from '@/core/localization/Strings';
import type { ToolId } from '@/define/ToolTypes';
import { RequiredTool } from '@/managers/tool_install_manager/tools/RequiredTool';
import type { ToolDirectory, ToolJudgement, ToolNeedOptions } from '@/managers/tool_install_manager/tools/RequiredTool';
import type { SemanticVersion } from '@/managers/tool_install_manager/tools/ToolVersionRules';
import { WithTempDirectory } from './EngineTestSupport';

const IsWindows = process.platform === 'win32';
// 이 테스트에서만 쓰는 이름. 이 PC에 같은 이름의 프로그램이 있을 리 없게 짓는다.
const First = 'project_bootstrap_find_probe_a';
const Second = 'project_bootstrap_find_probe_b';
const BaseVariable = 'PROJECT_BOOTSTRAP_FIND_TEST_BASE';

// 확인 명령 둘을 가진 가짜 도구. 설치하는 곳과 다른 설치가 놓이는 곳은 위의 환경 변수 아래에 있다.
class ProbeTool extends RequiredTool
{
    public readonly Id: ToolId = 'git';
    public readonly Name = 'Probe';
    public readonly ShortName = 'Probe';
    public readonly CheckCommands = [[First, '--version'], [Second, '--version']];
    public readonly MinimumVersion: SemanticVersion | null = [1, 2, 0];
    public readonly InstallDirectory: ToolDirectory = { BaseVariable, Segments: ['own'] };
    public readonly PathDirectory: ToolDirectory = { BaseVariable, Segments: ['own', 'bin'] };
    public readonly InstalledFile = `bin/${First}.cmd`;
    public readonly OtherDirectories: ToolDirectory[] = [{ BaseVariable, Segments: ['other'] }];
    public readonly GuideUrl = 'https://example.invalid/';
    // 답을 기다리는 시간을 줄여, 답하지 않는 명령을 빨리 가린다.
    protected override readonly CheckTimeoutMs: number = 3_000;

    public IsNeeded(Options: ToolNeedOptions): boolean
    {
        return Options.Git;
    }

    public Install(): Promise<void>
    {
        return Promise.reject(new Error('이 테스트에서는 설치하지 않는다'));
    }

    // 찾고 판정한다. 판정의 까닭(값)은 화면의 한국어로 바꿔 돌려준다. 아래 검사는 사람이 읽는 문장으로 견준다.
    public async FindAndJudge(): Promise<{ Issue: string | null; IsOutdated: boolean }>
    {
        await this.Find();

        const Judgement: ToolJudgement = this.Judge({ NodeRequirement: null });

        return { Issue: Judgement.Issue == null ? null : SayMessage(Strings.ToolMessages, Judgement.Issue), IsOutdated: Judgement.IsOutdated };
    }
}

// PATH와 위의 환경 변수를 테스트가 끝나면 처음대로 돌려놓는다.
async function WithCleanEnvironment(Run: () => Promise<void>): Promise<void>
{
    const SavedPath = process.env.PATH;
    const SavedBase = process.env[BaseVariable];

    try
    {
        await Run();
    }
    finally
    {
        process.env.PATH = SavedPath;

        if (SavedBase == null)
        {
            delete process.env[BaseVariable];
        }
        else
        {
            process.env[BaseVariable] = SavedBase;
        }
    }
}

// 폴더에 가짜 명령(배치 파일)을 만든다.
function WriteCommand(Folder: string, Name: string, Body: string): string
{
    const File = path.join(Folder, `${Name}.cmd`);

    fs.mkdirSync(Folder, { recursive: true });
    fs.writeFileSync(File, `@echo off\r\n${Body}\r\n`);

    return File;
}

// 임시 폴더를 환경 변수의 자리로 두고, OnPath 폴더를 PATH 맨 앞에 넣은 상태에서 Work를 실행한다.
async function WithProbe(Work: (Directory: string, OnPath: string) => Promise<void>): Promise<void>
{
    await WithTempDirectory(async (Directory) =>
    {
        await WithCleanEnvironment(async () =>
        {
            const OnPath = path.join(Directory, 'onpath');

            fs.mkdirSync(OnPath, { recursive: true });
            process.env[BaseVariable] = Directory;
            process.env.PATH = [OnPath, process.env.PATH ?? ''].join(path.delimiter);

            await Work(Directory, OnPath);
        });
    });
}

test('확인 명령이 모두 답하면 찾은 것이고, 첫 명령의 답에서 버전을 읽는다', { skip: IsWindows === false }, async () =>
{
    await WithProbe(async (_Directory, OnPath) =>
    {
        WriteCommand(OnPath, First, 'echo v1.2.3');
        WriteCommand(OnPath, Second, 'echo ok');

        const Tool = new ProbeTool();

        assert.deepEqual(await Tool.FindAndJudge(), { Issue: null, IsOutdated: false });
        assert.equal(Tool.IsFound, true);

        // 첫 명령의 버전이 낮으면 낮다고 본다.
        WriteCommand(OnPath, First, 'echo v1.1.9');
        assert.deepEqual(await Tool.FindAndJudge(), { Issue: '현재 1.1.9 / 필요 1.2.0 이상', IsOutdated: true });
    });
});

test('찾았는데 답하지 않는 명령은 없는 것과 가려서 알린다', { skip: IsWindows === false }, async () =>
{
    await WithProbe(async (_Directory, OnPath) =>
    {
        WriteCommand(OnPath, First, 'echo v1.2.3');

        // 첫 명령은 있는데 뒤의 명령이 없다 (node는 있는데 npm이 없는 꼴). 설치가 덜 된 것으로, 첫 명령 옆의 그 이름을 알린다.
        assert.deepEqual(await new ProbeTool().FindAndJudge(), { Issue: `명령이 응답하지 않음 (${path.join(OnPath, Second)})`, IsOutdated: false });

        // 실패로 끝나는 명령. 찾은 경로의 확장자는 PATHEXT에 적힌 대로 나온다 (.CMD).
        WriteCommand(OnPath, Second, 'exit /b 1');

        const Broken = FindExecutable(Second);
        const Tool = new ProbeTool();

        assert.ok(Broken != null);

        assert.deepEqual(await Tool.FindAndJudge(), { Issue: `명령이 응답하지 않음 (${Broken})`, IsOutdated: false });
        assert.equal(Tool.IsFound, false);

        // 끝나지 않는 명령. 기다리는 시간이 지나면 멈추고 답하지 않은 것으로 본다.
        WriteCommand(OnPath, Second, 'ping -n 30 127.0.0.1 >nul');

        const Started = Date.now();

        assert.deepEqual(await Tool.FindAndJudge(), { Issue: `명령이 응답하지 않음 (${Broken})`, IsOutdated: false });
        assert.ok(Date.now() - Started < 15_000, `${Date.now() - Started}ms`);
    });
});

test('PATH에 없으면 설치돼 있을 만한 폴더를 보고, 거기 있는 것은 쓰지 않고 알리기만 한다', { skip: IsWindows === false }, async () =>
{
    await WithProbe(async (Directory) =>
    {
        const Tool = new ProbeTool();

        assert.deepEqual(await Tool.FindAndJudge(), { Issue: '명령을 찾지 못함', IsOutdated: false });

        // 다른 방법으로 설치했을 때 놓이는 곳에 있다.
        const Other = path.join(Directory, 'other');

        WriteCommand(Other, First, 'echo v1.2.3');
        assert.deepEqual(await Tool.FindAndJudge(), { Issue: `설치돼 있지만 PATH에 없음 (${Other})`, IsOutdated: false });

        // 이 프로그램이 설치하는 곳에도 있으면 그쪽을 먼저 알린다.
        const Own = path.join(Directory, 'own', 'bin');

        WriteCommand(Own, First, 'echo v1.2.3');
        assert.deepEqual(await Tool.FindAndJudge(), { Issue: `설치돼 있지만 PATH에 없음 (${Own})`, IsOutdated: false });
        // 찾기는 PATH를 고치지 않는다. 거기 있는 것을 쓰지 않는다.
        assert.equal((process.env.PATH ?? '').split(path.delimiter).includes(Own), false);
    });
});

test('환경 변수 아래의 경로를 만든다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        await WithCleanEnvironment(async () =>
        {
            process.env[BaseVariable] = Directory;
            assert.equal(ResolveEnvironmentPath(BaseVariable, ['a', 'b']), path.join(Directory, 'a', 'b'));

            delete process.env[BaseVariable];
            assert.equal(ResolveEnvironmentPath(BaseVariable, ['a']), null);
        });
    });
});
