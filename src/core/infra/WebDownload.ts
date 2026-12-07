import { createHash } from 'crypto';
import fs from 'fs';

// 인터넷에서 받아 오는 일. 어느 주소에서 무엇을 받을지는 부르는 쪽(도구의 클래스)이 정한다. 여기서는 받기만 한다.

// GitHub API는 User-Agent가 없는 요청을 거절한다.
const RequestHeaders = { 'User-Agent': 'project-bootstrap' };

async function Request(Url: string): Promise<Response>
{
    const Answer = await fetch(Url, { headers: RequestHeaders });

    if (Answer.ok === false)
    {
        throw new Error(`HTTP ${Answer.status}: ${Url}`);
    }

    return Answer;
}

function WriteChunk(Output: fs.WriteStream, Chunk: Uint8Array): Promise<void>
{
    return new Promise<void>((Resolve, Reject) =>
    {
        Output.write(Chunk, (Problem) =>
        {
            if (Problem == null)
            {
                Resolve();
                return;
            }

            Reject(Problem);
        });
    });
}

function CloseStream(Output: fs.WriteStream): Promise<void>
{
    return new Promise<void>((Resolve, Reject) =>
    {
        Output.on('error', Reject);
        Output.end(() => Resolve());
    });
}

export async function FetchJson(Url: string): Promise<unknown>
{
    return await (await Request(Url)).json();
}

export async function FetchText(Url: string): Promise<string>
{
    return await (await Request(Url)).text();
}

// 받은 만큼과 전체 크기를 알린다. 전체 크기를 모르면 Total은 null.
export type DownloadProgress = (Downloaded: number, Total: number | null) => void;

// 파일 하나를 받아 Destination에 쓴다. 실패하면 쓰다 만 파일을 지우고 예외를 던진다.
// ThrowIfCancelled는 조각을 받을 때마다 부른다. 사용자가 취소했으면 거기서 예외를 던져 멈춘다.
export async function DownloadFile(
    Url: string,
    Destination: string,
    OnProgress: DownloadProgress,
    ThrowIfCancelled: () => void,
): Promise<void>
{
    const Output = fs.createWriteStream(Destination);
    let Reader: ReadableStreamDefaultReader<Uint8Array> | null = null;

    try
    {
        const Answer = await Request(Url);

        if (Answer.body == null)
        {
            throw new Error(`Empty response body: ${Url}`);
        }

        const Length = Number(Answer.headers.get('content-length') ?? '0');
        let Total: number | null = null;

        if (Length > 0)
        {
            Total = Length;
        }

        Reader = Answer.body.getReader();

        let Downloaded = 0;

        for (;;)
        {
            ThrowIfCancelled();

            const { done, value } = await Reader.read();

            if (done || value == null)
            {
                break;
            }

            await WriteChunk(Output, value);
            Downloaded += value.byteLength;
            OnProgress(Downloaded, Total);
        }

        await CloseStream(Output);
    }
    catch (Problem)
    {
        if (Reader != null)
        {
            await Reader.cancel().catch(() => undefined);
        }

        Output.destroy();
        fs.rmSync(Destination, { force: true });
        throw Problem;
    }
}

// 파일의 SHA-256. 소문자 16진수다.
export function ComputeSha256(FilePath: string): Promise<string>
{
    return new Promise<string>((Resolve, Reject) =>
    {
        const Digest = createHash('sha256');
        const Input = fs.createReadStream(FilePath);

        Input.on('data', (Chunk) => Digest.update(Chunk));
        Input.on('error', Reject);
        Input.on('end', () => Resolve(Digest.digest('hex')));
    });
}
