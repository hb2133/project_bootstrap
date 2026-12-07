import { ProjectNameRuleManager } from '@/managers/project_name_rule_manager/ProjectNameRuleManager';
import type { ProjectNameIssue } from '@/managers/project_name_rule_manager/ProjectNameRuleManagerTypes';
import { Action, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';

// 지금 이름이 고른 타입의 이름 규칙에 맞는지 확인해서 기록하고, 어긋나는 점을 돌려준다. 맞거나 확인할 것이 없으면 null.
// 타입별 이름 규칙은 생성 엔진과 같은 것을 쓴다 (ProjectNameRuleManager). 여기서 막지 않으면 프레임워크 도구의 오류로 뒤늦게 실패한다.
// 이름이나 타입을 바꾼 곳이 바꾼 뒤에 부른다. 이름 칸 아래의 안내는 기록한 결과가 지금 이름과 타입의 것일 때만 쓴다.
export class CheckNameAction extends Action<void, ProjectNameIssue | null, BootstrapBasePanelActionContext>
{
    protected Run(Input: void, Context: BootstrapBasePanelActionContext): ActionResult<ProjectNameIssue | null>
    {
        const Current = Context.GetState();
        const Name = Current.ProjectFieldsSection.ProjectName.Value.trim();
        const TypeId = Current.TypePickerSection.Type.Selected;
        const Issue = this.FindIssue(TypeId, Name);

        Context.UIStateEdit.ProjectFieldsSection.SetNameCheck({ Name, TypeId, Issue });
        return Success(Issue);
    }

    // 타입을 고르지 않았거나 이름이 비어 있으면 볼 규칙이 없다.
    private FindIssue(TypeId: string | null, Name: string): ProjectNameIssue | null
    {
        if (TypeId == null || Name === '')
        {
            return null;
        }

        return ProjectNameRuleManager.GetInstance().FindProjectNameIssue(TypeId, Name);
    }
}
