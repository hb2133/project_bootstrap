import type { RunStep, RunTone } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';

// RunProgressSection이 기억하는 것. 정의(모양과 처음 값)만 둔다.
// 실제 값은 Controller가 보관하고, UIStateEdit.RunProgressSection의 setter로만 바꾼다.
// 칸 이름은 그 요소의 이름표(data-ue-name)다. 같은 꼴이 반복되는 요소(Step.<id>)는 묶음 하나다.
// 계산해서 정하는 칸(RunTitle, RunSubtitle, RunNote)은 실행 상태 보이기(ShowRunStateAction)가 기록하고, Section은 그대로 그린다.
export interface RunProgressSectionState
{
    // 실행 머리말의 제목 (RunTitle). Tone은 제목 옆 둥근 표시의 색과 기호.
    RunTitle: { Text: string; Tone: RunTone };
    // 실행 머리말의 부제목 (RunSubtitle). IsPath면 폴더 경로라서 고정폭 글꼴로 보인다.
    RunSubtitle: { Text: string; IsPath: boolean };
    // 실패했을 때의 덧붙임 (RunNote). 없으면 null.
    RunNote: { Text: string | null };
    // 실행 단계 (Step.<id>). 실행을 시작할 때 설정으로 만들고, 엔진이 알리는 대로 바꾼다.
    Step: { Items: RunStep[] };
}

export const InitialRunProgressSectionState: RunProgressSectionState = {
    RunTitle: { Text: '', Tone: 'Running' },
    RunSubtitle: { Text: '', IsPath: false },
    RunNote: { Text: null },
    Step: { Items: [] },
};
