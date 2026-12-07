import type { GenerationMessage, ToolMessage } from '@/define/MessageTypes';
import type { GenerationStepId } from '@/managers/generation_manager/GenerationManagerTypes';
import type { ToolStatus } from '@/managers/process_bridge/tool_readiness_manager/ToolReadinessManagerTypes';
import type { ProjectNameIssue } from '@/managers/project_name_rule_manager/ProjectNameRuleManagerTypes';
import type { ConfirmLayeredPanelPayload } from '@/panels/layered/ConfirmLayeredPanel/ConfirmLayeredPanelInterface';

export type TypeIconId = 'Web' | 'Extension' | 'Monitor' | 'Laptop' | 'Phone';

export interface ProjectTypeOption
{
    Id: string;
    Label: string;
    Tech: string;
    IconId: TypeIconId;
    SourceRoot: string;
    InitTool: string;
}

export interface WxtEntryOption
{
    Id: string;
    Label: string;
}

export type RunPhase = 'Idle' | 'Running' | 'Succeeded' | 'Failed' | 'Cancelled';
export type RunStepState = 'Todo' | 'Running' | 'Done' | 'Failed';
export type LogLineKind = 'Normal' | 'Command' | 'Error' | 'Warning' | 'Success';

export interface RunStep
{
    Id: GenerationStepId;
    Title: string;
    Detail: string;
    State: RunStepState;
}

export interface LogLine
{
    Key: number;
    Time: string;
    Text: string;
    Kind: LogLineKind;
}

// 로그에 더할 줄. Action이 시각과 종류를 정해서 만들고, 로그에 더할 때 Key를 붙인다 (Run의 AppendLogEntries).
export type LogEntry = Omit<LogLine, 'Key'>;

/* ---------------- Section에 내려주는 고정 글자 ---------------- */
// Section과 Fragment는 문자열 파일을 읽지 않는다. Controller 쪽이 읽어서 이 모양으로 내려준다.

export interface TypePickerLabels
{
    Heading: string;
    Question: string;
    TypeGroupLabel: string;
}

export interface FieldHintLabels
{
    FolderExistsBefore: string;
    FolderExistsAction: string;
    FolderExistsAfter: string;
    ReusingBefore: string;
    ReusingAfter: string;
    ReusingAction: string;
}

export interface ProjectFieldsLabels
{
    NameLabel: string;
    NamePlaceholder: string;
    LocationLabel: string;
    ChangeLocation: string;
    ScreenLabel: string;
    ScreenGroupLabel: string;
    Hint: FieldHintLabels;
}

export interface OptionsLabels
{
    SettingsLabel: string;
    InitFramework: string;
    Git: string;
    AddonsLabel: string;
}

export interface RunLogLabels
{
    LogLabel: string;
}

export interface ToolNoticeLabels
{
    Recheck: string;
}

export interface ActionDockLabels
{
    ToolStatus: string;
    Command: string;
    CommandTitle: string;
    Copy: string;
    DryRun: string;
    DryRunTooltip: string;
    Create: string;
    Cancel: string;
    NewProject: string;
    OpenFolder: string;
    BackToSetup: string;
    Retry: string;
}

export interface SectionLabelSet
{
    TypePicker: TypePickerLabels;
    ProjectFields: ProjectFieldsLabels;
    Options: OptionsLabels;
    RunLog: RunLogLabels;
    ToolNotice: ToolNoticeLabels;
    ActionDock: ActionDockLabels;
}

/* ---------------- 화면 요소의 칸에 담기는 표시용 타입 ---------------- */
// 계산해서 정하는 표시값이다. Action이 정해서 각 Section State의 칸에 기록하고, Section은 그대로 그린다.

// 지금 보이는 화면: 설정 화면, 실행 화면.
export type PanelViewMode = 'Setup' | 'Run';

export interface TypeTileView
{
    Id: string;
    Label: string;
    Tech: string;
    IconId: TypeIconId;
    IsSelected: boolean;
}

export interface SegmentView
{
    Id: string;
    Label: string;
    IsSelected: boolean;
}

export type FieldHintView =
    | { Kind: 'Error'; Message: string }
    | { Kind: 'FolderExists' }
    | { Kind: 'Reusing'; ProjectRoot: string };

export interface AddonView
{
    Id: string;
    Label: string;
    Summary: string;
    IsSelected: boolean;
}

export type ToolInstallPhase = 'Idle' | 'Installing' | 'Done' | 'Failed';

// Missing: 앱이 설치할 수 있다. Manual: 사용자가 직접 설치해야 한다.
export type ToolNoticeMode = 'Missing' | 'Manual' | 'Installing' | 'Done' | 'Failed';

