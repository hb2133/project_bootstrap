// 명령으로 시킨 일: 프로젝트 만들기, 도구 확인과 설치, 타입 목록. 일을 하는 BootstrapTaskManager의 결과와 내보내는 줄을 확인한다.
// 밖에서는 명령 계통(managers/command)의 Project.Create, Project.Preview, Project.Types, Tool.Check, Tool.Install로 부른다.
// 명령 Manager는 Electron이 있어야 환경을 만들 수 있어서, 여기서는 환경을 직접 만들어 일을 하는 Manager를 부른다.
// 명령의 이름과 인자가 정의대로인지는 명령 계통의 목록으로 본다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ProcessRunner } from '@/core/infra/ProcessRunner';
import type { CommandRunner } from '@/core/infra/ProcessRunner';
import { BootstrapTaskManager } from '@/managers/bootstrap_task_manager/BootstrapTaskManager';
import type { ProjectTaskOptions, TaskEnvironment, ToolTaskTarget } from '@/managers/bootstrap_task_manager/BootstrapTaskManagerTypes';
import { AnswerCommandRequest, ListCommands } from '@/managers/command/CommandCall';
import { AddonDataManager } from '@/managers/data/addon/AddonDataManager';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import { ToolInstallManager } from '@/managers/tool_install_manager/ToolInstallManager';
import { Strings } from '@/core/localization/Strings';
import { TaskStrings } from '@/managers/bootstrap_task_manager/BootstrapTaskStrings';
import { ToolInstallError } from '@/managers/tool_install_manager/tools/RequiredTool';
import { BuildCommandPreview, ProjectTypeOptions } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelSetup';
import { EngineRoot, OfflineNodeRangeSource, UseFakeTools, WithTempDirectory } from './EngineTestSupport';

// 도구가 있고 없음을 보는 테스트는 가짜 도구를 끼워서 한다 (UseFakeTools).
// 이 PC에 도구가 깔려 있든 없든, Windows든 아니든 결과가 같다.
const Tasks = BootstrapTaskManager.GetInstance();

// 명령을 실행하지 않고 무엇을 실행하려 했는지만 모은다.
function RecordingRunner(Commands: string[][]): CommandRunner
{
    return {
        Run: (Command: string[]) =>
        {
            Commands.push(Command);

            return Promise.resolve();
        },
        ThrowIfCancelled: () => undefined,
    };
}

function OpenEnvironment(Lines: string[], CurrentDirectory: string, Runner: CommandRunner, Root = EngineRoot): TaskEnvironment
{
    return { EngineRoot: Root, CurrentDirectory, ExecutableName: 'project-bootstrap', Runner, Write: (Line: string) => Lines.push(Line) };
}

function Project(Overrides: Partial<ProjectTaskOptions>): ProjectTaskOptions
{
    return {
        ProjectType: 'flutter-desktop',
        ProjectName: 'probe_app',
        TargetPath: null,
        InitFramework: true,
        Git: true,
        UseExistingRoot: false,
        WxtUiEntry: 'popup',
        Addons: [],
        ...Overrides,
    };
}

function Target(Overrides: Partial<ToolTaskTarget>): ToolTaskTarget
{
    return { ProjectType: 'flutter-desktop', InitFramework: true, Git: true, Addons: [], ...Overrides };
}

async function Create(Options: Partial<ProjectTaskOptions>, CurrentDirectory = '.', Runner: CommandRunner = new ProcessRunner(), IsPreview = false)
{
    const Lines: string[] = [];
    const Result = await Tasks.CreateProject(OpenEnvironment(Lines, CurrentDirectory, Runner), Project(Options), IsPreview);

    return { ...Result, Output: Lines.join('\n') };
}

async function Check(Overrides: Partial<ToolTaskTarget>, Runner: CommandRunner = new ProcessRunner())
{
    const Lines: string[] = [];
    const Result = await Tasks.CheckTools(OpenEnvironment(Lines, '.', Runner), Target(Overrides));

    return { ...Result, Output: Lines.join('\n') };
}

