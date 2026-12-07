import { app, BrowserWindow } from 'electron';
import { CommandProfile } from '@/core/config/CommandProfile';
import { StartCommandChannelServer } from '@/core/infra/CommandChannel';
import { ProcessBridgeChannel } from '@/core/infra/ProcessBridgeContract';
import { AnswerCommandRequest } from '@/managers/command/CommandCall';
import { CommandManager } from '@/managers/command/CommandManager';

// 밖에서 온 명령이 떠 있는 이 앱에 닿게 한다. 명령은 managers/command에 등록된 Manager로 가고, 명령 Manager가 보낸 이벤트는 모든 창으로 간다.
// 여기서는 아무것도 정하지 않는다. 어떤 명령이 있는지는 managers/command에서 정한다.
export function RegisterCommandChannel(): void
{
    // 화면은 process bridge의 이벤트와 같은 길로 받는다.
    CommandManager.SetEventSink((EventName, Payload) =>
    {
        BrowserWindow.getAllWindows().forEach((OpenWindow) =>
        {
            if (OpenWindow.isDestroyed() === false)
            {
                OpenWindow.webContents.send(ProcessBridgeChannel.Event, EventName, Payload);
            }
        });
    });

    // 개발 실행에서는 항상 연다. 묶은 앱에서는 설정이 켜져 있을 때만 연다.
    if (app.isPackaged === false || CommandProfile.OpenChannelInPackagedApp)
    {
        StartCommandChannelServer(AnswerCommandRequest);
    }
}
