// 도구의 설치 칸(4단계)을 실제로 돌려 본다: 공식 목록 받기, 고르기, 받기, SHA-256 확인, 풀기, 설치 자리에 놓기, PATH 등록.
// 실제 배포처 대신 이 PC 안의 임시 서버가 작은 파일을 내려준다. 설치 폴더는 임시 폴더로 바꾸고, 사용자 PATH는 건드리지 않는다 (등록하려 한 폴더만 받아 적는다).
// 압축은 Windows에 딸린 tar로 풀므로 Windows에서만 돈다.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import test from 'node:test';
import { ProcessRunner } from '@/core/infra/ProcessRunner';
import type { CommandRunner } from '@/core/infra/ProcessRunner';
import type { ToolMessage } from '@/define/MessageTypes';
import { Flutter } from '@/managers/tool_install_manager/tools/Flutter';
import { Git } from '@/managers/tool_install_manager/tools/Git';
import { NodeJs } from '@/managers/tool_install_manager/tools/NodeJs';
import { ToolInstallError } from '@/managers/tool_install_manager/tools/RequiredTool';
import type { ToolDirectory, ToolInstallRun, ToolJudgeContext, ToolJudgement } from '@/managers/tool_install_manager/tools/RequiredTool';
import { WithTempDirectory } from './EngineTestSupport';

const IsWindows = process.platform === 'win32';
const HomeVariable = 'PROJECT_BOOTSTRAP_INSTALL_TEST_HOME';
const NotFound: ToolJudgement = { Issue: { Key: 'NotFound' }, IsOutdated: false };
const NoRequirement: ToolJudgeContext = { NodeRequirement: null };
// 아무것도 답하지 않는 주소. 받으러 가면 실패한다.
const Unreachable = 'http://127.0.0.1:9/';

// 설치 폴더를 임시 폴더 아래로 둔다.
function Home(...Segments: string[]): ToolDirectory
{
    return { BaseVariable: HomeVariable, Segments };
}

function Sha256(Content: Buffer): string
{
    return createHash('sha256').update(Content).digest('hex');
}

// Files의 파일들을 만들어 zip 하나로 묶는다. 이름은 zip 안의 경로("a/b.txt")다.
function CreateZip(WorkDirectory: string, Files: Record<string, string>): Buffer
{
    const SourceRoot = fs.mkdtempSync(path.join(WorkDirectory, 'zip-source-'));
    const ArchivePath = `${SourceRoot}.zip`;
    const SystemTar = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe');

    for (const [Name, Content] of Object.entries(Files))
    {
        fs.mkdirSync(path.dirname(path.join(SourceRoot, Name)), { recursive: true });
        fs.writeFileSync(path.join(SourceRoot, Name), Content);
    }

    const TopLevel = Array.from(new Set(Object.keys(Files).map((Name) => Name.split('/')[0])));
    const Result = spawnSync(SystemTar, ['-a', '-c', '-f', ArchivePath, '-C', SourceRoot, ...TopLevel]);

    assert.equal(Result.status, 0, String(Result.stderr));

    return fs.readFileSync(ArchivePath);
}

// Routes의 경로마다 그 내용을 내려주는 임시 서버. 받은 요청의 경로를 Requested에 적는다.
async function WithServer<T>(Routes: (BaseUrl: string) => Record<string, Buffer | string>, Work: (BaseUrl: string, Requested: string[]) => Promise<T>): Promise<T>
{
    const Requested: string[] = [];
    let Table: Record<string, Buffer | string> = {};
    const Server = http.createServer((Request, Response) =>
    {
        const Url = Request.url ?? '';

        Requested.push(Url);

        if (Object.prototype.hasOwnProperty.call(Table, Url) === false)
        {
            Response.statusCode = 404;
            Response.end();
            return;
        }

        const Body = Table[Url];

        Response.setHeader('content-length', String(Buffer.byteLength(Body)));
        Response.end(Body);
    });

    await new Promise<void>((Resolve) => Server.listen(0, '127.0.0.1', Resolve));

    const BaseUrl = `http://127.0.0.1:${(Server.address() as AddressInfo).port}/`;

    Table = Routes(BaseUrl);

    try
    {
        return await Work(BaseUrl, Requested);
    }
    finally
    {
        await new Promise<void>((Resolve) => Server.close(() => Resolve()));
    }
}

