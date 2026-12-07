// 어떤 설정에 어떤 도구가 필요한지, 도구마다 무엇으로 확인하는지, 언제 자동으로 설치하지 않는지, 준비되지 않았을 때 무엇이라고 알리는지 확인한다.
// 설치를 실제로 해 보는 것은 tests/tool_install_flow.test.ts에, 찾기를 실제로 해 보는 것은 tests/tool_find.test.ts에 있다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ResolveEnvironmentPath } from '@/core/infra/WindowsUserPath';
import { SayMessage } from '@/core/localization/MessageTable';
import { Strings } from '@/core/localization/Strings';
import type { ToolMessage } from '@/define/MessageTypes';
import type { ToolId } from '@/define/ToolTypes';
import { TaskStrings } from '@/managers/bootstrap_task_manager/BootstrapTaskStrings';
import { ToolInstallManager } from '@/managers/tool_install_manager/ToolInstallManager';
import { Git } from '@/managers/tool_install_manager/tools/Git';
import { NodeJs } from '@/managers/tool_install_manager/tools/NodeJs';
import type { ToolJudgement } from '@/managers/tool_install_manager/tools/RequiredTool';
import { CreateRequest, EngineRoot, RunGeneration, UseMissingTool, WithTempDirectory } from './EngineTestSupport';

const IsWindows = process.platform === 'win32';
const AllToolIds: ToolId[] = ['node', 'git', 'flutter'];
const NotFound: ToolJudgement = { Issue: { Key: 'NotFound' }, IsOutdated: false };
const Outdated: ToolJudgement = { Issue: { Key: 'VersionTooOld', Current: '18.0.0', Required: '20.9.0', Packages: [] }, IsOutdated: true };

// 같은 알림을 화면(한국어)과 명령(영어)이 적는 글.
function InKorean(Message: ToolMessage | null): string
{
    return Message == null ? '' : SayMessage(Strings.ToolMessages, Message);
}

function InEnglish(Message: ToolMessage | null): string
{
    return Message == null ? '' : SayMessage(TaskStrings.ToolMessages, Message);
}

// 이 설정에 필요한 도구의 Id를 순서대로 돌려준다. 판단만 하므로 이 PC를 들여다보지 않는다.
function ListNeededToolIds(ProjectType: string, InitFramework: boolean, InitGit: boolean): ToolId[]
{
    return ToolInstallManager.GetInstance()
        .JudgeTools({ ProjectType, InitFramework, Git: InitGit, Addons: [] })
        .map((Result) => Result.Tool.Id);
}

// 찾기에서 알아낸 것을 테스트가 정해 두는 Git. 이 PC를 들여다보지 않는다. 설치할 수 있는지는 진짜 Git의 규칙으로 답한다.
class StatedGit extends Git
{
    public Put(State: { Found?: string[]; Unanswered?: string; Unlisted?: string }): this
    {
        this.Found = State.Found ?? null;
        this.Unanswered = State.Unanswered ?? null;
        this.Unlisted = State.Unlisted ?? null;

        return this;
    }
}

test('Node 타입은 프레임워크 초기화를 켤 때만 Node.js가 필요하다', () =>
{
    for (const ProjectType of ['nodejs-front', 'wxt-browser-extension', 'electron-desktop'])
    {
        assert.deepEqual(ListNeededToolIds(ProjectType, true, true), ['node', 'git']);
        assert.deepEqual(ListNeededToolIds(ProjectType, true, false), ['node']);
        assert.deepEqual(ListNeededToolIds(ProjectType, false, true), ['git']);
        assert.deepEqual(ListNeededToolIds(ProjectType, false, false), []);
    }
});

test('Flutter 타입은 프레임워크 초기화를 켜면 Git도 필요하고, Git을 먼저 설치한다', () =>
{
    for (const ProjectType of ['flutter-desktop', 'flutter-mobile'])
    {
        // flutter create가 git을 쓰므로 Git 저장소를 만들지 않아도 Git이 필요하다.
        // 표의 순서가 설치하는 순서다. Flutter SDK를 처음 실행할 때 Git이 있어야 하므로 Git이 앞이다.
        assert.deepEqual(ListNeededToolIds(ProjectType, true, false), ['git', 'flutter']);
        assert.deepEqual(ListNeededToolIds(ProjectType, true, true), ['git', 'flutter']);
        assert.deepEqual(ListNeededToolIds(ProjectType, false, true), ['git']);
        assert.deepEqual(ListNeededToolIds(ProjectType, false, false), []);
    }
});

