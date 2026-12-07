import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { EngineCatalog } from '@/managers/process_bridge/catalog_manager/CatalogManagerTypes';
import { BindActions } from '@/panels/Action';
import { BootstrapBasePanelActionMap } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelActionMap';
import type { BootstrapBasePanelActions } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelActionMap';
import { SectionLabels } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelSetup';
import { UseBootstrapBasePanelSubscriptionController } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelSubscriptionController';
import type { BootstrapBasePanelScreen, SectionLabelSet } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';
import { CreateBootstrapBasePanelUIStateEdit } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';
import type { BootstrapBasePanelUIStateEdit } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';
import { InitialBootstrapBasePanelState } from '@/panels/base/BootstrapBasePanel/controller/state/BootstrapBasePanelState';
import type { BootstrapBasePanelState } from '@/panels/base/BootstrapBasePanel/controller/state/BootstrapBasePanelState';
import { IdleToolInstall } from '@/panels/base/BootstrapBasePanel/controller/state/ToolNoticeSectionState';
import { ConfirmLayeredPanelId } from '@/panels/layered/ConfirmLayeredPanel/ConfirmLayeredPanelInterface';
import type { ToolStatusLayeredPanelBindings } from '@/panels/layered/ToolStatusLayeredPanel/ToolStatusLayeredPanelInterface';

const ToastDurationMs = 2200;
const ToolDoneDurationMs = 1600;
const RootCheckDelayMs = 160;

// 엔진 목록을 불러오지 못했을 때 대신 담는 목록. 엔진을 찾지 못했다는 안내가 나오고 만들기는 막힌다.
const EmptyCatalog: EngineCatalog = {
    EngineRoot: '',
    IsEngineFound: false,
    ProjectTypes: [],
    VerifyCommandsByType: {},
    Addons: [],
    DefaultTargetPath: '',
};

export interface BootstrapBasePanelController
{
    Labels: SectionLabelSet;
    // Panel 상태. root는 Panel 자체의 칸(화면, 떠 있는 창)을, Section은 자기 상태를 그대로 그린다.
    State: BootstrapBasePanelState;

    // 화면 상태를 기록하는 setter 묶음(BootstrapBasePanelUIStateEdit). root가 부르고, Section에는 Provider로 건넨다.
    UIStateEdit: BootstrapBasePanelUIStateEdit;
    // 등록표(BootstrapBasePanelActionMap)로 묶은 Action. root가 부르고, Section에는 Provider로 건넨다.
    Actions: BootstrapBasePanelActions;
    // 도구 상태 창에 넘겨주는 공개 함수. 닫기는 layered stack 항목의 것을 root가 붙인다.
    ToolStatusBindings: Omit<ToolStatusLayeredPanelBindings, 'OnRequestClose'>;
}

// Action의 화면 요청 가운데 이 화면의 상태를 바꾸는 것으로 끝나지 않는 것. 확인 창은 답이 올 때까지 기다린다.
// 창을 열고 닫는 것은 UIStateEdit로 창 목록에 기록한다. 확인 창이 이미 떠 있는지는 묻는 Action이 가른다.
function CreateScreen(UIStateEdit: BootstrapBasePanelUIStateEdit): BootstrapBasePanelScreen
{
    return {
        Confirm: (Payload) => new Promise<boolean>((Resolve) =>
        {
            UIStateEdit.Panel.SetLayerOpened({
                PanelId: ConfirmLayeredPanelId,
                Phase: 'visible',
                Payload,
                // 이 화면의 확인은 모두 기존 폴더나 설치한 도구를 건드리는 것이어서, 바깥 클릭이나 Esc로 닫지 않는다.
                Dismissible: false,
                // 확인 창은 확인을 OnComplete로, 취소를 닫기 요청으로 알린다.
                OnComplete: () =>
                {
                    UIStateEdit.Panel.SetLayerClosed(ConfirmLayeredPanelId);
                    Resolve(true);
                },
                OnRequestClose: () =>
                {
                    UIStateEdit.Panel.SetLayerClosed(ConfirmLayeredPanelId);
                    Resolve(false);
                },
            });
        }),
    };
}

