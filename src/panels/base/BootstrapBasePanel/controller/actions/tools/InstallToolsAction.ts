import { SayMessage } from '@/core/localization/MessageTable';
import { Strings } from '@/core/localization/Strings';
import type { ToolMessage } from '@/define/MessageTypes';
import { RemoteManagerOf } from '@/managers/process_bridge/ProcessBridgeRemote';
import type { ToolCheckRequest, ToolInstallResult } from '@/managers/process_bridge/tool_readiness_manager/ToolReadinessManagerTypes';
import { Action, Attempt, Fail, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import {
    BuildToolCheckRequest,
    SelectIsCreateBlocked,
    SelectToolCheckKey,
    SelectToolNotice,
} from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTools';
import type {
    BootstrapBasePanelProblem,
    ToolCheckResult,
} from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';
import { IdleToolInstall } from '@/panels/base/BootstrapBasePanel/controller/state/ToolNoticeSectionState';

// 준비되지 않은 도구를 설치하고, 끝나면 지금 설정으로 다시 확인해서 결과를 기록한다.
// 설치하는 동안의 진행은 Manager의 이벤트로 따로 들어온다 (구독 Controller). 설치를 시작하면 바뀐 안내와 만들기 버튼을 바로 함께 기록한다.
// 끝나면 부른 곳이 이어서 설정을 검사한다 (CheckSetupAction).
export class InstallToolsAction extends Action<void, void, BootstrapBasePanelActionContext, BootstrapBasePanelProblem>
{
    protected async Run(Input: void, Context: BootstrapBasePanelActionContext): Promise<ActionResult<void, BootstrapBasePanelProblem>>
    {
        const Current = Context.GetState();
        const Request = BuildToolCheckRequest(Current);
        const Key = SelectToolCheckKey(Current);
        const Edit = Context.UIStateEdit.ToolNoticeSection;

        // 이미 설치 중이다. 할 일이 없다.
        if (Current.ToolNoticeSection.ToolNotice.Install.Phase === 'Installing')
        {
            return Success();
        }

        // 타입을 고르지 않아서 설치할 도구를 정할 수 없다.
        if (Request == null || Key == null)
        {
            return Fail({ Key: 'SetupBlocked' });
        }

        Edit.SetToolInstall({ ...IdleToolInstall, Phase: 'Installing', Key });
        this.ShowInstalling(Context);

        const Installed = await this.Install(Request);
        // 설치하는 동안 설정이 바뀌었을 수 있으므로 지금 설정으로 다시 확인한다.
        const Checked = await this.CheckLatest(Context);

        // 다시 확인한 결과는 그 사이에 설정이 또 바뀌지 않았을 때만 기록한다. 다시 확인하지 못했으면 이전 결과가 그대로 남는다.
        if (Checked != null && Checked.Key === SelectToolCheckKey(Context.GetState()))
        {
            Edit.SetToolCheck(Checked);
        }

        if (Installed.Succeeded === false)
        {
            Edit.SetToolInstall({ ...IdleToolInstall, Phase: 'Failed', Key, Message: this.JoinProblems(Installed.Problems) });
            return Fail({ Key: 'NotInstalled', Problems: Installed.Problems });
        }

        Edit.SetToolInstall({ ...IdleToolInstall, Phase: 'Done' });
        return Success();
    }

    // 설치를 시작한 모양(준비 중 안내, 꺼진 만들기 버튼)을 바로 보인다. 계산은 설정 검사와 같은 보조 파일의 것을 쓴다.
    private ShowInstalling(Context: BootstrapBasePanelActionContext): void
    {
        const Started = Context.GetState();
        const Notice = SelectToolNotice(Started);

        // 설정 화면에서 설치하므로 안내는 늘 있다. 없으면(설정 화면이 아니면) 닫기만 한다.
        if (Notice != null)
        {
            Context.UIStateEdit.ToolNoticeSection.SetToolNoticeShown(Notice);
        }

        Context.UIStateEdit.ToolNoticeSection.SetToolNoticeOpen(Notice != null);
        Context.UIStateEdit.ActionDockSection.SetCreateEnabled(SelectIsCreateBlocked(Started) === false);
    }

    // 설치 중이라는 표시를 먼저 열었으므로, 설치가 던져도 설치하지 못한 것으로 받아서 그 표시를 닫는다.
    private async Install(Request: ToolCheckRequest): Promise<ToolInstallResult>
    {
        const Installed = await Attempt(() => RemoteManagerOf('ToolReadinessManager').Install(Request));

        if (Installed.Ok)
        {
            return Installed.Value;
        }

        return { Succeeded: false, Problems: [Installed.Problem] };
    }

    // 다시 확인하지 못하면 null이다. 그때는 이전 확인 결과가 그대로 남는다.
    private async CheckLatest(Context: BootstrapBasePanelActionContext): Promise<ToolCheckResult | null>
    {
        const Latest = Context.GetState();
        const Request = BuildToolCheckRequest(Latest);
        const Key = SelectToolCheckKey(Latest);

        if (Request == null || Key == null)
        {
            return null;
        }

        const Checked = await Attempt(() => RemoteManagerOf('ToolReadinessManager').Check(Request));

        if (Checked.Ok === false)
        {
            return null;
        }

        return { Key, Missing: Checked.Value };
    }

    // 남은 도구마다의 안내. 안내 칸은 한 줄이라 가운뎃점으로 잇는다.
    private JoinProblems(Problems: ToolMessage[]): string | null
    {
        if (Problems.length === 0)
        {
            return null;
        }

        return Problems.map((Problem) => SayMessage(Strings.ToolMessages, Problem)).join(' · ');
    }
}
