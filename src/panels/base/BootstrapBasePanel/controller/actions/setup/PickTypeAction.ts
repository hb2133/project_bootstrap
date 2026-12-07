import { Action, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import { SelectCompatibleAddons } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelSetup';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';

export interface PickTypeInput
{
    TypeId: string;
}

// 타입을 고른다. 고른 타입에서 쓸 수 없는 추가 기능은 켜 두었어도 끈다 (다른 타입으로 갔다가 돌아와도 꺼져 있다).
// 타입 카드가 부르고, 이어서 설정 검사, 이름 확인, 도구 확인을 부른다. Manager는 부르지 않는다.
export class PickTypeAction extends Action<PickTypeInput, void, BootstrapBasePanelActionContext>
{
    protected Run(Input: PickTypeInput, Context: BootstrapBasePanelActionContext): ActionResult<void>
    {
        const Edit = Context.UIStateEdit;

        Edit.TypePickerSection.SetType(Input.TypeId);

        const Picked = Context.GetState();
        const Compatible = SelectCompatibleAddons(Picked).map((Addon) => Addon.Id);

        Object.entries(Picked.OptionsSection.Addon.IsOn)
            .filter(([AddonId, IsOn]) => IsOn && Compatible.includes(AddonId) === false)
            .forEach(([AddonId]) => Edit.OptionsSection.SetAddon(AddonId, false));
        return Success();
    }
}
