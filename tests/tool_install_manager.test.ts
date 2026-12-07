// ToolInstallManager가 도구의 단계를 언제 부르는지 확인한다: 찾기, 판단, 설치와 다시 점검, 안내.
// 도구는 가짜를 끼운다 (FakeTool). 이 PC에 무엇이 깔려 있든, 어느 운영체제든 결과가 같다.
// 도구 하나가 어떻게 찾고 설치하는지는 여기서 보지 않는다 (tests/tool_requirements.test.ts).
import assert from 'node:assert/strict';
import test from 'node:test';
import { TryAcquireLock } from '@/core/infra/CrossProcessLock';
import { RunCancelledError } from '@/core/infra/ProcessErrors';
import type { CommandRunner } from '@/core/infra/ProcessRunner';
import type { ToolMessage } from '@/define/MessageTypes';
import type { ToolId } from '@/define/ToolTypes';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import { ToolInstallManager } from '@/managers/tool_install_manager/ToolInstallManager';
import type { ToolInstallOutcome, ToolTarget } from '@/managers/tool_install_manager/ToolInstallManagerTypes';
import { ToolInstallError } from '@/managers/tool_install_manager/tools/RequiredTool';
import { FakeTool, TestToolLockName, UseFakeTools } from './EngineTestSupport';

interface OutcomeSummary
{
    Id: ToolId;
    Issue: ToolMessage | null;
    InstallBlockReason: ToolMessage | null;
    InstallError: ToolMessage | null;
    Guide: ToolMessage | null;
}

const Tools = ToolInstallManager.GetInstance();
// 타입의 데이터에 있는 타입 전부. 타입을 늘리면 아래 검사들이 그 타입도 본다.
const AllProjectTypes = ProjectTypeDataManager.GetInstance().Keys;
const NotFound: ToolMessage = { Key: 'NotFound' };
// 다른 곳에 설치돼 있지만 PATH에 없어서 자동으로 설치하지 않는 경우의 까닭.
const ForeignUnlisted: ToolMessage = { Key: 'ForeignUnlisted', Folder: 'C:\\Other\\Git\\cmd' };
// 프레임워크 초기화와 Git 저장소를 모두 켠 웹 앱. Node.js, Git이 이 순서로 필요하다.
const WebApp: ToolTarget = { ProjectType: 'nodejs-front', InitFramework: true, Git: true, Addons: [] };
// 가짜 도구는 명령을 실행하지 않는다. 이 실행기가 불리면 가짜가 아닌 도구가 설치를 시작한 것이다.
const UnusedRunner: CommandRunner = {
    Run: () => Promise.reject(new Error('가짜 도구만 쓰는 테스트에서 명령을 실행하려 했다')),
    ThrowIfCancelled: () => undefined,
};

// 세 도구를 모두 가짜로 바꿔 끼우고 Work를 실행한다. MissingIds에 적은 것만 없는 것으로 둔다. 끝나면 되돌린다.
async function WithFakeTools(MissingIds: ToolId[], Work: (Fakes: Record<ToolId, FakeTool>) => Promise<void> | void): Promise<void>
{
    const Fakes = await UseFakeTools(MissingIds);

    try
    {
        await Work(Fakes.Tools);
    }
    finally
    {
        Fakes.Restore();
    }
}

// 설치를 시키고, 도구마다의 결과와 "설치를 시작한다"고 알린 것(도구 몇/전체)을 돌려준다.
async function Install(Target: ToolTarget): Promise<{ Outcomes: ToolInstallOutcome[]; Started: string[] }>
{
    const Started: string[] = [];
    const Outcomes = await Tools.InstallTools(
        Target,
        UnusedRunner,
        {
            OnToolStarted: (Tool, _Judgement, Index, Total) => Started.push(`${Tool.Id} ${Index}/${Total}`),
            OnMessage: () => undefined,
            OnProgress: () => undefined,
        },
    );

    return { Outcomes, Started };
}

// 결과에서 도구 객체를 빼고 값만 남긴다. 여러 도구의 결과를 한 번에 견주려는 것이다.
function Summarize(Outcome: ToolInstallOutcome): OutcomeSummary
{
    return {
        Id: Outcome.Tool.Id,
        Issue: Outcome.Judgement.Issue,
        InstallBlockReason: Outcome.InstallBlockReason,
        InstallError: Outcome.InstallError,
        Guide: Outcome.Guide,
    };
}