// 임시 폴더를 설치 폴더의 뿌리로 두고 Work를 실행한다. 끝나면 환경 변수를 되돌린다.
async function WithHome(Work: (Directory: string) => Promise<void>): Promise<void>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Saved = process.env[HomeVariable];

        process.env[HomeVariable] = Directory;

        try
        {
            await Work(Directory);
        }
        finally
        {
            if (Saved == null)
            {
                delete process.env[HomeVariable];
            }
            else
            {
                process.env[HomeVariable] = Saved;
            }
        }
    });
}

function CreateRun(Messages: ToolMessage[], Runner: CommandRunner = new ProcessRunner()): ToolInstallRun
{
    return { Runner, OnMessage: (Message: ToolMessage) => Messages.push(Message), OnProgress: () => undefined };
}

// 설치나 지우기가 그 까닭으로 멈췄는지. assert.rejects에 넘긴다.
function StoppedWith(Key: ToolMessage['Key']): (Problem: unknown) => boolean
{
    return (Problem: unknown) => Problem instanceof ToolInstallError && Problem.Reason.Key === Key;
}

// 아래의 시험용 도구는 진짜 도구의 설치 칸을 그대로 쓴다. 설치 폴더와 받아 오는 주소만 바꾸고, 사용자 PATH에 등록하는 대신 받아 적는다.

class TestNodeJs extends NodeJs
{
    public override readonly InstallDirectory = Home('develop', 'nodejs');
    public override readonly PathDirectory = Home('develop', 'nodejs');
    public override readonly NpmGlobalDirectory = Home('appdata', 'npm');
    public override readonly ReleaseIndexUrl: string;
    public override readonly DistributionUrl: string;
    public readonly Registered: string[] = [];
    public readonly Unregistered: string[] = [];

    public constructor(BaseUrl: string)
    {
        super();
        this.ReleaseIndexUrl = `${BaseUrl}node/index.json`;
        this.DistributionUrl = `${BaseUrl}node/`;
    }

    protected override RegisterUserPath(_OnMessage: (Message: ToolMessage) => void, Folder: string): Promise<void>
    {
        this.Registered.push(Folder);

        return Promise.resolve();
    }

    protected override UnregisterUserPath(_OnMessage: (Message: ToolMessage) => void, Folder: string): Promise<void>
    {
        this.Unregistered.push(Folder);

        return Promise.resolve();
    }
}

class TestGit extends Git
{
    public override readonly InstallDirectory = Home('develop', 'git');
    public override readonly PathDirectory = Home('develop', 'git', 'cmd');
    public override readonly ReleaseApiUrl: string;
    public readonly Registered: string[] = [];

    public constructor(BaseUrl: string)
    {
        super();
        this.ReleaseApiUrl = `${BaseUrl}git/latest`;
    }

    protected override RegisterUserPath(_OnMessage: (Message: ToolMessage) => void, Folder: string): Promise<void>
    {
        this.Registered.push(Folder);

        return Promise.resolve();
    }
}

class TestFlutter extends Flutter
{
    public override readonly InstallDirectory = Home('develop', 'flutter');
    public override readonly PathDirectory = Home('develop', 'flutter', 'bin');
    public override readonly ReleaseManifestUrl: string;
    public override readonly ReleaseBaseUrl: string;
    public readonly Registered: string[] = [];

    public constructor(BaseUrl: string)
    {
        super();
        this.ReleaseManifestUrl = `${BaseUrl}flutter/releases_windows.json`;
        this.ReleaseBaseUrl = `${BaseUrl}flutter/`;
    }

    protected override RegisterUserPath(_OnMessage: (Message: ToolMessage) => void, Folder: string): Promise<void>
    {
        this.Registered.push(Folder);

        return Promise.resolve();
    }
}

// Node.js의 공식 배포 목록 흉내. 새 버전부터 적는다.
function NodeIndex(): unknown
{
    return [
        { version: 'v99.0.0', lts: false, files: ['win-x64-zip'] },
        { version: 'v30.1.0', lts: 'Future', files: ['linux-x64'] },
        { version: 'v24.5.0', lts: 'Krypton', files: ['win-x64-zip'] },
        { version: 'v22.20.0', lts: 'Jod', files: ['win-x64-zip'] },
    ];
}

