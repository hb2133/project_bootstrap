import { JoinPath, PathExists } from '@/core/infra/FileSystemAdapter';
import type { ToolMessage } from '@/define/MessageTypes';
import type { ToolId } from '@/define/ToolTypes';
import { RequiredTool, ToolInstallError } from '@/managers/tool_install_manager/tools/RequiredTool';
import type {
    ToolDirectory,
    ToolInstallRun,
    ToolJudgeContext,
    ToolJudgement,
    ToolNeedOptions,
} from '@/managers/tool_install_manager/tools/RequiredTool';
import type { SemanticVersion } from '@/managers/tool_install_manager/tools/ToolVersionRules';

// Git. Git 저장소를 만드는 프로젝트가 쓴다. Flutter SDK도 이것을 쓴다 (Flutter의 DependsOn).
// 설치는 Git for Windows의 PortableGit을 받아, SHA-256이 맞을 때만 사용자 폴더에 풀고 사용자 PATH에 등록한다.
// 설치 프로그램과 달리 관리자 권한이 필요 없고 원하는 폴더에 풀 수 있다. 사람이 터미널에서 쓰는 Git 전체가 들어 있다.
export class Git extends RequiredTool
{
    public readonly Id: ToolId = 'git';
    public readonly Name = 'Git';
    public readonly ShortName = 'Git';
    // > git --version
    public readonly CheckCommands = [['git', '--version']];
    public readonly MinimumVersion: SemanticVersion | null = null;
    public readonly InstallDirectory: ToolDirectory = { BaseVariable: 'USERPROFILE', Segments: ['develop', 'git'] };
    // 명령줄에서 쓰는 git.exe는 cmd 폴더에 있다.
    public readonly PathDirectory: ToolDirectory = { BaseVariable: 'USERPROFILE', Segments: ['develop', 'git', 'cmd'] };
    // 설치 폴더에 이것이 있으면 이 프로그램이 설치해 둔 Git으로 본다.
    public readonly InstalledFile = JoinPath('cmd', 'git.exe');
    // 공식 설치 프로그램이 놓는 곳 (모든 사용자용, 이 사용자용).
    public readonly OtherDirectories: ToolDirectory[] = [
        { BaseVariable: 'ProgramFiles', Segments: ['Git', 'cmd'] },
        { BaseVariable: 'LOCALAPPDATA', Segments: ['Programs', 'Git', 'cmd'] },
    ];
    public readonly GuideUrl = 'https://git-scm.com/downloads';

    // 최신 릴리스 정보. 파일마다 이름, 주소, SHA-256이 있다.
    public readonly ReleaseApiUrl: string = 'https://api.github.com/repos/git-for-windows/git/releases/latest';
    // 받을 파일: PortableGit-<버전>-64-bit.7z.exe
    public readonly AssetPattern = /^PortableGit-[\d.]+-64-bit\.7z\.exe$/;

    // Git 저장소를 만들 때 쓴다.
    public override IsNeeded(Options: ToolNeedOptions): boolean
    {
        return Options.Git;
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

    // 4. 설치 실행. 최신 PortableGit을 받아 풀고 마무리 스크립트가 끝났는지 본 뒤 설치 폴더에 놓는다. 이 프로그램이 설치해 둔 것이 있으면 새것으로 바꾼다.
    public override async Install(Judgement: ToolJudgement, Context: ToolJudgeContext, Run: ToolInstallRun): Promise<void>
    {
        void Judgement;
        void Context;

        const InstallDirectory = this.RequireDirectory(this.InstallDirectory);
        const PathDirectory = this.RequireDirectory(this.PathDirectory);

        this.CheckInstallDirectory(InstallDirectory, this.InstalledFile);

        // 이 프로그램이 설치해 둔 것을 새것으로 바꿀 때, 그 폴더의 프로그램이 돌고 있으면 받기 전에 멈춘다.
        await this.EnsureNotInUse(Run.OnMessage, InstallDirectory);

        // > GET https://api.github.com/repos/git-for-windows/git/releases/latest
        const Release = await this.FetchJson(Run, 'LatestRelease', this.ReleaseApiUrl);
        const Asset = this.FindGitHubReleaseAsset(Release, this.AssetPattern);
        const Work = this.CreateWorkDirectory(Run, InstallDirectory);

        try
        {
            const Archive = JoinPath(Work, Asset.Name);
            const Extracted = this.CreateExtractDirectory(Work);
            const PostInstall = JoinPath(Extracted, 'post-install.bat');

            // > GET https://github.com/git-for-windows/git/releases/download/<버전>/PortableGit-<버전>-64-bit.7z.exe
            await this.DownloadFile(Run, 'Archive', Asset.Url, Archive);
            // > SHA-256 확인 (릴리스 정보에 GitHub이 적어 둔 값)
            await this.CheckSha256(Run, Archive, Asset.Sha256);
            // 스스로 풀리는 7-Zip 파일이다. Windows에 딸린 tar는 이 압축 방식을 풀지 못한다.
            // 이 파일은 풀고 나서 마무리 스크립트(post-install.bat)를 스스로 돌리고, 그것이 끝나야 끝난다.
            // > PortableGit-<버전>-64-bit.7z.exe -o<임시 폴더> -y
            await this.RunCommand(Run, 'Extract', [Archive, `-o${Extracted}`, '-y'], Work);

            // 마무리 스크립트는 끝에서 자기 파일을 지운다. 남아 있으면 끝나지 않은 것이다.
            if (PathExists(PostInstall))
            {
                throw new ToolInstallError({ Key: 'GitPostInstallUnfinished' });
            }

            // 풀린 것 전체가 Git이다. 설치 자리에 놓는다.
            await this.ReplaceDirectory(Run, Extracted, InstallDirectory, Work);
        }
        finally
        {
            await this.RemoveWorkDirectory(Run.OnMessage, Work);
        }

        // > 사용자 PATH에 <설치 폴더>\cmd 추가
        await this.RegisterUserPath(Run.OnMessage, PathDirectory);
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
}
