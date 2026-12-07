// 값으로 온 알림을 한 줄의 글로 바꾸는 표.
// 알림은 Key로 종류를 가르고 나머지 칸에 그 일의 값을 담은 객체다 (src/define/MessageTypes.ts).
// 표는 Key마다 글을 만드는 함수를 하나씩 둔다. Key가 하나라도 빠지면 타입 검사가 알린다.
// 화면은 Strings.ts의 한국어 표를, 명령은 명령 쪽의 영어 표를 쓴다. 같은 알림을 쪽마다 제 말로 적는다.
export type MessageTable<TMessage extends { Key: string }> = {
    [TKey in TMessage['Key']]: (Message: Extract<TMessage, { Key: TKey }>, Say: (Inner: TMessage) => string) => string;
};

// 알림 하나를 그 표로 글로 바꾼다. 알림 안에 든 알림(안내의 까닭 등)은 Say로 같은 표에서 바꾼다.
export function SayMessage<TMessage extends { Key: string }>(Table: MessageTable<TMessage>, Message: TMessage): string
{
    const Write = Table[Message.Key as TMessage['Key']] as (Message: TMessage, Say: (Inner: TMessage) => string) => string;

    return Write(Message, (Inner) => SayMessage(Table, Inner));
}
