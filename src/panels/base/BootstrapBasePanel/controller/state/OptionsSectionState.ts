import type { AddonView } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';

// OptionsSection이 기억하는 것. 정의(모양과 처음 값)만 둔다.
// 실제 값은 Controller가 보관하고, UIStateEdit.OptionsSection의 setter로만 바꾼다.
// 칸 이름은 그 요소의 이름표(data-ue-name)다. 같은 꼴이 반복되는 요소(Addon.<id>)는 묶음 하나다.
// 계산해서 정하는 칸(Addon.Items)은 설정 검사(CheckSetupAction)가 기록하고, Section은 그대로 그린다.
export interface OptionsSectionState
{
    // 프레임워크 초기화 스위치 (InitFramework)
    InitFramework: { IsOn: boolean };
    // Git 저장소 만들기 스위치 (Git)
    Git: { IsOn: boolean };
    // 추가 기능 스위치 (Addon.<id>). IsOn은 추가 기능의 Id마다 켰는지이고, 한 번도 바꾸지 않은 것은 없다(꺼짐). Items는 고른 타입에서 쓸 수 있어 보이는 스위치와 켜짐 표시.
    // 타입을 고르면 그 타입에서 쓸 수 없는 추가 기능은 꺼진다 (PickTypeAction).
    Addon: { IsOn: Record<string, boolean>; Items: AddonView[] };
}

export const InitialOptionsSectionState: OptionsSectionState = {
    InitFramework: { IsOn: true },
    Git: { IsOn: true },
    Addon: { IsOn: {}, Items: [] },
};
