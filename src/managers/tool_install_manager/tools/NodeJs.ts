import { EnsureDirectory, JoinPath, WriteText } from '@/core/infra/FileSystemAdapter';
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
import {
    DescribeNodeRequirementIssue,
    DescribeVersionIssue,
    HasNodeRequirement,
    IsNodeInstalledButUnsupported,
} from '@/managers/tool_install_manager/tools/ToolVersionRules';
import type { SemanticVersion } from '@/managers/tool_install_manager/tools/ToolVersionRules';

// 공식 목록의 버전 꼴. 주소와 폴더 이름에 그대로 들어가므로 이 꼴만 받는다.
const VersionPattern = /^v\d+\.\d+\.\d+$/;
// npm에 딸린 설정 파일에 적는 전역 설치 자리. 공식 설치 프로그램(MSI)이 적는 것과 같다. ${APPDATA}는 npm이 푸는 표기다.
const NpmGlobalPrefixLine = 'prefix=${APPDATA}\\npm\n';
// Node.js LTS. 프레임워크를 초기화하는 타입(웹 앱, 브라우저 확장, Electron)이 쓴다.
// 설치는 nodejs.org의 공식 zip을 받아, SHA-256이 맞을 때만 사용자 폴더에 풀고 사용자 PATH에 등록한다. 관리자 권한이 필요 없다.
export class NodeJs extends RequiredTool
{
    public readonly Id: ToolId = 'node';
    public readonly Name = 'Node.js LTS (node, npm, npx)';
    public readonly ShortName = 'Node.js';
    // > node --version
    // > npm --version
    // > npx --version
    public readonly CheckCommands = [['node', '--version'], ['npm', '--version'], ['npx', '--version']];
    // 만들 프로젝트가 요구하는 조건(NodeRequirement)을 받지 못했을 때만 쓰는 값. 조건은 타입마다 npm 레지스트리에 물어서 정한다.
    public readonly MinimumVersion: SemanticVersion | null = [20, 9, 0];
    public readonly InstallDirectory: ToolDirectory = { BaseVariable: 'USERPROFILE', Segments: ['develop', 'nodejs'] };
    // node.exe, npm.cmd, npx.cmd가 설치 폴더 바로 아래에 있다.
    public readonly PathDirectory: ToolDirectory = { BaseVariable: 'USERPROFILE', Segments: ['develop', 'nodejs'] };
    // 설치 폴더에 이것이 있으면 이 프로그램이 설치해 둔 Node.js로 본다.
    public readonly InstalledFile = 'node.exe';
    // 공식 설치 프로그램(msi)이 놓는 곳.
    public readonly OtherDirectories: ToolDirectory[] = [
        { BaseVariable: 'ProgramFiles', Segments: ['nodejs'] },
        { BaseVariable: 'ProgramFiles(x86)', Segments: ['nodejs'] },
    ];
    public readonly GuideUrl = 'https://nodejs.org/en/download';
    // npm 전역 설치(npm install -g)의 명령이 놓이는 곳. 공식 설치 프로그램(MSI)과 같다.
    // zip에는 npm의 설정 파일이 없어서, 그대로 두면 전역 설치가 설치 폴더 안에 들어가 Node.js를 바꾸거나 지울 때 같이 사라진다.
    // Node.js를 지워도 이 폴더와 PATH의 그 항목은 남긴다. 사용자가 설치한 패키지이고, 다시 설치하면 그대로 쓴다.
    public readonly NpmGlobalDirectory: ToolDirectory = { BaseVariable: 'APPDATA', Segments: ['npm'] };

    // 공식 배포 목록. 새 버전부터 적혀 있고, 버전마다 LTS인지와 받을 수 있는 파일이 있다.
    public readonly ReleaseIndexUrl: string = 'https://nodejs.org/dist/index.json';
    // 버전마다의 파일이 놓인 곳. 이 아래에 <버전>/ 폴더가 있다.
    public readonly DistributionUrl: string = 'https://nodejs.org/dist/';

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

