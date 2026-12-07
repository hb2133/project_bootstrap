import { Manager } from '@/managers/Manager';

type ProcessBridgeEventSink = (EventName: string, Payload: unknown) => void;

// 화면 뒤에서 돌면서 화면이 process bridge로 부르는 Manager의 뿌리.
// "화면 뒤"는 데스크톱 앱에서는 메인 프로세스, 브라우저 확장에서는 background다.
// 이런 Manager는 managers/process_bridge 아래에 두고 ProcessBridgeManagerMap에 올린다.
// 화면은 Exposed에 적힌 메서드만 부를 수 있다. bridge를 건너는 것은 순수한 데이터이고, 화면 쪽에서는 모든 호출이 Promise를 돌려준다.
export abstract class ProcessBridgeManager extends Manager
{
    // 이벤트가 가는 곳. 앱을 시작한 입구가 정한다. 창일 수도 있고, 창이 없을 때는 다른 것일 수도 있다.
    private static EventSink: ProcessBridgeEventSink | null = null;

    public static SetEventSink(Sink: ProcessBridgeEventSink | null): void
    {
        ProcessBridgeManager.EventSink = Sink;
    }

    // 화면이 부를 수 있는 메서드의 이름. "as const"로 적어야 화면이 정확히 이 메서드들만 본다.
    public abstract readonly Exposed: readonly string[];

    // 입구가 이어 둔 곳으로 이벤트를 보낸다. 이어 둔 곳이 없으면 아무 일도 하지 않는다.
    protected Emit(EventName: string, Payload: unknown): void
    {
        ProcessBridgeManager.EventSink?.(EventName, Payload);
    }
}