// 22만 받는 프로젝트. 위 목록에서 v22.20.0이 맞는 가장 새 LTS다.
const Node22Only: ToolJudgeContext = { NodeRequirement: { Ranges: [{ Package: 'probe', Range: '^22.13.0' }], Minimum: null } };

test('Node.js는 요구 범위에 맞는 가장 새 LTS를 골라 받고, 이전 설치를 새것으로 바꾼다', { skip: IsWindows === false }, async () =>
{
    await WithHome(async (Directory) =>
    {
        const Zip = CreateZip(Directory, { 'node-v22.20.0-win-x64/node.exe': 'new', 'node-v22.20.0-win-x64/npm.cmd': '@echo off' });
        const Sums = `${'0'.repeat(64)}  node-v22.20.0-x64.msi\n${Sha256(Zip)}  node-v22.20.0-win-x64.zip\n`;
        const InstallDirectory = path.join(Directory, 'develop', 'nodejs');

        // 이 프로그램이 전에 설치해 둔 낡은 것.
        fs.mkdirSync(InstallDirectory, { recursive: true });
        fs.writeFileSync(path.join(InstallDirectory, 'node.exe'), 'old');
        fs.writeFileSync(path.join(InstallDirectory, 'old-only.txt'), 'old');

        await WithServer(() => ({
            '/node/index.json': JSON.stringify(NodeIndex()),
            '/node/v22.20.0/SHASUMS256.txt': Sums,
            '/node/v22.20.0/node-v22.20.0-win-x64.zip': Zip,
        }), async (BaseUrl, Requested) =>
        {
            const Tool = new TestNodeJs(BaseUrl);
            const Messages: ToolMessage[] = [];

            await Tool.Install(NotFound, Node22Only, CreateRun(Messages));

            assert.deepEqual(Requested, ['/node/index.json', '/node/v22.20.0/SHASUMS256.txt', '/node/v22.20.0/node-v22.20.0-win-x64.zip']);
            assert.deepEqual(Messages.find((Message) => Message.Key === 'ChosenVersion'), { Key: 'ChosenVersion', Tool: 'Node.js', Version: 'v22.20.0' });
            assert.equal(fs.readFileSync(path.join(InstallDirectory, 'node.exe'), 'utf8'), 'new');
            assert.equal(fs.existsSync(path.join(InstallDirectory, 'old-only.txt')), false, '이전 설치는 통째로 바뀐다');
            // npm 전역 설치의 자리는 공식 설치 프로그램(MSI)과 같다. 그 명령이 놓이는 곳도 PATH에 넣는다.
            assert.equal(fs.readFileSync(path.join(InstallDirectory, 'node_modules', 'npm', 'npmrc'), 'utf8'), 'prefix=${APPDATA}\\npm\n');
            assert.deepEqual(Tool.Registered, [InstallDirectory, path.join(Directory, 'appdata', 'npm')]);
            // 그 폴더는 미리 만들어 둔다. 없으면 npx가 멈추는 npm 판이 있다.
            assert.equal(fs.existsSync(path.join(Directory, 'appdata', 'npm')), true);
            assert.deepEqual(fs.readdirSync(path.join(Directory, 'develop')), ['nodejs'], '임시 폴더가 남지 않아야 한다');
        });
    });
});

test('이 프로그램이 설치해 둔 도구를 지우면 그 폴더가 없어지고 PATH에서 빠진다', { skip: IsWindows === false }, async () =>
{
    await WithHome(async (Directory) =>
    {
        const InstallDirectory = path.join(Directory, 'develop', 'nodejs');
        const Tool = new TestNodeJs(Unreachable);
        const Messages: ToolMessage[] = [];

        fs.mkdirSync(InstallDirectory, { recursive: true });
        fs.writeFileSync(path.join(InstallDirectory, 'node.exe'), 'node');

        // 지우기 전의 모습. 찾기를 하지 않았으므로 PATH에서는 아직 모른다.
        const Before = Tool.Inspect();

        assert.equal(Before.IsInstalledHere, true);
        assert.equal(Before.CanUninstall, true);
        assert.equal(Before.InstallFolder, InstallDirectory);

        await Tool.Uninstall((Message) => Messages.push(Message));

        assert.equal(fs.existsSync(InstallDirectory), false);
        assert.deepEqual(Tool.Unregistered, [InstallDirectory]);
        // 옆으로 옮겨 두었던 폴더도 남지 않는다.
        assert.deepEqual(fs.readdirSync(path.join(Directory, 'develop')), []);
        assert.equal(Tool.Inspect().IsInstalledHere, false);
    });
});