    // 2. 판정. 만들 프로젝트의 패키지가 요구하는 범위를 알면 그것으로 본다.
    // 요구는 "22 이상"처럼 하나가 아니라 "20.19 이상의 20, 22.13 이상의 22, 또는 24 이상"처럼 여러 구간일 수 있다.
    // 범위를 모르면 기본 동작대로 최소 버전으로 본다.
    public override Judge(Context: ToolJudgeContext): ToolJudgement
    {
        const Requirement = Context.NodeRequirement;

        if (this.Found == null || HasNodeRequirement(Requirement) === false)
        {
            return super.Judge(Context);
        }

        return {
            Issue: DescribeNodeRequirementIssue(this.VersionOutput, Requirement),
            IsOutdated: IsNodeInstalledButUnsupported(this.VersionOutput, Requirement),
        };
    }

    // 3. 설치 가능 여부. 기본 동작 그대로.
    public override GetInstallBlockReason(Judgement: ToolJudgement): ToolMessage | null
    {
        return super.GetInstallBlockReason(Judgement);
    }

    // 4. 설치 실행. 요구 범위에 맞는 가장 새 LTS를 받아 설치 폴더에 푼다. 이 프로그램이 설치해 둔 것이 있으면 새것으로 바꾼다.
    public override async Install(Judgement: ToolJudgement, Context: ToolJudgeContext, Run: ToolInstallRun): Promise<void>
    {
        void Judgement;

        const InstallDirectory = this.RequireDirectory(this.InstallDirectory);
        const PathDirectory = this.RequireDirectory(this.PathDirectory);

        this.CheckInstallDirectory(InstallDirectory, this.InstalledFile);

        // 이 프로그램이 설치해 둔 것을 새것으로 바꿀 때, 그 폴더의 프로그램이 돌고 있으면 받기 전에 멈춘다.
        await this.EnsureNotInUse(Run.OnMessage, InstallDirectory);

        // > GET https://nodejs.org/dist/index.json
        const Index = await this.FetchJson(Run, 'ReleaseIndex', this.ReleaseIndexUrl);
        const Version = this.SelectRelease(Index, Context);
        const ArchiveName = `node-${Version}-win-x64.zip`;

        Run.OnMessage({ Key: 'ChosenVersion', Tool: this.ShortName, Version });

        const Work = this.CreateWorkDirectory(Run, InstallDirectory);

        try
        {
            const Archive = JoinPath(Work, ArchiveName);
            const Extracted = this.CreateExtractDirectory(Work);

            // > GET https://nodejs.org/dist/<버전>/SHASUMS256.txt
            const Sums = await this.FetchText(Run, 'Sha256List', `${this.DistributionUrl}${Version}/SHASUMS256.txt`);
            // > GET https://nodejs.org/dist/<버전>/node-<버전>-win-x64.zip
            await this.DownloadFile(Run, 'Archive', `${this.DistributionUrl}${Version}/${ArchiveName}`, Archive);
            // > SHA-256 확인 (SHASUMS256.txt에 적힌 그 파일의 값)
            await this.CheckSha256(Run, Archive, this.FindSha256(Sums, ArchiveName));
            // > tar -x -f <받은 zip> -C <임시 폴더>
            await this.RunCommand(Run, 'Extract', [this.ResolveSystemTar(), '-x', '-f', Archive, '-C', Extracted], Work);

            // zip 안에는 node-<버전>-win-x64 폴더 하나가 있다.
            const NodeFolder = JoinPath(Extracted, `node-${Version}-win-x64`);

            // npm 전역 설치의 자리를 정해 둔다. 설치 자리에 놓기 전에 써서, 놓인 설치는 처음부터 이 설정을 갖는다.
            // > <풀린 폴더>\node_modules\npm\npmrc에 prefix=${APPDATA}\npm 쓰기
            this.WriteNpmGlobalPrefix(Run, NodeFolder);

            // 그 폴더를 설치 자리에 놓는다.
            await this.ReplaceDirectory(Run, NodeFolder, InstallDirectory, Work);
        }
        finally
        {
            await this.RemoveWorkDirectory(Run.OnMessage, Work);
        }

        // > 사용자 PATH에 <설치 폴더> 추가
        await this.RegisterUserPath(Run.OnMessage, PathDirectory);

        // 그 폴더가 없으면 npx가 "ENOENT lstat ...\AppData\Roaming\npm"으로 멈춘다고 알려진 npm 판이 있다 (공식 설치 프로그램으로 설치한 PC에서 흔한 일). 미리 만들어 둔다.
        const NpmGlobalDirectory = this.RequireDirectory(this.NpmGlobalDirectory);

        EnsureDirectory(NpmGlobalDirectory);

        // > 사용자 PATH에 %APPDATA%\npm 추가 (npm 전역 설치의 명령이 놓이는 곳)
        await this.RegisterUserPath(Run.OnMessage, NpmGlobalDirectory);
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

    // npm에 딸린 설정 파일(node_modules\npm\npmrc)에 전역 설치의 자리를 쓴다. 공식 설치 프로그램(MSI)이 쓰는 것과 같은 줄이다.
    private WriteNpmGlobalPrefix(Run: ToolInstallRun, NodeFolder: string): void
    {
        const ConfigFile = JoinPath(NodeFolder, 'node_modules', 'npm', 'npmrc');

        Run.OnMessage({ Key: 'WritingNpmConfig', Tool: this.ShortName, File: ConfigFile });
        WriteText(ConfigFile, NpmGlobalPrefixLine);
    }

    // 공식 목록에서 설치할 버전을 고른다. 목록은 새 버전부터 적혀 있으므로 맞는 첫 버전이 가장 새 버전이다.
    // LTS이고, Windows 64비트 zip이 있고, 만들 프로젝트의 요구 범위에 맞아야 한다. 범위를 모르면 최소 버전(MinimumVersion)으로 본다.
    public SelectRelease(Index: unknown, Context: ToolJudgeContext): string
    {
        if (Array.isArray(Index) === false)
        {
            throw new ToolInstallError({ Key: 'NodeIndexUnreadable' });
        }

        for (const Item of Index)
        {
            if (IsRecord(Item) === false || typeof Item.version !== 'string' || VersionPattern.test(Item.version) === false)
            {
                continue;
            }

            // LTS가 아닌 버전은 lts가 false다. LTS면 그 이름이 들어 있다.
            if (typeof Item.lts !== 'string' || Array.isArray(Item.files) === false || Item.files.includes('win-x64-zip') === false)
            {
                continue;
            }

            if (this.IsSupportedVersion(Item.version, Context))
            {
                return Item.version;
            }
        }

        throw new ToolInstallError({ Key: 'NodeNoMatchingLts' });
    }

    // 그 버전이 판정을 통과하는지. 판정과 같은 기준으로 본다.
    private IsSupportedVersion(Version: string, Context: ToolJudgeContext): boolean
    {
        const Requirement = Context.NodeRequirement;

        if (HasNodeRequirement(Requirement))
        {
            return DescribeNodeRequirementIssue(Version, Requirement) == null;
        }

        if (this.MinimumVersion == null)
        {
            return true;
        }

        return DescribeVersionIssue(Version, this.MinimumVersion) == null;
    }

    // SHASUMS256.txt에서 그 파일의 값을 찾는다. 줄마다 "<값>  <파일 이름>"이다.
    private FindSha256(Sums: string, FileName: string): string
    {
        for (const Line of Sums.split('\n'))
        {
            const Parts = Line.trim().split(/\s+/);

            if (Parts.length === 2 && Parts[1] === FileName && /^[0-9a-f]{64}$/i.test(Parts[0]))
            {
                return Parts[0];
            }
        }

        throw new ToolInstallError({ Key: 'NodeSha256Missing', File: FileName });
    }
}