async function Install(Overrides: Partial<ToolTaskTarget>, Runner: CommandRunner = new ProcessRunner())
{
    const Lines: string[] = [];
    const Result = await Tasks.InstallTools(OpenEnvironment(Lines, '.', Runner), Target(Overrides));

    return { ...Result, Output: Lines.join('\n') };
}

test('명령 계통에 이 도구의 명령이 올라 있고, 인자가 정의대로다', () =>
{
    const Commands = ListCommands();
    const ArgsOf = (Name: string) => Commands.find((Item) => Item.Name === Name)?.Args.map((Arg) => `${Arg.Name}${Arg.IsOptional ? '?' : ''}:${Arg.Kind}`);

    assert.deepEqual(Commands.map((Item) => Item.Name).sort(), [
        'Project.Create', 'Project.Preview', 'Project.Types', 'Screen.Click', 'Screen.Fill', 'Screen.Read', 'Tool.Check', 'Tool.Install', 'Tool.Reset', 'Tool.Status',
    ]);
    // 만들기와 미리 보기는 같은 인자를 받는다. 프레임워크 초기화와 Git은 적지 않으면 켜져 있다.
    assert.deepEqual(ArgsOf('Project.Create'), [
        'ProjectType:string', 'Name:string', 'Path:string', 'Framework?:boolean', 'Git?:boolean', 'Reuse?:boolean', 'Screen?:string', 'Addons?:string',
    ]);
    assert.deepEqual(ArgsOf('Project.Preview'), ArgsOf('Project.Create'));
    assert.deepEqual(ArgsOf('Project.Types'), []);
    // 도구를 확인하는 명령과 설치하는 명령은 같은 인자를 받는다. 무엇이 필요한지는 타입과 설정으로 정해지기 때문이다.
    assert.deepEqual(ArgsOf('Tool.Check'), ['ProjectType:string', 'Framework?:boolean', 'Git?:boolean', 'Addons?:string']);
    assert.deepEqual(ArgsOf('Tool.Install'), ArgsOf('Tool.Check'));
    // 도구 상태는 인자가 없고, 지우기는 지울 도구 하나만 받는다.
    assert.deepEqual(ArgsOf('Tool.Status'), []);
    assert.deepEqual(ArgsOf('Tool.Reset'), ['Tool:string']);
    // 명령마다 무엇을 하는지 한 줄이 있다.
    Commands.forEach((Item) => assert.ok(Item.Summary.trim() !== '', Item.Name));
});

test('인자가 정의와 다르면 일을 시작하기 전에 거절한다', async () =>
{
    const Missing = await AnswerCommandRequest({ Kind: 'Run', Name: 'Project.Create', Args: { ProjectType: 'electron-desktop' } });
    const Unknown = await AnswerCommandRequest({ Kind: 'Run', Name: 'Tool.Check', Args: { ProjectType: 'electron-desktop', Extra: '1' } });
    const WrongKind = await AnswerCommandRequest({ Kind: 'Run', Name: 'Tool.Check', Args: { ProjectType: 'electron-desktop', Git: 'maybe' } });
    const NoCommand = await AnswerCommandRequest({ Kind: 'Run', Name: 'Project.Make', Args: {} });

    assert.deepEqual(Missing, { Ok: false, Error: 'Command: argument "Name" is required.' });
    assert.deepEqual(Unknown, { Ok: false, Error: 'Command: unknown argument "Extra". Arguments: ProjectType, Framework, Git, Addons.' });
    assert.deepEqual(WrongKind, { Ok: false, Error: 'Command: argument "Git" must be a boolean.' });
    assert.deepEqual(NoCommand, { Ok: false, Error: 'Command: no command is registered as "Project.Make".' });
});

