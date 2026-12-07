import { browser } from 'wxt/browser';
import { ProcessBridgeChannel } from '@/core/infra/ProcessBridgeContract';
import type { ProcessBridgeApi, ProcessBridgeEventMessage, ProcessBridgeInvokeMessage, ProcessBridgeReply } from '@/core/infra/ProcessBridgeContract';

// 끝에 붙은 undefined 인자를 뗀다. Chrome에서는 메시지가 JSON으로 옮겨져서 undefined가 건너가지 못하고, 배열 안에서는 null이 된다.
// 끝의 undefined는 적지 않은 인자와 같으므로, 떼고 보내면 받는 쪽에서도 적지 않은 인자가 된다.
function DropTrailingUndefined(Args: unknown[]): unknown[]
{
    let Length = Args.length;

    while (Length > 0 && Args[Length - 1] === undefined)
    {
        Length -= 1;
    }

    return Args.slice(0, Length);
}

const Bridge: ProcessBridgeApi = {
    Invoke: async (ManagerName, MethodName, Args) =>
    {
        // 목록이 아닌 것은 그대로 보낸다. 받는 쪽이 거절한다.
        const Sent = Array.isArray(Args) ? DropTrailingUndefined(Args) : Args;
        const Message: ProcessBridgeInvokeMessage = { Channel: ProcessBridgeChannel.Invoke, ManagerName, MethodName, Args: Sent };
        const Reply = await browser.runtime.sendMessage(Message) as ProcessBridgeReply | undefined;

        if (Reply == null)
        {
            throw new Error('The process bridge got no answer. background.ts did not register it.');
        }

        if (Reply.Ok === false)
        {
            throw new Error(Reply.Message);
        }

        return Reply.Value;
    },
    Subscribe: (EventName, Listener) =>
    {
        const OwnPages = `${globalThis.location.origin}/`;
        const Handle = (Message: unknown, Sender: { url?: string }): undefined =>
        {
            const Received = Message as Partial<ProcessBridgeEventMessage> | null;

            // 웹 페이지 안에서 도는 코드(content script)가 보낸 것은 이벤트로 받지 않는다.
            if (Sender.url != null && Sender.url.startsWith(OwnPages) === false)
            {
                return undefined;
            }

            if (Received != null && Received.Channel === ProcessBridgeChannel.Event && Received.EventName === EventName)
            {
                Listener(Received.Payload);
            }

            return undefined;
        };

        browser.runtime.onMessage.addListener(Handle);

        return () =>
        {
            browser.runtime.onMessage.removeListener(Handle);
        };
    },
};

// process bridge의 화면 쪽 끝. background로 호출을 보내고, 돌아오는 이벤트를 듣는다.
export function GetProcessBridge(): ProcessBridgeApi
{
    return Bridge;
}
