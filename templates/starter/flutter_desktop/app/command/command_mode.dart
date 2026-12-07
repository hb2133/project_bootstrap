import 'dart:convert';
import 'dart:io';

import 'package:flutter/widgets.dart';

import 'package:{project_name}/core/infra/command_channel.dart';
import 'package:{project_name}/managers/command/command_arguments.dart';
import 'package:{project_name}/managers/command/command_call.dart';

const String _CommandWord = 'call';
const int _ExitOk = 0;
const int _ExitFailed = 1;
const int _ExitUsage = 2;

// 이번 실행이 명령 실행인지 본다. "<앱> call ..."로 실행됐으면 call 뒤의 인자를, 아니면 null을 돌려준다.
List<String>? ReadCommandArguments(List<String> Arguments)
{
  return Arguments.isNotEmpty && Arguments.first == _CommandWord ? Arguments.sublist(1) : null;
}

// JSON을 ASCII만으로 적는다. ASCII 밖의 글자(한글 경로 같은 값)는 \uXXXX로 적는다.
// 받는 터미널이 UTF-8이 아니어도(Windows PowerShell 5.1의 기본은 OEM 코드 페이지) 깨지지 않고, 파싱하면 원래 글자로 돌아온다.
String _ToAsciiJson(Map<String, Object?> Output)
{
  final Buffer = StringBuffer();

  for (final Unit in jsonEncode(Output).codeUnits)
  {
    if (Unit < 0x7f)
    {
      Buffer.writeCharCode(Unit);
    }
    else
    {
      Buffer.write('\\u${Unit.toRadixString(16).padLeft(4, '0')}');
    }
  }

  return Buffer.toString();
}

// 결과를 JSON 한 줄로 출력하고, 다 나간 뒤에 그 종료 코드로 끝낸다.
Future<Never> _Finish(Map<String, Object?> Output, int ExitCode) async
{
  try
  {
    stdout.writeln(_ToAsciiJson(Output));
    await stdout.flush();
  }
  on Object
  {
    // 받는 쪽이 먼저 닫혔다. 종료 코드는 그대로 낸다.
  }

  exit(ExitCode);
}

// 창을 띄우지 않고 명령 하나를 처리한 뒤 끝낸다.
Future<void> StartCommandMode(List<String> Tokens) async
{
  final Parsed = ParseCommandArguments(Tokens);
  final Request = Parsed.Request;

  if (Request == null)
  {
    await _Finish(<String, Object?>{'Ok': false, 'Error': Parsed.UsageMessage, 'Usage': CommandUsage}, _ExitUsage);
  }

  // 떠 있는 앱이 있으면 거기에 넘긴다. 그 앱의 화면과 상태를 상대로 실행된다.
  final Sent = Parsed.IsStandalone ? null : await SendToCommandChannel(Request);

  if (Sent != null)
  {
    await _Finish(<String, Object?>{...Sent, 'Via': 'running'}, Sent['Ok'] == true ? _ExitOk : _ExitFailed);
  }

  // 떠 있는 앱이 없으면 이 실행에서 창 없이 처리한다. 화면은 없고, 메모리에 든 상태도 없다.
  // 화면을 그리지는 않지만, Manager가 assets의 데이터 파일을 읽을 수 있게 binding은 준비한다.
  WidgetsFlutterBinding.ensureInitialized();

  final Answer = await AnswerCommandRequest(Request);

  await _Finish(<String, Object?>{...Answer, 'Via': 'standalone'}, Answer['Ok'] == true ? _ExitOk : _ExitFailed);
}
