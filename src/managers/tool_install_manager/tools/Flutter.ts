import { JoinPath } from '@/core/infra/FileSystemAdapter';
import type { ToolMessage } from '@/define/MessageTypes';
import type { ToolId } from '@/define/ToolTypes';
import { IsRecord, RequiredTool, ToolInstallError } from '@/managers/tool_install_manager/tools/RequiredTool';
import type {
    ToolDirectory,
    ToolInstallRun,
    ToolJudgeContext,
    ToolJudgement,
    ToolNeedOptions,
} from '@/managers/tool_install_manager/tools/RequiredTool';
import type { SemanticVersion } from '@/managers/tool_install_manager/tools/ToolVersionRules';

// 공식 릴리스 목록에서 고른 stable 릴리스.
export interface FlutterRelease
{
    Version: string;
    // 릴리스 폴더 아래의 상대 경로.
    Archive: string;
    Sha256: string;
}

// Flutter SDK. Flutter 두 타입이 쓴다.
// 설치는 공식 릴리스 목록에서 최신 stable을 골라 받고, SHA-256이 맞을 때만 사용자 폴더에 풀고 사용자 PATH에 등록한다. 관리자 권한이 필요 없다.
export class Flutter extends RequiredTool
{
    public readonly Id: ToolId = 'flutter';
    public readonly Name = 'Flutter SDK';
    public readonly ShortName = 'Flutter SDK';
    // > flutter --version
    public readonly CheckCommands = [['flutter', '--version']];
    public readonly MinimumVersion: SemanticVersion | null = null;
    public readonly InstallDirectory: ToolDirectory = { BaseVariable: 'USERPROFILE', Segments: ['develop', 'flutter'] };
    // flutter.bat은 SDK의 bin 폴더에 있다.
    public readonly PathDirectory: ToolDirectory = { BaseVariable: 'USERPROFILE', Segments: ['develop', 'flutter', 'bin'] };
    // 설치 폴더에 이것이 있으면 이 프로그램이 설치해 둔 Flutter SDK로 본다.
    public readonly InstalledFile = JoinPath('bin', 'flutter.bat');
    // SDK는 압축을 풀어 쓰는 것이라 정해진 설치 위치가 없다.
    public readonly OtherDirectories: ToolDirectory[] = [];
    public readonly GuideUrl = 'https://docs.flutter.dev/install/manual';

    // 공식 릴리스 목록. 최신 stable의 파일 이름과 SHA-256이 여기에 있다.
    public readonly ReleaseManifestUrl: string = 'https://storage.googleapis.com/flutter_infra_release/releases/releases_windows.json';
    // 릴리스 목록에 적힌 파일 이름 앞에 붙이는 주소.
    public readonly ReleaseBaseUrl: string = 'https://storage.googleapis.com/flutter_infra_release/releases/';

    // flutter create가 내부에서 git을 쓴다.
    public override readonly DependsOn: ToolId[] = ['git'];

    // 처음 실행이면 Dart SDK를 받고 도구를 준비하느라 오래 걸린다.
    protected override readonly CheckTimeoutMs: number = 120_000;

    // 프레임워크를 초기화할 때만 쓴다.
    public override IsNeeded(Options: ToolNeedOptions): boolean
    {
        return Options.InitFramework;
    }

    // 1. 찾기. 기본 동작 그대로.
    public override async Find(): Promise<void>
    {
        await super.Find();
    }

    // 2. 판정. 기본 동작 그대로. 버전을 보지 않으므로 명령이 답하기만 하면 된다.
    public override Judge(Context: ToolJudgeContext): ToolJudgement
    {
        return super.Judge(Context);
    }

    // 3. 설치 가능 여부. 기본 동작 그대로.
    public override GetInstallBlockReason(Judgement: ToolJudgement): ToolMessage | null
    {
        return super.GetInstallBlockReason(Judgement);
    }