test('화면의 "실행 명령"은 명령 계통이 받는 꼴이다', () =>
{
    const State = {
        Catalog: null,
        TypePickerSection: { Type: { Selected: 'wxt-browser-extension' } },
        ProjectFieldsSection: { ProjectName: { Value: 'my-ext' }, TargetPath: { Value: 'C:/work' }, Screen: { Selected: 'sidepanel' }, Reuse: { IsOn: true } },
        OptionsSection: { InitFramework: { IsOn: false }, Git: { IsOn: false }, Addon: { IsOn: {} } },
    } as unknown as Parameters<typeof BuildCommandPreview>[0];
    const Command = BuildCommandPreview(State);
    const Words = Command.split(' ');
    const Create = ListCommands().find((Item) => Item.Name === 'Project.Create');

    assert.equal(Command, 'project-bootstrap call Project.Create --ProjectType=wxt-browser-extension --Name=my-ext --Path=C:/work --Framework=false --Git=false --Reuse=true --Screen=sidepanel');
    assert.equal(BuildCommandPreview(State, true).split(' ')[2], 'Project.Preview');
    // 화면이 붙이는 인자는 모두 명령의 정의에 있는 이름이다. 한쪽만 바꾸면 화면이 보여준 명령이 거절된다.
    Words.filter((Word) => Word.startsWith('--')).forEach((Word) =>
        assert.ok(Create?.Args.some((Arg) => `--${Arg.Name}` === Word.split('=')[0]), `${Word}이 Project.Create의 인자가 아니다`));
});

test('타입 목록은 타입과 그 타입에 쓸 수 있는 추가 기능을 준다', () =>
{
    const Listing = Tasks.ListTypes(OpenEnvironment([], '.', RecordingRunner([])));
    const TypeOf = (Id: string) => Listing?.ProjectTypes.find((Item) => Item.Id === Id);

    // 명령에 쓰는 이름 옆에 사람이 읽는 이름이 있다 (명령의 영어). "웹 앱을 만들어 달라"는 말만 듣고도 타입을 고를 수 있어야 한다.
    assert.deepEqual(TypeOf('nodejs-front'), { Id: 'nodejs-front', Label: 'Web app (Next.js)', Addons: ['supabase', 'cloudflare-workers'] });
    assert.deepEqual(TypeOf('flutter-mobile'), { Id: 'flutter-mobile', Label: 'Mobile app (Flutter)', Addons: [] });
    // 추가 기능도 이름과 함께 따로 준다.
    assert.deepEqual(Listing?.Addons.map((Addon) => `${Addon.Id}:${Addon.Label}`), ['supabase:Supabase', 'cloudflare-workers:Cloudflare Workers']);
});

test('타입 목록은 추가 기능마다 언제 넣는지 알 수 있는 설명을 준다', () =>
{
    const Listing = Tasks.ListTypes(OpenEnvironment([], '.', RecordingRunner([])));
    const Cloudflare = Listing?.Addons.find((Addon) => Addon.Id === 'cloudflare-workers');

    // "Cloudflare에 배포해 달라"는 말만 듣고도 cloudflare-workers를 넣어야 한다는 것을 알 수 있어야 한다.
    assert.match(Cloudflare?.Summary ?? '', /deploy .*Cloudflare Workers/);

    // 명령의 설명은 명령의 표(영어)에서 온다. 애드온마다 있어야 한다.
    for (const Addon of AddonDataManager.GetInstance().Infos)
    {
        assert.ok((TaskStrings.AddonSummaries[Addon.Key] ?? '').trim() !== '', `${Addon.Key}에 명령의 설명이 없다`);
        assert.equal(Listing?.Addons.find((Item) => Item.Id === Addon.Key)?.Summary, TaskStrings.AddonSummaries[Addon.Key], Addon.Key);
    }
});

