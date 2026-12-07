import 'dart:async';

// 명령 계통이 함께 쓰는 자료형: 명령의 정의, 실행 인자를 읽은 결과.

// 인자의 종류. Json은 객체나 배열처럼 구조가 있는 값이다. 명령 목록에는 Label이 나온다.
enum CommandArgKind
{
  Text('string'),
  Number('number'),
  Flag('boolean'),
  Json('json');

  final String Label;

  const CommandArgKind(this.Label);
}

// 인자 하나의 정의.
class CommandArgSpec
{
  final CommandArgKind Kind;
  // 이 인자가 무엇인지 한 줄로 적는다. 명령 목록에 그대로 나온다.
  final String Summary;
  // 적지 않아도 되는 인자면 true.
  final bool IsOptional;

  const CommandArgSpec({
    required this.Kind,
    required this.Summary,
    this.IsOptional = false,
  });
}

// 명령 하나의 정의. 설명, 인자, 실행할 함수를 함께 적는다.
class CommandSpec
{
  // 이 명령이 하는 일을 한 줄로 적는다. 명령 목록에 그대로 나온다.
  final String Summary;
  final Map<String, CommandArgSpec> Args;
  // 인자는 정의대로 검사된 뒤에 온다. 돌려주는 값은 JSON으로 옮길 수 있는 것이어야 한다.
  final FutureOr<Object?> Function(Map<String, Object?> Args) Run;

  const CommandSpec({
    required this.Summary,
    required this.Args,
    required this.Run,
  });
}

// 명령 Manager 하나가 맡는 명령들. 키가 명령의 이름이다.
typedef CommandTable = Map<String, CommandSpec>;

// 명령이 실패했을 때 Run에서 던지는 오류. Message가 답의 Error로 간다.
class CommandError implements Exception
{
  final String Message;

  const CommandError(this.Message);

  @override
  String toString()
  {
    return Message;
  }
}

// 실행 인자를 읽은 결과. 요청이거나, 쓰는 법이 틀렸다는 안내다.
// 요청은 {'Kind': 'List'} 또는 {'Kind': 'Run', 'Name': 이름, 'Args': 인자}다.
class ParsedCommandArguments
{
  final Map<String, Object?>? Request;
  final bool IsStandalone;
  // 쓰는 법이 틀렸을 때의 안내. 요청이 있으면 null이다.
  final String? UsageMessage;

  const ParsedCommandArguments.Request(Map<String, Object?> this.Request, {required this.IsStandalone}) : UsageMessage = null;

  const ParsedCommandArguments.Usage(String this.UsageMessage)
      : Request = null,
        IsStandalone = false;
}
