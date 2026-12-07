import { app } from 'electron';
import fs from 'fs';
import net from 'net';
import path from 'path';

// 밖에서 온 명령이 떠 있는 앱에 닿는 로컬 통로. 메인 프로세스에서만 쓴다.
// 떠 있는 앱이 통로를 열어 두면(StartCommandChannelServer), 명령으로 실행된 프로세스가 거기에 붙어 요청 하나를 보내고 답 하나를 받는다(SendToCommandChannel).
// 요청과 답은 JSON 한 줄씩이다. 무엇을 실행할지는 여기서 정하지 않는다. 받은 요청은 넘겨받은 함수에 그대로 건넨다.

export type CommandChannelReply = {
    // 떠 있는 앱의 통로에 닿았는지. 닿지 않았으면 떠 있는 앱이 없거나 그 앱이 통로를 열지 않은 것이다.
    IsReached: boolean;
    Answer: unknown;
};

// 통로의 자리. Windows는 이름 붙은 파이프, 그 밖에는 소켓 파일이다. 개발 실행과 묶은 앱은 서로 다른 통로를 쓴다.
export function ResolveCommandChannelPath(): string
{
    const RunKind = app.isPackaged ? '' : '-dev';

    if (process.platform === 'win32')
    {
        // 파이프 이름에 쓸 수 없는 글자만 바꾼다. 글자를 더 넓게 바꾸면 이름이 한글인 앱끼리 같은 통로가 된다.
        return `\\\\.\\pipe\\${app.getName().replace(/[^\p{L}\p{N}_-]/gu, '-')}${RunKind}-command`;
    }

    return path.join(app.getPath('userData'), `command${RunKind}.sock`);
}

async function ReplyToLine(Socket: net.Socket, Line: string, Answer: (Request: unknown) => Promise<unknown>): Promise<void>
{
    let Request: unknown = undefined;

    try
    {
        Request = JSON.parse(Line);
    }
    catch
    {
        Request = undefined;
    }

    let Reply: unknown = null;

    try
    {
        Reply = await Answer(Request);
    }
    catch
    {
        Reply = null;
    }

    if (Socket.destroyed === false)
    {
        Socket.write(`${JSON.stringify(Reply ?? null)}\n`);
    }
}

function Listen(Server: net.Server, ChannelPath: string, IsRetry: boolean): void
{
    Server.once('error', (Problem: NodeJS.ErrnoException) =>
    {
        // Windows에서 이 오류는 같은 앱이 이미 떠서 통로를 쓰고 있다는 뜻이다. 이 실행은 통로 없이 간다.
        if (Problem.code !== 'EADDRINUSE' || process.platform === 'win32' || IsRetry)
        {
            return;
        }

        // 소켓 파일은 앱이 비정상으로 끝나면 남는다. 받는 쪽이 없으면 지난 실행이 남긴 것이므로 치우고 다시 연다.
        const Probe = net.connect(ChannelPath);

        Probe.once('connect', () => Probe.destroy());
        Probe.once('error', () =>
        {
            fs.rmSync(ChannelPath, { force: true });
            Listen(Server, ChannelPath, true);
        });
    });
    Server.listen(ChannelPath);
}

// 통로를 연다. 요청이 올 때마다 Answer를 부르고 그 결과를 돌려보낸다.
export function StartCommandChannelServer(Answer: (Request: unknown) => Promise<unknown>): void
{
    const ChannelPath = ResolveCommandChannelPath();
    const Server = net.createServer((Socket) =>
    {
        let Received = '';

        Socket.setEncoding('utf8');
        Socket.on('data', (Chunk: string) =>
        {
            Received += Chunk;

            for (let LineEnd = Received.indexOf('\n'); LineEnd >= 0; LineEnd = Received.indexOf('\n'))
            {
                const Line = Received.slice(0, LineEnd);

                Received = Received.slice(LineEnd + 1);
                void ReplyToLine(Socket, Line, Answer);
            }
        });
        Socket.on('error', () => undefined);
    });

    if (process.platform !== 'win32')
    {
        fs.mkdirSync(path.dirname(ChannelPath), { recursive: true });
    }

    Listen(Server, ChannelPath, false);
}

// 떠 있는 앱의 통로에 요청 하나를 보내고 답을 받는다.
export function SendToCommandChannel(Request: unknown): Promise<CommandChannelReply>
{
    return new Promise((Resolve) =>
    {
        const Socket = net.connect(ResolveCommandChannelPath());
        let Received = '';
        let IsConnected = false;

        Socket.setEncoding('utf8');
        Socket.once('connect', () =>
        {
            IsConnected = true;
            Socket.write(`${JSON.stringify(Request)}\n`);
        });
        Socket.on('data', (Chunk: string) =>
        {
            Received += Chunk;

            const LineEnd = Received.indexOf('\n');

            if (LineEnd >= 0)
            {
                let Answer: unknown = null;

                try
                {
                    Answer = JSON.parse(Received.slice(0, LineEnd));
                }
                catch
                {
                    Answer = null;
                }

                Resolve({ IsReached: true, Answer });
                Socket.destroy();
            }
        });
        // 붙기 전의 오류는 통로가 없다는 뜻이다. 붙은 뒤에 끊기면 답 없이 끝난 것이다.
        Socket.once('error', () => Resolve({ IsReached: IsConnected, Answer: null }));
        Socket.once('close', () => Resolve({ IsReached: IsConnected, Answer: null }));
    });
}
