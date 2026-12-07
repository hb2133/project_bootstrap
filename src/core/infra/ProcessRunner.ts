import { spawn } from 'child_process';
import type { ChildProcess } from 'child_process';
import fs from 'fs';
import path from 'path';
import { CommandFailedError, MissingToolError, RunCancelledError } from '@/core/infra/ProcessErrors';

// 외부 명령 실행기의 계약. 아래의 ProcessRunner가 구현하고, 테스트는 받아 적는 것으로 바꿔 끼운다.
export interface CommandRunner
{
    Run(Command: string[], Cwd: string, OnLine: (Line: string) => void): Promise<void>;
    ThrowIfCancelled(): void;
}

// oxlint-disable-next-line no-control-regex
const AnsiEscapePattern = /\x1B\[[0-?]*[ -/]*[@-~]/g;
const LineBreakPattern = /\r\n|\n|\r/;
const CmdMetaCharPattern = /([()\][%!^"`<>&|;, *?])/g;

// Windows에서 확장자 없이 부르는 명령의 실제 파일 이름.
const WindowsAliases: Record<string, string> = {
    npx: 'npx.cmd',
    npm: 'npm.cmd',
    flutter: 'flutter.bat',
};

const NpmCliScripts: Record<string, string> = {
    'npm.cmd': 'npm-cli.js',
    'npx.cmd': 'npx-cli.js',
};

const IsWindows = process.platform === 'win32';

function IsExistingFile(Candidate: string): boolean
{
    try
    {
        return fs.statSync(Candidate).isFile();
    }
    catch
    {
        // Windows의 앱 실행 별칭(Microsoft Store 앱이 사용자 폴더에 놓는 이름표)은 stat이 거부되지만 실행은 된다.
        try
        {
            return IsWindows && fs.lstatSync(Candidate).isSymbolicLink();
        }
        catch
        {
            return false;
        }
    }
}

// PATH에서 실행 파일을 찾는다. 찾지 못하면 null. 절대 경로를 주면 그 파일만 확인한다.
// Directories를 주면 PATH 대신 그 폴더들에서 찾는다. Windows에서 확장자 없이 주면 PATHEXT의 확장자를 붙여 본다 (git → git.exe, npm → npm.cmd).
export function FindExecutable(Name: string, Directories?: string[]): string | null
{
    if (path.isAbsolute(Name))
    {
        return IsExistingFile(Name) ? Name : null;
    }

    // PATHEXT는 대문자(.EXE)로 적혀 있다. 찾은 경로가 화면과 로그에 그대로 보이므로 소문자로 붙인다. Windows는 대소문자를 가리지 않는다.
    const Extensions = IsWindows && path.extname(Name) === ''
        ? (process.env.PATHEXT ?? '.COM;.EXE;.BAT;.CMD').split(';').filter((Extension) => Extension !== '').map((Extension) => Extension.toLowerCase())
        : [''];
    const SearchDirectories = Directories ?? (process.env.PATH ?? '').split(path.delimiter).filter((Directory) => Directory !== '');

    for (const Directory of SearchDirectories)
    {
        for (const Extension of Extensions)
        {
            const Candidate = path.join(Directory, Name + Extension);

            if (IsExistingFile(Candidate))
            {
                return Candidate;
            }
        }
    }

    return null;
}

export function ResolvePlatformExecutable(Name: string): string
{
    return IsWindows ? (WindowsAliases[Name] ?? Name) : Name;
}


// cmd.exe로 넘기는 인자를 안전하게 감싼다. 프로젝트 이름에 &, % 같은 문자가 있어도 명령으로 해석되지 않는다.
function EscapeCmdArgument(Argument: string): string
{
    const Quoted = `"${Argument.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\*)$/, '$1$1')}"`;

    return Quoted.replace(CmdMetaCharPattern, '^$1');
}

function EscapeCmdCommand(Command: string): string
{
    return Command.replace(CmdMetaCharPattern, '^$1');
}

type SpawnPlan = {
    File: string;
    Args: string[];
    Verbatim: boolean;
};

function BuildSpawnPlan(Resolved: string, Args: string[]): SpawnPlan
{
    const Extension = path.extname(Resolved).toLowerCase();

    if (IsWindows === false || (Extension !== '.cmd' && Extension !== '.bat'))
    {
        return { File: Resolved, Args, Verbatim: false };
    }

    // npm, npx는 배치 파일을 거치지 않고 node로 직접 실행한다.
    const CliScript = NpmCliScripts[path.basename(Resolved).toLowerCase()];
    const NodeDirectory = path.dirname(Resolved);
    const NodeExecutable = path.join(NodeDirectory, 'node.exe');
    const CliPath = CliScript == null ? null : path.join(NodeDirectory, 'node_modules', 'npm', 'bin', CliScript);

    if (CliPath != null && IsExistingFile(CliPath) && IsExistingFile(NodeExecutable))
    {
        return { File: NodeExecutable, Args: [CliPath, ...Args], Verbatim: false };
    }

    const CommandLine = [EscapeCmdCommand(Resolved), ...Args.map(EscapeCmdArgument)].join(' ');

    return {
        File: process.env.ComSpec ?? 'cmd.exe',
        Args: ['/d', '/s', '/c', `"${CommandLine}"`],
        Verbatim: true,
    };
}

function BuildEnvironment(): NodeJS.ProcessEnv
{
    const Defaults: Record<string, string> = {
        CI: '1',
        NO_COLOR: '1',
        FORCE_COLOR: '0',
        npm_config_audit: 'false',
        npm_config_fund: 'false',
        npm_config_progress: 'false',
    };

    return { ...Defaults, ...process.env };
}

// 명령과 그 아래에서 띄운 프로그램까지 끝낸다. 배치 파일은 cmd.exe가 띄우므로 cmd.exe만 끝내면 그 아래가 남는다.
function KillProcessTree(Child: ChildProcess): void
{
    if (Child.pid == null)
    {
        return;
    }

    if (IsWindows)
    {
        spawn('taskkill', ['/pid', String(Child.pid), '/T', '/F'], { windowsHide: true });
        return;
    }

    Child.kill('SIGTERM');
}

// 명령을 끝까지 실행하고 출력(표준 출력과 표준 오류)을 돌려준다. 실행하지 못했거나, 0이 아닌 코드로 끝났거나, 제한 시간을 넘기면 null.
// 도구가 답하는지, Git이 작성자를 정할 수 있는지처럼 짧은 명령에 쓴다. 기다리는 동안 이 프로세스를 멈추지 않는다. 배치 파일(.cmd, .bat)도 실행한다.
// Cwd를 주면 그 폴더에서 실행한다.
export function CaptureCommand(Executable: string, Args: string[], TimeoutMs: number, Cwd?: string): Promise<string | null>
{
    const Plan = BuildSpawnPlan(Executable, Args);

    return new Promise<string | null>((Resolve) =>
    {
        const Child = spawn(Plan.File, Plan.Args, {
            cwd: Cwd,
            env: BuildEnvironment(),
            stdio: ['ignore', 'pipe', 'pipe'],
            windowsHide: true,
            windowsVerbatimArguments: Plan.Verbatim,
        });
        let Output = '';
        let IsSettled = false;

        const Settle = (Value: string | null) =>
        {
            if (IsSettled)
            {
                return;
            }

            IsSettled = true;
            clearTimeout(Timer);
            Resolve(Value);
        };

        const Timer = setTimeout(() =>
        {
            KillProcessTree(Child);
            Settle(null);
        }, TimeoutMs);

        Child.stdout?.setEncoding('utf8');
        Child.stdout?.on('data', (Chunk: string) =>
        {
            Output += Chunk;
        });
        Child.stderr?.setEncoding('utf8');
        Child.stderr?.on('data', (Chunk: string) =>
        {
            Output += Chunk;
        });
        Child.on('error', () => Settle(null));
        Child.on('close', (ExitCode: number | null) =>
        {
            if (ExitCode === 0)
            {
                Settle(Output);
                return;
            }

            Settle(null);
        });
    });
}

// 외부 명령(npx, npm, flutter, git)을 실행하고 출력을 줄 단위로 넘겨준다.
export class ProcessRunner implements CommandRunner
{
    private CurrentChild: ChildProcess | null = null;
    private IsCancelled = false;

    public ThrowIfCancelled(): void
    {
        if (this.IsCancelled)
        {
            throw new RunCancelledError();
        }
    }

    public Run(Command: string[], Cwd: string, OnLine: (Line: string) => void): Promise<void>
    {
        this.ThrowIfCancelled();

        const Executable = ResolvePlatformExecutable(Command[0]);
        const Resolved = FindExecutable(Executable);

        if (Resolved == null)
        {
            throw new MissingToolError(
                `Could not find executable '${Executable}' in PATH. `
                + 'Check that the required tool is installed and available in your terminal PATH.',
            );
        }

        const Plan = BuildSpawnPlan(Resolved, Command.slice(1));

        return new Promise<void>((Resolve, Reject) =>
        {
            const Child = spawn(Plan.File, Plan.Args, {
                cwd: Cwd,
                env: BuildEnvironment(),
                stdio: ['ignore', 'pipe', 'pipe'],
                windowsHide: true,
                windowsVerbatimArguments: Plan.Verbatim,
            });
            let IsSettled = false;

            this.CurrentChild = Child;

            const EmitLine = (Text: string) =>
            {
                const Cleaned = Text.replace(AnsiEscapePattern, '').trimEnd();

                if (Cleaned.trim() !== '')
                {
                    OnLine(Cleaned);
                }
            };

            const Attach = (Stream: NodeJS.ReadableStream | null) =>
            {
                if (Stream == null)
                {
                    return;
                }

                let Pending = '';

                Stream.setEncoding('utf8');
                Stream.on('data', (Chunk: string) =>
                {
                    const Parts = (Pending + Chunk).split(LineBreakPattern);

                    Pending = Parts.pop() ?? '';
                    Parts.forEach(EmitLine);
                });
                Stream.on('end', () =>
                {
                    EmitLine(Pending);
                    Pending = '';
                });
            };

            const Settle = (Problem: Error | null) =>
            {
                if (IsSettled)
                {
                    return;
                }

                IsSettled = true;

                // 여러 명령을 한꺼번에 돌릴 수 있다. 먼저 끝난 명령이 아직 도는 명령의 기록을 지우면 취소가 그 명령을 끝내지 못한다.
                if (this.CurrentChild === Child)
                {
                    this.CurrentChild = null;
                }

                if (this.IsCancelled)
                {
                    Reject(new RunCancelledError());
                }
                else if (Problem != null)
                {
                    Reject(Problem);
                }
                else
                {
                    Resolve();
                }
            };

            Attach(Child.stdout);
            Attach(Child.stderr);

            Child.on('error', (Problem: Error) =>
            {
                Settle(new MissingToolError(`Failed to start '${Executable}': ${Problem.message}`));
            });
            Child.on('close', (ExitCode: number | null) =>
            {
                Settle(ExitCode === 0 ? null : new CommandFailedError(Command, ExitCode));
            });
        });
    }

    // 실행 중인 명령을 하위 프로세스까지 끝내고, 이후 단계도 진행되지 않게 한다.
    public Cancel(): void
    {
        this.IsCancelled = true;

        const Child = this.CurrentChild;

        if (Child == null)
        {
            return;
        }

        KillProcessTree(Child);
    }
}
