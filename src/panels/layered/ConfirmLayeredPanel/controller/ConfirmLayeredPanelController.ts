import { useMemo, useRef } from 'react';
import { BindActions } from '@/panels/Action';
import { ConfirmLayeredPanelActionMap } from '@/panels/layered/ConfirmLayeredPanel/controller/ConfirmLayeredPanelActionMap';
import type { ConfirmLayeredPanelActions } from '@/panels/layered/ConfirmLayeredPanel/controller/ConfirmLayeredPanelActionMap';
import type {
    ConfirmLayeredPanelActionContext,
    ConfirmLayeredPanelScreen,
} from '@/panels/layered/ConfirmLayeredPanel/controller/ConfirmLayeredPanelTypes';
import type {
    ConfirmLayeredPanelBindings,
    ConfirmLayeredPanelPayload,
    ConfirmLayeredPanelRow,
} from '@/panels/layered/ConfirmLayeredPanel/ConfirmLayeredPanelInterface';

export interface ConfirmLayeredPanelController
{
    Title: string;
    Path: string | null;
    Rows: ConfirmLayeredPanelRow[];
    ConfirmLabel: string;
    CancelLabel: string;

    // 등록표(ConfirmLayeredPanelActionMap)로 묶은 Action. root가 Provider로 Section에 건넨다.
    Actions: ConfirmLayeredPanelActions;
}

// 확인 창의 Controller. 받은 내용을 Section에 내려주고, 답하기 Action의 화면 요청을 이 창을 연 쪽의 Bindings로 넘긴다.
export function UseConfirmLayeredPanelController(Payload: ConfirmLayeredPanelPayload, Bindings: ConfirmLayeredPanelBindings): ConfirmLayeredPanelController
{
    // 묶음은 한 번만 만든다. 받은 내용과 Bindings는 그때그때의 것을 읽는다.
    const PayloadRef = useRef(Payload);
    const BindingsRef = useRef(Bindings);

    PayloadRef.current = Payload;
    BindingsRef.current = Bindings;

    const Actions = useMemo(() =>
    {
        const Screen: ConfirmLayeredPanelScreen = {
            Complete: () => BindingsRef.current.OnComplete(),
            RequestClose: (Reason) => BindingsRef.current.OnRequestClose(Reason),
        };

        const Context: ConfirmLayeredPanelActionContext = {
            GetState: () => PayloadRef.current,
            // 이 창은 기억할 것이 없어서 기록할 setter도 없다.
            UIStateEdit: {},
            Screen,
        };

        return BindActions(ConfirmLayeredPanelActionMap, Context);
    }, []);

    return {
        Title: Payload.Title,
        Path: Payload.Path,
        Rows: Payload.Rows,
        ConfirmLabel: Payload.ConfirmLabel,
        CancelLabel: Payload.CancelLabel,

        Actions,
    };
}
