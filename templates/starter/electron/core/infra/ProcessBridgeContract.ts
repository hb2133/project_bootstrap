// process bridge의 계약. 화면과 메인 프로세스 사이를 오가는 것을 적는다.
// preload.ts, 메인 프로세스, 화면이 모두 여기서 이름을 읽는다.
export const ProcessBridgeChannel = {
    // 화면이 메인 프로세스의 등록된 Manager에게, 열어 둔 메서드 하나를 실행해 달라고 한다.
    Invoke: 'process-bridge:invoke',
    // 메인 프로세스가 화면에 이벤트를 보낸다.
    Event: 'process-bridge:event',
} as const;

// preload.ts가 window에 올릴 때 쓰는 bridge의 이름.
export const ProcessBridgeGlobalName = 'ProcessBridge';

// preload.ts가 window에 올리는 것. 인자, 결과, 이벤트의 내용은 순수한 데이터로 오간다.
export interface ProcessBridgeApi
{
    Invoke(ManagerName: string, MethodName: string, Args: unknown[]): Promise<unknown>;
    // 듣기를 멈추는 함수를 돌려준다.
    Subscribe(EventName: string, Listener: (Payload: unknown) => void): () => void;
}
