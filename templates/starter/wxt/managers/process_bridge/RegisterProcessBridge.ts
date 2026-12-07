import { ListenProcessBridgeCalls, SendProcessBridgeEvent } from '@/core/infra/ProcessBridgeHost';
import { CallProcessBridgeManager } from '@/managers/process_bridge/ProcessBridgeCall';
import { ProcessBridgeManager } from '@/managers/process_bridge/ProcessBridgeManager';

// background에서 process bridge를 잇는다. 화면에서 온 호출은 등록된 Manager로 가고, Manager가 보낸 이벤트는 열려 있는 화면으로 간다.
// background가 시작될 때 background.ts가 한 번 부른다. 여기서는 아무것도 정하지 않는다. 어느 Manager의 어느 메서드를 부를 수 있는지는 등록 목록과 Exposed가 정한다.
export function RegisterProcessBridge(): void
{
    ListenProcessBridgeCalls(CallProcessBridgeManager);
    ProcessBridgeManager.SetEventSink(SendProcessBridgeEvent);
}
