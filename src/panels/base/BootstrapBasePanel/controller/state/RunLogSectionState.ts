import type { LogLine } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';

// RunLogSection이 기억하는 것. 정의(모양과 처음 값)만 둔다.
// 실제 값은 Controller가 보관하고, UIStateEdit.RunLogSection의 setter로만 바꾼다.
// 칸 이름은 그 요소의 이름표(data-ue-name)다.
export interface RunLogSectionState
{
    // 실행 로그 (Log). NextKey는 다음 줄에 붙일 key이고, 새 실행을 시작해도 이어서 센다.
    Log: { Lines: LogLine[]; NextKey: number };
}

export const InitialRunLogSectionState: RunLogSectionState = {
    Log: { Lines: [], NextKey: 0 },
};
