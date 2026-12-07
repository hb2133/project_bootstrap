import {
    CreateTempDirectory,
    EnsureDirectory,
    IsInsideDirectory,
    JoinPath,
    ListDirectory,
    MovePathWithRetry,
    ParentDirectory,
    PathExists,
    RemoveDirectory,
} from '@/core/infra/FileSystemAdapter';
import { RunCancelledError } from '@/core/infra/ProcessErrors';
import { CaptureCommand, FindExecutable } from '@/core/infra/ProcessRunner';
import type { CommandRunner } from '@/core/infra/ProcessRunner';
import { ComputeSha256, DownloadFile, FetchJson, FetchText } from '@/core/infra/WebDownload';
import { FindProcessesUnder } from '@/core/infra/WindowsProcesses';
import { AddToUserPath, IsOnProcessPath, RefreshProcessPath, RemoveFromUserPath, ResolveEnvironmentPath } from '@/core/infra/WindowsUserPath';
import type { ToolMessage, ToolProcess, ToolStep } from '@/define/MessageTypes';
import type { ToolId } from '@/define/ToolTypes';
import type { NodeRequirement } from '@/managers/node_requirement_manager/NodeRequirementManagerTypes';
import { DescribeVersionIssue, FindVersionText, IsInstalledButOlder } from '@/managers/tool_install_manager/tools/ToolVersionRules';
import type { SemanticVersion } from '@/managers/tool_install_manager/tools/ToolVersionRules';

const IsWindows = process.platform === 'win32';
const BytesPerMegabyte = 1024 * 1024;
// 새것으로 바꿀 때 이전 설치를 잠깐 옮겨 두는 곳의 이름 (설치의 임시 폴더 안).
const PreviousFolderName = 'previous';
// 전체 크기를 모를 때는 이만큼 받을 때마다 한 줄을 남긴다.
const UnknownSizeReportBytes = 16 * BytesPerMegabyte;

// 폴더 하나를 "환경 변수가 가리키는 곳 아래의 경로"로 적는다.
// 사용자와 PC마다 달라지는 위치(사용자 폴더 등)를 값으로 적어 두지 않기 위해서다.
export interface ToolDirectory
{
    // 기준이 되는 환경 변수의 이름 (예: ProgramFiles, USERPROFILE).
    BaseVariable: string;
    // 그 아래의 경로. 폴더 이름을 하나씩 적는다.
    Segments: string[];
}

// 이번에 만들 프로젝트의 설정 중, 어떤 도구가 필요한지를 가르는 것.
export interface ToolNeedOptions
{
    // 프레임워크 초기화를 하는지.
    InitFramework: boolean;
    // Git 저장소를 만드는지.
    Git: boolean;
}

// 판정과 설치에 필요한 바깥 정보. 도구가 스스로 알 수 없는 것만 넣는다.
export interface ToolJudgeContext
{
    // 지금 설정으로 만들 때 Node.js가 맞춰야 하는 조건. Node.js만 본다. 알아내지 못했으면 null.
    NodeRequirement: NodeRequirement | null;
}

// 판정의 결과.
export interface ToolJudgement
{
    // 준비되어 있으면 null, 아니면 무엇이 문제인지.
    Issue: ToolMessage | null;
    // 명령은 답하지만 버전이 낮다. true면 설치가 아니라 올리기다.
    IsOutdated: boolean;
}

// 설치할 때 함께 받는 것.
export interface ToolInstallRun
{
    // 외부 명령을 실행하는 실행기. 사용자의 취소도 이것으로 받는다.
    Runner: CommandRunner;
    // 설치에서 하는 일을 하나씩 알린다. 글로 바꾸는 것은 받는 쪽(화면, 명령)이 한다.
    OnMessage: (Message: ToolMessage) => void;
    // 진행률(0~1). 알 수 없는 구간에서는 null.
    OnProgress: (Ratio: number | null) => void;
}

// 설치나 지우기를 하다가 멈출 때 던진다. 멈춘 까닭은 Reason에 값으로 담는다. 글로 바꾸는 것은 받는 쪽이 한다.
export class ToolInstallError extends Error
{
    public readonly Reason: ToolMessage;

    public constructor(Reason: ToolMessage)
    {
        super(`ToolInstallError: ${Reason.Key}`);
        this.Reason = Reason;
    }
}

// 찾기에서 알아낸 이 도구의 자리. 판정과 달리 만들 프로젝트와 무관하다.
//   ready       PATH에서 찾았고 확인 명령이 모두 답함
//   missing     PATH에도, 설치돼 있을 만한 폴더에도 없음
//   unanswered  PATH에서 찾았는데 답하지 않음
//   unlisted    PATH에는 없지만 설치돼 있을 만한 폴더에 있음
export type ToolPresence = 'ready' | 'missing' | 'unanswered' | 'unlisted';

