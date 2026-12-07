import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Strings } from '@/core/localization/Strings';
import { BindActions } from '@/panels/Action';
import { ToolStatusLayeredPanelActionMap } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelActionMap';
import type { ToolStatusLayeredPanelActions } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelActionMap';
import type { ToolStatusLabels, ToolStatusLayeredPanelScreen } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelTypes';
import type { ToolStatusLayeredPanelActionContext } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelUIState';
import { CreateToolStatusLayeredPanelUIStateEdit } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelUIState';
import type { ToolStatusLayeredPanelUIStateEdit } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelUIState';
import { InitialToolStatusLayeredPanelState } from '@/panels/layered/ToolStatusLayeredPanel/controller/state/ToolStatusLayeredPanelState';
import type { ToolStatusLayeredPanelState } from '@/panels/layered/ToolStatusLayeredPanel/controller/state/ToolStatusLayeredPanelState';
import type { ToolStatusLayeredPanelBindings } from '@/panels/layered/ToolStatusLayeredPanel/ToolStatusLayeredPanelInterface';

export interface ToolStatusLayeredPanelController
{
    Labels: ToolStatusLabels;
    // 이 창의 상태. Section은 자기 상태를 그대로 그린다.
    State: ToolStatusLayeredPanelState;

    // 화면 상태를 기록하는 setter 묶음(ToolStatusLayeredPanelUIStateEdit). root가 Provider로 Section에 건넨다.
    UIStateEdit: ToolStatusLayeredPanelUIStateEdit;
    // 등록표(ToolStatusLayeredPanelActionMap)로 묶은 Action. root가 Provider로 Section에 건넨다.
    Actions: ToolStatusLayeredPanelActions;
}

// 도구 상태 창의 Controller. 상태와 Action을 관장한다. 계산하지 않는다.
// 상태: 이 창의 상태를 보관하고, 바꾸는 길(Change) 하나를 setter 묶음(UIStateEdit)으로 감싸 내놓는다. 상태의 모양과 처음 값은 state/에 있다.
// Action: 등록표의 Action을 묶어 내놓고, 창이 열리면 목록 받기를 시작한다. 줄의 모양은 목록을 바꾼 Action이 계산해서 기록한다 (보조 파일 Rows).
// Action의 화면 요청(지우기 전의 확인, 지웠다는 알림, 닫기)은 이 창을 연 BasePanel의 Bindings로 넘긴다.
export function UseToolStatusLayeredPanelController(Bindings: ToolStatusLayeredPanelBindings): ToolStatusLayeredPanelController
{
    const [State, SetState] = useState<ToolStatusLayeredPanelState>(InitialToolStatusLayeredPanelState);
    const StateRef = useRef<ToolStatusLayeredPanelState>(State);
    const BindingsRef = useRef(Bindings);

    BindingsRef.current = Bindings;

    // 이 창의 상태를 바꾸는 길은 이 함수 하나다. 바깥에는 UIStateEdit의 setter로만 나간다.
    // 기록한 바로 뒤에 GetState로 읽어도 기록한 값이 나오도록, 다음 상태를 먼저 구해 둔다.
    const Change = useCallback((Next: (Current: ToolStatusLayeredPanelState) => ToolStatusLayeredPanelState) =>
    {
        const Changed = Next(StateRef.current);

        if (Changed === StateRef.current)
        {
            return;
        }

        StateRef.current = Changed;
        SetState(Changed);
    }, []);

    const UIStateEdit = useMemo(() => CreateToolStatusLayeredPanelUIStateEdit(Change), [Change]);

    const Actions = useMemo(() =>
    {
        const Screen: ToolStatusLayeredPanelScreen = {
            ConfirmReset: (Request) => BindingsRef.current.OnRequestResetConfirm(Request),
            NotifyToolsChanged: () => BindingsRef.current.OnToolsChanged(),
            RequestClose: (Reason) => BindingsRef.current.OnRequestClose(Reason),
        };

        const Context: ToolStatusLayeredPanelActionContext = {
            GetState: () => StateRef.current,
            UIStateEdit,
            Screen,
        };

        return BindActions(ToolStatusLayeredPanelActionMap, Context);
    }, [UIStateEdit]);

    useEffect(() =>
    {
        void Actions.InspectTools();
    }, [Actions]);

    return {
        Labels: {
            Title: Strings.ToolStatus.Title,
            Loading: Strings.ToolStatus.Loading,
            Close: Strings.ToolStatus.Close,
            Recheck: Strings.ToolStatus.Recheck,
            Rechecking: Strings.ToolStatus.Rechecking,
        },
        State,

        UIStateEdit,
        Actions,
    };
}