// 준비된 도구의 결과. 문제도, 실패도, 안내도 없다.
function Ready(Id: ToolId): OutcomeSummary
{
    return { Id, Issue: null, InstallBlockReason: null, InstallError: null, Guide: null };
}

test('타입의 데이터에 있는 모든 타입에 도구 표가 있다', () =>
{
    // 타입을 늘리면서 표를 빠뜨리면 그 타입의 도구 확인이 예외로 끝난다 (FindToolTable). 판단만 하므로 이 PC를 들여다보지 않는다.
    for (const ProjectType of AllProjectTypes)
    {
        assert.doesNotThrow(() => Tools.JudgeTools({ ProjectType, InitFramework: true, Git: true, Addons: [] }), ProjectType);
        assert.ok(Tools.JudgeTools({ ProjectType, InitFramework: true, Git: true, Addons: [] }).length > 0, ProjectType);
    }
});

test('찾기는 도구를 모두 찾고, 판단은 찾지 않는다', async () =>
{
    await WithFakeTools([], async (Fakes) =>
    {
        await Tools.CheckTools();
        Object.values(Fakes).forEach((Tool) => assert.deepEqual(Tool.Calls, ['Find'], Tool.Id));

        // 판단은 적어 둔 것만 본다. 어느 타입을 어떤 설정으로 물어도 도구를 다시 찾지 않는다.
        for (const ProjectType of AllProjectTypes)
        {
            for (const [InitFramework, Git] of [[true, true], [true, false], [false, true], [false, false]])
            {
                const Results = Tools.JudgeTools({ ProjectType, InitFramework, Git, Addons: [] });

                // 프레임워크 초기화와 Git을 모두 끄면 필요한 도구가 없다.
                assert.equal(Results.length > 0, InitFramework || Git, `${ProjectType} ${InitFramework} ${Git}`);
                Results.forEach((Result) => assert.equal(Result.Judgement.Issue, null, `${ProjectType} ${Result.Tool.Id}`));
            }
        }

        Object.values(Fakes).forEach((Tool) => assert.deepEqual(Tool.Calls, ['Find'], Tool.Id));
    });
});

test('설치는 준비된 도구를 건드리지 않는다', async () =>
{
    await WithFakeTools([], async (Fakes) =>
    {
        const { Outcomes, Started } = await Install(WebApp);

        assert.deepEqual(Outcomes.map(Summarize), [Ready('node'), Ready('git')]);
        assert.deepEqual(Started, []);
        Object.values(Fakes).forEach((Tool) => assert.deepEqual(Tool.Calls, [], Tool.Id));
    });
});

test('없는 도구는 설치한 뒤에 다시 점검한다', async () =>
{
    await WithFakeTools(['git'], async (Fakes) =>
    {
        const { Outcomes, Started } = await Install(WebApp);

        assert.deepEqual(Fakes.git.Calls, ['Install', 'Verify']);
        assert.deepEqual(Started, ['git 1/1']);
        // 다시 점검해서 준비됐으므로 안내가 없다.
        assert.deepEqual(Outcomes.map(Summarize), [Ready('node'), Ready('git')]);
        // 준비되어 있던 도구는 건드리지 않는다.
        assert.deepEqual(Fakes.node.Calls, []);
    });
});

test('자동으로 설치할 수 없는 도구는 설치하지 않고 안내만 한다', async () =>
{
    await WithFakeTools(['git'], async (Fakes) =>
    {
        const Reason = ForeignUnlisted;

        Fakes.git.InstallBlockReason = Reason;
        // 준비된 도구에는 설치할 수 있는지를 묻지 않는다. Node.js도 설치할 수 없는 PC이지만 Node.js의 결과에는 그 이유가 붙지 않는다.
        Fakes.node.InstallBlockReason = Reason;

        const { Outcomes, Started } = await Install(WebApp);

        assert.deepEqual(Fakes.git.Calls, []);
        assert.deepEqual(Started, []);
        assert.deepEqual(Outcomes.map(Summarize), [
            Ready('node'),
            { Id: 'git', Issue: NotFound, InstallBlockReason: Reason, InstallError: null, Guide: { Key: 'GuideBlocked', Tool: 'Git', Reason } },
        ]);
    });
});

