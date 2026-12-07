// 밖에서 명령으로 이 앱을 부르는 길의 설정.
class CommandProfile
{
  // 배포용으로 빌드한 앱(release)에서도 떠 있는 앱으로 가는 통로를 열지. 개발용 빌드(debug, profile)에서는 이 값과 상관없이 연다.
  // 통로가 열려 있으면 같은 사용자의 다른 프로그램이 이 앱에 명령을 보낼 수 있다.
  static const bool OpenChannelInReleaseBuild = false;
}
