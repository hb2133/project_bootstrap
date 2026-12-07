// 엔진 테스트가 함께 쓰는 도우미. 임시 폴더에 실제로 생성해 보고 결과를 읽는다.
// 도구 점검이나 프로젝트 만들기에 닿는 테스트 파일은 이 파일을 가져온다. 가져오는 순간부터 npm 레지스트리에 묻지 않는다 (아래).
import fs from 'fs';
import os from 'os';
import path from 'path';
import { DefaultWxtUiEntry } from '@/core/config/RuntimeProfile';
import { ProcessRunner } from '@/core/infra/ProcessRunner';
import { SayMessage } from '@/core/localization/MessageTable';
import { Strings } from '@/core/localization/Strings';
import type { ToolMessage } from '@/define/MessageTypes';
import type { ToolId } from '@/define/ToolTypes';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import { GenerationManager } from '@/managers/generation_manager/GenerationManager';
import type {
    GenerationContext,
    GenerationRequest,
    GenerationRunResult,
    GenerationStepId,
} from '@/managers/generation_manager/GenerationManagerTypes';
import { ScaffoldManager } from '@/managers/scaffold_manager/ScaffoldManager';
import { ToolInstallManager } from '@/managers/tool_install_manager/ToolInstallManager';
import type { NodeRangeSource } from '@/managers/tool_install_manager/ToolInstallManagerTypes';
import { RequiredTool, ToolInstallError } from '@/managers/tool_install_manager/tools/RequiredTool';
import type {
    ToolDirectory,
    ToolInspection,
    ToolJudgeContext,
    ToolJudgement,
    ToolNeedOptions,
} from '@/managers/tool_install_manager/tools/RequiredTool';
import type { SemanticVersion } from '@/managers/tool_install_manager/tools/ToolVersionRules';

export const EngineRoot = path.resolve(__dirname, '..');

// Node.js 요구 범위를 하나도 알아내지 못하는 것. 네트워크가 안 되는 PC와 같다.
export const OfflineNodeRangeSource: NodeRangeSource = async () => null;

// 테스트는 네트워크를 쓰지 않는다. 테스트 파일마다 프로세스가 따로 돌므로, 이 파일을 가져오는 파일마다 여기서 한 번 바꿔 끼운다.
// 범위를 정해 두고 보려는 테스트는 자기 것을 끼우고, 끝나면 이것으로 되돌린다.
ToolInstallManager.GetInstance().UseNodeRangeSource(OfflineNodeRangeSource);
// 설치와 지우기의 잠금(프로세스 사이)도 테스트 프로세스마다 따로 둔다. 같은 이름이면 동시에 도는 다른 테스트 파일이나 켜 둔 앱과 부딪힌다.
export const TestToolLockName = `project-bootstrap-tools-test-${process.pid}`;
ToolInstallManager.GetInstance().UseLockName(TestToolLockName);
// 찾기 전의 맞추기는 이 PC의 develop 폴더와 사용자 PATH를 고친다. 테스트는 끈다. 맞추기를 보려는 테스트만 켜고, 끝나면 끈다.
ToolInstallManager.GetInstance().UseReconcile(false);

export interface GenerationOutcome
{
    Result: GenerationRunResult;
    Lines: string[];
    Steps: string[];
}

export function CreateRequest(Overrides: Partial<GenerationRequest>): GenerationRequest
{
    return {
        ProjectType: 'nodejs-front',
        ProjectName: 'probe',
        TargetPath: '',
        UseExistingRoot: false,
        InitFramework: false,
        Git: false,
        DryRun: false,
        WxtUiEntry: DefaultWxtUiEntry,
        Addons: [],
        ...Overrides,
    };
}

export async function RunGeneration(Request: GenerationRequest): Promise<GenerationOutcome>
{
    const Lines: string[] = [];
    const Steps: string[] = [];
    const Result = await GenerationManager.GetInstance().Run({
        EngineRoot,
        Request,
        // 생성 쪽이 알린 값을 화면의 글(한국어)로 바꿔 줄마다 모은다. 실행 기록도 같은 글로 남는다.
        Reporter: {
            Message: (Message) => Lines.push(...SayMessage(Strings.GenerationMessages, Message).split('\n')),
            Say: (Message) => SayMessage(Strings.GenerationMessages, Message),
            StepStarted: (StepId: GenerationStepId) => Steps.push(`${StepId}:started`),
            StepFinished: (StepId: GenerationStepId) => Steps.push(`${StepId}:finished`),
        },
        Runner: new ProcessRunner(),
    });

    return { Result, Lines, Steps };
}

// 스캐폴드 단계만 돌린다. 실제 생성에서는 프레임워크 초기화 다음, starter 정리 앞에 돈다.
// 정리 코드는 템플릿이 만든 파일만 바꾸므로, 나머지 시작 파일은 이 단계가 먼저 만들어 두어야 한다.
export function RunScaffoldStep(Context: GenerationContext): void
{
    ScaffoldManager.GetInstance().CreateTypeScaffold(Context);
}

