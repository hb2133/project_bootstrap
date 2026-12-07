import type {
    ToolCheckResult,
    ToolInstallState,
    ToolNoticeView,
} from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';

// ToolNoticeSection이 기억하는 것. 정의(모양과 처음 값)만 둔다.
// 실제 값은 Controller가 보관하고, UIStateEdit.ToolNoticeSection의 setter로만 바꾼다.
// 칸 이름은 그 요소의 이름표(data-ue-name)다.
// 계산해서 정하는 칸(Shown, IsOpen)은 설정 검사(CheckSetupAction)가 기록하고, Section은 그대로 그린다.
export interface ToolNoticeSectionState
{
    // 화면 아래에서 올라오는 도구 안내 (ToolNotice).
    //   Check    지금 설정에 필요한데 준비되지 않은 도구 (도구 확인의 결과). 만들기 버튼도 이것을 본다.
    //   Install  도구 설치가 어디까지 왔는지
    //   Shown    보이는 안내. 안내가 닫혀도 지우지 않아서, 닫히는 동안 마지막 내용이 남는다.
    //   IsOpen   안내가 열려 있는지
    ToolNotice: { Check: ToolCheckResult | null; Install: ToolInstallState; Shown: ToolNoticeView | null; IsOpen: boolean };
}

// 설치하고 있지 않을 때의 설치 칸.
export const IdleToolInstall: ToolInstallState = { Phase: 'Idle', Key: null, ToolName: '', Index: 0, Total: 0, Line: '', Ratio: null, Message: null };

export const InitialToolNoticeSectionState: ToolNoticeSectionState = {
    ToolNotice: { Check: null, Install: IdleToolInstall, Shown: null, IsOpen: false },
};
