import type { TypeTileView } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';

// TypePickerSection이 기억하는 것. 정의(모양과 처음 값)만 둔다.
// 실제 값은 Controller가 보관하고, UIStateEdit.TypePickerSection의 setter로만 바꾼다.
// 칸 이름은 그 요소의 이름표(data-ue-name)다. 같은 꼴이 반복되는 요소(Type.<id>)는 묶음 하나다.
// 계산해서 정하는 칸(Tiles, EngineNotice)은 설정 검사(CheckSetupAction)가 기록하고, Section은 그대로 그린다.
export interface TypePickerSectionState
{
    // 타입 카드 (Type.<id>). Selected는 고른 타입의 Id이고 아직 고르지 않았으면 null. Tiles는 보이는 카드와 고름 표시.
    Type: { Selected: string | null; Tiles: TypeTileView[] };
    // 생성 엔진을 찾지 못했다는 안내 (EngineNotice). 없으면 null.
    EngineNotice: { Message: string | null };
}

export const InitialTypePickerSectionState: TypePickerSectionState = {
    Type: { Selected: null, Tiles: [] },
    EngineNotice: { Message: null },
};
