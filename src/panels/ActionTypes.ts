// Panel의 Action이 함께 쓰는 자료형. 상위 클래스와 묶는 도구는 Action.ts에 있다.

// 어느 Action에서나 돌아올 수 있는 실패.
//   Unexpected  Run이 던진 것. Execute가 이 값으로 바꾼다. Detail은 던진 오류의 말이다.
// 그 화면에서만 생기는 실패의 까닭은 그 Panel의 Types에 같은 꼴(Key로 종류를 가르고, 칸에 그 일의 값)로 적는다. 필요 없으면 적지 않는다.
//   export type <PanelName>Problem =
//       | { Key: 'NotSaved'; Reason: string }
//       | { Key: 'Conflict' };
// 그 까닭을 돌려주는 Action은 상위 클래스의 네 번째 타입 인자로 받는다.
//   class SaveNoteAction extends Action<SaveNoteInput, void, <PanelName>ActionContext, <PanelName>Problem>
export type ActionProblem =
    | { Key: 'Unexpected'; Detail: string };

export interface ActionSuccess<TValue>
{
    Ok: true;
    Value: TValue;
}

export interface ActionFail<TProblem>
{
    Ok: false;
    Problem: TProblem;
}

// Action의 결과는 Success와 Fail 둘 가운데 하나다. 실패는 밖으로 던지지 않고 Fail로 돌려준다.
// Success: 하려던 일을 했다. 사용자가 하지 않기로 고른 것(확인 창의 취소)과 할 일이 없던 것(같은 일을 이미 하고 있거나 이미 된 일)도 Success이고, 그 뜻은 Value에 담는다. 버튼이 꺼진 까닭이 할 일이 없어서라면 단축키로 눌려도 Success다.
// Fail: 하려던 일을 못 했다. 오류나 막힘 때문이든, 입력이나 조건이 맞지 않아서든(꺼진 버튼이 단축키로 눌렸을 때 등) Fail이다. Problem은 그 Action의 까닭(TProblem)이거나 공통 실패(ActionProblem)다.
// 실패를 화면에 알리는 것은 그 Action이 UIStateEdit로 기록해서 한다. Fail을 받은 쪽은 그 흐름을 이어 가지 않고, 같은 실패를 다시 알리지 않는다.
// 화면을 채울 대신 값(빈 목록 등)이 필요하면 받은 쪽이 정한다.
export type ActionResult<TValue, TProblem = never> = ActionSuccess<TValue> | ActionFail<TProblem | ActionProblem>;

// 묶음(BindActions)이 부르는 모양. Action.ts의 Action이 이 모양이다.
export interface RunnableAction<TInput, TValue, TProblem, TContext>
{
    Execute(Input: TInput, Context: TContext): Promise<ActionResult<TValue, TProblem>>;
}

// Action이 Run에서 받는 것. 모양은 공통이고, 칸의 자료형은 Panel마다 그 Panel의 UIState 파일이 정한다 (상태가 없는 Panel은 Types).
export interface ActionContext<TState, TUIStateEdit, TScreen>
{
    // 지금의 Panel 상태를 읽는다. 바꾸지는 않는다. UIStateEdit로 기록한 바로 뒤에 읽어도 기록한 값이 나온다.
    GetState: () => TState;
    // 화면 상태를 기록하는 setter 묶음. Controller가 Section에 내놓는 것과 같은 묶음이다.
    UIStateEdit: TUIStateEdit;
    // 화면에 하는 요청 (확인 창 띄우기 등). 무엇을 요청할 수 있는지는 Panel의 Types가, 어떻게 띄울지는 Controller가 정한다.
    Screen: TScreen;
}

// 등록표의 Action마다 Context를 채운 함수. 입력 객체 하나를 받는다. 입력이 없는 Action은 인자 없이 부른다.
export type BoundActions<TMap> = {
    [TName in keyof TMap]: TMap[TName] extends { Execute(Input: infer TInput, Context: never): Promise<infer TResult> }
        ? (Input: TInput) => Promise<TResult>
        : never;
};