test('설치가 실패로 끝나도 도구가 생겼으면 준비된 것으로 본다', async () =>
{
    // 성공인지는 설치가 성공이라고 했는지가 아니라, 설치한 뒤에 다시 점검한 결과로 정한다.
    await WithFakeTools(['git'], async (Fakes) =>
    {
        Fakes.git.InstallProblem = new Error('마무리 스크립트가 종료 코드 1로 끝났습니다.');

        const { Outcomes } = await Install(WebApp);

        assert.deepEqual(Fakes.git.Calls, ['Install', 'Verify']);
        // 실패한 까닭은 남기고, 안내는 하지 않는다. 도구가 구분하지 못한 실패(ToolInstallError가 아닌 예외)는 그 말을 담는다.
        assert.deepEqual(Outcomes.map(Summarize), [
            Ready('node'),
            { Id: 'git', Issue: null, InstallBlockReason: null, InstallError: { Key: 'Unexpected', Detail: '마무리 스크립트가 종료 코드 1로 끝났습니다.' }, Guide: null },
        ]);
    });
});

test('설치하지 못한 도구는 까닭을 알리고, 남은 도구는 그대로 설치한다', async () =>
{
    await WithFakeTools(['node', 'git'], async (Fakes) =>
    {
        const Failure: ToolMessage = { Key: 'StepFailed', Step: 'Archive', Detail: 'HTTP 404' };

        Fakes.node.InstallProblem = new ToolInstallError(Failure);
        Fakes.node.IsPresentAfterInstall = false;

        const { Outcomes, Started } = await Install(WebApp);

        assert.deepEqual(Outcomes.map(Summarize), [
            {
                Id: 'node',
                Issue: NotFound,
                InstallBlockReason: null,
                InstallError: Failure,
                Guide: { Key: 'GuideFailed', Tool: 'Node.js', Reason: Failure },
            },
            Ready('git'),
        ]);
        // Node.js가 실패한 뒤에도 Git을 설치한다.
        assert.deepEqual(Fakes.node.Calls, ['Install', 'Verify']);
        assert.deepEqual(Fakes.git.Calls, ['Install', 'Verify']);
        assert.deepEqual(Started, ['node 1/2', 'git 2/2']);
    });
});

test('설치는 끝났는데 도구가 없으면 다시 열어 보라고 알린다', async () =>
{
    await WithFakeTools(['git'], async (Fakes) =>
    {
        Fakes.git.IsPresentAfterInstall = false;

        const { Outcomes } = await Install(WebApp);

        assert.deepEqual(Fakes.git.Calls, ['Install', 'Verify']);
        assert.deepEqual(Outcomes.map(Summarize), [
            Ready('node'),
            { Id: 'git', Issue: NotFound, InstallBlockReason: null, InstallError: null, Guide: { Key: 'GuideStillMissing', Tool: 'Git' } },
        ]);
    });
});

test('사용자가 취소하면 멈추고, 남은 도구는 설치하지 않는다', async () =>
{
    await WithFakeTools(['node', 'git'], async (Fakes) =>
    {
        Fakes.node.InstallProblem = new RunCancelledError();
        Fakes.node.IsPresentAfterInstall = false;

        await assert.rejects(Install(WebApp), RunCancelledError);

        // 취소한 도구는 다시 점검하지 않고, 다음 도구로 넘어가지 않는다.
        assert.deepEqual(Fakes.node.Calls, ['Install']);
        assert.deepEqual(Fakes.git.Calls, []);
    });
});

test('설치를 시작한다고 알릴 때는 실제로 설치하는 도구만 센다', async () =>
{
    // Flutter 데스크톱에 프레임워크 초기화를 켠 설정. Git, Flutter SDK가 이 순서로 필요하다.
    // Flutter SDK가 Git을 쓰므로 Git이 먼저다. 표의 순서가 설치하는 순서다.
    await WithFakeTools(['git', 'flutter'], async (Fakes) =>
    {
        // 둘 다 없지만 Git은 자동으로 설치할 수 없다. 설치하는 것은 Flutter SDK 하나다.
        Fakes.git.InstallBlockReason = ForeignUnlisted;

        const { Outcomes, Started } = await Install({ ProjectType: 'flutter-desktop', InitFramework: true, Git: false, Addons: [] });

        assert.deepEqual(Outcomes.map((Outcome) => Outcome.Tool.Id), ['git', 'flutter']);
        assert.deepEqual(Started, ['flutter 1/1']);
    });
});

