// process bridge의 계약. 확장의 화면과 background 사이를 오가는 것을 적는다.
// 양쪽 끝이 이름과 모양을 여기서 읽는다.
export const ProcessBridgeChannel = {
    // 화면이 background의 등록된 Manager에게, 열어 둔 메서드 하나를 실행해 달라고 한다.
    Invoke: 'process-bridge:invoke',
    // background가 열려 있는 화면에 이벤트를 보낸다.
    Event: 'process-bridge:event',
} as const;

// 화면이 쓰는 것. 인자, 결과, 이벤트의 내용은 순수한 데이터로 오간다.
export interface ProcessBridgeApi
{
    Invoke(ManagerName: string, MethodName: string, Args: unknown[]): Promise<unknown>;
    // 듣기를 멈추는 함수를 돌려준다.
    Subscribe(EventName: string, Listener: (Payload: unknown) => void): () => void;
}

// 호출 하나. 화면이 보내는 메시지의 모양이다.
export interface ProcessBridgeInvokeMessage
{
    Channel: typeof ProcessBridgeChannel.Invoke;
    ManagerName: string;
    MethodName: string;
    Args: unknown[];
}

// 이벤트 하나. background가 보내는 메시지의 모양이다.
export interface ProcessBridgeEventMessage
{
    Channel: typeof ProcessBridgeChannel.Event;
    EventName: string;
    Payload: unknown;
}

// 호출에 대한 답. 오류는 그대로 건너갈 수 없어서 메시지만 건너간다.
export type ProcessBridgeReply = { Ok: true; Value: unknown } | { Ok: false; Message: string };
