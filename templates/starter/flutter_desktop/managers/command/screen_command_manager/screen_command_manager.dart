import 'package:{project_name}/core/infra/screen_operator.dart';
import 'package:{project_name}/managers/command/command_manager.dart';
import 'package:{project_name}/managers/command/command_manager_types.dart';

// 떠 있는 화면을 사람처럼 조작하는 명령. 이름표(Semantics의 identifier 'ue-name:<이름>')가 붙은 요소를 읽고, 값을 넣고, 누른다.
// 조작은 사람이 한 것과 같은 길(Section -> UIStateEdit의 setter 또는 Action)을 지난다. 꺼져 있거나 가려진 요소는 조작하지 않는다.
class ScreenCommandManager extends CommandManager
{
  static final ScreenCommandManager Instance = ScreenCommandManager();

  @override
  CommandTable get Commands
  {
    return <String, CommandSpec>{
      'Read': CommandSpec(
        Summary: 'Reads every named element on the current screen. For each element it returns the Panel, Section, name, kind, value, text, whether it is disabled, and whether it can be clicked.',
        Args: const <String, CommandArgSpec>{},
        Run: (Map<String, Object?> Args) => Read(),
      ),
      'Fill': CommandSpec(
        Summary: 'Puts a value into an input element. Returns that element after the operation.',
        Args: const <String, CommandArgSpec>{
          'Target': CommandArgSpec(Kind: CommandArgKind.Text, Summary: 'Element name. If several elements share the name, write "<Section name>/<name>".'),
          'Value': CommandArgSpec(Kind: CommandArgKind.Text, Summary: 'Value to put in. A checkbox takes true or false, a radio button takes true.'),
        },
        Run: (Map<String, Object?> Args) => Fill(Args['Target'] as String, Args['Value'] as String),
      ),
      'Click': CommandSpec(
        Summary: 'Clicks an element. Returns that element after the operation.',
        Args: const <String, CommandArgSpec>{
          'Target': CommandArgSpec(Kind: CommandArgKind.Text, Summary: 'Element name. If several elements share the name, write "<Section name>/<name>".'),
        },
        Run: (Map<String, Object?> Args) => Click(Args['Target'] as String),
      ),
    };
  }

  Future<List<Map<String, Object?>>> Read() async
  {
    return _Unwrap('', await ReadScreen()).Elements.map((ScreenElement Each) => Each.ToJson()).toList();
  }

  Future<Map<String, Object?>> Fill(String Target, String Value) async
  {
    return _OneOf(Target, await FillOnScreen(Target, Value));
  }

  Future<Map<String, Object?>> Click(String Target) async
  {
    return _OneOf(Target, await ClickOnScreen(Target));
  }

  // 조작한 요소 하나를 꺼낸다.
  Map<String, Object?> _OneOf(String Target, ScreenOperationResult Result)
  {
    final Elements = _Unwrap(Target, Result).Elements;

    if (Elements.isEmpty)
    {
      throw CommandError('Screen: "$Target" did not come back after the operation.');
    }

    return Elements.first.ToJson();
  }

  // 조작하지 못한 까닭을 오류로 바꾼다.
  ScreenOperationResult _Unwrap(String Target, ScreenOperationResult Result)
  {
    final Problems = <ScreenOperationStatus, String>{
      ScreenOperationStatus.NoScreen: 'Screen: no window can be reached. The app is not running, or it runs with the command channel closed (core/config/command_profile.dart).',
      ScreenOperationStatus.NotFound: 'Screen: no element is named "$Target".',
      ScreenOperationStatus.Ambiguous: 'Screen: ${Result.MatchCount} elements are named "$Target". Write it as "<Section>/<name>".',
      ScreenOperationStatus.Disabled: 'Screen: "$Target" is disabled.',
      ScreenOperationStatus.Covered: 'Screen: "$Target" is hidden or covered by something else.',
      ScreenOperationStatus.NotFillable: 'Screen: "$Target" does not take a value.',
      ScreenOperationStatus.NoSuchOption: 'Screen: "$Target" has no such option.',
      ScreenOperationStatus.BadValue: 'Screen: "$Target" does not take that value. A checkbox takes true or false, a radio button takes true.',
    };

    if (Result.Status != ScreenOperationStatus.Ok)
    {
      throw CommandError(Problems[Result.Status] ?? 'Screen: ${Result.Status.name}.');
    }

    return Result;
  }
}
