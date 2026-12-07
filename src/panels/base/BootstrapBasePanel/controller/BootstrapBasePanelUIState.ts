import { createContext, useContext } from 'react';
import type { LayeredPanelEntry } from '@/app/frontend/panel_layer/PanelLayerTypes';
import type { EngineCatalog } from '@/managers/process_bridge/catalog_manager/CatalogManagerTypes';
import type { ActionContext } from '@/panels/ActionTypes';
import type {
    AddonView,
    BootstrapBasePanelScreen,
    DockMode,
    FieldHintView,
    NameCheckResult,
    PanelViewMode,
    ProgressView,
    RootCheckResult,
    RunStep,
    SegmentView,
    ToolCheckResult,
    ToolInstallState,
    ToolNoticeView,
    TypeTileView,
} from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';
import type { BootstrapBasePanelRunState, BootstrapBasePanelState } from '@/panels/base/BootstrapBasePanel/controller/state/BootstrapBasePanelState';
import type { RunLogSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/RunLogSectionState';
import type { RunProgressSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/RunProgressSectionState';

// 메인 Controller의 보조 파일: 화면 상태를 기록하는 setter 묶음 (UIStateEdit).
// Panel 상태를 바꾸는 길은 이 묶음뿐이다. Section, root, Action, Controller가 모두 이 묶음으로 기록한다.
// setter는 그 setter가 기록하는 칸이 있는 곳 아래에 둔다: Panel 자체의 칸이면 Panel 아래에, Section의 칸이면 그 Section 이름 아래에.
// setter는 받은 값을 그 칸에 그대로 기록하기만 한다. 판단(늦게 온 답 버리기, 함께 바뀌어야 하는 칸 맞추기, 이미 열린 창인지 보기)과 계산은 Action이 해서 넘긴다.

// 지금 상태로 다음 상태를 만드는 함수를 받아 Panel 상태를 바꾼다. Controller가 하나를 만들어 넘긴다.
export type ChangeBootstrapBasePanelState = (Next: (State: BootstrapBasePanelState) => BootstrapBasePanelState) => void;

export function CreateBootstrapBasePanelUIStateEdit(Change: ChangeBootstrapBasePanelState)
{
    return {
        // Panel 자체의 칸
        Panel: {
            SetCatalog: (Catalog: EngineCatalog) =>
            {
                Change((State) => ({ ...State, Catalog }));
            },

            SetRun: (Run: BootstrapBasePanelRunState) =>
            {
                Change((State) => ({ ...State, Run }));
            },

            SetViewMode: (ViewMode: PanelViewMode) =>
            {
                Change((State) => ({ ...State, ViewMode }));
            },

            // 이 화면 위에 창 하나를 올린다.
            SetLayerOpened: (Entry: LayeredPanelEntry) =>
            {
                Change((State) => ({ ...State, LayeredStack: [...State.LayeredStack, Entry] }));
            },

            // 이 화면 위의 창 하나를 내린다.
            SetLayerClosed: (PanelId: string) =>
            {
                Change((State) => ({ ...State, LayeredStack: State.LayeredStack.filter((Entry) => Entry.PanelId !== PanelId) }));
            },
        },

        TypePickerSection: {
            SetType: (TypeId: string) =>
            {
                Change((State) => ({ ...State, TypePickerSection: { ...State.TypePickerSection, Type: { ...State.TypePickerSection.Type, Selected: TypeId } } }));
            },

            SetTypeTiles: (Tiles: TypeTileView[]) =>
            {
                Change((State) => ({ ...State, TypePickerSection: { ...State.TypePickerSection, Type: { ...State.TypePickerSection.Type, Tiles } } }));
            },

            SetEngineNotice: (Message: string | null) =>
            {
                Change((State) => ({ ...State, TypePickerSection: { ...State.TypePickerSection, EngineNotice: { Message } } }));
            },
        },

        ProjectFieldsSection: {
            SetProjectName: (Value: string) =>
            {
                Change((State) => ({ ...State, ProjectFieldsSection: { ...State.ProjectFieldsSection, ProjectName: { ...State.ProjectFieldsSection.ProjectName, Value } } }));
            },

            SetNameInvalid: (IsInvalid: boolean) =>
            {
                Change((State) => ({ ...State, ProjectFieldsSection: { ...State.ProjectFieldsSection, ProjectName: { ...State.ProjectFieldsSection.ProjectName, IsInvalid } } }));
            },

            SetTargetPath: (Value: string) =>
            {
                Change((State) => ({ ...State, ProjectFieldsSection: { ...State.ProjectFieldsSection, TargetPath: { Value } } }));
            },

            SetScreen: (ScreenId: string) =>
            {
                Change((State) => ({ ...State, ProjectFieldsSection: { ...State.ProjectFieldsSection, Screen: { ...State.ProjectFieldsSection.Screen, Selected: ScreenId } } }));
            },

            SetScreenSegments: (Segments: SegmentView[]) =>
            {
                Change((State) => ({ ...State, ProjectFieldsSection: { ...State.ProjectFieldsSection, Screen: { ...State.ProjectFieldsSection.Screen, Segments } } }));
            },

            SetReuse: (IsOn: boolean) =>
            {
                Change((State) => ({ ...State, ProjectFieldsSection: { ...State.ProjectFieldsSection, Reuse: { IsOn } } }));
            },

            SetRootCheck: (RootCheck: RootCheckResult | null) =>
            {
                Change((State) => ({ ...State, ProjectFieldsSection: { ...State.ProjectFieldsSection, Hint: { ...State.ProjectFieldsSection.Hint, RootCheck } } }));
            },

            SetNameCheck: (NameCheck: NameCheckResult) =>
            {
                Change((State) => ({ ...State, ProjectFieldsSection: { ...State.ProjectFieldsSection, Hint: { ...State.ProjectFieldsSection.Hint, NameCheck } } }));
            },

            SetHintView: (View: FieldHintView | null) =>
            {
                Change((State) => ({ ...State, ProjectFieldsSection: { ...State.ProjectFieldsSection, Hint: { ...State.ProjectFieldsSection.Hint, View } } }));
            },
        },

        OptionsSection: {
            SetInitFramework: (IsOn: boolean) =>
            {
                Change((State) => ({ ...State, OptionsSection: { ...State.OptionsSection, InitFramework: { IsOn } } }));
            },

            SetGit: (IsOn: boolean) =>
            {
                Change((State) => ({ ...State, OptionsSection: { ...State.OptionsSection, Git: { IsOn } } }));
            },

            // 추가 기능 스위치 하나(Addon.<id>)의 켜짐.
            SetAddon: (AddonId: string, IsOn: boolean) =>
            {
                Change((State) => ({ ...State, OptionsSection: { ...State.OptionsSection, Addon: { ...State.OptionsSection.Addon, IsOn: { ...State.OptionsSection.Addon.IsOn, [AddonId]: IsOn } } } }));
            },

            SetAddonItems: (Items: AddonView[]) =>
            {
                Change((State) => ({ ...State, OptionsSection: { ...State.OptionsSection, Addon: { ...State.OptionsSection.Addon, Items } } }));
            },
        },

        RunProgressSection: {
            SetRunTitle: (RunTitle: RunProgressSectionState['RunTitle']) =>
            {
                Change((State) => ({ ...State, RunProgressSection: { ...State.RunProgressSection, RunTitle } }));
            },

            SetRunSubtitle: (RunSubtitle: RunProgressSectionState['RunSubtitle']) =>
            {
                Change((State) => ({ ...State, RunProgressSection: { ...State.RunProgressSection, RunSubtitle } }));
            },

            SetRunNote: (Text: string | null) =>
            {
                Change((State) => ({ ...State, RunProgressSection: { ...State.RunProgressSection, RunNote: { Text } } }));
            },

            SetSteps: (Items: RunStep[]) =>
            {
                Change((State) => ({ ...State, RunProgressSection: { ...State.RunProgressSection, Step: { Items } } }));
            },
        },

        RunLogSection: {
            SetLog: (Log: RunLogSectionState['Log']) =>
            {
                Change((State) => ({ ...State, RunLogSection: { Log } }));
            },
        },

        ToolNoticeSection: {
            SetToolCheck: (Check: ToolCheckResult | null) =>
            {
                Change((State) => ({ ...State, ToolNoticeSection: { ToolNotice: { ...State.ToolNoticeSection.ToolNotice, Check } } }));
            },

            SetToolInstall: (Install: ToolInstallState) =>
            {
                Change((State) => ({ ...State, ToolNoticeSection: { ToolNotice: { ...State.ToolNoticeSection.ToolNotice, Install } } }));
            },

            SetToolNoticeShown: (Shown: ToolNoticeView | null) =>
            {
                Change((State) => ({ ...State, ToolNoticeSection: { ToolNotice: { ...State.ToolNoticeSection.ToolNotice, Shown } } }));
            },

            SetToolNoticeOpen: (IsOpen: boolean) =>
            {
                Change((State) => ({ ...State, ToolNoticeSection: { ToolNotice: { ...State.ToolNoticeSection.ToolNotice, IsOpen } } }));
            },
        },

        ActionDockSection: {
            SetDockMode: (Mode: DockMode) =>
            {
                Change((State) => ({ ...State, ActionDockSection: { ...State.ActionDockSection, Dock: { Mode } } }));
            },

            SetDryRunEnabled: (IsEnabled: boolean) =>
            {
                Change((State) => ({ ...State, ActionDockSection: { ...State.ActionDockSection, DryRun: { IsEnabled } } }));
            },

            SetCreateEnabled: (IsEnabled: boolean) =>
            {
                Change((State) => ({ ...State, ActionDockSection: { ...State.ActionDockSection, Create: { IsEnabled } } }));
            },

            SetProgress: (Progress: ProgressView) =>
            {
                Change((State) => ({ ...State, ActionDockSection: { ...State.ActionDockSection, Progress } }));
            },

            SetCommandOpen: (IsOpen: boolean) =>
            {
                Change((State) => ({ ...State, ActionDockSection: { ...State.ActionDockSection, CommandPopover: { IsOpen } } }));
            },

            SetCommandLine: (Text: string) =>
            {
                Change((State) => ({ ...State, ActionDockSection: { ...State.ActionDockSection, CommandLine: { Text } } }));
            },

            SetToast: (Message: string | null) =>
            {
                Change((State) => ({ ...State, ActionDockSection: { ...State.ActionDockSection, Toast: { Message } } }));
            },
        },
    };
}

export type BootstrapBasePanelUIStateEdit = ReturnType<typeof CreateBootstrapBasePanelUIStateEdit>;

// Action이 Run에서 받는 것. State와 UIStateEdit를 가리키므로 Types가 아니라 여기에 둔다 (Types는 State와 UIState를 가져오지 않는다).
export type BootstrapBasePanelActionContext = ActionContext<BootstrapBasePanelState, BootstrapBasePanelUIStateEdit, BootstrapBasePanelScreen>;

// Section이 root를 거치지 않고 setter 묶음을 쓰는 길. root가 Controller의 묶음을 이 Provider로 건넨다.
export const BootstrapBasePanelUIStateEditBundle = createContext<BootstrapBasePanelUIStateEdit | null>(null);

export function UseBootstrapBasePanelUIStateEdit(): BootstrapBasePanelUIStateEdit
{
    const UIStateEdit = useContext(BootstrapBasePanelUIStateEditBundle);

    if (UIStateEdit == null)
    {
        throw new Error('UseBootstrapBasePanelUIStateEdit was called outside BootstrapBasePanel.');
    }

    return UIStateEdit;
}