test('타입과 애드온의 이름과 설명은 화면과 명령이 각자의 표에 빠짐없이 적는다', () =>
{
    const TypeData = ProjectTypeDataManager.GetInstance();
    const AddonKeys = [...AddonDataManager.GetInstance().Keys].sort();

    // 화면의 타일(한국어)은 ProjectTypeOptions에, 명령의 이름(영어)은 TaskStrings.TypeLabels에 있다. 데이터의 타입이 모두 두 곳에 있어야 한다.
    assert.deepEqual([...TypeData.Keys].sort(), ProjectTypeOptions.map((Option) => Option.Id).sort());
    assert.deepEqual([...TypeData.Keys].sort(), Object.keys(TaskStrings.TypeLabels).sort());
    // 애드온의 설명도 화면(Strings.AddonSummaries)과 명령(TaskStrings.AddonSummaries)이 따로 적는다.
    assert.deepEqual(Object.keys(Strings.AddonSummaries).sort(), AddonKeys);
    assert.deepEqual(Object.keys(TaskStrings.AddonSummaries).sort(), AddonKeys);

    // 명령의 글은 영어다.
    [...Object.values(TaskStrings.TypeLabels), ...Object.values(TaskStrings.AddonSummaries)]
        .forEach((Text) => assert.equal(/[\uac00-\ud7a3]/.test(Text), false, Text));
});

test('도구 확인은 프레임워크와 Git을 모두 끄면 필요한 도구가 없다고 알린다', async () =>
{
    // 프로젝트를 만드는 데 쓰는 도구는 프레임워크 초기화(Node.js, Flutter)와 Git 저장소(Git)에만 딸려 있다.
    const Result = await Check({ InitFramework: false, Git: false });
    const Unknown = await Check({ ProjectType: 'unknown-type' });

    assert.equal(Result.Output.trim(), 'No tools are needed for this setup.');
    assert.deepEqual(Result.Items, []);
    assert.equal(Result.ExitCode, 0);
    assert.equal(Unknown.ExitCode, 2);
    assert.deepEqual(Unknown.Items, []);
});

test('도구 확인은 추가 기능도 받는다', async () =>
{
    // 추가 기능이 설치하는 패키지도 Node.js 버전을 요구하므로, 도구 점검에서 함께 본다.
    // 그 타입에 쓸 수 없는 추가 기능은 점검하기 전에 알린다.
    const Wrong = await Check({ InitFramework: false, Git: false, Addons: ['supabase'] });

    assert.equal(Wrong.ExitCode, 1);
    assert.deepEqual(Wrong.Items, []);
    assert.match(Wrong.Output, /Add-on 'supabase' cannot be used with the 'flutter-desktop' type/);
});

test('미리 보기는 아무것도 만들지 않는다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Result = await Create({ ProjectType: 'nodejs-front', ProjectName: 'my-app', TargetPath: Directory, Addons: ['supabase'] }, '.', new ProcessRunner(), true);

        assert.equal(Result.ExitCode, 0, Result.Output);
        assert.equal(Result.ProjectRoot, path.join(Directory, 'my-app'));
        assert.match(Result.Output, /Bootstrap summary/);
        assert.deepEqual(fs.readdirSync(Directory), []);
    });
});

test('만들 위치를 주지 않으면 환경의 현재 폴더에 만든다', async () =>
{
    // 명령 Project.Create는 위치를 꼭 받는다 (절대 경로). 여기서는 일을 하는 Manager가 위치 없이도 도는지를 본다.
    await WithTempDirectory(async (Directory) =>
    {
        const Result = await Create({ InitFramework: false, Git: false }, Directory);

        assert.equal(Result.ExitCode, 0, Result.Output);
        assert.equal(Result.ProjectRoot, path.join(Directory, 'probe_app'));
        assert.ok(fs.existsSync(path.join(Directory, 'probe_app', 'AGENTS.md')));
        assert.ok(fs.existsSync(path.join(Directory, 'probe_app', 'AgentWorks', 'INDEX.md')));
        // 요약의 폴더는 프로젝트 안에서의 경로로만 적는다.
        assert.match(Result.Output, /\n {2}- AgentWorks\/docs\n/);
        assert.equal(Result.Output.includes(`  - ${Directory}`), false);
    });
});