test('이 프로그램이 설치해 둔 것이 없으면 지우지 않는다', { skip: IsWindows === false }, async () =>
{
    await WithHome(async (Directory) =>
    {
        const InstallDirectory = path.join(Directory, 'develop', 'nodejs');
        const Tool = new TestNodeJs(Unreachable);

        // 같은 이름의 폴더에 다른 파일만 있다.
        fs.mkdirSync(InstallDirectory, { recursive: true });
        fs.writeFileSync(path.join(InstallDirectory, 'notes.txt'), 'keep');

        assert.equal(Tool.Inspect().CanUninstall, false);
        await assert.rejects(Tool.Uninstall(() => undefined), StoppedWith('NothingInstalledHere'));
        assert.equal(fs.readFileSync(path.join(InstallDirectory, 'notes.txt'), 'utf8'), 'keep');
        assert.deepEqual(Tool.Unregistered, []);
    });
});

// 그 폴더에 실제 실행 파일을 놓고 돌린다. Windows에 딸린 ping을 node.exe라는 이름으로 복사해 30초 동안 돌게 한다.
async function WithRunningProgram(Folder: string, FileName: string, Work: (ProcessId: number) => Promise<void>): Promise<void>
{
    const Program = path.join(Folder, FileName);

    fs.mkdirSync(Folder, { recursive: true });
    fs.copyFileSync(path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'PING.EXE'), Program);

    const Child = spawn(Program, ['-n', '30', '127.0.0.1'], { stdio: 'ignore', windowsHide: true });
    const Exited = new Promise<void>((Resolve) => Child.once('exit', () => Resolve()));

    try
    {
        await new Promise((Resolve) => setTimeout(Resolve, 500));
        await Work(Child.pid ?? -1);
    }
    finally
    {
        Child.kill();
        await Exited;
    }
}

test('그 폴더의 프로그램이 돌고 있으면 지우지 않고, 폴더와 PATH를 그대로 둔다', { skip: IsWindows === false }, async () =>
{
    // Windows는 실행 중인 exe가 든 폴더도 이름을 바꿔 준다. 옮겨 보는 것으로는 막히지 않아서, 전에는 PATH만 빠지고 폴더가 남았다 (2026-10-17).
    await WithHome(async (Directory) =>
    {
        const InstallDirectory = path.join(Directory, 'develop', 'nodejs');
        const Tool = new TestNodeJs(Unreachable);

        await WithRunningProgram(InstallDirectory, 'node.exe', async (ProcessId) =>
        {
            await assert.rejects(Tool.Uninstall(() => undefined), (Problem: unknown) =>
            {
                assert.ok(Problem instanceof ToolInstallError);
                assert.equal(Problem.Reason.Key, 'FolderInUse');
                assert.ok(Problem.Reason.Key === 'FolderInUse' && Problem.Reason.Processes.some((Process) => Process.Id === ProcessId), JSON.stringify(Problem.Reason));

                return true;
            });

            assert.equal(fs.existsSync(path.join(InstallDirectory, 'node.exe')), true);
            assert.deepEqual(Tool.Unregistered, []);
            assert.deepEqual(fs.readdirSync(path.join(Directory, 'develop')), ['nodejs']);
        });
    });
});

test('이 프로그램이 설치해 둔 것을 새것으로 바꿀 때, 그 폴더의 프로그램이 돌고 있으면 받기 전에 멈춘다', { skip: IsWindows === false }, async () =>
{
    await WithHome(async (Directory) =>
    {
        const InstallDirectory = path.join(Directory, 'develop', 'nodejs');

        await WithServer(() => ({}), async (BaseUrl, Requested) =>
        {
            await WithRunningProgram(InstallDirectory, 'node.exe', async () =>
            {
                await assert.rejects(new TestNodeJs(BaseUrl).Install(NotFound, NoRequirement, CreateRun([])), StoppedWith('FolderInUse'));
                assert.deepEqual(Requested, [], '받기 전에 멈춰야 한다');
                assert.equal(fs.existsSync(path.join(InstallDirectory, 'node.exe')), true);
            });
        });
    });
});