test('타입마다의 표가 같은 도구 객체를 가리킨다', async () =>
{
    const EverythingOn = (ProjectType: string): ToolTarget => ({ ProjectType, InitFramework: true, Git: true, Addons: [] });
    const FindGit = (Target: ToolTarget) => Tools.JudgeTools(Target).find((Result) => Result.Tool.Id === 'git');

    // 어느 타입으로 물어도 원본에 있는 그 객체가 나온다. 판단만 하므로 이 PC를 들여다보지 않는다.
    for (const ProjectType of AllProjectTypes)
    {
        Tools.JudgeTools(EverythingOn(ProjectType)).forEach((Result) =>
            assert.equal(Result.Tool, Tools.FindTool(Result.Tool.Id), `${ProjectType} ${Result.Tool.Id}`));
    }

    // 그래서 한 타입으로 설치한 것을 다른 타입이 다시 찾지 않고도 안다.
    await WithFakeTools(['git'], async (Fakes) =>
    {
        // Flutter 데스크톱은 Git 저장소를 만들지 않아도 Flutter SDK가 쓰는 Git이 필요하다.
        const FlutterOnly: ToolTarget = { ProjectType: 'flutter-desktop', InitFramework: true, Git: false, Addons: [] };

        assert.deepEqual(FindGit(FlutterOnly)?.Judgement.Issue, NotFound);

        // 웹 앱의 설정으로 Git을 설치한다.
        await Install(WebApp);

        assert.equal(FindGit(FlutterOnly)?.Tool, Fakes.git);
        assert.equal(FindGit(FlutterOnly)?.Judgement.Issue, null);
        assert.deepEqual(Fakes.git.Calls, ['Install', 'Verify']);
    });
});

test('상태 보기는 도구마다 지금 모습을 원본의 순서대로 보여 주고, 이 PC를 다시 찾지 않는다', async () =>
{
    await WithFakeTools(['flutter'], async (Fakes) =>
    {
        Fakes.git.IsInstalledHere = true;

        const Items = Tools.InspectTools();

        assert.deepEqual(Items.map((Item) => [Item.Tool.Id, Item.Inspection.Presence, Item.Inspection.IsInstalledHere]), [
            ['node', 'ready', false],
            ['flutter', 'missing', false],
            ['git', 'ready', true],
        ]);
        Object.values(Fakes).forEach((Tool) => assert.deepEqual(Tool.Calls, [], Tool.Id));
    });
});

test('지우기는 그 도구 하나만 지우고 다시 찾는다', async () =>
{
    await WithFakeTools([], async (Fakes) =>
    {
        Fakes.git.IsInstalledHere = true;

        await Tools.ResetTool('git', () => undefined);

        assert.deepEqual(Fakes.git.Calls, ['Uninstall', 'Find']);
        assert.equal(Fakes.git.Inspect().Presence, 'missing');
        // 다른 도구는 건드리지 않는다.
        assert.deepEqual(Fakes.node.Calls, []);
        assert.deepEqual(Fakes.flutter.Calls, []);

        // 이 앱이 설치해 둔 것이 없으면 실패를 그대로 알리고, 다시 찾지 않는다.
        await assert.rejects(Tools.ResetTool('node', () => undefined), (Problem: unknown) => Problem instanceof ToolInstallError && Problem.Reason.Key === 'NothingInstalledHere');
        assert.deepEqual(Fakes.node.Calls, ['Uninstall']);
    });
});

test('다른 곳이 설치하거나 지우는 중이면 설치도 지우기도 시작하지 않는다', async () =>
{
    // 다른 창이나 명령(다른 프로세스)이 잡은 것과 같다. 잠금은 프로세스 사이에서 하나다.
    await WithFakeTools(['node'], async (Fakes) =>
    {
        Fakes.git.IsInstalledHere = true;

        const Held = await TryAcquireLock(TestToolLockName);

        assert.ok(Held != null);

        try
        {
            const IsBusy = (Problem: unknown) => Problem instanceof ToolInstallError && Problem.Reason.Key === 'ToolsBusy';

            await assert.rejects(Tools.ResetTool('git', () => undefined), IsBusy);
            await assert.rejects(Install({ ProjectType: 'electron-desktop', InitFramework: true, Git: true, Addons: [] }), IsBusy);
            assert.deepEqual(Fakes.git.Calls, []);
            assert.deepEqual(Fakes.node.Calls, []);
        }
        finally
        {
            await Held.Release();
        }

        // 놓은 뒤에는 된다.
        await Tools.ResetTool('git', () => undefined);
        assert.deepEqual(Fakes.git.Calls, ['Uninstall', 'Find']);
    });
});