test('같은 이름의 폴더가 있으면 실패하고, 그 안에 추가하라고 하면 추가한다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        fs.mkdirSync(path.join(Directory, 'probe_app'));

        const Blocked = await Create({ InitFramework: false, Git: false, TargetPath: Directory });
        const Reused = await Create({ InitFramework: false, Git: false, TargetPath: Directory, UseExistingRoot: true });

        assert.equal(Blocked.ExitCode, 1);
        // 어떻게 하면 되는지를 명령의 인자로 알려 준다.
        assert.match(Blocked.Output, /--Reuse=true/);
        assert.equal(Reused.ExitCode, 0, Reused.Output);
    });
});

test('지원하지 않는 타입은 종료 코드 2로 끝난다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Result = await Create({ ProjectType: 'unknown-type', ProjectName: 'x', TargetPath: Directory });

        assert.equal(Result.ExitCode, 2);
        assert.deepEqual(fs.readdirSync(Directory), []);
    });
});

test('고를 수 없는 화면은 만들기 전에 거절한다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Result = await Create({ ProjectType: 'wxt-browser-extension', ProjectName: 'my-ext', TargetPath: Directory, WxtUiEntry: 'window' }, '.', RecordingRunner([]));

        assert.equal(Result.ExitCode, 2);
        assert.match(Result.Output, /Screen must be one of popup, sidepanel, options, newtab\./);
        assert.deepEqual(fs.readdirSync(Directory), []);
    });
});

test('설치는 모르는 타입을 종료 코드 2로 거절한다', async () =>
{
    const Commands: string[][] = [];
    const Unknown = await Install({ ProjectType: 'unknown-type' }, RecordingRunner(Commands));

    assert.equal(Unknown.ExitCode, 2);
    assert.deepEqual(Commands, []);
});

// 프레임워크와 Git을 끄면 필요한 도구가 없다.
test('설치는 준비된 도구를 건드리지 않는다', async () =>
{
    const Fakes = await UseFakeTools([]);

    try
    {
        const Commands: string[][] = [];
        const Result = await Install({ InitFramework: false, Git: false }, RecordingRunner(Commands));

        assert.equal(Result.ExitCode, 0, Result.Output);
        assert.match(Result.Output, /Nothing to install\./);
        assert.deepEqual(Commands, []);
        Object.values(Fakes.Tools).forEach((Tool) => assert.equal(Tool.Calls.includes('Install'), false, Tool.Id));
    }
    finally
    {
        Fakes.Restore();
    }
});

test('도구가 없으면 확인과 만들기가 설치하는 명령을 알려주고, 설치가 그 도구를 설치한다', async () =>
{
    // Git만 없는 PC다. 설치를 시켜도 도구가 생기지 않는 것으로 둔다.
    // 어떻게 설치하는지는 도구마다 따로 본다 (tests/tool_install_flow.test.ts).
    const Fakes = await UseFakeTools(['git']);

    Fakes.Tools.git.IsPresentAfterInstall = false;

    try
    {
        await WithTempDirectory(async (Directory) =>
        {
            const InstallCommand = 'project-bootstrap call Tool.Install --ProjectType=flutter-desktop --Framework=false';
            const Tools = await Check({ InitFramework: false });
            const Created = await Create({ InitFramework: false, TargetPath: Directory });
            const NoGit = await Check({ InitFramework: false, Git: false });

            assert.equal(Tools.ExitCode, 1);
            assert.match(Tools.Output, /Missing\s+Git - command not found/);
            assert.ok(Tools.Output.includes(`Install: ${InstallCommand}`), Tools.Output);
            assert.equal(Tools.InstallCommand, InstallCommand);

            // 만들기는 아무것도 만들지 않고 멈추고, 같은 설정으로 설치하는 명령을 알려준다.
            assert.equal(Created.ExitCode, 1);
            assert.ok(Created.Output.includes('Git: command not found (https://git-scm.com/downloads)'), Created.Output);
            assert.ok(Created.Output.includes(`Install: ${InstallCommand}`), Created.Output);
            assert.deepEqual(fs.readdirSync(Directory), []);

            // Git을 끄면 Git을 요구하지 않는다.
            assert.equal(NoGit.Output.trim(), 'No tools are needed for this setup.');

            const Installed = await Install({ InitFramework: false }, RecordingRunner([]));

            assert.match(Installed.Output, /Installing Git \(1\/1\)/);
            // 준비된 도구는 건드리지 않는다. 설치를 시킨 것은 Git뿐이고, 한 번이다.
            assert.equal(Fakes.Tools.git.Calls.filter((Call) => Call === 'Install').length, 1);
            assert.equal(Fakes.Tools.flutter.Calls.includes('Install'), false);
            // 설치를 시켰는데도 도구는 여전히 없다. 그대로 알리고 실패로 끝난다.
            // 명령을 찾지 못한 경우이므로 터미널을 새로 열어 보라고 한다. 버전이 모자란 경우의 말과 다르다.
            assert.equal(Installed.ExitCode, 1);
            assert.match(Installed.Output, /Missing\s+Git/);
            assert.match(Installed.Output, /Installed, but the Git command was not found\. Open a new terminal and check again\./);
            assert.ok(Installed.Output.includes('To install it yourself: https://git-scm.com/downloads'), Installed.Output);
        });
    }
    finally
    {
        Fakes.Restore();
    }
});