// 상태 창과 명령의 답에 보여 줄 이 도구의 모습.
export interface ToolInspection
{
    Presence: ToolPresence;
    // 보여 줄 버전 숫자 (예: 24.19.0). 답을 받지 못했거나 읽지 못했으면 null.
    Version: string | null;
    // 잡힌 실행 파일이나 폴더. 아무 데도 없으면 null.
    Location: string | null;
    // 이 프로그램이 설치해 둔 것이 설치 폴더에 있는지.
    IsInstalledHere: boolean;
    // 지우기를 할 수 있는지. 이 프로그램이 설치해 둔 것이 있고 Windows일 때만 된다.
    CanUninstall: boolean;
    // 이 프로그램이 설치하는 폴더와, 그중 PATH에 넣는 폴더. 정하지 못하면 null.
    InstallFolder: string | null;
    PathFolder: string | null;
}

// GitHub 릴리스 정보에서 고른 파일 하나.
export interface ReleaseAsset
{
    Name: string;
    Url: string;
    Sha256: string;
}

// 받아 온 JSON의 값이 객체인지.
export function IsRecord(Value: unknown): Value is Record<string, unknown>
{
    return typeof Value === 'object' && Value !== null && Array.isArray(Value) === false;
}

// 프로젝트를 만들 때 준비되어 있어야 하는 도구 하나. 도구마다 상속하고, 클래스의 이름이 곧 그 도구다.
// 확인 명령, 설치하는 곳, 받아 오는 주소처럼 한 도구에 대한 사실은 그 도구의 클래스 한 곳에 필드로 모은다.
// 여기에 선언한 필드는 모든 도구가 채운다. 한 도구에만 있는 사실(받아 오는 주소 등)은 그 도구의 클래스에 더 적는다.
// 도구는 문장을 만들지 않는다. 판정의 까닭, 진행, 실패는 값(ToolMessage)으로 알리고, 화면과 명령이 각자의 말로 바꾼다.
export abstract class RequiredTool
{
    public abstract readonly Id: ToolId;
    // 화면과 로그에 보이는 이름.
    public abstract readonly Name: string;
    // 화면 안내에 쓰는 짧은 이름.
    public abstract readonly ShortName: string;
    // 이 도구가 있다고 보려면 아래 명령이 모두 답해야 한다. 터미널에서 치는 그대로 적는다. 첫 명령의 답에서 버전을 읽는다.
    public abstract readonly CheckCommands: string[][];
    // 이 버전보다 낮으면 준비되지 않은 것으로 본다. 버전을 보지 않는 도구는 null.
    public abstract readonly MinimumVersion: SemanticVersion | null;
    // 이 프로그램이 직접 설치하는 곳.
    public abstract readonly InstallDirectory: ToolDirectory;
    // 그중 PATH에 넣는 폴더. 확인 명령의 실행 파일이 여기에 놓인다.
    public abstract readonly PathDirectory: ToolDirectory;
    // 설치 폴더에 이 파일(설치 폴더 기준의 경로)이 있으면 이 프로그램이 설치해 둔 것으로 본다.
    // 설치 자리에 다른 것이 들어 있는지 볼 때와, 지울 때 쓴다.
    public abstract readonly InstalledFile: string;
    // 다른 방법으로 설치했을 때 흔히 놓이는 곳. 명령이 PATH에 없을 때 "설치돼 있는데 PATH에 없다"고 알리는 데만 쓴다.
    public abstract readonly OtherDirectories: ToolDirectory[];
    // 사람이 직접 설치할 때 보는 공식 설치 안내의 주소.
    public abstract readonly GuideUrl: string;

    // 이 도구가 필요해지면 함께 필요해지는 도구. 없으면 빈 목록.
    public readonly DependsOn: ToolId[] = [];

    // 아래는 찾기에서 이 PC에 대해 알아낸 것이다. 찾기를 할 때마다 덮어쓴다.
    // 여러 타입의 표가 같은 객체를 가리키므로, 한 번 알아낸 것을 모든 타입이 같이 쓴다.

    // 확인 명령을 PATH에서 찾아 모두 답을 받았으면 그 실행 파일들. CheckCommands와 같은 순서다. 아니면 null.
    protected Found: string[] | null = null;
    // 첫 확인 명령의 답. 버전을 여기서 읽는다. 답을 받지 못했으면 null.
    protected VersionOutput: string | null = null;
    // PATH에서 찾았는데 답하지 않은 실행 파일. 없으면 null.
    protected Unanswered: string | null = null;
    // PATH에는 없지만 설치돼 있는 폴더(PathDirectory나 OtherDirectories 가운데 하나). 없으면 null.
    protected Unlisted: string | null = null;

    // 확인 명령의 답을 기다리는 시간.
    protected readonly CheckTimeoutMs: number = 10_000;

    public get IsFound(): boolean
    {
        return this.Found != null;
    }

