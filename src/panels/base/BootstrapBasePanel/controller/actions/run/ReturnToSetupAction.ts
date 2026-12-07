import { Action, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';

export interface ReturnToSetupInput
{
    // 새 프로젝트로 돌아오는지. 그러면 이름을 비우고 "기존 폴더에 추가"를 끈다. 나머지 설정은 그대로 둔다.
    IsNewProject: boolean;
}

// 실행을 마치고 설정 화면으로 돌아온다: 실행을 끝난 것으로 두고(만든 폴더와 미리 실행이었는지는 남긴다), 단계와 로그 줄을 비운다 (줄의 Key는 이어서 센다).
// 폴더와 도구는 실행하는 동안 달라졌을 수 있어서 확인 결과를 지운다. 폴더는 Controller가 다시 확인하고, 도구는 부른 곳이 이어서 다시 확인한다.
// 실행 화면의 "설정으로 돌아가기"와 "새 프로젝트"가 부르고, 이어서 실행 상태를 보이고 설정을 검사한다.
export class ReturnToSetupAction extends Action<ReturnToSetupInput, void, BootstrapBasePanelActionContext>
{
    protected Run(Input: ReturnToSetupInput, Context: BootstrapBasePanelActionContext): ActionResult<void>
    {
        const Current = Context.GetState();
        const Edit = Context.UIStateEdit;

        Edit.Panel.SetRun({ ...Current.Run, Phase: 'Idle', RunId: null });
        Edit.RunProgressSection.SetSteps([]);
        Edit.RunLogSection.SetLog({ ...Current.RunLogSection.Log, Lines: [] });
        Edit.ProjectFieldsSection.SetRootCheck(null);
        Edit.ToolNoticeSection.SetToolCheck(null);

        if (Input.IsNewProject)
        {
            Edit.ProjectFieldsSection.SetProjectName('');
            Edit.ProjectFieldsSection.SetReuse(false);
        }

        return Success();
    }
}
