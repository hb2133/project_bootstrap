import 'package:{project_name}/managers/command/command_manager_types.dart';
import 'package:{project_name}/managers/manager.dart';
import 'package:{project_name}/managers/manager_events.dart';
import 'package:{project_name}/managers/manager_types.dart';

// 밖에서 온 명령을 받는 Manager의 뿌리. 명령 Manager는 받아서 시킨다. 일은 그 일을 맡은 Manager가 한다.
// 맡는 명령의 설명, 인자, 실행할 함수를 Commands에 함께 적는다. 명령의 목록은 따로 적지 않는다.
// 만든 뒤에는 command_manager_map.dart의 목록에 올린다. 목록에 없으면 밖에서 닿지 않는다.
// 화면에 알릴 것이 있으면 Emit(이벤트 이름, 내용)으로 보낸다. 창 없이 실행됐으면 이벤트는 아무 데도 가지 않는다.
// 종류가 늘면 이 클래스를 상속한 바탕 클래스를 종류별로 두고, 명령 Manager가 그것을 상속할 수 있다.
abstract class CommandManager extends Manager with ManagerEvents
{
  @override
  ManagerType get Type
  {
    return ManagerType.Command;
  }

  // 이 Manager가 맡는 명령들. 키가 명령의 이름이다.
  CommandTable get Commands;
}