    // 확인 명령의 이름. 화면과 명령의 답에 보인다.
    public get Commands(): string[]
    {
        return this.CheckCommands.map((Command) => Command[0]);
    }

    // 이번 설정에서 이 도구가 필요한지. 도구마다 적는다.
    public abstract IsNeeded(Options: ToolNeedOptions): boolean;

    // 아래는 모든 도구가 똑같이 거치는 일곱 단계다. 어느 단계를 언제 부르는지는 Manager가 쥔다 (ToolInstallManager).
    // 도구의 클래스는 일곱 단계를 모두 적는다. 여기의 기본 동작과 다를 것이 없는 단계는 super만 부른다.
    // 그래서 어느 도구의 파일을 열어도 같은 일곱 칸이 같은 순서로 보이고, 그 도구만의 사정은 해당 칸에 적는다.
    // 1과 5는 이 PC를 들여다보고, 2와 3은 알아낸 것으로 판단만 하고, 4와 7은 이 PC를 바꾼다.
    // 7(지우기)은 프로젝트를 만드는 흐름에서는 부르지 않는다. 도구 상태 창과 명령(Tool.Reset)이 부른다.

    // 1. 찾기. 확인 명령을 PATH에서 찾아 실제로 실행해 본다. 모두 답해야 이 도구가 있는 것으로 본다.
    // PATH에서 찾지 못하면, 설치돼 있을 만한 폴더에 실행 파일이 있는지만 본다. 거기서 찾은 것은 쓰지 않고 안내에만 쓴다.
    public async Find(): Promise<void>
    {
        this.Found = null;
        this.VersionOutput = null;
        this.Unanswered = null;
        this.Unlisted = null;

        const Located: string[] = [];

        for (const Command of this.CheckCommands)
        {
            const Executable = FindExecutable(Command[0]);

            // 첫 명령부터 없으면 이 도구가 PATH에 없는 것이다. 설치돼 있을 만한 폴더를 본다.
            if (Executable == null && Located.length === 0)
            {
                this.Unlisted = this.FindUnlistedDirectory();
                return;
            }

            // 첫 명령은 있는데 뒤의 명령이 없으면 (node는 있는데 npm이 없다) 그 설치가 덜 된 것이다. 첫 명령 옆의 그 이름을 답하지 않은 것으로 적는다.
            if (Executable == null)
            {
                this.Unanswered = JoinPath(ParentDirectory(Located[0]), Command[0]);
                return;
            }

            const Output = await CaptureCommand(Executable, Command.slice(1), this.CheckTimeoutMs);

            if (Output == null)
            {
                this.Unanswered = Executable;
                return;
            }

            if (Located.length === 0)
            {
                this.VersionOutput = Output;
            }

            Located.push(Executable);
        }

        this.Found = Located;
    }

    // 2. 판정. 찾기에서 알아낸 것으로 준비됐는지 정한다. 여기서는 이 PC를 들여다보지 않는다.
    public Judge(Context: ToolJudgeContext): ToolJudgement
    {
        void Context;

        if (this.Found == null)
        {
            if (this.Unanswered != null)
            {
                return { Issue: { Key: 'Unanswered', Path: this.Unanswered }, IsOutdated: false };
            }

            if (this.Unlisted != null)
            {
                return { Issue: { Key: 'Unlisted', Folder: this.Unlisted }, IsOutdated: false };
            }

            return { Issue: { Key: 'NotFound' }, IsOutdated: false };
        }

        if (this.MinimumVersion == null)
        {
            return { Issue: null, IsOutdated: false };
        }

        return {
            Issue: DescribeVersionIssue(this.VersionOutput, this.MinimumVersion),
            IsOutdated: IsInstalledButOlder(this.VersionOutput, this.MinimumVersion),
        };
    }

    // 3. 설치 가능 여부. 준비되지 않은 도구를 이 PC에 자동으로 설치할 수 있으면 null, 없으면 그 까닭.
    // 이 프로그램이 설치하지 않은 것은 바꾸지 않는다. 그 위에 또 설치하거나, PATH를 대신 고치거나, 대신 올리지 않는다.
    public GetInstallBlockReason(Judgement: ToolJudgement): ToolMessage | null
    {
        void Judgement;

        if (IsWindows === false)
        {
            return { Key: 'UnsupportedOs' };
        }

        if (this.Unanswered != null && this.IsOwnInstall(this.Unanswered) === false)
        {
            return { Key: 'ForeignUnanswered', Path: this.Unanswered };
        }

        if (this.Unlisted != null && this.IsOwnInstall(this.Unlisted) === false)
        {
            return { Key: 'ForeignUnlisted', Folder: this.Unlisted };
        }

        if (this.Found != null && this.IsOwnInstall(this.Found[0]) === false)
        {
            return { Key: 'ForeignInUse', Path: this.Found[0] };
        }

        return null;
    }

