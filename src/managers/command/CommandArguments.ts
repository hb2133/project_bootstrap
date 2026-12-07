import type { ParsedCommandArguments } from '@/managers/command/CommandManagerTypes';

// 실행 인자로 온 명령을 요청으로 읽는다. 앱 실행 파일에 "call"을 붙여 부른 뒤의 인자가 여기로 온다.
//     <앱> call --list
//     <앱> call <명령> [--<인자>=<값>]... [--json <객체>] [--standalone]
// --json은 인자 전부를 JSON 객체 하나로 준다. --standalone은 떠 있는 앱에 넘기지 않고 이 실행에서 처리하게 한다.
// 인자는 "--<인자>=<값>"으로 적는다. "--<인자> <값>"도 읽지만, 이 꼴은 Windows에서 값에 따라 여기까지 오지 못한다.
// 영문자로 시작하고 첫 ":"의 앞에 빈칸이 없는 값(주소, "Key:3", "todo: buy milk" 같은 글)을 Electron이 주소로 보고, 그 뒤에 "=" 없이 적은 값이 또 오면 답 없이 끝낸다.
// 띄어 적는 꼴에서는 "--"로 시작하는 것을 값으로 보지 않는다. 그런 값은 "=" 꼴로 준다.
// 인자의 이름은 Electron과 Chromium의 실행 옵션과 겹치지 않게 짓는다 (Windows에서는 대소문자만 달라도 겹친다).
// 겹친 이름을 "--<인자>=<값>"으로 주면 그쪽도 그 값을 읽는다. --Type=값이 그렇고, 이때는 여기까지 오지 못하고 답 없이 끝난다.

export const CommandUsage = [
    'Usage:',
    '  <app> call --list',
    '  <app> call <Command> [--<Arg>=<value>]... [--json <object>] [--standalone]',
    '  "--<Arg> <value>" is also read, but on Windows a value that looks like a URL (https://..., Key:3) followed by another bare value ends the call with no answer.',
].join('\n');

const ListFlag = '--list';
const StandaloneFlag = '--standalone';
const JsonFlag = '--json';

export function ParseCommandArguments(Tokens: string[]): ParsedCommandArguments
{
    const Args: Record<string, unknown> = {};
    let Name: string | null = null;
    let IsList = false;
    let IsStandalone = false;

    const Rest = [...Tokens];

    for (let Token = Rest.shift(); Token != null; Token = Rest.shift())
    {
        if (Token === ListFlag)
        {
            IsList = true;
        }
        else if (Token === StandaloneFlag)
        {
            IsStandalone = true;
        }
        else if (Token.startsWith('--'))
        {
            // "--<인자>=<값>"과 "--<인자> <값>"을 모두 받는다. 띄어 적는 꼴에서 다음 것이 "--"로 시작하면 값이 빠진 것으로 본다.
            const EqualsAt = Token.indexOf('=');
            const Flag = EqualsAt >= 0 ? Token.slice(0, EqualsAt) : Token;
            const IsNextFlag = Rest[0]?.startsWith('--') === true;
            const Value = EqualsAt >= 0 ? Token.slice(EqualsAt + 1) : (IsNextFlag ? undefined : Rest.shift());

            if (Value == null)
            {
                return { Kind: 'Usage', Message: `Command: "${Flag}" needs a value.` };
            }

            if (Flag !== JsonFlag)
            {
                Args[Flag.slice(2)] = Value;
                continue;
            }

            let Whole: unknown = null;

            try
            {
                Whole = JSON.parse(Value);
            }
            catch
            {
                Whole = null;
            }

            if (typeof Whole !== 'object' || Whole === null || Array.isArray(Whole))
            {
                return { Kind: 'Usage', Message: `Command: "${JsonFlag}" needs a JSON object.` };
            }

            Object.assign(Args, Whole);
        }
        else if (Name == null)
        {
            Name = Token;
        }
        else
        {
            return { Kind: 'Usage', Message: `Command: unexpected "${Token}". Arguments are written as --<Arg>=<value>.` };
        }
    }

    if (IsList)
    {
        return { Kind: 'Request', Request: { Kind: 'List' }, IsStandalone };
    }

    if (Name == null)
    {
        return { Kind: 'Usage', Message: 'Command: a command name is required.' };
    }

    return { Kind: 'Request', Request: { Kind: 'Run', Name, Args }, IsStandalone };
}
