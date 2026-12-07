import type { CommandEventSink, CommandTable } from '@/managers/command/CommandManagerTypes';
import { Manager } from '@/managers/Manager';
import { ManagerType } from '@/managers/ManagerTypes';

// 밖에서 온 명령을 받는 Manager의 뿌리. 이런 Manager는 managers/command 아래에 두고 CommandManagerMap에 올린다.
// 명령 Manager 하나가 명령 여러 개를 맡는다. 명령마다 설명, 인자, 실행할 함수를 Commands에 함께 적는다.
// 명령 Manager는 받아서 시킨다. 일은 다른 Manager를 직접 불러서 하고, 화면에 보여줄 것이 있으면 이벤트로 보낸다.
// 종류가 늘면 이 클래스를 상속한 바탕 클래스를 종류별로 두고, 명령 Manager는 그것을 상속한다.
export abstract class CommandManager extends Manager
{
    // 이벤트가 가는 곳. 앱을 시작한 입구가 정한다.
    private static EventSink: CommandEventSink | null = null;

    public static SetEventSink(Sink: CommandEventSink | null): void
    {
        CommandManager.EventSink = Sink;
    }

    public readonly Type = ManagerType.Command;

    // 이 Manager가 맡는 명령. 키가 명령의 이름이고, 밖에서는 "<Manager 이름에서 CommandManager를 뗀 것>.<키>"로 부른다.
    public abstract readonly Commands: CommandTable;

    // 화면으로 이벤트를 보낸다. 무엇을 보여줄지만 보내고, 어디에 어떻게 보여줄지는 듣는 Panel이 정한다.
    // 이어 둔 곳이 없으면(창 없이 실행됐으면) 아무 일도 하지 않는다.
    protected Emit(EventName: string, Payload: unknown): void
    {
        CommandManager.EventSink?.(EventName, Payload);
    }
}