    // 4. 설치 실행. 없으면 설치하고, 이 프로그램이 설치한 것이 낡았거나 망가졌으면 새것으로 바꾼다. 끝나면 돌아오고, 실패하면 예외를 던진다.
    // 받아 오는 곳과 순서는 도구마다 다르므로 기본 동작이 없다.
    public abstract Install(Judgement: ToolJudgement, Context: ToolJudgeContext, Run: ToolInstallRun): Promise<void>;

    // 5. 다시 점검. 설치한 뒤에 찾기와 판정을 다시 한다. 설치가 성공이라고 한 것을 믿지 않는다.
    public async Verify(Context: ToolJudgeContext): Promise<ToolJudgement>
    {
        // 설치하면서 등록한 PATH는 이 프로세스에 아직 없을 수 있다. 다시 읽은 뒤에 찾는다.
        await RefreshProcessPath();
        await this.Find();

        return this.Judge(Context);
    }

    // 6. 직접 설치 안내. 준비되지 않은 채로 끝났을 때, 어느 경우인지와 그 까닭.
    // InstallBlockReason은 자동으로 설치할 수 없었던 까닭이다. 설치를 해 본 경우에는 null.
    // InstallError는 설치가 실패로 끝났을 때의 까닭이다. 실패가 없었으면 null.
    // 사람이 할 일(앱이나 터미널을 다시 열기 등)은 받는 쪽이 경우에 맞춰 적는다.
    public DescribeGuide(Judgement: ToolJudgement, InstallBlockReason: ToolMessage | null, InstallError: ToolMessage | null): ToolMessage
    {
        if (InstallBlockReason != null)
        {
            return { Key: 'GuideBlocked', Tool: this.ShortName, Reason: InstallBlockReason };
        }

        if (InstallError != null)
        {
            return { Key: 'GuideFailed', Tool: this.ShortName, Reason: InstallError };
        }

        // 버전이 모자란 경우에는 앱이나 터미널을 다시 열어도 달라지지 않는다. 그래서 다시 열라는 경우와 나눈다.
        if (Judgement.IsOutdated && Judgement.Issue != null)
        {
            return { Key: 'GuideStillOutdated', Tool: this.ShortName, Issue: Judgement.Issue };
        }

        return { Key: 'GuideStillMissing', Tool: this.ShortName };
    }

    // 7. 지우기. 이 프로그램이 설치한 것만 지운다: 설치 폴더와, 사용자 PATH에 넣은 그 폴더.
    // 다른 방법으로 깔린 것과 시스템 PATH는 건드리지 않는다. 지운 뒤에 찾기를 다시 해야 알아낸 것이 바뀐다.
    public async Uninstall(OnMessage: (Message: ToolMessage) => void): Promise<void>
    {
        const InstallDirectory = this.RequireDirectory(this.InstallDirectory);
        const PathDirectory = this.RequireDirectory(this.PathDirectory);

        if (IsWindows === false)
        {
            throw new ToolInstallError({ Key: 'UnsupportedOs' });
        }

        if (PathExists(JoinPath(InstallDirectory, this.InstalledFile)) === false)
        {
            throw new ToolInstallError({ Key: 'NothingInstalledHere', Folder: InstallDirectory });
        }

        // 그 폴더의 프로그램이 돌고 있으면 여기서 멈춘다. 아무것도 바뀌지 않는다.
        await this.EnsureNotInUse(OnMessage, InstallDirectory);

        // 옆의 임시 이름으로 옮긴다. 확인한 뒤에 실행됐거나 파일을 열어 둔 프로그램이 있어 옮겨지지 않으면 여기서 멈춘다. 이때도 아무것도 바뀌지 않는다.
        const Removed = await this.MoveAside(OnMessage, InstallDirectory);

        try
        {
            // > 사용자 PATH에서 <PATH 폴더> 빼기
            await this.UnregisterUserPath(OnMessage, PathDirectory);
        }
        catch (Problem)
        {
            // PATH를 고치지 못했으면 폴더를 되돌려 놓는다. 반쯤 지운 채로 두지 않는다.
            await MovePathWithRetry(Removed, InstallDirectory);
            throw Problem;
        }

        // > <옆으로 옮겨 둔 설치 폴더> 지우기
        await this.RemoveWorkDirectory(OnMessage, Removed);
    }