test('한 도구의 설치가 실패해도 남은 도구는 설치하고, 실패한 까닭을 알린다', async () =>
{
    // Flutter 데스크톱에 프레임워크 초기화와 Git을 켠 설정이다. Git, Flutter SDK가 이 순서로 필요하다.
    // Git의 설치는 실패로 끝나고 Git도 생기지 않는다. Flutter SDK는 설치된다.
    const Fakes = await UseFakeTools(['git', 'flutter']);

    Fakes.Tools.git.IsPresentAfterInstall = false;
    Fakes.Tools.git.InstallProblem = new ToolInstallError({ Key: 'GitPostInstallUnfinished' });

    try
    {
        const Installed = await Install({}, RecordingRunner([]));

        assert.match(Installed.Output, /Installing Git \(1\/2\)/);
        assert.match(Installed.Output, /Installing Flutter SDK \(2\/2\)/);
        // 성공인지는 설치한 뒤에 다시 점검한 결과로 정한다.
        assert.match(Installed.Output, /^Missing\s+Git - command not found/m);
        assert.match(Installed.Output, /^Ready\s+Flutter SDK$/m);
        assert.ok(Installed.Output.includes('Could not install Git: The PortableGit post-install script (post-install.bat) did not finish.'), Installed.Output);
        assert.ok(Installed.Output.includes('To install it yourself: https://git-scm.com/downloads'), Installed.Output);
        assert.equal(Installed.Output.includes('To install it yourself: https://docs.flutter.dev/install/manual'), false);
        assert.equal(Installed.ExitCode, 1);
        assert.deepEqual(Installed.Items.map((Item) => `${Item.Id}:${Item.Issue ?? '준비됨'}`), ['git:command not found', 'flutter:준비됨']);
    }
    finally
    {
        Fakes.Restore();
    }
});

test('자동으로 설치할 수 없는 도구는 설치하는 명령을 알려주지 않고, 설치는 방법만 알려준다', async () =>
{
    // Windows가 아닌 PC나, 이 프로그램이 설치하지 않은 것이 PATH 밖에 있는 PC가 이렇다.
    const Fakes = await UseFakeTools(['git']);

    Fakes.Tools.git.InstallBlockReason = { Key: 'ForeignUnlisted', Folder: 'C:\\Other\\Git\\cmd' };

    try
    {
        const Tools = await Check({ InitFramework: false });
        const Installed = await Install({ InitFramework: false }, RecordingRunner([]));

        assert.equal(Tools.ExitCode, 1);
        assert.equal(Tools.InstallCommand, null);
        assert.equal(Tools.Output.includes('Install: '), false, Tools.Output);

        assert.equal(Installed.ExitCode, 1);
        assert.ok(Installed.Output.includes('Automatic install is not supported: Git (https://git-scm.com/downloads)'), Installed.Output);
        assert.ok(Installed.Output.includes('  It is installed in C:\\Other\\Git\\cmd but not on PATH. Add that folder to PATH, then check again.'), Installed.Output);
        assert.equal(Installed.Output.includes('Installing '), false, Installed.Output);
        assert.equal(Fakes.Tools.git.Calls.includes('Install'), false);
    }
    finally
    {
        Fakes.Restore();
    }
});

