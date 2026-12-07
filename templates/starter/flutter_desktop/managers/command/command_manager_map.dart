import 'package:{project_name}/managers/command/command_manager.dart';
import 'package:{project_name}/managers/command/screen_command_manager/screen_command_manager.dart';

// 밖에서 명령으로 부를 수 있는 Manager의 목록. 여기에 없는 Manager의 명령은 밖에서 닿지 않는다.
// Manager마다 import 한 줄과 항목 한 줄을 더한다. 키는 클래스 이름이고, 명령의 이름은 키에서 "CommandManager"를 뗀 것으로 시작한다:
//     'SomethingCommandManager': SomethingCommandManager.Instance,
final Map<String, CommandManager> CommandManagerMap = <String, CommandManager>{
  'ScreenCommandManager': ScreenCommandManager.Instance,
};
