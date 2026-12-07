// 명령 계통이 함께 쓰는 자료형: 명령의 정의, 밖에서 온 요청, 돌려주는 답.

// 인자의 종류. json은 객체나 배열처럼 구조가 있는 값이다.
export type CommandArgKind = 'string' | 'number' | 'boolean' | 'json';

// 인자 하나의 정의.
export interface CommandArgSpec
{
    Kind: CommandArgKind;
    // 이 인자가 무엇인지 한 줄로 적는다. 명령 목록에 그대로 나온다.
    Summary: string;
    // 적지 않아도 되는 인자면 true.
    IsOptional?: boolean;
}

// 명령 하나의 정의. 설명, 인자, 실행할 함수를 함께 적는다.
export interface CommandSpec
{
    // 이 명령이 하는 일을 한 줄로 적는다. 명령 목록에 그대로 나온다.
    Summary: string;
    Args: Record<string, CommandArgSpec>;
    // 인자는 정의대로 검사된 뒤에 온다. 돌려주는 값은 JSON으로 옮길 수 있는 것이어야 한다.
    Run: (Args: Record<string, unknown>) => unknown;
}

// 명령 Manager 하나가 맡는 명령들. 키가 명령의 이름이다.
export type CommandTable = Record<string, CommandSpec>;

// 명령 목록의 한 줄. 실행할 함수는 빠져 있다.
export interface CommandInfo
{
    // 밖에서 부르는 이름. "<Manager 이름에서 CommandManager를 뗀 것>.<명령의 키>" 꼴이다.
    Name: string;
    Summary: string;
    Args: Array<{ Name: string; Kind: CommandArgKind; Summary: string; IsOptional: boolean }>;
}

// 밖에서 온 요청.
export type CommandRequest =
    | { Kind: 'List' }
    | { Kind: 'Run'; Name: string; Args: Record<string, unknown> };

// 요청 하나에 대한 답.
export type CommandAnswer =
    | { Ok: true; Result: unknown }
    | { Ok: false; Error: string };

// 명령 Manager가 보내는 이벤트가 가는 곳.
export type CommandEventSink = (EventName: string, Payload: unknown) => void;

// 실행 인자를 읽은 결과. 요청이거나, 쓰는 법이 틀렸다는 안내다.
export type ParsedCommandArguments =
    | { Kind: 'Request'; Request: CommandRequest; IsStandalone: boolean }
    | { Kind: 'Usage'; Message: string };
