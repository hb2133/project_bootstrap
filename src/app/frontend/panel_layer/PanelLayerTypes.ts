// layered stack의 자료형. stack의 주인은 BasePanel의 Controller이고, PanelLayerHost가 그린다.
// 여기에 한 번만 선언한다. Panel 안에 다시 선언하지 않는다.

export type LayeredPanelPhase =
    | 'entering'
    | 'visible'
    | 'closing';

export type LayeredCloseReason =
    | 'confirm'
    | 'cancel'
    | 'backdrop'
    | 'escape'
    | 'external'
    | 'replace';

export interface LayeredPanelEntry<TPayload = unknown, TResult = unknown>
{
    PanelId: string;
    Phase: LayeredPanelPhase;
    Payload?: TPayload;
    // 적지 않으면 dismiss할 수 있다는 뜻이다.
    Dismissible?: boolean;
    AnchorMetadata?: unknown;
    OnComplete?: (Result: TResult) => void;
    OnRequestClose?: (Reason: LayeredCloseReason) => void;
}
