import 'dart:convert';

import 'package:{project_name}/managers/command/command_manager_types.dart';
import 'package:{project_name}/managers/command/command_manager_map.dart';

const String _ManagerNameSuffix = 'CommandManager';

// 명령 이름의 앞부분. 등록 목록의 키에서 "CommandManager"를 뗀 것이다 (ScreenCommandManager -> Screen).
String _GroupNameOf(String RegisteredName)
{
  return RegisteredName.endsWith(_ManagerNameSuffix) && RegisteredName.length > _ManagerNameSuffix.length
      ? RegisteredName.substring(0, RegisteredName.length - _ManagerNameSuffix.length)
      : RegisteredName;
}

String _DescribeProblem(Object Problem)
{
  return Problem is CommandError ? Problem.Message : '$Problem';
}

CommandSpec? _FindCommand(String Name)
{
  final Separator = Name.indexOf('.');

  if (Separator <= 0)
  {
    return null;
  }

  final GroupName = Name.substring(0, Separator);
  final CommandKey = Name.substring(Separator + 1);

  for (final Entry in CommandManagerMap.entries)
  {
    if (_GroupNameOf(Entry.key) == GroupName)
    {
      return Entry.value.Commands[CommandKey];
    }
  }

  return null;
}

// 인자 하나를 정의의 종류로 맞춘다. 실행 인자로 온 값은 모두 글자이므로, 글자로 온 숫자와 참거짓, JSON도 받아 준다.
Object? _ReadArgValue(String ArgName, CommandArgSpec Spec, Object Value)
{
  if (Spec.Kind == CommandArgKind.Text && Value is String)
  {
    return Value;
  }

  if (Spec.Kind == CommandArgKind.Number)
  {
    final AsNumber = Value is String && Value.trim().isNotEmpty ? num.tryParse(Value.trim()) : Value;

    if (AsNumber is num && AsNumber.isFinite)
    {
      return AsNumber;
    }
  }

  if (Spec.Kind == CommandArgKind.Flag)
  {
    if (Value is bool)
    {
      return Value;
    }

    if (Value == 'true' || Value == 'false')
    {
      return Value == 'true';
    }
  }

  if (Spec.Kind == CommandArgKind.Json)
  {
    if (Value is! String)
    {
      return Value;
    }

    try
    {
      return jsonDecode(Value);
    }
    on FormatException
    {
      throw CommandError('Command: argument "$ArgName" is not valid JSON.');
    }
  }

  throw CommandError('Command: argument "$ArgName" must be a ${Spec.Kind.Label}.');
}

// 받은 인자를 정의와 견준다. 정의에 없는 인자, 빠진 인자, 종류가 다른 인자는 거절한다.
Map<String, Object?> _ReadArgs(CommandSpec Spec, Object? Received)
{
  if (Received is! Map)
  {
    throw const CommandError('Command: arguments must be an object.');
  }

  for (final ArgName in Received.keys)
  {
    if (Spec.Args.containsKey(ArgName) == false)
    {
      final Known = Spec.Args.keys.isEmpty ? '(none)' : Spec.Args.keys.join(', ');

      throw CommandError('Command: unknown argument "$ArgName". Arguments: $Known.');
    }
  }

  final Args = <String, Object?>{};

  for (final Entry in Spec.Args.entries)
  {
    final Value = Received[Entry.key];

    if (Value == null)
    {
      if (Entry.value.IsOptional == false)
      {
        throw CommandError('Command: argument "${Entry.key}" is required.');
      }

      continue;
    }

    Args[Entry.key] = _ReadArgValue(Entry.key, Entry.value, Value as Object);
  }

  return Args;
}

// 등록된 명령 Manager들이 맡은 명령을 모두 모은다. 명령의 목록은 따로 적어 두지 않고 여기서 뽑는다.
List<Map<String, Object?>> ListCommands()
{
  return <Map<String, Object?>>[
    for (final Registered in CommandManagerMap.entries)
      for (final Command in Registered.value.Commands.entries)
        <String, Object?>{
          'Name': '${_GroupNameOf(Registered.key)}.${Command.key}',
          'Summary': Command.value.Summary,
          'Args': <Map<String, Object?>>[
            for (final Arg in Command.value.Args.entries)
              <String, Object?>{
                'Name': Arg.key,
                'Kind': Arg.value.Kind.Label,
                'Summary': Arg.value.Summary,
                'IsOptional': Arg.value.IsOptional,
              },
          ],
        },
  ];
}

// 밖에서 온 요청 하나에 답한다. 등록된 명령이 아니거나 인자가 정의와 다르면 거절한다.
// 오류를 던지지 않는다. 실패는 답에 담아 돌려준다: {'Ok': true, 'Result': 값} 또는 {'Ok': false, 'Error': 까닭}.
Future<Map<String, Object?>> AnswerCommandRequest(Object? Request) async
{
  try
  {
    final Received = Request is Map ? Request : const <String, Object?>{};

    if (Received['Kind'] == 'List')
    {
      return <String, Object?>{'Ok': true, 'Result': ListCommands()};
    }

    final Name = Received['Name'];

    if (Received['Kind'] != 'Run' || Name is! String)
    {
      throw const CommandError('Command: the request is not valid.');
    }

    final Spec = _FindCommand(Name);

    if (Spec == null)
    {
      throw CommandError('Command: no command is registered as "$Name".');
    }

    final Result = await Spec.Run(_ReadArgs(Spec, Received['Args'] ?? const <String, Object?>{}));

    // 답은 JSON 한 줄로 나간다. 옮길 수 없는 값이면 여기서 걸린다.
    jsonEncode(Result);

    return <String, Object?>{'Ok': true, 'Result': Result};
  }
  catch (Problem)
  {
    return <String, Object?>{'Ok': false, 'Error': _DescribeProblem(Problem)};
  }
}