    // 맞추기. 이 프로그램이 이 도구를 위해 쓰는 자리를 지금의 PC에 맞춘다. 설치나 지우기가 중간에 끊겼을 때(강제 종료, 정전) 남은 것을 치운다.
    // 단계가 아니다. 찾기 전에 ToolInstallManager가 잠금을 잡고 부른다. 도구마다 다를 것이 없어서 도구의 클래스는 이 칸을 적지 않는다.
    //   남은 임시 폴더(설치의 .<Id>-install-*, 지우기의 .<Id>-remove-*)를 지운다. 쓰는 중이라 지우지 못하면 그대로 두고 다음에 다시 한다.
    //   이 프로그램이 설치해 둔 것이 있는데 이 프로세스의 PATH에 그 폴더가 없으면 사용자 PATH에 넣는다.
    //   이 프로그램이 설치해 둔 것이 없는데 이 프로세스의 PATH에 그 폴더가 있으면 사용자 PATH에서 뺀다 (지우다가 끊긴 경우).
    // 이 프로세스의 PATH로 먼저 보므로, 맞출 것이 없으면 PowerShell을 띄우지 않는다. 다른 방법으로 설치한 것은 건드리지 않는다.
    public async Reconcile(OnMessage: (Message: ToolMessage) => void): Promise<void>
    {
        const InstallDirectory = this.ResolveDirectory(this.InstallDirectory);
        const PathDirectory = this.ResolveDirectory(this.PathDirectory);

        if (IsWindows === false || InstallDirectory == null || PathDirectory == null)
        {
            return;
        }

        const Parent = ParentDirectory(InstallDirectory);

        for (const Name of ListDirectory(Parent))
        {
            if (Name.startsWith(this.InstallWorkPrefix()) || Name.startsWith(this.RemoveWorkPrefix()))
            {
                await this.RemoveLeftover(OnMessage, JoinPath(Parent, Name));
            }
        }

        const IsInstalledHere = PathExists(JoinPath(InstallDirectory, this.InstalledFile));

        if (IsInstalledHere && IsOnProcessPath(PathDirectory) === false)
        {
            await this.RegisterUserPath(OnMessage, PathDirectory);
        }

        if (IsInstalledHere === false && IsOnProcessPath(PathDirectory))
        {
            await this.UnregisterUserPath(OnMessage, PathDirectory);
        }
    }

    // 찾기에서 알아낸 것과 설치 폴더로, 이 도구의 지금 모습을 만든다. 이 PC의 명령은 실행하지 않는다.
    public Inspect(): ToolInspection
    {
        const InstallFolder = this.ResolveDirectory(this.InstallDirectory);
        const PathFolder = this.ResolveDirectory(this.PathDirectory);
        let Presence: ToolPresence = 'missing';
        let Location: string | null = null;
        let IsInstalledHere = false;

        if (this.Found != null)
        {
            Presence = 'ready';
            Location = this.Found[0];
        }
        else if (this.Unanswered != null)
        {
            Presence = 'unanswered';
            Location = this.Unanswered;
        }
        else if (this.Unlisted != null)
        {
            Presence = 'unlisted';
            Location = this.Unlisted;
        }

        if (InstallFolder != null)
        {
            IsInstalledHere = PathExists(JoinPath(InstallFolder, this.InstalledFile));
        }

        return {
            Presence,
            Version: FindVersionText(this.VersionOutput),
            Location,
            IsInstalledHere,
            CanUninstall: IsInstalledHere && IsWindows,
            InstallFolder,
            PathFolder,
        };
    }

    // 아래는 찾기와 설치 칸에서 쓰는 것이다. 무엇을 어떤 순서로 하는지는 도구의 칸에 적고, 여기서는 그 한 가지만 한다.
    // 설치에서 하는 일은 하나씩 알린다 (OnMessage). 받기와 실행은 무엇을 하는지를 단계 이름(ToolStep)으로 받는다.

    // 환경 변수 아래의 경로를 실제 경로로 푼다. 그 환경 변수가 없으면 null.
    protected ResolveDirectory(Directory: ToolDirectory): string | null
    {
        return ResolveEnvironmentPath(Directory.BaseVariable, Directory.Segments);
    }

    // 설치에 쓸 경로. 그 환경 변수가 없는 PC면 설치를 멈춘다.
    protected RequireDirectory(Directory: ToolDirectory): string
    {
        const Resolved = this.ResolveDirectory(Directory);

        if (Resolved == null)
        {
            throw new ToolInstallError({ Key: 'NoInstallFolder', Variable: Directory.BaseVariable });
        }

        return Resolved;
    }

    // 이 경로가 이 프로그램이 설치하는 곳 안에 있는지.
    protected IsOwnInstall(TargetPath: string): boolean
    {
        const InstallDirectory = this.ResolveDirectory(this.InstallDirectory);

        if (InstallDirectory == null)
        {
            return false;
        }

        return IsInsideDirectory(InstallDirectory, TargetPath);
    }

    // 첫 확인 명령의 실행 파일이 놓인 폴더를 PathDirectory, OtherDirectories 차례로 찾는다. 없으면 null.
    protected FindUnlistedDirectory(): string | null
    {
        for (const Directory of [this.PathDirectory, ...this.OtherDirectories])
        {
            const Folder = this.ResolveDirectory(Directory);

            if (Folder != null && FindExecutable(this.CheckCommands[0][0], [Folder]) != null)
            {
                return Folder;
            }
        }

        return null;
    }