test('설치하는 명령에는 껐던 설정과 추가 기능이 그대로 붙는다', async () =>
{
    const Fakes = await UseFakeTools(['git']);

    try
    {
        const Tools = await Check({ ProjectType: 'nodejs-front', InitFramework: false, Addons: ['supabase', 'cloudflare-workers'] }, RecordingRunner([]));

        assert.equal(Tools.InstallCommand, 'project-bootstrap call Tool.Install --ProjectType=nodejs-front --Framework=false --Addons=supabase,cloudflare-workers');
    }
    finally
    {
        Fakes.Restore();
    }
});

test('도구 상태는 도구마다 한 줄씩 보여 주고, 지우기는 이 앱이 설치해 둔 것만 지운다', async () =>
{
    const Fakes = await UseFakeTools(['flutter']);

    Fakes.Tools.git.IsInstalledHere = true;

    try
    {
        const Lines: string[] = [];
        const Status = await Tasks.StatusTools(OpenEnvironment(Lines, '.', RecordingRunner([])));

        assert.equal(Status.ExitCode, 0);
        assert.deepEqual(Status.Items.map((Item) => `${Item.Id}:${Item.Presence}`), ['node:ready', 'flutter:missing', 'git:ready']);
        assert.ok(Lines.some((Line) => Line.startsWith('Missing  Flutter SDK')), Lines.join('\n'));
        assert.ok(Lines.some((Line) => Line.startsWith('Ready  Git') && Line.endsWith('(installed by this app)')), Lines.join('\n'));

        // 모르는 도구는 쓸 수 없는 값이다.
        const Unknown = await Tasks.ResetTool(OpenEnvironment([], '.', RecordingRunner([])), 'python');

        assert.equal(Unknown.ExitCode, 2);
        assert.deepEqual(Unknown.Items, []);

        // 이 앱이 설치해 둔 Git은 지운다. 지운 뒤의 모습을 돌려준다.
        const Reset = await Tasks.ResetTool(OpenEnvironment([], '.', RecordingRunner([])), 'git');

        assert.equal(Reset.ExitCode, 0);
        assert.equal(Reset.Items.find((Item) => Item.Id === 'git')?.Presence, 'missing');

        // 이 앱이 설치해 둔 것이 없는 Node.js는 지우지 못하고 실패로 끝난다.
        const FailedLines: string[] = [];
        const Failed = await Tasks.ResetTool(OpenEnvironment(FailedLines, '.', RecordingRunner([])), 'node');

        assert.equal(Failed.ExitCode, 1);
        assert.equal(Failed.Items.find((Item) => Item.Id === 'node')?.Presence, 'ready');
        // 멈춘 까닭은 명령의 영어로 나온다.
        assert.ok(FailedLines.includes('This app has not installed anything here: (가짜)'), FailedLines.join('\n'));
        // 명령의 답(JSON의 Error)에 쓰도록 그 까닭을 따로 돌려준다. 뒤의 줄(도구마다의 모습)에 밀려 빠지지 않게 한다.
        assert.equal(Failed.Problem, 'This app has not installed anything here: (가짜)');
        assert.equal(Reset.Problem, null);
    }
    finally
    {
        Fakes.Restore();
    }
});

