import { BootstrapTaskManager } from '@/managers/bootstrap_task_manager/BootstrapTaskManager';
import type { TaskEnvironment } from '@/managers/bootstrap_task_manager/BootstrapTaskManagerTypes';
import { CommandManager } from '@/managers/command/CommandManager';

// 한 줄씩 진행 상황을 내보내며 오래 도는 일을 시키는 명령 Manager의 바탕.
// 이 도구의 명령(프로젝트 만들기, 도구 확인과 설치)이 여기에 해당한다. 일도, 일을 실행할 환경도 BootstrapTaskManager가 맡는다.
// 진행 상황은 표준 오류로 나가고, 명령의 답은 명령을 넘기는 쪽(CommandCall)이 표준 출력의 JSON으로 내보낸다.
export abstract class TaskCommandManager extends CommandManager
{
    // 일을 실행할 환경을 열어 일을 시키고, 끝나면 닫는다. 일이 내보낸 줄은 Lines에 모인다 (실패했을 때 까닭을 답에 담으려고).
    protected async RunTask<TResult>(Work: (Environment: TaskEnvironment, Lines: string[]) => Promise<TResult> | TResult): Promise<TResult>
    {
        const Tasks = BootstrapTaskManager.GetInstance();
        const Lines: string[] = [];
        const Environment = Tasks.OpenEnvironment(Lines);

        try
        {
            return await Work(Environment, Lines);
        }
        finally
        {
            Tasks.CloseEnvironment(Environment);
        }
    }

    // 일이 실패했다. 마지막에 내보낸 줄들을 까닭으로 삼아 오류로 끝낸다.
    protected Fail(Summary: string, Lines: string[]): never
    {
        const Reason = Lines.map((Line) => Line.trim()).filter((Line) => Line !== '').slice(-3).join(' / ');

        throw new Error(Reason === '' ? Summary : `${Summary} ${Reason}`);
    }

    // "a,b"로 적은 목록을 읽는다.
    protected ReadList(Value: unknown): string[]
    {
        return typeof Value === 'string'
            ? Value.split(',').map((Item) => Item.trim()).filter((Item) => Item !== '')
            : [];
    }
}