// 이 프로세스의 PATH를 잠깐 바꿔 두고 일을 한다. 맞추기는 이 프로세스의 PATH로 먼저 본다.
async function WithProcessPath(Entries: string[], Work: () => Promise<void>): Promise<void>
{
    const Saved = process.env.PATH;

    process.env.PATH = Entries.join(';');

    try
    {
        await Work();
    }
    finally
    {
        process.env.PATH = Saved;
    }
}

test('맞추기는 설치나 지우기가 끊겨 남은 그 도구의 임시 폴더를 지운다', { skip: IsWindows === false }, async () =>
{
    await WithHome(async (Directory) =>
    {
        const Develop = path.join(Directory, 'develop');
        const Messages: ToolMessage[] = [];

        for (const Name of ['.node-install-abc', '.node-remove-1792166634688', '.git-install-xyz', 'notes'])
        {
            fs.mkdirSync(path.join(Develop, Name, 'inner'), { recursive: true });
            fs.writeFileSync(path.join(Develop, Name, 'inner', 'file.txt'), 'x');
        }

        await WithProcessPath([], async () =>
        {
            await new TestNodeJs(Unreachable).Reconcile((Message) => Messages.push(Message));
        });

        // 그 도구의 것만 지운다. 다른 도구의 임시 폴더와 다른 폴더는 그대로다.
        assert.deepEqual(fs.readdirSync(Develop).sort(), ['.git-install-xyz', 'notes']);
        assert.deepEqual(Messages.map((Message) => Message.Key), ['RemovingLeftover', 'RemovingLeftover']);
    });
});

test('맞추기는 이 프로그램이 설치해 둔 것이 있으면 PATH에 넣고, 없는데 PATH에 남아 있으면 뺀다', { skip: IsWindows === false }, async () =>
{
    await WithHome(async (Directory) =>
    {
        const InstallDirectory = path.join(Directory, 'develop', 'nodejs');

        fs.mkdirSync(InstallDirectory, { recursive: true });
        fs.writeFileSync(path.join(InstallDirectory, 'node.exe'), 'node');

        // 설치해 둔 것이 있는데 PATH에 없다: 넣는다.
        const Missing = new TestNodeJs(Unreachable);

        await WithProcessPath(['C:\\Windows\\System32'], () => Missing.Reconcile(() => undefined));
        assert.deepEqual(Missing.Registered, [InstallDirectory]);
        assert.deepEqual(Missing.Unregistered, []);

        // 설치해 둔 것이 있고 PATH에도 있다: 아무것도 하지 않는다 (PowerShell도 띄우지 않는다).
        const Listed = new TestNodeJs(Unreachable);

        await WithProcessPath(['C:\\Windows\\System32', `${InstallDirectory}\\`], () => Listed.Reconcile(() => undefined));
        assert.deepEqual(Listed.Registered, []);
        assert.deepEqual(Listed.Unregistered, []);

        // 지우다가 끊겨 폴더는 없는데 PATH에 남았다: 뺀다.
        fs.rmSync(InstallDirectory, { recursive: true, force: true });

        const Dangling = new TestNodeJs(Unreachable);

        await WithProcessPath(['C:\\Windows\\System32', InstallDirectory], () => Dangling.Reconcile(() => undefined));
        assert.deepEqual(Dangling.Registered, []);
        assert.deepEqual(Dangling.Unregistered, [InstallDirectory]);
    });
});

