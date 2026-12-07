import type { LayeredPanelEntry } from '@/app/frontend/panel_layer/PanelLayerTypes';
import type { EngineCatalog } from '@/managers/process_bridge/catalog_manager/CatalogManagerTypes';
import type { PanelViewMode, RunPhase } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';
import { InitialActionDockSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/ActionDockSectionState';
import type { ActionDockSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/ActionDockSectionState';
import { InitialOptionsSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/OptionsSectionState';
import type { OptionsSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/OptionsSectionState';
import { InitialProjectFieldsSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/ProjectFieldsSectionState';
import type { ProjectFieldsSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/ProjectFieldsSectionState';
import { InitialRunLogSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/RunLogSectionState';
import type { RunLogSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/RunLogSectionState';
import { InitialRunProgressSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/RunProgressSectionState';
import type { RunProgressSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/RunProgressSectionState';
import { InitialToolNoticeSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/ToolNoticeSectionState';
import type { ToolNoticeSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/ToolNoticeSectionState';
import { InitialTypePickerSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/TypePickerSectionState';
import type { TypePickerSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/TypePickerSectionState';

// BootstrapBasePanel의 상태. Panel 자체의 칸과, Section마다의 상태를 화면 순서로 모은 것이다. 정의(모양과 처음 값)만 둔다.
// 실제 값은 Controller가 보관하고, UIStateEdit의 setter로만 바꾼다.

// 실행 중이거나 마친 실행. Phase가 Idle이면 실행하고 있지 않다.
export interface BootstrapBasePanelRunState
{
    Phase: RunPhase;
    IsDryRun: boolean;
    // 엔진이 알리는 진행이 어느 실행의 것인지 가르는 값. 실행 중이 아니면 null.
    RunId: string | null;
    // 만들고 있거나 만든 폴더.
    ProjectRoot: string;
    // 마친 실행이 남긴 경고(생성기가 끝내지 못한 일)의 수. 실행 중이면 0이다.
    WarningCount: number;
}

export interface BootstrapBasePanelState
{
    // Panel 자체
    // 화면이 열릴 때 받는 타입 · 추가 기능 목록. 타입 카드, 설정, 도구 확인이 함께 쓴다. 받기 전이면 null.
    Catalog: EngineCatalog | null;
    Run: BootstrapBasePanelRunState;
    // 지금 보이는 화면 (설정 화면, 실행 화면). 실행 상태 보이기(ShowRunStateAction)가 기록한다.
    ViewMode: PanelViewMode;
    // 이 화면 위에 떠 있는 창 (확인 창, 도구 상태 창).
    LayeredStack: LayeredPanelEntry[];

    // Section (설정 화면, 실행 화면, 화면 아래 순서)
    TypePickerSection: TypePickerSectionState;
    ProjectFieldsSection: ProjectFieldsSectionState;
    OptionsSection: OptionsSectionState;
    RunProgressSection: RunProgressSectionState;
    RunLogSection: RunLogSectionState;
    ToolNoticeSection: ToolNoticeSectionState;
    ActionDockSection: ActionDockSectionState;
}

export const InitialBootstrapBasePanelState: BootstrapBasePanelState = {
    Catalog: null,
    Run: { Phase: 'Idle', IsDryRun: false, RunId: null, ProjectRoot: '', WarningCount: 0 },
    ViewMode: 'Setup',
    LayeredStack: [],

    TypePickerSection: InitialTypePickerSectionState,
    ProjectFieldsSection: InitialProjectFieldsSectionState,
    OptionsSection: InitialOptionsSectionState,
    RunProgressSection: InitialRunProgressSectionState,
    RunLogSection: InitialRunLogSectionState,
    ToolNoticeSection: InitialToolNoticeSectionState,
    ActionDockSection: InitialActionDockSectionState,
};