export interface ToolNoticeView
{
    Mode: ToolNoticeMode;
    Message: string;
    Detail: string | null;
    // 설치 진행률(0~100, 소수 한 자리). 알 수 없으면 null이고, 그때는 움직이는 줄로 진행 중임만 보여준다.
    Percent: number | null;
    // 보이는 버튼: 설치(앱이 설치할 수 있거나 실패한 뒤), 설치 안내(직접 설치하거나 실패한 뒤), 다시 확인(직접 설치할 때).
    CanInstall: boolean;
    NeedsGuide: boolean;
    CanRecheck: boolean;
    // 설치를 시작하는 버튼의 글자 (설치, 업데이트, 다시 시도).
    InstallLabel: string;
    // 공식 안내 페이지를 여는 버튼의 글자 (설치 안내, 설정 방법).
    GuideLabel: string;
}

export type DockMode = 'Setup' | 'Running' | 'Succeeded' | 'DrySucceeded' | 'Failed' | 'Cancelled';

// 실행 중 아래 버튼 줄의 진행 표시. Percent는 0~100.
export interface ProgressView
{
    Label: string;
    Percent: number;
}

export type RunTone = 'Running' | 'Success' | 'Warning' | 'Error' | 'Info';

export interface RunHeadView
{
    Tone: RunTone;
    Title: string;
    Subtitle: string;
    IsSubtitlePath: boolean;
    Note: string | null;
}

/* ---------------- Panel 상태의 칸에 담기는 자료형 ---------------- */
// Panel 상태 자체의 모양과 처음 값은 state/ 폴더의 State 파일에 있다.

export interface RootCheckResult
{
    ProjectRoot: string;
    Exists: boolean;
}

// 이름 규칙 확인의 결과. 어떤 이름과 타입으로 확인했는지 함께 둔다. 이름이나 타입이 바뀌면 이 결과는 쓰지 않는다.
export interface NameCheckResult
{
    Name: string;
    TypeId: string | null;
    Issue: ProjectNameIssue | null;
}

// 어떤 설정(Key)에서 확인한 결과인지 함께 둔다. 설정이 바뀌면 이전 결과는 쓰지 않는다.
export interface ToolCheckResult
{
    Key: string;
    Missing: ToolStatus[];
}

export interface ToolInstallState
{
    Phase: ToolInstallPhase;
    // 어떤 설정(Key)의 도구를 설치했는지. 설치하고 있지 않았으면 null. 설정이 바뀌면 실패 표시는 쓰지 않는다.
    Key: string | null;
    ToolName: string;
    Index: number;
    Total: number;
    Line: string;
    Ratio: number | null;
    Message: string | null;
}

/* ---------------- Action이 받는 것 ---------------- */

// Action이 화면에 하는 요청 가운데 이 Panel의 상태를 바꾸는 것으로 끝나지 않는 것. 어떻게 띄울지(layered stack)는 Controller가 정한다.
// 창을 열기만 하는 것(도구 상태 창)은 화면 요청이 아니다. 이미 떠 있는지 보고 여는 것이라 Action이 UIStateEdit로 창 목록에 기록한다 (OpenToolStatusAction).
export interface BootstrapBasePanelScreen
{
    // 확인 창을 띄우고 사용자의 답을 기다린다. 확인하면 true. 바깥 클릭이나 Esc로는 닫지 않는다.
    Confirm: (Payload: ConfirmLayeredPanelPayload) => Promise<boolean>;
}

// 이 화면의 Action이 하려던 일을 못 했을 때의 까닭 (Fail의 Problem). 화면에는 그 Action이 UIStateEdit로 이미 기록했거나, 버튼이 꺼진 까닭으로 이미 보인다.
//   SetupBlocked     설정이 덜 되었거나 맞지 않아서 시작할 수 없다 (그 버튼이 꺼져 있다). 까닭은 설정 칸에 보인다.
//   ToolsInstalling  도구를 설치하는 중이라 만들 수 없다 (만들기 버튼이 꺼져 있다).
//   ToolsMissing     만들기 직전에 확인하니 필요한 도구가 준비되지 않았다. 도구 안내가 나온다.
//   FolderExists     같은 이름의 폴더가 있는데 쓰겠다고 하지 않았다. 이름 칸 아래에 안내가 나온다.
//   NotStarted       생성 엔진이 실행을 시작하지 않았다. Reason은 엔진이 알린 까닭이고, 알리지 않았으면 null.
//   NotInstalled     도구를 설치하지 못했다. Problems는 남은 도구마다의 까닭.
export type BootstrapBasePanelProblem =
    | { Key: 'SetupBlocked' }
    | { Key: 'ToolsInstalling' }
    | { Key: 'ToolsMissing' }
    | { Key: 'FolderExists' }
    | { Key: 'NotStarted'; Reason: GenerationMessage | null }
    | { Key: 'NotInstalled'; Problems: ToolMessage[] };