// 타입 데이터에 적힌 그 타입의 시작 파일 경로.
export function ListScaffoldPaths(Context: GenerationContext): string[]
{
    return ProjectTypeDataManager.InfoOf(Context).ScaffoldFiles.map((Spec) => Spec.path);
}

// 진짜 도구의 자리에 끼우는 가짜 도구. 이 PC를 들여다보지 않고, 아무것도 설치하지 않는다.
// 테스트는 PATH나 환경 변수를 고쳐서 이 PC를 속이지 않는다. "없는 도구"와 "있는 도구"는 이것을 ToolInstallManager에 끼워서 만든다.
// 이름, 필요한 때처럼 도구에 대한 사실은 진짜 도구의 것을 그대로 쓴다. 있는지 없는지와 설치의 결과만 테스트가 정한다.
export class FakeTool extends RequiredTool
{
    public readonly Id: ToolId;
    public readonly Name: string;
    public readonly ShortName: string;
    public readonly CheckCommands: string[][];
    public readonly MinimumVersion: SemanticVersion | null;
    public readonly InstallDirectory: ToolDirectory;
    public readonly PathDirectory: ToolDirectory;
    public readonly InstalledFile: string;
    public readonly OtherDirectories: ToolDirectory[];
    public readonly GuideUrl: string;
    public override readonly DependsOn: ToolId[];

    // 이 도구가 있는지. 찾기와 다시 점검이 이 값을 적어 둔다.
    public IsPresent: boolean;
    // 자동으로 설치할 수 없는 까닭. 설치할 수 있으면 null.
    public InstallBlockReason: ToolMessage | null = null;
    // 설치를 시키면 도구가 생기는지.
    public IsPresentAfterInstall = true;
    // 이 앱이 설치해 둔 것이 있는지. 상태 보기와 지우기가 이 값을 본다.
    public IsInstalledHere = false;
    // 설치를 시키면 던질 예외. 실패 없이 끝나면 null.
    public InstallProblem: Error | null = null;
    // 불린 단계를 순서대로 적는다: 'Find', 'Install', 'Verify', 'Uninstall'.
    public readonly Calls: string[] = [];

    private readonly Real: RequiredTool;

    public constructor(Id: ToolId, IsPresent: boolean)
    {
        super();

        const Real = ToolInstallManager.GetInstance().FindTool(Id);

        if (Real == null)
        {
            throw new Error(`원본에 없는 도구는 가짜로 만들 수 없다: ${Id}`);
        }

        this.Real = Real;
        this.IsPresent = IsPresent;
        this.Id = Real.Id;
        this.Name = Real.Name;
        this.ShortName = Real.ShortName;
        this.CheckCommands = Real.CheckCommands;
        this.MinimumVersion = Real.MinimumVersion;
        this.InstallDirectory = Real.InstallDirectory;
        this.PathDirectory = Real.PathDirectory;
        this.InstalledFile = Real.InstalledFile;
        this.OtherDirectories = Real.OtherDirectories;
        this.GuideUrl = Real.GuideUrl;
        this.DependsOn = Real.DependsOn;
    }

    public override IsNeeded(Options: ToolNeedOptions): boolean
    {
        return this.Real.IsNeeded(Options);
    }

    // 1. 찾기. 이 PC를 들여다보지 않고, 테스트가 정한 값을 적어 둔다.
    public override Find(): Promise<void>
    {
        this.Calls.push('Find');
        this.RecordPresence();

        return Promise.resolve();
    }

    // 3. 설치 가능 여부. 테스트가 정한 값 그대로다. 운영체제도, 무엇을 찾았는지도 보지 않는다.
    public override GetInstallBlockReason(): ToolMessage | null
    {
        return this.InstallBlockReason;
    }

    // 4. 설치 실행. 아무것도 설치하지 않는다. 테스트가 정한 대로 도구가 생기거나 그대로 없고, 끝나거나 예외를 던진다.
    public override Install(): Promise<void>
    {
        this.Calls.push('Install');
        this.IsPresent = this.IsPresentAfterInstall;

        if (this.InstallProblem != null)
        {
            return Promise.reject(this.InstallProblem);
        }

        return Promise.resolve();
    }

    // 5. 다시 점검. 등록된 PATH를 다시 읽지 않는다. 테스트가 정한 값을 다시 적고 판정한다.
    public override Verify(Context: ToolJudgeContext): Promise<ToolJudgement>
    {
        this.Calls.push('Verify');
        this.RecordPresence();

        return Promise.resolve(this.Judge(Context));
    }

