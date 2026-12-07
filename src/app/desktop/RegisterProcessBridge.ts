import { BrowserWindow, ipcMain } from 'electron';
import { ProcessBridgeChannel } from '@/core/infra/ProcessBridgeContract';
import { CallProcessBridgeManager } from '@/managers/process_bridge/ProcessBridgeCall';
import { ProcessBridgeManager } from '@/managers/process_bridge/ProcessBridgeManager';

// 메인 프로세스에서 process bridge를 잇는다. 화면에서 온 호출은 등록된 Manager로 가고, Manager가 보낸 이벤트는 모든 창으로 간다.
// 여기서는 아무것도 정하지 않는다. 어느 Manager의 어느 메서드를 부를 수 있는지는 managers/process_bridge에서 정한다.
export function RegisterProcessBridge(): void
{
    // 첫 값은 Electron의 이벤트 객체다. 나머지가 preload.ts가 보낸 것이다.
    ipcMain.handle(ProcessBridgeChannel.Invoke, (...Received: unknown[]) => CallProcessBridgeManager(Received[1], Received[2], Received[3]));

    ProcessBridgeManager.SetEventSink((EventName, Payload) =>
    {
        BrowserWindow.getAllWindows().forEach((OpenWindow) =>
        {
            if (OpenWindow.isDestroyed() === false)
            {
                OpenWindow.webContents.send(ProcessBridgeChannel.Event, EventName, Payload);
            }
        });
    });
}
