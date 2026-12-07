// ToolStatusActionSection이 기억하는 것. 정의(모양과 처음 값)만 둔다.
// 실제 값은 Controller가 보관하고, UIStateEdit의 setter로만 바꾼다.
// 칸 이름은 그 요소의 이름표(data-ue-name)다.
export interface ToolStatusActionSectionState
{
    // 다시 확인 버튼 (Recheck). IsBusy는 목록을 받고 있는지이고, 그동안 아이콘이 돌고 지우기 버튼은 꺼진다. IsEnabled는 누를 수 있는지.
    // 창이 열리자마자 목록을 받으므로 처음에는 받는 중이고 누를 수 없다.
    Recheck: { IsBusy: boolean; IsEnabled: boolean };
}

export const InitialToolStatusActionSectionState: ToolStatusActionSectionState = {
    Recheck: { IsBusy: true, IsEnabled: false },
};
