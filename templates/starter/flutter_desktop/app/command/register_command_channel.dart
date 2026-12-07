import 'package:flutter/foundation.dart';

import 'package:{project_name}/core/config/command_profile.dart';
import 'package:{project_name}/core/infra/command_channel.dart';
import 'package:{project_name}/managers/command/command_call.dart';

// 밖에서 온 명령이 떠 있는 이 앱에 닿게 한다. 명령은 managers/command에 등록된 Manager로 간다.
// 여기서는 아무것도 정하지 않는다. 어떤 명령이 있는지는 managers/command에서 정한다.
Future<void> RegisterCommandChannel() async
{
  // 개발용 빌드에서는 항상 연다. 배포용 빌드에서는 설정이 켜져 있을 때만 연다.
  if (kReleaseMode == false || CommandProfile.OpenChannelInReleaseBuild)
  {
    await StartCommandChannelServer(AnswerCommandRequest);
  }
}