    // 설치할 자리에 이 도구가 아닌 다른 것이 들어 있으면 멈춘다. 이 도구인지는 ExpectedFile(설치 폴더 기준의 경로)이 있는지로 본다.
    // 받기 전에 본다. 받고 나서 멈추면 받은 시간이 헛된다.
    protected CheckInstallDirectory(InstallDirectory: string, ExpectedFile: string): void
    {
        if (ListDirectory(InstallDirectory).length === 0 || PathExists(JoinPath(InstallDirectory, ExpectedFile)))
        {
            return;
        }

        throw new ToolInstallError({ Key: 'InstallFolderTaken', Folder: InstallDirectory });
    }

    // 받은 파일과 풀린 것을 둘 임시 폴더를 설치 폴더 옆에 만든다. 같은 드라이브여야 설치 자리로 이름만 바꿔 옮길 수 있다.
    protected CreateWorkDirectory(Run: ToolInstallRun, InstallDirectory: string): string
    {
        const Work = CreateTempDirectory(ParentDirectory(InstallDirectory), this.InstallWorkPrefix());

        Run.OnMessage({ Key: 'WorkFolder', Tool: this.ShortName, Folder: Work });

        return Work;
    }

    // 설치의 임시 폴더와 지우기에서 옆으로 옮긴 폴더의 이름 앞부분. 맞추기가 이것으로 남은 것을 찾는다.
    protected InstallWorkPrefix(): string
    {
        return `.${this.Id}-install-`;
    }

    protected RemoveWorkPrefix(): string
    {
        return `.${this.Id}-remove-`;
    }

    // 맞추기에서 찾은 남은 폴더를 지운다. 쓰는 중이면 다시 시도하지 않고 그대로 둔다. 다음 맞추기에서 다시 해 본다.
    protected async RemoveLeftover(OnMessage: (Message: ToolMessage) => void, Folder: string): Promise<void>
    {
        OnMessage({ Key: 'RemovingLeftover', Tool: this.ShortName, Folder });

        try
        {
            await this.RestorePrevious(OnMessage, Folder);
            await RemoveDirectory(Folder, 0);
        }
        catch
        {
            OnMessage({ Key: 'WorkFolderLeft', Tool: this.ShortName, Folder });
        }
    }

    // 임시 폴더나 옆으로 옮겨 둔 폴더를 지운다. 지우지 못해도 설치나 지우기의 결과는 바꾸지 않는다. 남은 것은 다음 맞추기가 치운다.
    protected async RemoveWorkDirectory(OnMessage: (Message: ToolMessage) => void, Work: string): Promise<void>
    {
        try
        {
            await this.RestorePrevious(OnMessage, Work);
            await RemoveDirectory(Work);
        }
        catch
        {
            OnMessage({ Key: 'WorkFolderLeft', Tool: this.ShortName, Folder: Work });
        }
    }

    // 설치의 임시 폴더에 이전 설치가 남아 있고 설치 자리가 비어 있으면, 이전 설치를 제자리로 되돌린다.
    // 새것으로 바꾸다가 끊겼거나(강제 종료, 정전) 되돌리기가 실패한 경우다. 그 임시 폴더를 지우기 전에 부른다. 그대로 지우면 쓰던 설치가 사라진다.
    // 되돌리지 못하면 예외를 던진다. 부르는 쪽은 그때 임시 폴더를 지우지 않는다.
    protected async RestorePrevious(OnMessage: (Message: ToolMessage) => void, Work: string): Promise<void>
    {
        const InstallDirectory = this.ResolveDirectory(this.InstallDirectory);
        const Previous = JoinPath(Work, PreviousFolderName);

        if (InstallDirectory == null || PathExists(Previous) === false || PathExists(InstallDirectory))
        {
            return;
        }

        OnMessage({ Key: 'RestoringPrevious', Tool: this.ShortName, Folder: InstallDirectory });
        await MovePathWithRetry(Previous, InstallDirectory);
    }

    // 그 폴더의 실행 파일로 돌고 있는 프로그램이 있으면 멈춘다. 지우기와 새것으로 바꾸기 전에 부른다.
    // 실행 파일만 본다 (core/infra/WindowsProcesses.ts의 한계). 그래서 이것만으로 지울 수 있다고 정하지 않는다. 마지막 판단은 실제로 옮겨 본 결과다.
    protected async EnsureNotInUse(OnMessage: (Message: ToolMessage) => void, Folder: string): Promise<void>
    {
        if (PathExists(Folder) === false)
        {
            return;
        }

        OnMessage({ Key: 'CheckingInUse', Tool: this.ShortName, Folder });

        let Running: ToolProcess[] = [];

        try
        {
            Running = (await FindProcessesUnder(Folder)).map((Process) => ({ Name: Process.Name, Id: Process.Id }));
        }
        catch (Problem)
        {
            throw new ToolInstallError({ Key: 'InUseCheckFailed', Detail: DescribeProblem(Problem) });
        }

        if (Running.length > 0)
        {
            throw new ToolInstallError({ Key: 'FolderInUse', Folder, Processes: Running });
        }
    }