test('맞추기는 새것으로 바꾸다가 끊긴 임시 폴더에 남은 이전 설치를 제자리로 되돌린 뒤에 지운다', { skip: IsWindows === false }, async () =>
{
    // 바꾸기는 이전 설치를 임시 폴더의 previous로 옮긴 뒤 새것을 놓는다. 그 사이에 끊기면 설치 자리가 비고 쓰던 설치는 임시 폴더 안에만 있다.
    await WithHome(async (Directory) =>
    {
        const Develop = path.join(Directory, 'develop');
        const InstallDirectory = path.join(Develop, 'nodejs');
        const Leftover = path.join(Develop, '.node-install-abc');
        const Messages: ToolMessage[] = [];

        fs.mkdirSync(path.join(Leftover, 'previous'), { recursive: true });
        fs.writeFileSync(path.join(Leftover, 'previous', 'node.exe'), 'old');
        fs.mkdirSync(path.join(Leftover, 'extracted', 'node-v99.0.0-win-x64'), { recursive: true });

        const Tool = new TestNodeJs(Unreachable);

        await WithProcessPath([], () => Tool.Reconcile((Message) => Messages.push(Message)));

        assert.equal(fs.readFileSync(path.join(InstallDirectory, 'node.exe'), 'utf8'), 'old');
        assert.deepEqual(fs.readdirSync(Develop), ['nodejs']);
        assert.deepEqual(Messages.map((Message) => Message.Key), ['RemovingLeftover', 'RestoringPrevious']);
        // 되돌린 설치는 이 프로그램이 설치해 둔 것이므로 PATH에도 넣는다.
        assert.deepEqual(Tool.Registered, [InstallDirectory]);
    });
});

test('맞추기는 쓰는 중이라 지우지 못한 임시 폴더를 그대로 두고, 다음에 다시 지운다', { skip: IsWindows === false }, async () =>
{
    await WithHome(async (Directory) =>
    {
        const Develop = path.join(Directory, 'develop');
        const Leftover = path.join(Develop, '.node-remove-1792166634688');
        const Messages: ToolMessage[] = [];

        await WithProcessPath([], async () =>
        {
            await WithRunningProgram(Leftover, 'node.exe', async () =>
            {
                await new TestNodeJs(Unreachable).Reconcile((Message) => Messages.push(Message));
                assert.equal(fs.existsSync(path.join(Leftover, 'node.exe')), true);
                assert.deepEqual(Messages.map((Message) => Message.Key), ['RemovingLeftover', 'WorkFolderLeft']);
            });

            await new TestNodeJs(Unreachable).Reconcile(() => undefined);
        });

        assert.deepEqual(fs.readdirSync(Develop), []);
    });
});

test('요구 범위를 모르면 Node.js는 최소 버전 이상의 가장 새 LTS를 고른다', () =>
{
    assert.equal(new NodeJs().SelectRelease(NodeIndex(), NoRequirement), 'v24.5.0');
    assert.equal(new NodeJs().SelectRelease(NodeIndex(), Node22Only), 'v22.20.0');
    assert.throws(() => new NodeJs().SelectRelease(NodeIndex(), { NodeRequirement: { Ranges: [], Minimum: '40.0.0' } }), ToolInstallError);
    assert.throws(() => new NodeJs().SelectRelease({ not: 'a list' }, NoRequirement), ToolInstallError);
});

test('SHA-256이 다르면 설치하지 않고 아무것도 남기지 않는다', { skip: IsWindows === false }, async () =>
{
    await WithHome(async (Directory) =>
    {
        const Zip = CreateZip(Directory, { 'node-v22.20.0-win-x64/node.exe': 'new' });

        await WithServer(() => ({
            '/node/index.json': JSON.stringify(NodeIndex()),
            '/node/v22.20.0/SHASUMS256.txt': `${'a'.repeat(64)}  node-v22.20.0-win-x64.zip\n`,
            '/node/v22.20.0/node-v22.20.0-win-x64.zip': Zip,
        }), async (BaseUrl) =>
        {
            const Tool = new TestNodeJs(BaseUrl);

            await assert.rejects(Tool.Install(NotFound, Node22Only, CreateRun([])), StoppedWith('Sha256Mismatch'));
            assert.equal(fs.existsSync(path.join(Directory, 'develop', 'nodejs')), false);
            assert.deepEqual(fs.readdirSync(path.join(Directory, 'develop')), []);
            assert.deepEqual(Tool.Registered, []);
        });
    });
});