// BootstrapBasePanel의 Controller. 상태와 Action을 관장한다. 계산하지 않는다.
// 상태: Panel 상태를 보관하고, 바꾸는 길(Change) 하나를 setter 묶음(UIStateEdit)으로 감싸 내놓는다. 상태의 모양과 처음 값은 state/에 있다.
//   상태는 그대로 내려준다. root는 Panel 자체의 칸을, Section은 자기 상태를 그린다. 화면에 보일 값은 Action(CheckSetup, ShowRunState)이 계산해서 기록해 둔다.
// Action: 등록표의 Action을 묶어 내놓고, 사용자 행동이 아닌 일은 여기서 Action을 불러 시작한다
//   (화면이 열릴 때의 준비, 입력이 멈춘 뒤의 폴더 확인, 도구 상태 창이 Bindings로 요청한 일). 값을 바꾼 뒤에는 이어서 표시 칸을 정하는 Action을 부른다.
// 잠깐 보인 뒤 닫는 표시의 타이머는 Manager도 Action도 필요 없어서 여기서 UIStateEdit로 직접 기록한다.
// Manager는 부르지 않는다.
export function UseBootstrapBasePanelController(): BootstrapBasePanelController
{
    const [State, SetState] = useState<BootstrapBasePanelState>(InitialBootstrapBasePanelState);
    const StateRef = useRef<BootstrapBasePanelState>(State);

    // Panel 상태를 바꾸는 길은 이 함수 하나다. 바깥에는 UIStateEdit의 setter로만 나간다.
    // 다음 상태를 먼저 구해 StateRef에 넣으므로, 기록한 바로 뒤에 GetState로 읽어도 기록한 값이 나온다 (SetState는 다시 그릴 때에야 반영된다).
    const Change = useCallback((Next: (Current: BootstrapBasePanelState) => BootstrapBasePanelState) =>
    {
        const Changed = Next(StateRef.current);

        if (Changed === StateRef.current)
        {
            return;
        }

        StateRef.current = Changed;
        SetState(Changed);
    }, []);

    // 묶음은 한 번만 만든다. setter와 Action은 상태를 StateRef로 읽으므로 렌더마다 새로 만들 필요가 없고, effect의 의존성으로 적어도 된다.
    const UIStateEdit = useMemo(() => CreateBootstrapBasePanelUIStateEdit(Change), [Change]);

    const Actions = useMemo(() =>
    {
        const Context: BootstrapBasePanelActionContext = {
            GetState: () => StateRef.current,
            UIStateEdit,
            Screen: CreateScreen(UIStateEdit),
        };

        return BindActions(BootstrapBasePanelActionMap, Context);
    }, [UIStateEdit]);

    const ProjectName = State.ProjectFieldsSection.ProjectName.Value;
    const TargetPath = State.ProjectFieldsSection.TargetPath.Value;
    const RunPhase = State.Run.Phase;
    const ToolInstallPhase = State.ToolNoticeSection.ToolNotice.Install.Phase;
    const ToastMessage = State.ActionDockSection.Toast.Message;

    // 화면이 열릴 때: 설정 화면을 바로 보이고, 목록을 받은 뒤에 다시 검사한다.
    useEffect(() =>
    {
        void Actions.CheckSetup();
        void Actions.PrepareSetup().then((Result) =>
        {
            if (Result.Ok === false)
            {
                UIStateEdit.Panel.SetCatalog(EmptyCatalog);
            }

            void Actions.CheckSetup();
        });
    }, [Actions, UIStateEdit]);

    // Manager가 보낸 이벤트는 구독 Controller가 듣고, 받은 이벤트를 이 Controller가 묶은 Action에 넘긴다.
    UseBootstrapBasePanelSubscriptionController(Actions);

    // 이름이나 위치가 바뀌면(설정 화면으로 돌아와도) 같은 폴더가 이미 있는지 다시 확인한다. 입력하는 동안은 잠깐 기다렸다가 확인한다.
    // 확인할 것이 없으면(실행 중, 만들 위치가 비었음) Action이 그냥 돌아온다.
    useEffect(() =>
    {
        const Timer = setTimeout(() =>
        {
            void Actions.CheckProjectRoot().then(() => Actions.CheckSetup());
        }, RootCheckDelayMs);

        return () =>
        {
            clearTimeout(Timer);
        };
    }, [ProjectName, TargetPath, RunPhase, Actions]);

    useEffect(() =>
    {
        if (ToastMessage == null)
        {
            return undefined;
        }

        const Timer = setTimeout(() =>
        {
            UIStateEdit.ActionDockSection.SetToast(null);
        }, ToastDurationMs);

        return () =>
        {
            clearTimeout(Timer);
        };
    }, [ToastMessage, UIStateEdit]);

    // 설치를 마쳤다는 표시는 잠깐 보여준 뒤 닫는다.
    useEffect(() =>
    {
        if (ToolInstallPhase !== 'Done')
        {
            return undefined;
        }

        const Timer = setTimeout(() =>
        {
            UIStateEdit.ToolNoticeSection.SetToolInstall(IdleToolInstall);
            void Actions.CheckSetup();
        }, ToolDoneDurationMs);

        return () =>
        {
            clearTimeout(Timer);
        };
    }, [ToolInstallPhase, UIStateEdit, Actions]);

    const ToolStatusBindings = useMemo(() => ({
        // 지우기 전의 확인 창은 이 화면이 띄운다. 확인 창을 띄우지 못했으면 지우지 않는다.
        OnRequestResetConfirm: async (Request: Parameters<ToolStatusLayeredPanelBindings['OnRequestResetConfirm']>[0]) =>
        {
            const Result = await Actions.ConfirmToolReset(Request);

            return Result.Ok && Result.Value;
        },
        // 지운 도구는 그 창이 이미 다시 찾았다. 지금 설정에 필요한 도구는 찾아 둔 것으로 다시 판단한다.
        OnToolsChanged: () =>
        {
            void Actions.CheckTools({ IsFresh: false }).then(() => Actions.CheckSetup());
        },
    }), [Actions]);

    return {
        Labels: SectionLabels,
        State,
        UIStateEdit,
        Actions,
        ToolStatusBindings,
    };
}
