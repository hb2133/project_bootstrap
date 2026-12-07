import { Action, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import {
    BuildCommandPreview,
    SelectAddonViews,
    SelectEngineNotice,
    SelectFieldHint,
    SelectIsBlocked,
    SelectNameError,
    SelectTypeTiles,
    SelectWxtSegments,
} from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelSetup';
import { SelectIsCreateBlocked, SelectToolNotice } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTools';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';

// 설정을 검사해서 설정 화면의 표시 칸을 정해 기록한다: 타입 카드, 엔진 안내, 이름 칸의 오류 표시, 화면 고르기, 칸 아래 안내,
// 추가 기능 목록, 도구 안내, 미리 실행과 만들기 버튼, 실행 명령 한 줄. Section은 기록된 칸을 그대로 그린다.
// 설정 화면에 보이는 것을 바꾼 곳(입력, 확인의 결과, 도구 설치의 진행, 실행의 시작과 설정 화면으로 돌아오기)이 바꾼 뒤에 이어서 부른다.
// 도구 안내는 실행 중에는 닫히므로 실행 단계도 본다. Manager는 부르지 않는다.
export class CheckSetupAction extends Action<void, void, BootstrapBasePanelActionContext>
{
    protected Run(Input: void, Context: BootstrapBasePanelActionContext): ActionResult<void>
    {
        const Current = Context.GetState();
        const Edit = Context.UIStateEdit;
        const Notice = SelectToolNotice(Current);

        Edit.TypePickerSection.SetTypeTiles(SelectTypeTiles(Current));
        Edit.TypePickerSection.SetEngineNotice(SelectEngineNotice(Current));
        Edit.ProjectFieldsSection.SetNameInvalid(SelectNameError(Current) != null);
        Edit.ProjectFieldsSection.SetScreenSegments(SelectWxtSegments(Current));
        Edit.ProjectFieldsSection.SetHintView(SelectFieldHint(Current));
        Edit.OptionsSection.SetAddonItems(SelectAddonViews(Current));

        // 보일 안내가 없으면 닫기만 하고 보이던 내용은 남긴다. 닫히는 동안 마지막 내용이 보인다.
        if (Notice != null)
        {
            Edit.ToolNoticeSection.SetToolNoticeShown(Notice);
        }

        Edit.ToolNoticeSection.SetToolNoticeOpen(Notice != null);
        Edit.ActionDockSection.SetDryRunEnabled(SelectIsBlocked(Current) === false);
        Edit.ActionDockSection.SetCreateEnabled(SelectIsCreateBlocked(Current) === false);
        Edit.ActionDockSection.SetCommandLine(BuildCommandPreview(Current));
        return Success();
    }
}