test('도구는 터미널에서 치는 명령으로 확인한다', () =>
{
    const Tools = ToolInstallManager.GetInstance();

    assert.deepEqual(Tools.FindTool('node')?.CheckCommands, [['node', '--version'], ['npm', '--version'], ['npx', '--version']]);
    assert.deepEqual(Tools.FindTool('git')?.CheckCommands, [['git', '--version']]);
    assert.deepEqual(Tools.FindTool('flutter')?.CheckCommands, [['flutter', '--version']]);
    // 명령의 답에 담는 이름은 확인 명령의 이름이다.
    assert.deepEqual(Tools.FindTool('node')?.Commands, ['node', 'npm', 'npx']);
});

test('도구의 클래스는 모든 단계를 오버라이드하고, 명령 위에 원형을 적는다', () =>
{
    const ToolsRoot = path.join(EngineRoot, 'src', 'managers', 'tool_install_manager', 'tools');
    const Steps = ['Find', 'Judge', 'GetInstallBlockReason', 'Install', 'Verify', 'DescribeGuide', 'Uninstall'];
    const PrototypesAbove = (Lines: string[], Index: number) =>
    {
        const Found: string[] = [];

        for (let Line = Index - 1; Line >= 0 && Lines[Line].trim().startsWith('// > '); Line -= 1)
        {
            Found.unshift(Lines[Line].trim().slice('// > '.length));
        }

        return Found;
    };

    for (const Id of AllToolIds)
    {
        const Tool = ToolInstallManager.GetInstance().FindTool(Id);

        assert.ok(Tool != null, Id);

        // 다를 것이 없는 단계도 오버라이드해서 상위를 부른다. 도구의 파일 하나만 열어도 단계가 모두 보이게 하려는 것이다.
        const Own = Object.getOwnPropertyNames(Object.getPrototypeOf(Tool));

        assert.deepEqual(Steps.filter((Step) => Own.includes(Step) === false), [], Id);

        // 확인 명령의 원형은 그 명령과 같다. 원형("// > " 줄)은 컴파일러가 보지 않아서, 명령만 고치고 원형을 두고 가면 여기서 드러난다.
        const Lines = fs.readFileSync(path.join(ToolsRoot, `${Tool.constructor.name}.ts`), 'utf8').split('\n');
        const CheckAt = Lines.findIndex((Line) => Line.includes('public readonly CheckCommands = '));

        assert.deepEqual(PrototypesAbove(Lines, CheckAt), Tool.CheckCommands.map((Command) => Command.join(' ')), Id);

        // 설치 칸에서 하는 일(받기, 확인, 실행, PATH 등록)은 바로 위에 원형이 한 줄 있다.
        Lines.forEach((Line, Index) =>
        {
            if (/this\.(FetchJson|FetchText|DownloadFile|CheckSha256|RunCommand|RegisterUserPath)\(Run(\.OnMessage)?,/.test(Line))
            {
                assert.equal(PrototypesAbove(Lines, Index).length, 1, `${Tool.constructor.name}.ts:${Index + 1} 원형이 없다`);
            }
        });
    }
});

test('Windows가 아니면 자동 설치를 하지 않는다', { skip: IsWindows }, () =>
{
    const Tools = ToolInstallManager.GetInstance();

    for (const Id of AllToolIds)
    {
        assert.deepEqual(Tools.FindTool(Id)?.GetInstallBlockReason(NotFound), { Key: 'UnsupportedOs' }, Id);
    }
});

test('이 프로그램이 설치하지 않은 것은 바꾸지 않는다', { skip: IsWindows === false }, () =>
{
    // Git을 이 프로그램이 설치하는 곳과, 공식 설치 프로그램이 놓는 곳.
    const Own = ResolveEnvironmentPath('USERPROFILE', ['develop', 'git', 'cmd']);
    const Other = ResolveEnvironmentPath('ProgramFiles', ['Git', 'cmd']);

    assert.ok(Own != null && Other != null);

    const OwnGit = path.join(Own, 'git.exe');
    const OtherGit = path.join(Other, 'git.exe');
    const Unanswered: ToolJudgement = { Issue: { Key: 'Unanswered', Path: OtherGit }, IsOutdated: false };

    // 아무 데도 없으면 설치한다.
    assert.equal(new StatedGit().Put({}).GetInstallBlockReason(NotFound), null);

    // 찾았는데 답하지 않는다. 다른 설치 위에 또 설치하지 않는다. 이 프로그램이 설치한 것이면 새것으로 바꾼다.
    assert.deepEqual(new StatedGit().Put({ Unanswered: OtherGit }).GetInstallBlockReason(Unanswered), { Key: 'ForeignUnanswered', Path: OtherGit });
    assert.equal(new StatedGit().Put({ Unanswered: OwnGit }).GetInstallBlockReason(Unanswered), null);

    // PATH에 없지만 설치돼 있다. 다른 설치의 PATH를 대신 고치지 않는다. 이 프로그램이 설치한 것이면 PATH에 다시 넣는다.
    assert.deepEqual(new StatedGit().Put({ Unlisted: Other }).GetInstallBlockReason(NotFound), { Key: 'ForeignUnlisted', Folder: Other });
    assert.equal(new StatedGit().Put({ Unlisted: Own }).GetInstallBlockReason(NotFound), null);

    // 답은 하지만 맞지 않는다 (버전이 낮다). 다른 설치는 대신 올리지 않는다. 이 프로그램이 설치한 것은 올린다.
    assert.deepEqual(new StatedGit().Put({ Found: [OtherGit] }).GetInstallBlockReason(Outdated), { Key: 'ForeignInUse', Path: OtherGit });
    assert.equal(new StatedGit().Put({ Found: [OwnGit] }).GetInstallBlockReason(Outdated), null);
});

test('Git이 없으면 Git 저장소를 만드는 프로젝트는 만들지 않고 알려준다', async () =>
{
    // 이 PC에 깔려 있어도 없는 것으로 둔다. 이 PC를 속이지 않고, 없는 도구를 끼운다.
    const Restore = await UseMissingTool('git');

    try
    {
        const Tools = ToolInstallManager.GetInstance();
        const Missing = Tools.JudgeTools({ ProjectType: 'nodejs-front', InitFramework: false, Git: true, Addons: [] })
            .find((Result) => Result.Tool.Id === 'git');

        assert.deepEqual(Missing?.Judgement.Issue, { Key: 'NotFound' });
        assert.equal(Missing?.Tool.GuideUrl, 'https://git-scm.com/downloads');
        assert.equal(ListNeededToolIds('nodejs-front', false, false).includes('git'), false);

        await WithTempDirectory(async (Directory) =>
        {
            const Outcome = await RunGeneration(CreateRequest({ ProjectType: 'flutter-desktop', TargetPath: Directory, Git: true }));

            assert.equal(Outcome.Result.ExitCode, 1);
            assert.equal(Outcome.Result.MissingToolIds.includes('git'), true);
            assert.ok(Outcome.Lines.join('\n').includes('Git: 명령을 찾지 못함 (https://git-scm.com/downloads)'));
            assert.deepEqual(fs.readdirSync(Directory), []);
        });
    }
    finally
    {
        Restore();
    }
});

test('설치 뒤에도 준비되지 않은 도구는 이유를 가려서 알린다', () =>
{
    // 화면과 명령이 같은 판단을 쓴다. 명령 쪽이 따로 적었을 때는 버전이 모자란 경우에도 "터미널을 새로 열어 보라"고 했다.
    // 안내는 도구마다 하나다. 이 PC를 들여다보지 않고, 받은 판정으로 어느 경우인지만 정한다. 글은 화면과 명령이 각자 적는다.
    const GitTool = new Git();
    const Node = new NodeJs();
    const StillMissing = GitTool.DescribeGuide(NotFound, null, null);

    assert.deepEqual(StillMissing, { Key: 'GuideStillMissing', Tool: 'Git' });
    // 다시 열라는 말은 쪽마다 다르다: 명령은 터미널을, 화면은 앱을 다시 열라고 한다.
    assert.equal(InEnglish(StillMissing), 'Installed, but the Git command was not found. Open a new terminal and check again.');
    assert.equal(InKorean(StillMissing), '설치는 끝났지만 Git 명령을 찾지 못했습니다. 앱을 다시 열어 주세요.');

    // 버전이 모자란 도구는 그것을 알린다. 다시 열라는 말은 붙이지 않는다. 다시 열어도 달라지지 않는다.
    const StillOutdated = Node.DescribeGuide(Outdated, null, null);

    assert.deepEqual(StillOutdated, { Key: 'GuideStillOutdated', Tool: 'Node.js', Issue: Outdated.Issue });
    assert.equal(InKorean(StillOutdated), '설치는 끝났지만 아직 요구 버전에 맞지 않습니다: Node.js (현재 18.0.0 / 필요 20.9.0 이상)');
    assert.equal(InEnglish(StillOutdated), 'Installed, but Node.js still does not meet the required version (current 18.0.0 / needs 20.9.0 or later)');
    assert.equal(InKorean(StillOutdated).includes('다시'), false);
    assert.equal(InEnglish(StillOutdated).includes('again'), false);

    // 자동으로 설치할 수 없어서 설치하지 않은 도구는 그 까닭을 알린다.
    const Blocked = GitTool.DescribeGuide(NotFound, { Key: 'ForeignUnlisted', Folder: 'C:\\Other\\Git\\cmd' }, null);

    assert.equal(InKorean(Blocked), 'Git: C:\\Other\\Git\\cmd에 설치돼 있지만 PATH에 없습니다. 그 폴더를 PATH에 넣은 뒤 다시 확인해 주세요.');
    assert.equal(InEnglish(Blocked), 'Git: It is installed in C:\\Other\\Git\\cmd but not on PATH. Add that folder to PATH, then check again.');

    // 설치가 실패로 끝났고 도구도 여전히 없으면, 실패한 까닭을 알린다. 화면은 안내의 제목이 이미 "설치하지 못했습니다"라서 이름과 까닭만 적는다.
    const Failed = GitTool.DescribeGuide(NotFound, null, { Key: 'StepFailed', Step: 'Archive', Detail: 'HTTP 404' });

    assert.equal(InKorean(Failed), 'Git: 받기에 실패했습니다: HTTP 404');
    assert.equal(InEnglish(Failed), 'Could not install Git: Download failed: HTTP 404');
});

test('화면과 명령의 글은 도구 쪽 알림의 모든 Key를 적는다', () =>
{
    // 표의 Key가 빠지면 타입 검사가 먼저 알린다. 여기서는 표의 글이 비어 있지 않은지와, 명령의 글에 한글이 없는지를 본다.
    const KoreanKeys = Object.keys(Strings.ToolMessages).sort();
    const EnglishKeys = Object.keys(TaskStrings.ToolMessages).sort();

    assert.deepEqual(EnglishKeys, KoreanKeys);

    for (const Key of EnglishKeys)
    {
        const Sample = { Key, Tool: 'Git', Path: 'C:\\Git\\git.exe', Folder: 'C:\\Git', Url: 'https://example.com/a', Step: 'Archive', Version: '1.0.0', Megabytes: 1, TotalMegabytes: 2, Percent: 50, Expected: 'abc', Actual: 'def', Command: 'tar -x', Text: 'out', Detail: 'detail', Variable: 'USERPROFILE', Name: 'a.zip', Pattern: 'a', File: 'a.zip', Current: '1.0.0', Required: '2.0.0', Packages: [], Ranges: ['>=2'], Processes: [{ Name: 'node', Id: 1234 }], Reason: { Key: 'NotFound' }, Issue: { Key: 'NotFound' } } as unknown as ToolMessage;
        const English = InEnglish(Sample);

        assert.notEqual(English.trim(), '', Key);
        assert.equal(/[\uac00-\ud7a3]/.test(English), false, `${Key}: ${English}`);
        assert.notEqual(InKorean(Sample).trim(), '', Key);
    }
});
