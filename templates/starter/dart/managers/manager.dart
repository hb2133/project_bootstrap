import 'package:{project_name}/managers/manager_types.dart';

// 모든 Manager의 뿌리. Manager마다 자기 유형을 적게 한다.
// Manager 클래스마다 인스턴스 하나를 그 클래스의 static 필드 Instance로 두고, 어디서나 그 인스턴스를 쓴다.
// 쓰는 자리에서 Manager를 만들지 않는다. 생성자에 인자를 두지 않는다.
abstract class Manager
{
  ManagerType get Type;
}
