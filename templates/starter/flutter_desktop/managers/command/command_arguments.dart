import 'dart:convert';

import 'package:{project_name}/managers/command/command_manager_types.dart';

// 실행 인자로 온 명령을 요청으로 읽는다. 앱 실행 파일에 "call"을 붙여 부른 뒤의 인자가 여기로 온다.
//     <앱> call --list
//     <앱> call <명령> [--<인자>=<값>]... [--json <객체>] [--standalone]
// --json은 인자 전부를 JSON 객체 하나로 준다. --standalone은 떠 있는 앱에 넘기지 않고 이 실행에서 처리하게 한다.
// 인자는 "--<인자>=<값>"으로 적는다. "--<인자> <값>"도 읽는다.
// 띄어 적는 꼴에서는 "--"로 시작하는 것을 값으로 보지 않는다. 그런 값은 "=" 꼴로 준다.

const String CommandUsage = 'Usage:\n'
    '  <app> call --list\n'
    '  <app> call <Command> [--<Arg>=<value>]... [--json <object>] [--standalone]';

const String _ListFlag = '--list';
const String _StandaloneFlag = '--standalone';
const String _JsonFlag = '--json';

ParsedCommandArguments ParseCommandArguments(List<String> Tokens)
{
  final Args = <String, Object?>{};
  String? Name;
  var IsList = false;
  var IsStandalone = false;

  for (var Index = 0; Index < Tokens.length; Index += 1)
  {
    final Token = Tokens[Index];

    if (Token == _ListFlag)
    {
      IsList = true;
    }
    else if (Token == _StandaloneFlag)
    {
      IsStandalone = true;
    }
    else if (Token.startsWith('--'))
    {
      // "--<인자>=<값>"과 "--<인자> <값>"을 모두 받는다. 띄어 적는 꼴에서 다음 것이 "--"로 시작하면 값이 빠진 것으로 본다.
      final EqualsAt = Token.indexOf('=');
      final Flag = EqualsAt >= 0 ? Token.substring(0, EqualsAt) : Token;
      String? Value;

      if (EqualsAt >= 0)
      {
        Value = Token.substring(EqualsAt + 1);
      }
      else if (Index + 1 < Tokens.length && Tokens[Index + 1].startsWith('--') == false)
      {
        Index += 1;
        Value = Tokens[Index];
      }

      if (Value == null)
      {
        return ParsedCommandArguments.Usage('Command: "$Flag" needs a value.');
      }

      if (Flag != _JsonFlag)
      {
        Args[Flag.substring(2)] = Value;
        continue;
      }

      Object? Whole;

      try
      {
        Whole = jsonDecode(Value);
      }
      on FormatException
      {
        Whole = null;
      }

      if (Whole is! Map<String, Object?>)
      {
        return ParsedCommandArguments.Usage('Command: "$_JsonFlag" needs a JSON object.');
      }

      Args.addAll(Whole);
    }
    else if (Name == null)
    {
      Name = Token;
    }
    else
    {
      return ParsedCommandArguments.Usage('Command: unexpected "$Token". Arguments are written as --<Arg>=<value>.');
    }
  }

  if (IsList)
  {
    return ParsedCommandArguments.Request(<String, Object?>{'Kind': 'List'}, IsStandalone: IsStandalone);
  }

  if (Name == null)
  {
    return const ParsedCommandArguments.Usage('Command: a command name is required.');
  }

  return ParsedCommandArguments.Request(<String, Object?>{'Kind': 'Run', 'Name': Name, 'Args': Args}, IsStandalone: IsStandalone);
}
