import type { DockMode, ProgressView } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';

// ActionDockSection이 기억하는 것. 정의(모양과 처음 값)만 둔다.
// 실제 값은 Controller가 보관하고, UIStateEdit.ActionDockSection의 setter로만 바꾼다.
// 칸 이름은 그 요소의 이름표(data-ue-name)다.
// 계산해서 정하는 칸은 설정 검사(CheckSetupAction: DryRun, Create, CommandLine)와 실행 상태 보이기(ShowRunStateAction: Dock, Progress)가 기록하고, Section은 그대로 그린다.
export interface ActionDockSectionState
{
    // 버튼 줄의 모양. 실행 단계마다 보이는 버튼이 다르다 (여러 버튼이 함께 따르는 값이라 그 값의 이름으로 둔다).
    Dock: { Mode: DockMode };
    // 미리 실행 버튼 (DryRun)
    DryRun: { IsEnabled: boolean };
    // 만들기 버튼 (Create). 설정 화면에서 필요한 도구가 없거나 설치 중이면 미리 실행은 되지만 만들기는 막힌다.
    Create: { IsEnabled: boolean };
    // 실행 중의 진행 표시 (Progress)
    Progress: ProgressView;
    // 실행 명령 창 (CommandPopover). ToggleCommand 버튼이 열고 닫고, 바깥을 누르거나 Esc를 누르면 닫힌다.
    CommandPopover: { IsOpen: boolean };
    // 실행 명령 창의 명령 한 줄 (CommandLine)
    CommandLine: { Text: string };
    // 잠깐 떴다가 사라지는 알림 (Toast)
    Toast: { Message: string | null };
}

export const InitialActionDockSectionState: ActionDockSectionState = {
    Dock: { Mode: 'Setup' },
    DryRun: { IsEnabled: false },
    Create: { IsEnabled: false },
    Progress: { Label: '', Percent: 0 },
    CommandPopover: { IsOpen: false },
    CommandLine: { Text: '' },
    Toast: { Message: null },
};
