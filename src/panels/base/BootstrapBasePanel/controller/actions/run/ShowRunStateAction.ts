import { Action, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import {
    SelectDockMode,
    SelectProgressView,
    SelectRunHead,
    SelectViewMode,
} from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelRun';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';

// 실행 상태를 화면에 보인다: 설정 화면인지 실행 화면인지, 실행 머리말, 아래 버튼 줄의 모양, 진행 표시를 정해 기록한다.
// 실행 상태를 바꾼 곳(실행의 시작, 엔진이 알린 진행과 끝, 설정 화면으로 돌아오기)이 바꾼 뒤에 이어서 부른다. Manager는 부르지 않는다.
export class ShowRunStateAction extends Action<void, void, BootstrapBasePanelActionContext>
{
    protected Run(Input: void, Context: BootstrapBasePanelActionContext): ActionResult<void>
    {
        const Current = Context.GetState();
        const Edit = Context.UIStateEdit;
        const Head = SelectRunHead(Current);

        Edit.Panel.SetViewMode(SelectViewMode(Current));
        Edit.RunProgressSection.SetRunTitle({ Text: Head.Title, Tone: Head.Tone });
        Edit.RunProgressSection.SetRunSubtitle({ Text: Head.Subtitle, IsPath: Head.IsSubtitlePath });
        Edit.RunProgressSection.SetRunNote(Head.Note);
        Edit.ActionDockSection.SetDockMode(SelectDockMode(Current));
        Edit.ActionDockSection.SetProgress(SelectProgressView(Current));
        return Success();
    }
}
