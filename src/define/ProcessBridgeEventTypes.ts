// 메인 프로세스의 Manager가 화면에 보내는 이벤트의 이름. 보내는 쪽과 듣는 쪽이 함께 쓴다.
// 내용의 자료형은 보내는 Manager의 Types 파일에 있다.

// 생성의 진행 상황 (GenerationRunManager). 내용은 RunEvent.
export const GenerationRunEventName = 'GenerationRunManager.RunEvent';

// 도구 설치의 진행 상황 (ToolReadinessManager). 내용은 ToolEvent.
export const ToolInstallEventName = 'ToolReadinessManager.ToolEvent';