test('찾기 전에 도구마다 맞추기를 하고, 다른 곳이 설치하거나 지우는 중이면 맞추기를 건너뛴다', async () =>
{
    Tools.UseReconcile(true);

    try
    {
        await WithFakeTools([], async (Fakes) =>
        {
            await Tools.CheckTools();

            Object.values(Fakes).forEach((Tool) => assert.deepEqual(Tool.Calls, ['Reconcile', 'Find'], Tool.Id));
            Object.values(Fakes).forEach((Tool) => Tool.Calls.length = 0);

            // 다른 곳이 잠금을 잡고 있다. 그 임시 폴더는 지금 쓰이는 중이므로 맞추지 않고 찾기만 한다.
            const Held = await TryAcquireLock(TestToolLockName);

            assert.ok(Held != null);

            try
            {
                await Tools.CheckTools();
            }
            finally
            {
                await Held.Release();
            }

            Object.values(Fakes).forEach((Tool) => assert.deepEqual(Tool.Calls, ['Find'], Tool.Id));
        });
    }
    finally
    {
        Tools.UseReconcile(false);
    }
});

test('이 프로세스의 맞추기가 도는 중이면, 지우기는 다른 곳의 작업으로 보지 않고 그것을 기다린다', async () =>
{
    // 다시 확인을 누르고 바로 설치나 지우기를 누른 경우다. 맞추기가 잠금을 잡고 있어도 "다른 창이나 명령"이 아니다.
    Tools.UseReconcile(true);

    try
    {
        await WithFakeTools([], async (Fakes) =>
        {
            Fakes.git.IsInstalledHere = true;
            Fakes.node.Reconcile = () => new Promise<void>((Resolve) => setTimeout(Resolve, 300));

            const Checking = Tools.CheckTools();
            let SeenWorking = false;

            await new Promise((Resolve) => setTimeout(Resolve, 50));

            const OriginalUninstall = Fakes.git.Uninstall.bind(Fakes.git);

            Fakes.git.Uninstall = () =>
            {
                // 지우는 동안에는 이 프로세스가 일하는 중이다. 화면이 꺼질 때 이것을 보고 기다린다.
                SeenWorking = Tools.IsWorking;

                return OriginalUninstall();
            };

            await Tools.ResetTool('git', () => undefined);
            await Checking;

            assert.equal(SeenWorking, true);
            assert.equal(Tools.IsWorking, false);
            assert.deepEqual(Fakes.git.Calls.filter((Call) => Call === 'Uninstall'), ['Uninstall']);
        });
    }
    finally
    {
        Tools.UseReconcile(false);
    }
});

test('바꿔 끼운 도구는 모든 타입의 표에서 바뀌고, 되돌리면 전의 객체가 돌아온다', async () =>
{
    const EverythingOn = (ProjectType: string): ToolTarget => ({ ProjectType, InitFramework: true, Git: true, Addons: [] });
    const ListIds = (ProjectType: string) => Tools.JudgeTools(EverythingOn(ProjectType)).map((Result) => Result.Tool.Id);
    const FindGit = (ProjectType: string) => Tools.JudgeTools(EverythingOn(ProjectType)).find((Result) => Result.Tool.Id === 'git')?.Tool;
    const Previous = Tools.FindTool('git');
    const OrderBefore = AllProjectTypes.map(ListIds);
    const Fake = new FakeTool('git', false);

    assert.ok(Previous != null);

    const Restore = await Tools.ReplaceTool(Fake);

    // 새로 들어온 도구를 한 번 찾아서, 그 도구에도 적어 둔 것이 있게 한다.
    assert.deepEqual(Fake.Calls, ['Find']);
    assert.equal(Tools.FindTool('git'), Fake);
    AllProjectTypes.forEach((ProjectType) => assert.equal(FindGit(ProjectType), Fake, ProjectType));
    // 표 안의 순서는 그대로다.
    assert.deepEqual(AllProjectTypes.map(ListIds), OrderBefore);

    Restore();

    assert.equal(Tools.FindTool('git'), Previous);
    AllProjectTypes.forEach((ProjectType) => assert.equal(FindGit(ProjectType), Previous, ProjectType));
    assert.deepEqual(AllProjectTypes.map(ListIds), OrderBefore);
});