test('설치할 자리에 다른 파일이 있으면 받기 전에 멈추고 덮어쓰지 않는다', { skip: IsWindows === false }, async () =>
{
    await WithHome(async (Directory) =>
    {
        const InstallDirectory = path.join(Directory, 'develop', 'git');

        fs.mkdirSync(InstallDirectory, { recursive: true });
        fs.writeFileSync(path.join(InstallDirectory, 'notes.txt'), 'keep');

        // 받으러 가면 실패하는 주소다. 받기 전에 멈추므로 그 실패가 아니라 덮어쓰지 않는다는 말이 나와야 한다.
        await assert.rejects(new TestGit(Unreachable).Install(NotFound, NoRequirement, CreateRun([])), StoppedWith('InstallFolderTaken'));
        assert.equal(fs.readFileSync(path.join(InstallDirectory, 'notes.txt'), 'utf8'), 'keep');
    });
});

test('Git은 PortableGit을 받아 스스로 풀게 하고, 마무리 스크립트가 끝났는지 본다', { skip: IsWindows === false }, async () =>
{
    // 실제 PortableGit 대신, 받은 파일을 실행하는 명령을 받아 적고 그 명령이 할 일을 흉내 낸다.
    // 실제 PortableGit은 풀고 나서 post-install.bat을 스스로 돌리고, 그 스크립트는 끝에서 자기 파일을 지운다.
    // 그래서 마무리가 끝난 풀기는 cmd\git.exe만 남기고, 끝나지 않은 풀기는 post-install.bat도 남긴다.
    const Payload = Buffer.from('portable git');
    const Recorded: string[][] = [];
    const CreateRunner = (IsPostInstallFinished: boolean): CommandRunner => ({
        Run: async (Command: string[]) =>
        {
            Recorded.push(Command);
            const Output = Command[1].slice('-o'.length);

            fs.mkdirSync(path.join(Output, 'cmd'), { recursive: true });
            fs.writeFileSync(path.join(Output, 'cmd', 'git.exe'), 'git');

            if (IsPostInstallFinished === false)
            {
                fs.writeFileSync(path.join(Output, 'post-install.bat'), '@echo off');
            }
        },
        ThrowIfCancelled: () => undefined,
    });

    await WithHome(async (Directory) =>
    {
        await WithServer((BaseUrl) => ({
            '/git/latest': JSON.stringify({
                assets: [
                    { name: 'Git-9.9.9-64-bit.exe', browser_download_url: `${BaseUrl}git/installer`, digest: `sha256:${'1'.repeat(64)}` },
                    { name: 'PortableGit-9.9.9-64-bit.7z.exe', browser_download_url: `${BaseUrl}git/PortableGit-9.9.9-64-bit.7z.exe`, digest: `sha256:${Sha256(Payload)}` },
                ],
            }),
            '/git/PortableGit-9.9.9-64-bit.7z.exe': Payload,
        }), async (BaseUrl) =>
        {
            // 마무리 스크립트가 끝나지 않으면 설치 자리에 놓지 않는다.
            await assert.rejects(new TestGit(BaseUrl).Install(NotFound, NoRequirement, CreateRun([], CreateRunner(false))), StoppedWith('GitPostInstallUnfinished'));
            assert.equal(fs.existsSync(path.join(Directory, 'develop', 'git')), false);

            Recorded.length = 0;

            const Tool = new TestGit(BaseUrl);

            await Tool.Install(NotFound, NoRequirement, CreateRun([], CreateRunner(true)));

            assert.equal(Recorded.length, 1);
            assert.match(Recorded[0][0], /PortableGit-9\.9\.9-64-bit\.7z\.exe$/);
            assert.deepEqual(Recorded[0].slice(2), ['-y']);
            assert.match(Recorded[0][1], /^-o.+extracted$/);
            assert.equal(fs.readFileSync(path.join(Directory, 'develop', 'git', 'cmd', 'git.exe'), 'utf8'), 'git');
            assert.deepEqual(Tool.Registered, [path.join(Directory, 'develop', 'git', 'cmd')]);
            assert.deepEqual(fs.readdirSync(path.join(Directory, 'develop')), ['git']);
        });
    });
});

// Flutter의 공식 릴리스 목록 흉내.
function FlutterManifest(Sha256Value: string, Archive: string = 'stable/windows/flutter_windows_test-stable.zip'): unknown
{
    return {
        current_release: { stable: 'abc123', beta: 'zzz' },
        releases: [
            { hash: 'zzz', channel: 'beta', version: '9.9.9-beta', archive: 'beta/windows/other.zip', sha256: 'ffff' },
            { hash: 'abc123', channel: 'stable', version: '3.99.0', archive: Archive, sha256: Sha256Value },
        ],
    };
}

