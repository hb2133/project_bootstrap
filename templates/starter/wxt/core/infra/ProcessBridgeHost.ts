import { browser } from 'wxt/browser';
import { ProcessBridgeChannel } from '@/core/infra/ProcessBridgeContract';
import type { ProcessBridgeEventMessage, ProcessBridgeInvokeMessage, ProcessBridgeReply } from '@/core/infra/ProcessBridgeContract';

type ProcessBridgeCallHandler = (ManagerName: unknown, MethodName: unknown, Args: unknown) => Promise<unknown>;

// process bridge의 background 쪽 끝. 호출을 받고 이벤트를 보낸다. Manager에 대해서는 아무것도 정하지 않는다.
// 확장 자신의 화면(popup, options, side panel, new tab)에만 답한다. content script는 웹 페이지 안에서 도는 코드라서 그 호출은 거절한다.
export function ListenProcessBridgeCalls(Handler: ProcessBridgeCallHandler): void
{
    const OwnPages = `${globalThis.location.origin}/`;

    browser.runtime.onMessage.addListener((Message: unknown, Sender, SendResponse) =>
    {
        const Received = Message as Partial<ProcessBridgeInvokeMessage> | null;

        if (Received == null || Received.Channel !== ProcessBridgeChannel.Invoke)
        {
            return undefined;
        }

        const Reply = (Value: ProcessBridgeReply) => SendResponse(Value);

        if (Sender.url == null || Sender.url.startsWith(OwnPages) === false)
        {
            Reply({ Ok: false, Message: 'Process bridge: only the pages of this extension may call it.' });

            return undefined;
        }

        void Handler(Received.ManagerName, Received.MethodName, Received.Args).then(
            (Value) => Reply({ Ok: true, Value }),
            (Problem: unknown) => Reply({ Ok: false, Message: Problem instanceof Error ? Problem.message : String(Problem) }),
        );

        // Manager가 끝날 때까지 답을 열어 둔다.
        return true;
    });
}

export function SendProcessBridgeEvent(EventName: string, Payload: unknown): void
{
    const Message: ProcessBridgeEventMessage = { Channel: ProcessBridgeChannel.Event, EventName, Payload };

    // 열려 있는 화면이 없으면 아무도 받지 않는다. 오류가 아니다.
    void browser.runtime.sendMessage(Message).catch(() => undefined);
}