    // 7. 지우기. 아무것도 지우지 않는다. 이 앱이 설치해 둔 것이 있었으면 없어진 것으로 두고, 도구도 없는 것으로 둔다.
    public override Uninstall(): Promise<void>
    {
        this.Calls.push('Uninstall');

        if (this.IsInstalledHere === false)
        {
            return Promise.reject(new ToolInstallError({ Key: 'NothingInstalledHere', Folder: '(가짜)' }));
        }

        this.IsInstalledHere = false;
        this.IsPresent = false;

        return Promise.resolve();
    }

    // 맞추기. 이 PC를 건드리지 않고 불린 것만 적는다 ('Reconcile').
    public override Reconcile(): Promise<void>
    {
        this.Calls.push('Reconcile');

        return Promise.resolve();
    }

    // 이 PC를 들여다보지 않는다. 테스트가 정한 값으로 모습을 만든다.
    public override Inspect(): ToolInspection
    {
        let Presence: ToolInspection['Presence'] = 'missing';

        if (this.IsPresent)
        {
            Presence = 'ready';
        }

        return {
            Presence,
            Version: this.VersionOutput,
            Location: null,
            IsInstalledHere: this.IsInstalledHere,
            CanUninstall: this.IsInstalledHere,
            InstallFolder: '(가짜)',
            PathFolder: '(가짜)',
        };
    }

    private RecordPresence(): void
    {
        this.Found = null;
        this.VersionOutput = null;

        if (this.IsPresent)
        {
            this.Found = this.CheckCommands.map((Command) => Command[0]);

            // 버전을 보는 도구는 요구하는 가장 낮은 버전이 깔려 있는 것으로 둔다.
            if (this.MinimumVersion != null)
            {
                this.VersionOutput = this.MinimumVersion.join('.');
            }
        }
    }
}

// 도구 하나를 없는 것으로 둔다. 돌려주는 함수를 부르면 전에 있던 도구로 되돌린다.
export function UseMissingTool(Id: ToolId): Promise<() => void>
{
    return ToolInstallManager.GetInstance().ReplaceTool(new FakeTool(Id, false));
}

// 도구 하나를 있는 것으로 둔다. 이 PC에 그 도구가 깔려 있는지에 테스트가 좌우되지 않게 하려는 것이다.
// 돌려주는 함수를 부르면 전에 있던 도구로 되돌린다.
export function UsePresentTool(Id: ToolId): Promise<() => void>
{
    return ToolInstallManager.GetInstance().ReplaceTool(new FakeTool(Id, true));
}

// 가짜로 바꿔 끼운 세 도구와, 모두 되돌리는 함수.
export interface FakeToolSet
{
    Tools: Record<ToolId, FakeTool>;
    Restore: () => void;
}

// 세 도구를 모두 가짜로 바꿔 끼운다. MissingIds에 적은 것만 없는 것으로, 나머지는 있는 것으로 둔다.
// 이 PC에 무엇이 깔려 있든 결과가 같아야 하는 테스트가 쓴다.
// 끼울 때 한 번 찾은 기록은 지우고 돌려준다. Calls에는 그 뒤에 테스트가 시킨 일만 남는다.
export async function UseFakeTools(MissingIds: ToolId[]): Promise<FakeToolSet>
{
    const Restores: Array<() => void> = [];
    const Put = async (Id: ToolId): Promise<FakeTool> =>
    {
        const Tool = new FakeTool(Id, MissingIds.includes(Id) === false);

        Restores.push(await ToolInstallManager.GetInstance().ReplaceTool(Tool));
        Tool.Calls.length = 0;

        return Tool;
    };

    return {
        Tools: { node: await Put('node'), flutter: await Put('flutter'), git: await Put('git') },
        Restore: () => Restores.forEach((Restore) => Restore()),
    };
}

// 임시 폴더를 만들어 넘겨주고, 끝나면 지운다.
export async function WithTempDirectory<T>(Work: (Directory: string) => Promise<T>): Promise<T>
{
    const Directory = fs.mkdtempSync(path.join(os.tmpdir(), 'pb-engine-'));

    try
    {
        return await Work(Directory);
    }
    finally
    {
        fs.rmSync(Directory, { recursive: true, force: true });
    }
}

// root 아래 모든 파일을 root 기준 상대 경로(/ 구분)로 돌려준다.
export function ListFiles(Root: string): string[]
{
    if (fs.existsSync(Root) === false)
    {
        return [];
    }

    const Files: string[] = [];
    const Visit = (Directory: string) =>
    {
        for (const Entry of fs.readdirSync(Directory, { withFileTypes: true }))
        {
            const EntryPath = path.join(Directory, Entry.name);

            if (Entry.isDirectory())
            {
                Visit(EntryPath);
            }
            else
            {
                Files.push(path.relative(Root, EntryPath).split(path.sep).join('/'));
            }
        }
    };

    Visit(Root);

    return Files.sort();
}