    // 폴더를 같은 자리 옆의 임시 이름으로 옮기고, 옮긴 곳을 돌려준다. 옮기지 못하면(파일을 쓰고 있으면) 멈춘다.
    protected async MoveAside(OnMessage: (Message: ToolMessage) => void, Folder: string): Promise<string>
    {
        const Aside = JoinPath(ParentDirectory(Folder), `${this.RemoveWorkPrefix()}${Date.now()}`);

        OnMessage({ Key: 'MovingAside', Tool: this.ShortName, Folder });

        try
        {
            await MovePathWithRetry(Folder, Aside);
        }
        catch (Problem)
        {
            throw new ToolInstallError({ Key: 'RemoveInUse', Detail: DescribeProblem(Problem) });
        }

        return Aside;
    }

    // 폴더를 사용자 PATH에서 뺀다. 이 프로세스의 PATH에서도 바로 빠진다.
    protected async UnregisterUserPath(OnMessage: (Message: ToolMessage) => void, Folder: string): Promise<void>
    {
        OnMessage({ Key: 'RemovingPath', Tool: this.ShortName, Folder });

        try
        {
            await RemoveFromUserPath(Folder);
        }
        catch (Problem)
        {
            throw new ToolInstallError({ Key: 'RemovePathFailed', Detail: DescribeProblem(Problem) });
        }
    }

    protected async FetchJson(Run: ToolInstallRun, Step: ToolStep, Url: string): Promise<unknown>
    {
        Run.OnMessage({ Key: 'Fetching', Tool: this.ShortName, Step, Url });

        try
        {
            return await FetchJson(Url);
        }
        catch (Problem)
        {
            throw new ToolInstallError({ Key: 'StepFailed', Step, Detail: DescribeProblem(Problem) });
        }
    }

    protected async FetchText(Run: ToolInstallRun, Step: ToolStep, Url: string): Promise<string>
    {
        Run.OnMessage({ Key: 'Fetching', Tool: this.ShortName, Step, Url });

        try
        {
            return await FetchText(Url);
        }
        catch (Problem)
        {
            throw new ToolInstallError({ Key: 'StepFailed', Step, Detail: DescribeProblem(Problem) });
        }
    }

    // 파일 하나를 받는다. 진행 막대에는 1% 오를 때마다 알리고, 진행 줄은 10% 구간이 바뀔 때만 하나 남긴다.
    protected async DownloadFile(Run: ToolInstallRun, Step: ToolStep, Url: string, Destination: string): Promise<void>
    {
        Run.OnMessage({ Key: 'Fetching', Tool: this.ShortName, Step, Url });

        let ReportedPercent = -1;
        let ReportedStep = -1;
        let ReportedBytes = 0;

        const OnProgress = (Downloaded: number, Total: number | null) =>
        {
            if (Total == null)
            {
                if (Downloaded - ReportedBytes >= UnknownSizeReportBytes)
                {
                    ReportedBytes = Downloaded;
                    Run.OnMessage({ Key: 'DownloadedBytes', Tool: this.ShortName, Megabytes: Math.round(Downloaded / BytesPerMegabyte) });
                }

                return;
            }

            const Percent = Math.min(100, Math.floor((Downloaded * 100) / Total));

            if (Percent <= ReportedPercent)
            {
                return;
            }

            ReportedPercent = Percent;
            Run.OnProgress(Percent / 100);

            const PercentStep = Math.floor(Percent / 10);

            if (PercentStep > ReportedStep)
            {
                ReportedStep = PercentStep;
                Run.OnMessage({
                    Key: 'DownloadedPercent',
                    Tool: this.ShortName,
                    Percent,
                    Megabytes: Math.round(Downloaded / BytesPerMegabyte),
                    TotalMegabytes: Math.round(Total / BytesPerMegabyte),
                });
            }
        };

        try
        {
            await DownloadFile(Url, Destination, OnProgress, () => Run.Runner.ThrowIfCancelled());
        }
        catch (Problem)
        {
            if (Problem instanceof RunCancelledError)
            {
                throw Problem;
            }

            throw new ToolInstallError({ Key: 'StepFailed', Step, Detail: DescribeProblem(Problem) });
        }
        finally
        {
            Run.OnProgress(null);
        }
    }

