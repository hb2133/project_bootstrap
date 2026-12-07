import { app } from 'electron';
import { SendToCommandChannel } from '@/core/infra/CommandChannel';
import { CommandUsage, ParseCommandArguments } from '@/managers/command/CommandArguments';
import { AnswerCommandRequest } from '@/managers/command/CommandCall';

const CommandWord = 'call';
const ExitOk = 0;
const ExitFailed = 1;
const ExitUsage = 2;

// 이번 실행이 명령 실행인지 본다. "<앱> call ..."로 실행됐으면 call 뒤의 인자를, 아니면 null을 돌려준다.
export function ReadCommandArguments(): string[] | null
{
    // 묶은 앱은 실행 파일 뒤부터, 개발 실행(electron <앱 폴더>)은 앱 폴더 뒤부터가 준 인자다.
    const Given = process.argv.slice(process.defaultApp === true ? 2 : 1);

    return Given[0] === CommandWord ? Given.slice(1) : null;
}

// JSON을 ASCII만으로 적는다. ASCII 밖의 글자(한글 경로 같은 값)는 \uXXXX로 적는다.
// 받는 터미널이 UTF-8이 아니어도(Windows PowerShell 5.1의 기본은 OEM 코드 페이지) 깨지지 않고, 파싱하면 원래 글자로 돌아온다.
function ToAsciiJson(Output: unknown): string
{
    return JSON.stringify(Output).replace(/[\u007f-\uffff]/g, (Char) => `\\u${Char.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

// 결과를 JSON 한 줄로 출력하고, 다 나간 뒤에 그 종료 코드로 끝낸다.
function Finish(Output: unknown, ExitCode: number): void
{
    try
    {
        process.stdout.write(`${ToAsciiJson(Output)}\n`, () => app.exit(ExitCode));
    }
    catch
    {
        app.exit(ExitCode);
    }
}

async function Run(Tokens: string[]): Promise<void>
{
    const Parsed = ParseCommandArguments(Tokens);

    if (Parsed.Kind === 'Usage')
    {
        Finish({ Ok: false, Error: Parsed.Message, Usage: CommandUsage }, ExitUsage);
        return;
    }

    // 떠 있는 앱이 있으면 거기에 넘긴다. 그 앱의 화면과 상태를 상대로 실행된다.
    const Sent = Parsed.IsStandalone ? null : await SendToCommandChannel(Parsed.Request);

    if (Sent != null && Sent.IsReached)
    {
        const Answer = typeof Sent.Answer === 'object' && Sent.Answer !== null
            ? Sent.Answer as Record<string, unknown>
            : { Ok: false, Error: 'Command: the running app did not answer.' };

        Finish({ ...Answer, Via: 'running' }, Answer.Ok === true ? ExitOk : ExitFailed);
        return;
    }

    // 떠 있는 앱이 없으면 이 실행에서 창 없이 처리한다. 화면은 없고, 메모리에 든 상태도 없다.
    await app.whenReady();

    const Answer = await AnswerCommandRequest(Parsed.Request);

    Finish({ ...Answer, Via: 'standalone' }, Answer.Ok ? ExitOk : ExitFailed);
}

// 창을 열지 않고 명령 하나를 처리한 뒤 끝낸다.
export function StartCommandMode(Tokens: string[]): void
{
    // 화면을 쓰지 않으므로 GPU 프로세스를 띄우지 않는다.
    app.disableHardwareAcceleration();
    process.stdout.on('error', () => undefined);
    Run(Tokens).catch((Problem: unknown) =>
    {
        Finish({ Ok: false, Error: Problem instanceof Error ? Problem.message : String(Problem) }, ExitFailed);
    });
}
