import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';

// 밖에서 온 명령이 떠 있는 앱에 닿는 통로. 소켓 파일 하나를 쓴다 (Windows와 Linux가 같은 방식이다).
// 떠 있는 앱이 통로를 열어 두면, 명령으로 실행된 쪽이 거기에 요청 한 줄을 보내고 답 한 줄을 받는다.
// 개발용 빌드와 배포용 빌드는 서로 다른 통로를 쓴다. 같은 앱이 둘 떠 있으면 먼저 뜬 쪽만 통로를 가진다.

const Duration _ConnectTimeout = Duration(milliseconds: 800);
const Duration _AnswerTimeout = Duration(minutes: 10);

// 통로의 자리. 앱 이름(실행 파일의 이름)에서 만든다.
// Windows에서는 임시 폴더에 둔다. AppData의 다른 자리는 묶인 앱(MSIX) 안에서 실행된 프로세스에게 다른 곳으로 보여서, 거기에 둔 소켓 파일에는 붙지 못한다.
String ResolveCommandChannelPath()
{
  final ExecutableName = Platform.resolvedExecutable.split(RegExp(r'[\\/]')).last;
  final AppName = ExecutableName.replaceAll(RegExp(r'\.exe$', caseSensitive: false), '').replaceAll(RegExp(r'[^\p{L}\p{N}_-]', unicode: true), '-');
  final Base = Platform.isWindows
      ? Directory.systemTemp.path
      : (Platform.environment['XDG_RUNTIME_DIR'] ?? Directory.systemTemp.path);

  return '$Base${Platform.pathSeparator}$AppName${kReleaseMode ? '' : '-dev'}-command.sock';
}

InternetAddress _ChannelAddress()
{
  return InternetAddress(ResolveCommandChannelPath(), type: InternetAddressType.unix);
}

Future<String?> _ReadLine(Socket Connection, Duration Limit) async
{
  try
  {
    return await utf8.decoder.bind(Connection).transform(const LineSplitter()).first.timeout(Limit);
  }
  catch (_)
  {
    return null;
  }
}

Future<void> _Reply(Socket Client, Future<Map<String, Object?>> Function(Object? Request) Answer) async
{
  try
  {
    final Line = await _ReadLine(Client, _ConnectTimeout * 10);
    Object? Request;

    try
    {
      Request = Line == null ? null : jsonDecode(Line);
    }
    on FormatException
    {
      Request = null;
    }

    Client.writeln(jsonEncode(await Answer(Request)));
    await Client.flush();
  }
  catch (_)
  {
    // 받는 쪽이 먼저 끊었다. 그 연결만 닫는다.
  }
  finally
  {
    Client.destroy();
  }
}

// 통로를 연다. 열었으면 true. 다른 앱이 이미 가지고 있으면 열지 않고 false.
Future<bool> StartCommandChannelServer(Future<Map<String, Object?>> Function(Object? Request) Answer) async
{
  Future<ServerSocket?> Bind() async
  {
    try
    {
      return await ServerSocket.bind(_ChannelAddress(), 0);
    }
    on SocketException
    {
      return null;
    }
  }

  var Server = await Bind();

  if (Server == null)
  {
    // 열지 못했다. 떠 있는 앱이 가지고 있거나, 꺼진 앱이 파일을 남긴 것이다. 붙어 보고 가른다.
    try
    {
      final Probe = await Socket.connect(_ChannelAddress(), 0, timeout: _ConnectTimeout);

      Probe.destroy();

      return false;
    }
    on Object
    {
      try
      {
        File(ResolveCommandChannelPath()).deleteSync();
      }
      on FileSystemException
      {
        return false;
      }

      Server = await Bind();
    }
  }

  if (Server == null)
  {
    return false;
  }

  Server.listen((Socket Client) => unawaited(_Reply(Client, Answer)));

  return true;
}

// 떠 있는 앱에 요청 하나를 보낸다. 닿았으면 그 답을, 닿지 못했으면 null을 돌려준다.
Future<Map<String, Object?>?> SendToCommandChannel(Map<String, Object?> Request) async
{
  Socket Connection;

  try
  {
    Connection = await Socket.connect(_ChannelAddress(), 0, timeout: _ConnectTimeout);
  }
  on Object
  {
    return null;
  }

  try
  {
    Connection.writeln(jsonEncode(Request));
    await Connection.flush();

    final Line = await _ReadLine(Connection, _AnswerTimeout);
    final Answer = Line == null ? null : jsonDecode(Line);

    return Answer is Map<String, Object?>
        ? Answer
        : <String, Object?>{'Ok': false, 'Error': 'Command: the running app did not answer.'};
  }
  on Object
  {
    return <String, Object?>{'Ok': false, 'Error': 'Command: the running app did not answer.'};
  }
  finally
  {
    Connection.destroy();
  }
}