test('도구와 무관한 이유로 만들기가 실패하면 도구를 다시 조사하지 않는다', async () =>
{
    // 전에는 실패한 뒤에 설치 안내를 만들려고 도구 조사를 한 번 더 했다. 이름 규칙으로 끝난 실패 뒤에도 npm 조회가 돌았다.
    const Fakes = await UseFakeTools([]);

    try
    {
        await WithTempDirectory(async (Directory) =>
        {
            const Commands: string[][] = [];
            const BadName = await Create({ ProjectType: 'nodejs-front', ProjectName: 'BadName', TargetPath: Directory }, '.', RecordingRunner(Commands));

            assert.equal(BadName.ExitCode, 1);
            assert.deepEqual(Commands, [], '이름 규칙으로 끝난 실패인데 명령이 실행됐다');
            // 이름 규칙은 도구를 보기 전에 걸린다. 실패한 뒤에도 도구를 찾지 않는다.
            Object.values(Fakes.Tools).forEach((Tool) => assert.deepEqual(Tool.Calls, [], Tool.Id));
            assert.equal(BadName.Output.includes('Install: '), false, BadName.Output);
        });
    }
    finally
    {
        Fakes.Restore();
    }
});

test('같은 이름의 폴더가 있어서 실패해도 도구 조사가 한 번 더 돌지 않는다', async () =>
{
    // 전에는 실패한 뒤에 같은 조사(npm 조회)가 한 번 더 돌았다.
    // 지금은 Node.js 요구 범위를 초기화 때 한 번만 묻고, 도구는 만들기 직전에 한 번만 찾는다.
    const ToolManager = ToolInstallManager.GetInstance();
    const Asked: string[] = [];

    // 범위를 묻는 것을 받아 적는 것으로 바꿔 끼운다. 초기화도 처음부터 다시 하게 된다.
    ToolManager.UseNodeRangeSource((PackageName: string) =>
    {
        Asked.push(PackageName);

        return Promise.resolve(null);
    });

    const Fakes = await UseFakeTools([]);

    try
    {
        await WithTempDirectory(async (Directory) =>
        {
            const CreateCommands: string[][] = [];

            fs.mkdirSync(path.join(Directory, 'probe-app'));
            await Check({ ProjectType: 'nodejs-front' }, RecordingRunner([]));

            const AskedByCheck = Asked.length;
            const CallsByCheck = Fakes.Tools.node.Calls.length;
            const Blocked = await Create({ ProjectType: 'nodejs-front', ProjectName: 'probe-app', TargetPath: Directory }, '.', RecordingRunner(CreateCommands));

            assert.equal(Blocked.ExitCode, 1);
            assert.match(Blocked.Output, /--Reuse=true/);
            assert.ok(AskedByCheck > 0);
            assert.equal(Asked.length, AskedByCheck, `범위를 다시 물었다: ${JSON.stringify(Asked.slice(AskedByCheck))}`);
            // 만들기 직전에 한 번 찾는다. 실패한 뒤에 한 번 더 찾지 않는다.
            assert.deepEqual(Fakes.Tools.node.Calls.slice(CallsByCheck), ['Find']);
            assert.deepEqual(CreateCommands, []);
        });
    }
    finally
    {
        Fakes.Restore();
        ToolManager.UseNodeRangeSource(OfflineNodeRangeSource);
    }
});

test('템플릿 폴더를 찾지 못하면 안내하고 종료 코드 1로 끝난다. 예외로 끝나지 않는다', async () =>
{
    // 실행 파일만 따로 옮긴 경우다. 전에는 안내한 뒤에 설정을 한 번 더 읽으려다 예외가 겹쳤다.
    await WithTempDirectory(async (Directory) =>
    {
        const Lines: string[] = [];
        const Result = await Tasks.CreateProject(
            OpenEnvironment(Lines, '.', RecordingRunner([]), Directory),
            Project({ InitFramework: false, Git: false, TargetPath: Directory }),
            false,
        );

        assert.equal(Result.ExitCode, 1, Lines.join('\n'));
        assert.deepEqual(fs.readdirSync(Directory), []);
        // 타입 목록도 같은 까닭을 알리고 목록 없이 끝난다.
        assert.equal(Tasks.ListTypes(OpenEnvironment(Lines, '.', RecordingRunner([]), Directory)), null);
        assert.match(Lines.join('\n'), /Template folder not found/);
    });
});