test('Flutter는 릴리스 목록에서 현재 stable을 고르고, 이상한 경로는 거절한다', () =>
{
    const Tool = new Flutter();

    assert.deepEqual(Tool.SelectStableRelease(FlutterManifest('ABCDEF')), {
        Version: '3.99.0',
        Archive: 'stable/windows/flutter_windows_test-stable.zip',
        Sha256: 'abcdef',
    });
    assert.throws(() => Tool.SelectStableRelease({}), ToolInstallError);
    assert.throws(() => Tool.SelectStableRelease({ current_release: { stable: 'none' }, releases: [] }), ToolInstallError);

    for (const Archive of ['../outside.zip', '/absolute.zip', 'https://example.com/x.zip', 'stable\\windows\\x.zip'])
    {
        assert.throws(() => Tool.SelectStableRelease(FlutterManifest('aa', Archive)), ToolInstallError, Archive);
    }
});

test('Flutter는 받아 풀고 PATH에 넣은 뒤 한 번 실행해 둔다', { skip: IsWindows === false }, async () =>
{
    await WithHome(async (Directory) =>
    {
        // 실행하면 아무것도 하지 않고 0으로 끝나는 flutter.bat
        const Zip = CreateZip(Directory, { 'flutter/bin/flutter.bat': '@echo off\r\n' });

        await WithServer(() => ({
            '/flutter/releases_windows.json': JSON.stringify(FlutterManifest(Sha256(Zip))),
            '/flutter/stable/windows/flutter_windows_test-stable.zip': Zip,
        }), async (BaseUrl) =>
        {
            const Tool = new TestFlutter(BaseUrl);
            const Messages: ToolMessage[] = [];
            const BinDirectory = path.join(Directory, 'develop', 'flutter', 'bin');

            await Tool.Install(NotFound, NoRequirement, CreateRun(Messages));

            assert.ok(fs.existsSync(path.join(BinDirectory, 'flutter.bat')));
            assert.deepEqual(Tool.Registered, [BinDirectory]);
            assert.deepEqual(Messages.find((Message) => Message.Key === 'ChosenVersion'), { Key: 'ChosenVersion', Tool: 'Flutter SDK', Version: 'stable 3.99.0' });
            assert.ok(Messages.some((Message) => Message.Key === 'DownloadedPercent' && Message.Percent === 100));
            assert.ok(Messages.some((Message) => Message.Key === 'Running' && Message.Step === 'FirstRun' && Message.Command.endsWith('flutter.bat --version')));
            assert.deepEqual(fs.readdirSync(path.join(Directory, 'develop')), ['flutter']);
        });
    });
});

test('이 프로그램이 풀어 둔 Flutter SDK가 PATH에서만 빠졌으면 다시 받지 않고 PATH에만 넣는다', { skip: IsWindows === false }, async () =>
{
    await WithHome(async (Directory) =>
    {
        const SavedPath = process.env.PATH;
        const BinDirectory = path.join(Directory, 'develop', 'flutter', 'bin');

        fs.mkdirSync(BinDirectory, { recursive: true });
        fs.writeFileSync(path.join(BinDirectory, 'flutter.bat'), '@echo off\r\n');

        try
        {
            // 이 PC에 깔린 Flutter가 PATH에서 먼저 잡히지 않게, PATH에는 Windows의 기본 폴더만 둔다.
            process.env.PATH = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32');

            const Tool = new TestFlutter(Unreachable);

            await Tool.Find();

            const Judgement = Tool.Judge(NoRequirement);

            assert.deepEqual(Judgement.Issue, { Key: 'Unlisted', Folder: BinDirectory });
            assert.equal(Tool.GetInstallBlockReason(Judgement), null);

            // 받으러 가면 실패하는 주소다. PATH에만 넣으므로 성공한다.
            await Tool.Install(Judgement, NoRequirement, CreateRun([]));
            assert.deepEqual(Tool.Registered, [BinDirectory]);
        }
        finally
        {
            process.env.PATH = SavedPath;
        }
    });
});
