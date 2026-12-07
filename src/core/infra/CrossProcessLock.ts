import { createHash } from 'crypto';
import net from 'net';
import os from 'os';

// 프로세스 사이의 잠금. 이름 붙은 파이프(Windows) 또는 추상 소켓(Linux)을 listen하는 것이 곧 잠금이다.
// 같은 이름은 한 프로세스만 listen할 수 있고, 그 프로세스가 끝나면(강제 종료, 정전 뒤의 다시 켜기 포함) OS가 풀어 준다.
// 그래서 잠금 파일처럼 남은 것을 치우거나 오래됐는지 따질 일이 없다. Node.js는 파일을 독점으로 열 수 없어서 파일로는 같은 것을 만들 수 없다.
// 이름에는 사용자 폴더에서 만든 값을 붙인다. 파이프 이름은 PC 전체에서 하나라서, 붙이지 않으면 다른 사용자의 작업과 부딪힌다.
// Linux에서는 실행해 본 적이 없다.

export interface HeldLock
{
    Release(): Promise<void>;
}

function ResolveAddress(Name: string): string
{
    const Owner = createHash('sha256').update(os.homedir()).digest('hex').slice(0, 16);
    const Full = `${Name}-${Owner}`;

    if (process.platform === 'win32')
    {
        return `\\\\.\\pipe\\${Full}`;
    }

    // 맨 앞의 NUL은 Linux의 추상 소켓이다. 파일을 만들지 않아서 남는 것이 없다.
    return `\0${Full}`;
}

// 잠금을 잡아 본다. 다른 곳(다른 프로세스나 이 프로세스의 다른 일)이 잡고 있으면 기다리지 않고 null.
export function TryAcquireLock(Name: string): Promise<HeldLock | null>
{
    return new Promise<HeldLock | null>((Resolve, Reject) =>
    {
        const Server = net.createServer((Socket) => Socket.destroy());

        Server.once('error', (Problem: NodeJS.ErrnoException) =>
        {
            if (Problem.code === 'EADDRINUSE' || Problem.code === 'EACCES')
            {
                Resolve(null);
                return;
            }

            Reject(Problem);
        });
        Server.listen(ResolveAddress(Name), () =>
        {
            // 잡고 있는 동안에도 이 프로세스가 끝나는 것을 막지 않는다.
            Server.unref();
            Resolve({
                Release: () => new Promise<void>((Done) =>
                {
                    Server.close(() => Done());
                }),
            });
        });
    });
}