    // GitHub 릴리스 정보(releases/latest의 답)에서 이름이 Pattern에 맞는 파일을 고른다.
    // SHA-256은 GitHub이 파일마다 적어 두는 값("sha256:<16진수>")을 쓴다.
    protected FindGitHubReleaseAsset(Release: unknown, Pattern: RegExp): ReleaseAsset
    {
        if (IsRecord(Release) === false || Array.isArray(Release.assets) === false)
        {
            throw new ToolInstallError({ Key: 'ReleaseUnreadable' });
        }

        for (const Asset of Release.assets)
        {
            if (IsRecord(Asset) === false || typeof Asset.name !== 'string' || Pattern.test(Asset.name) === false)
            {
                continue;
            }

            if (typeof Asset.browser_download_url !== 'string' || typeof Asset.digest !== 'string' || Asset.digest.startsWith('sha256:') === false)
            {
                throw new ToolInstallError({ Key: 'ReleaseAssetIncomplete', Name: Asset.name });
            }

            return { Name: Asset.name, Url: Asset.browser_download_url, Sha256: Asset.digest.slice('sha256:'.length) };
        }

        throw new ToolInstallError({ Key: 'ReleaseAssetMissing', Pattern: Pattern.source });
    }

    // 받은 파일의 SHA-256이 공식 값과 같은지 본다. 다르면 멈춘다.
    protected async CheckSha256(Run: ToolInstallRun, FilePath: string, Expected: string): Promise<void>
    {
        Run.OnMessage({ Key: 'CheckingSha256', Tool: this.ShortName, Expected });

        const Actual = await ComputeSha256(FilePath);

        if (Actual !== Expected.toLowerCase())
        {
            throw new ToolInstallError({ Key: 'Sha256Mismatch', Actual });
        }
    }

    // 외부 명령을 실행한다. 명령이 낸 줄은 그대로 알린다 (Output).
    protected async RunCommand(Run: ToolInstallRun, Step: ToolStep, Command: string[], Cwd: string): Promise<void>
    {
        Run.OnMessage({ Key: 'Running', Tool: this.ShortName, Step, Command: Command.join(' ') });
        await Run.Runner.Run(Command, Cwd, (Line: string) => Run.OnMessage({ Key: 'Output', Text: Line }));
    }

    // Windows에 딸린 tar. PATH의 tar는 Git에 딸린 GNU tar일 수 있고, 그것은 zip을 풀지 못한다.
    protected ResolveSystemTar(): string
    {
        const SystemTar = ResolveEnvironmentPath('SystemRoot', ['System32', 'tar.exe']);

        if (SystemTar == null || PathExists(SystemTar) === false)
        {
            throw new ToolInstallError({ Key: 'TarMissing' });
        }

        return SystemTar;
    }

    // 압축을 풀 빈 폴더를 만들고 그 경로를 돌려준다.
    protected CreateExtractDirectory(Work: string): string
    {
        const Extracted = JoinPath(Work, 'extracted');

        EnsureDirectory(Extracted);

        return Extracted;
    }

    // 풀린 폴더(Source)를 설치 자리(Destination)에 놓는다. 이전 설치가 있으면 임시 폴더로 치운 뒤에 놓는다.
    // 놓지 못하면 치워 둔 이전 설치를 되돌려 놓는다.
    protected async ReplaceDirectory(Run: ToolInstallRun, Source: string, Destination: string, Work: string): Promise<void>
    {
        const Previous = JoinPath(Work, PreviousFolderName);
        let HasPrevious = false;

        if (PathExists(Destination))
        {
            // 받기 전에도 보지만, 받는 동안 실행했을 수 있어 옮기기 바로 전에 한 번 더 본다.
            await this.EnsureNotInUse(Run.OnMessage, Destination);
            Run.OnMessage({ Key: 'MovingPrevious', Tool: this.ShortName, Folder: Destination });

            try
            {
                await MovePathWithRetry(Destination, Previous);
            }
            catch (Problem)
            {
                throw new ToolInstallError({ Key: 'PreviousInUse', Detail: DescribeProblem(Problem) });
            }

            HasPrevious = true;
        }

        Run.OnMessage({ Key: 'Placing', Tool: this.ShortName, Folder: Destination });

        try
        {
            await MovePathWithRetry(Source, Destination);
        }
        catch (Problem)
        {
            if (HasPrevious)
            {
                await MovePathWithRetry(Previous, Destination);
            }

            throw new ToolInstallError({ Key: 'PlaceFailed', Detail: DescribeProblem(Problem) });
        }
    }

    // 폴더를 사용자 PATH에 등록한다. 이 프로세스의 PATH에도 바로 들어간다.
    protected async RegisterUserPath(OnMessage: (Message: ToolMessage) => void, Folder: string): Promise<void>
    {
        OnMessage({ Key: 'AddingPath', Tool: this.ShortName, Folder });

        try
        {
            await AddToUserPath(Folder);
        }
        catch (Problem)
        {
            throw new ToolInstallError({ Key: 'AddPathFailed', Detail: DescribeProblem(Problem) });
        }
    }
}

function DescribeProblem(Problem: unknown): string
{
    if (Problem instanceof Error)
    {
        return Problem.message;
    }

    return String(Problem);
}