    // 4. 설치 실행. 최신 stable을 받아 설치 폴더에 풀고, 한 번 실행해서 쓸 준비를 끝낸다.
    // SDK는 1GB가 넘는다. 이 프로그램이 풀어 둔 SDK가 PATH에서만 빠졌으면 다시 받지 않고 PATH에만 다시 등록한다.
    public override async Install(Judgement: ToolJudgement, Context: ToolJudgeContext, Run: ToolInstallRun): Promise<void>
    {
        void Judgement;
        void Context;

        const InstallDirectory = this.RequireDirectory(this.InstallDirectory);
        const PathDirectory = this.RequireDirectory(this.PathDirectory);

        if (this.Unlisted === PathDirectory)
        {
            // > 사용자 PATH에 <설치 폴더>\bin 추가
            await this.RegisterUserPath(Run.OnMessage, PathDirectory);
            return;
        }

        this.CheckInstallDirectory(InstallDirectory, this.InstalledFile);

        // 이 프로그램이 설치해 둔 것을 새것으로 바꿀 때, 그 폴더의 프로그램이 돌고 있으면 받기 전에 멈춘다.
        await this.EnsureNotInUse(Run.OnMessage, InstallDirectory);

        // > GET https://storage.googleapis.com/flutter_infra_release/releases/releases_windows.json
        const Manifest = await this.FetchJson(Run, 'ReleaseManifest', this.ReleaseManifestUrl);
        const Release = this.SelectStableRelease(Manifest);

        Run.OnMessage({ Key: 'ChosenVersion', Tool: this.ShortName, Version: `stable ${Release.Version}` });

        const Work = this.CreateWorkDirectory(Run, InstallDirectory);

        try
        {
            const Archive = JoinPath(Work, 'flutter.zip');
            const Extracted = this.CreateExtractDirectory(Work);

            // > GET https://storage.googleapis.com/flutter_infra_release/releases/<그 릴리스의 파일>
            await this.DownloadFile(Run, 'Archive', new URL(Release.Archive, this.ReleaseBaseUrl).toString(), Archive);
            // > SHA-256 확인 (릴리스 목록에 적힌 값)
            await this.CheckSha256(Run, Archive, Release.Sha256);
            // > tar -x -f <받은 zip> -C <임시 폴더>
            await this.RunCommand(Run, 'Extract', [this.ResolveSystemTar(), '-x', '-f', Archive, '-C', Extracted], Work);

            // zip 안에는 flutter 폴더 하나가 있다. 그 폴더를 설치 자리에 놓는다.
            await this.ReplaceDirectory(Run, JoinPath(Extracted, 'flutter'), InstallDirectory, Work);
        }
        finally
        {
            await this.RemoveWorkDirectory(Run.OnMessage, Work);
        }

        // > 사용자 PATH에 <설치 폴더>\bin 추가
        await this.RegisterUserPath(Run.OnMessage, PathDirectory);

        // 처음 실행이라 Dart SDK를 받고 도구를 준비한다. 몇 분 걸릴 수 있다. 여기서 해 두어야 다시 점검이 제한 시간 안에 끝난다.
        // > flutter --version
        await this.RunCommand(Run, 'FirstRun', [JoinPath(PathDirectory, 'flutter.bat'), '--version'], InstallDirectory);
    }

    // 5. 다시 점검. 기본 동작 그대로.
    public override async Verify(Context: ToolJudgeContext): Promise<ToolJudgement>
    {
        return await super.Verify(Context);
    }

    // 6. 직접 설치 안내. 기본 동작 그대로.
    public override DescribeGuide(Judgement: ToolJudgement, InstallBlockReason: ToolMessage | null, InstallError: ToolMessage | null): ToolMessage
    {
        return super.DescribeGuide(Judgement, InstallBlockReason, InstallError);
    }

    // 7. 지우기. 기본 동작 그대로.
    public override async Uninstall(OnMessage: (Message: ToolMessage) => void): Promise<void>
    {
        await super.Uninstall(OnMessage);
    }

    // 릴리스 목록에서 current_release.stable이 가리키는 릴리스를 고른다.
    public SelectStableRelease(Manifest: unknown): FlutterRelease
    {
        if (IsRecord(Manifest) === false || IsRecord(Manifest.current_release) === false || Array.isArray(Manifest.releases) === false)
        {
            throw new ToolInstallError({ Key: 'FlutterNoStable' });
        }

        const StableHash = Manifest.current_release.stable;

        if (typeof StableHash !== 'string' || StableHash === '')
        {
            throw new ToolInstallError({ Key: 'FlutterNoStableHash' });
        }

        const Item = Manifest.releases.find((Release: unknown) => IsRecord(Release) && Release.hash === StableHash);

        if (IsRecord(Item) === false
            || typeof Item.version !== 'string'
            || typeof Item.archive !== 'string'
            || typeof Item.sha256 !== 'string')
        {
            throw new ToolInstallError({ Key: 'FlutterNoDownload' });
        }

        const Archive = Item.archive;
        const Parts = Archive.split('/');

        // 릴리스 폴더 아래의 상대 경로만 받는다.
        if (Archive === '' || Archive.startsWith('/') || Archive.includes('\\') || Archive.includes(':') || Parts.includes('..'))
        {
            throw new ToolInstallError({ Key: 'FlutterBadArchivePath' });
        }

        return { Version: Item.version, Archive, Sha256: Item.sha256.toLowerCase() };
    }
}
