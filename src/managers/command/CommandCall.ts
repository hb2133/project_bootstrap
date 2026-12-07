import type { CommandManager } from '@/managers/command/CommandManager';
import { CommandManagerMap } from '@/managers/command/CommandManagerMap';
import type {
    CommandAnswer,
    CommandArgSpec,
    CommandInfo,
    CommandSpec,
} from '@/managers/command/CommandManagerTypes';
import type { Manager } from '@/managers/Manager';

type CommandManagerClass = (new () => CommandManager) & Pick<typeof Manager, 'GetInstance'>;

// 목록의 항목은 모두 CommandManager 클래스여야 한다. 잘못된 항목은 컴파일할 때 여기서 걸린다.
const Registered: Record<string, CommandManagerClass> = CommandManagerMap;
const ManagerNameSuffix = 'CommandManager';

// 명령 이름의 앞부분. 등록 목록의 키에서 "CommandManager"를 뗀 것이다 (ScreenCommandManager -> Screen).
function GroupNameOf(RegisteredName: string): string
{
    return RegisteredName.endsWith(ManagerNameSuffix) && RegisteredName.length > ManagerNameSuffix.length
        ? RegisteredName.slice(0, RegisteredName.length - ManagerNameSuffix.length)
        : RegisteredName;
}

function DescribeProblem(Problem: unknown): string
{
    return Problem instanceof Error ? Problem.message : String(Problem);
}

function FindCommand(Name: string): CommandSpec | null
{
    const Separator = Name.indexOf('.');
    const GroupName = Name.slice(0, Separator);
    const CommandKey = Name.slice(Separator + 1);
    const Owner = Separator > 0
        ? Object.entries(Registered).find(([RegisteredName]) => GroupNameOf(RegisteredName) === GroupName)
        : undefined;

    if (Owner == null)
    {
        return null;
    }

    const Commands = Owner[1].GetInstance().Commands;

    return Object.prototype.hasOwnProperty.call(Commands, CommandKey) ? Commands[CommandKey] ?? null : null;
}

// 인자 하나를 정의의 종류로 맞춘다. 실행 인자로 온 값은 모두 글자이므로, 글자로 온 숫자와 참거짓, JSON도 받아 준다.
function ReadArgValue(ArgName: string, Spec: CommandArgSpec, Value: unknown): unknown
{
    if (Spec.Kind === 'string' && typeof Value === 'string')
    {
        return Value;
    }

    if (Spec.Kind === 'number')
    {
        const AsNumber = typeof Value === 'string' && Value.trim() !== '' ? Number(Value) : Value;

        if (typeof AsNumber === 'number' && Number.isFinite(AsNumber))
        {
            return AsNumber;
        }
    }

    if (Spec.Kind === 'boolean')
    {
        if (typeof Value === 'boolean')
        {
            return Value;
        }

        if (Value === 'true' || Value === 'false')
        {
            return Value === 'true';
        }
    }

    if (Spec.Kind === 'json')
    {
        if (typeof Value !== 'string')
        {
            return Value;
        }

        try
        {
            return JSON.parse(Value) as unknown;
        }
        catch
        {
            throw new Error(`Command: argument "${ArgName}" is not valid JSON.`);
        }
    }

    throw new Error(`Command: argument "${ArgName}" must be a ${Spec.Kind}.`);
}

// 받은 인자를 정의와 견준다. 정의에 없는 인자, 빠진 인자, 종류가 다른 인자는 거절한다.
function ReadArgs(Spec: CommandSpec, Received: unknown): Record<string, unknown>
{
    if (typeof Received !== 'object' || Received === null || Array.isArray(Received))
    {
        throw new Error('Command: arguments must be an object.');
    }

    const Given = Received as Record<string, unknown>;
    const Unknown = Object.keys(Given).filter((ArgName) => Object.prototype.hasOwnProperty.call(Spec.Args, ArgName) === false);

    if (Unknown.length > 0)
    {
        throw new Error(`Command: unknown argument "${Unknown[0]}". Arguments: ${Object.keys(Spec.Args).join(', ') || '(none)'}.`);
    }

    const Args: Record<string, unknown> = {};

    for (const [ArgName, ArgSpec] of Object.entries(Spec.Args))
    {
        const Value = Given[ArgName];

        if (Value == null)
        {
            if (ArgSpec.IsOptional !== true)
            {
                throw new Error(`Command: argument "${ArgName}" is required.`);
            }

            continue;
        }

        Args[ArgName] = ReadArgValue(ArgName, ArgSpec, Value);
    }

    return Args;
}

// 등록된 명령 Manager들이 맡은 명령을 모두 모은다. 명령의 목록은 따로 적어 두지 않고 여기서 뽑는다.
export function ListCommands(): CommandInfo[]
{
    return Object.entries(Registered).flatMap(([RegisteredName, ManagerClass]) =>
        Object.entries(ManagerClass.GetInstance().Commands).map(([CommandKey, Spec]) => ({
            Name: `${GroupNameOf(RegisteredName)}.${CommandKey}`,
            Summary: Spec.Summary,
            Args: Object.entries(Spec.Args).map(([ArgName, ArgSpec]) => ({
                Name: ArgName,
                Kind: ArgSpec.Kind,
                Summary: ArgSpec.Summary,
                IsOptional: ArgSpec.IsOptional === true,
            })),
        })));
}

// 밖에서 온 요청 하나에 답한다. 등록된 명령이 아니거나 인자가 정의와 다르면 거절한다.
// 오류를 던지지 않는다. 실패는 답에 담아 돌려준다.
export async function AnswerCommandRequest(Request: unknown): Promise<CommandAnswer>
{
    try
    {
        const Received = typeof Request === 'object' && Request !== null ? Request as Record<string, unknown> : {};

        if (Received.Kind === 'List')
        {
            return { Ok: true, Result: ListCommands() };
        }

        if (Received.Kind !== 'Run' || typeof Received.Name !== 'string')
        {
            throw new Error('Command: the request is not valid.');
        }

        const Spec = FindCommand(Received.Name);

        if (Spec == null)
        {
            throw new Error(`Command: no command is registered as "${Received.Name}".`);
        }

        const Result = await Spec.Run(ReadArgs(Spec, Received.Args ?? {}));

        return { Ok: true, Result: Result ?? null };
    }
    catch (Problem)
    {
        return { Ok: false, Error: DescribeProblem(Problem) };
    }
}
