import type {
    ActionFail,
    ActionResult,
    ActionSuccess,
    BoundActions,
    RunnableAction,
} from '@/panels/ActionTypes';

// 모든 Panel Action의 뿌리. Action 하나는 동사 하나다: Manager를 부르는 일, 판단하거나 조립해서 기록하는 일(화면에 보일 값, 늦게 온 결과 버리기 등),
// 상태를 바꾸는 것으로 끝나지 않는 화면 요청(확인 창의 답 기다리기 등)을 하는 일.
// 입력 칸의 값처럼 들어온 값을 그대로 기록하는 일은 여러 칸을 바꿔도 Action이 아니다 (Controller의 UIStateEdit).
// 입구는 Run 하나이고, 그 안에서 단계 함수(private)를 조합한다. 어떤 Manager를 어떤 순서로 부를지는 Action이 정한다.
// Action은 상태를 갖지 않는다. 상태는 Context.GetState로 읽고, 결과는 Context.UIStateEdit로 기록하거나 Success(값)으로 돌려준다. 둘 다 해도 된다.
// Run은 직접 부르지 않는다. Controller가 등록표를 BindActions로 묶고, 그 묶음의 함수가 Execute를 부른다.
// Action은 다른 Action을 부르지 않는다. 한 일에 Action이 여럿 필요하면 부르는 곳(Section의 처리 함수, root, Controller)이
// 앞 Action이 끝나기를 기다린(await) 뒤에 다음 Action을 부르고, 결과(Ok, Value)만 보고 멈춘다. 상태를 읽고 판단하는 일은 Action이 한다.
// TProblem은 그 Action이 하려던 일을 못 했을 때의 까닭이다. 없으면 적지 않는다 (공통 실패 ActionProblem만 돌아온다).
export abstract class Action<TInput, TValue, TContext, TProblem = never>
{
    protected abstract Run(Input: TInput, Context: TContext): Promise<ActionResult<TValue, TProblem>> | ActionResult<TValue, TProblem>;

    // 공통 문. Run이 던진 것을 Fail로 바꾼다. 그래서 Action의 실패는 밖으로 던져지지 않는다.
    public async Execute(Input: TInput, Context: TContext): Promise<ActionResult<TValue, TProblem>>
    {
        try
        {
            return await this.Run(Input, Context);
        }
        catch (Thrown)
        {
            return Fail(ToUnexpected(Thrown));
        }
    }
}

// 하려던 일을 했다. 값이 없는 Action은 인자 없이 부른다.
export function Success(): ActionSuccess<void>;
export function Success<TValue>(Value: TValue): ActionSuccess<TValue>;
export function Success<TValue>(Value?: TValue): ActionSuccess<TValue | undefined>
{
    return { Ok: true, Value };
}

// 하려던 일을 못 했다. Problem에 그 까닭을 담는다.
export function Fail<TProblem>(Problem: TProblem): ActionFail<TProblem>
{
    return { Ok: false, Problem };
}

function ToUnexpected(Thrown: unknown): { Key: 'Unexpected'; Detail: string }
{
    return { Key: 'Unexpected', Detail: Thrown instanceof Error ? Thrown.message : String(Thrown) };
}

// 단계 하나의 실패를 그 자리에서 받는다.
// 상태를 먼저 바꿔 둔 Action(실행 중, 설치 중)이, 뒤의 단계가 던져도 그 상태를 닫는 기록을 해야 할 때 쓴다.
export async function Attempt<TValue>(Step: () => Promise<TValue> | TValue): Promise<ActionSuccess<TValue> | ActionFail<{ Key: 'Unexpected'; Detail: string }>>
{
    try
    {
        return Success(await Step());
    }
    catch (Thrown)
    {
        return Fail(ToUnexpected(Thrown));
    }
}

// 등록표의 Action마다 Context를 채운 함수를 만든다. Controller가 Context(GetState, UIStateEdit, Screen)를 한 번 만들어 넘기고, 묶음을 root와 Section에 내놓는다.
export function BindActions<TMap extends Record<string, RunnableAction<never, unknown, unknown, TContext>>, TContext>(
    Map: TMap,
    Context: TContext,
): BoundActions<TMap>
{
    const Bundle: Record<string, (Input: unknown) => Promise<unknown>> = {};

    for (const Name of Object.keys(Map))
    {
        const Item = Map[Name] as RunnableAction<unknown, unknown, unknown, TContext>;

        Bundle[Name] = (Input) => Item.Execute(Input, Context);
    }

    return Bundle as BoundActions<TMap>;
}
