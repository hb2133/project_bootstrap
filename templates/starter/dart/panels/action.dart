import 'dart:async';

// Panel의 Action이 함께 쓰는 것: 결과(Success, Fail), 실패의 까닭, Context, Action의 상위 클래스.
// Action 하나는 동사 하나다: Manager를 부르는 일, 판단하거나 조립해서 기록하는 일(화면에 보일 값, 늦게 온 결과 버리기 등),
// 상태를 바꾸는 것으로 끝나지 않는 화면 요청(확인 창의 답 기다리기 등)을 하는 일.
// 입력 칸의 값처럼 들어온 값을 그대로 기록하는 일은 여러 칸을 바꿔도 Action이 아니다 (Controller의 UIStateEdit).
// Panel마다 Action 묶음 클래스를 하나 둔다. Action마다 메서드 한 줄을 적고, 그 클래스가 그 화면의 등록표다.
// 메서드는 이름 붙은 인자를 받아 그 Action의 입력 객체로 만들고 Execute를 부른다. Section은 생성자로 받은 묶음의 메서드를 부른다.
// Action 파일은 기능 영역 폴더(actions/<영역>/)에 두고, 묶음 클래스에는 영역 폴더마다 한 묶음으로 모아 묶음 앞에 폴더 이름을 주석으로 단다.
// Action은 다른 Action을 부르지 않는다. 한 일에 Action이 여럿 필요하면 부르는 곳(Section의 처리 함수, root, Controller)이
// 앞 메서드를 await로 기다린 뒤에 다음 메서드를 부르고, 결과(Success와 그 Value, Fail)만 보고 멈춘다. 상태를 읽고 판단하는 일은 Action이 한다.
//   final class NoteActions
//   {
//     NoteActions(this._Context);
//     final NoteActionContext _Context;
//
//     // save
//     Future<ActionResult<void>> SaveNote({required String Title}) => const SaveNoteAction().Execute(SaveNoteInput(Title: Title), _Context);
//   }

// ---------- 결과 ----------

// Action의 결과는 Success와 Fail 둘 가운데 하나다. 실패는 밖으로 던지지 않고 Fail로 돌려준다.
// Success: 하려던 일을 했다. 사용자가 하지 않기로 고른 것(확인 창의 취소)과 할 일이 없던 것(같은 일을 이미 하고 있거나 이미 된 일)도 Success이고, 그 뜻은 Value에 담는다. 버튼이 꺼진 까닭이 할 일이 없어서라면 단축키로 눌려도 Success다.
// Fail: 하려던 일을 못 했다. 오류나 막힘 때문이든, 입력이나 조건이 맞지 않아서든(꺼진 버튼이 단축키로 눌렸을 때 등) Fail이다. Problem에 그 까닭을 담는다.
// 실패를 화면에 알리는 것은 그 Action이 UIStateEdit로 기록해서 한다. Fail을 받은 쪽은 그 흐름을 이어 가지 않고, 같은 실패를 다시 알리지 않는다.
// 화면을 채울 대신 값(빈 목록 등)이 필요하면 받은 쪽이 정한다.
sealed class ActionResult<TValue>
{
  const ActionResult();
}

// 하려던 일을 했다. 값이 없는 Action은 const Success(null)을 돌려준다.
final class Success<TValue> extends ActionResult<TValue>
{
  final TValue Value;

  const Success(this.Value);
}

// 하려던 일을 못 했다.
final class Fail<TValue> extends ActionResult<TValue>
{
  final ActionProblem Problem;

  const Fail(this.Problem);
}

// ---------- 실패의 까닭 ----------

// 실패의 까닭의 뿌리. 어느 Action에서나 돌아올 수 있는 것은 아래의 UnexpectedProblem이다.
// 그 화면에서만 생기는 까닭은 그 Panel의 types 파일에 이 클래스를 상속해 적는다. 필요 없으면 적지 않는다.
//   sealed class NoteProblem extends ActionProblem { const NoteProblem(); }
//   final class NotSavedProblem extends NoteProblem { final String Reason; const NotSavedProblem(this.Reason); }
abstract class ActionProblem
{
  const ActionProblem();
}

// Run이 던진 것. Execute가 이 값으로 바꾼다. Detail은 던진 오류의 말이다.
final class UnexpectedProblem extends ActionProblem
{
  final String Detail;

  const UnexpectedProblem(this.Detail);
}

// ---------- Action ----------

// 모든 Panel Action의 뿌리. 입구는 Run 하나이고, 그 안에서 단계 함수(_로 시작하는 메서드)를 조합한다.
// 어떤 Manager를 어떤 순서로 부를지는 Action이 정한다.
// Action은 상태를 갖지 않는다. 상태는 Context.GetState로 읽고, 결과는 Context.UIStateEdit로 기록하거나 Success(값)으로 돌려준다. 둘 다 해도 된다.
// 생성자는 const로 둔다. Run은 직접 부르지 않는다. 묶음의 메서드가 Execute를 부른다.
abstract class Action<TInput, TValue, TContext>
{
  const Action();

  FutureOr<ActionResult<TValue>> Run(TInput Input, TContext Context);

  // 공통 문. Run이 던진 것을 Fail로 바꾼다. 그래서 Action의 실패는 밖으로 던져지지 않는다.
  Future<ActionResult<TValue>> Execute(TInput Input, TContext Context) async
  {
    try
    {
      return await Run(Input, Context);
    }
    catch (Thrown)
    {
      return Fail(UnexpectedProblem('$Thrown'));
    }
  }
}

// 단계 하나의 실패를 그 자리에서 받는다.
// 상태를 먼저 바꿔 둔 Action(실행 중, 설치 중)이, 뒤의 단계가 던져도 그 상태를 닫는 기록을 해야 할 때 쓴다.
Future<ActionResult<TValue>> Attempt<TValue>(FutureOr<TValue> Function() Step) async
{
  try
  {
    return Success(await Step());
  }
  catch (Thrown)
  {
    return Fail(UnexpectedProblem('$Thrown'));
  }
}

// ---------- Context ----------

// Action이 Run에서 받는 것. 칸의 자료형은 Panel마다 그 Panel의 ui_state 파일이 정한다 (상태가 없는 Panel은 types 파일).
//   typedef NoteActionContext = ActionContext<NoteState, NoteUIStateEdit, NoteScreen>;
// Controller가 한 번 만들어 그 Panel의 묶음에 넘긴다.
final class ActionContext<TState, TUIStateEdit, TScreen>
{
  // 지금의 Panel 상태를 읽는다. 바꾸지는 않는다. UIStateEdit로 기록한 바로 뒤에 읽어도 기록한 값이 나온다.
  final TState Function() GetState;
  // 화면 상태를 기록하는 setter 묶음. Controller가 Section에 넘기는 것과 같은 묶음이다.
  final TUIStateEdit UIStateEdit;
  // 화면에 하는 요청 (확인 창 띄우기 등). 무엇을 요청할 수 있는지는 Panel의 types가, 어떻게 띄울지는 Controller가 정한다.
  final TScreen Screen;

  ActionContext({required this.GetState, required this.UIStateEdit, required this.Screen});
}
