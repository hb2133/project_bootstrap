import { contextBridge, ipcRenderer } from 'electron';
import { ProcessBridgeChannel, ProcessBridgeGlobalName } from '@/core/infra/ProcessBridgeContract';
import type { ProcessBridgeApi } from '@/core/infra/ProcessBridgeContract';

// 화면과 메인 프로세스 사이의 하나뿐인 문. 등록된 Manager를 부르는 호출과, 돌아오는 이벤트가 지나간다.
// 기능을 더할 때 여기를 고치지 않는다. managers/process_bridge에 Manager를 만들어 등록한다.
const Bridge: ProcessBridgeApi = {
    Invoke: (ManagerName, MethodName, Args) => ipcRenderer.invoke(ProcessBridgeChannel.Invoke, ManagerName, MethodName, Args),
    Subscribe: (EventName, Listener) =>
    {
        // 첫 값은 Electron의 이벤트 객체다. 그 뒤가 이벤트 이름과 내용이다.
        const Handle = (...Received: unknown[]) =>
        {
            if (Received[1] === EventName)
            {
                Listener(Received[2]);
            }
        };

        ipcRenderer.on(ProcessBridgeChannel.Event, Handle);

        return () =>
        {
            ipcRenderer.removeListener(ProcessBridgeChannel.Event, Handle);
        };
    },
};

contextBridge.exposeInMainWorld(ProcessBridgeGlobalName, Bridge);
