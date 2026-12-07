import { Strings } from '@/core/localization/Strings';
import { RemoteManagerOf } from '@/managers/process_bridge/ProcessBridgeRemote';
import { Action, Fail, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import { SelectIsBlocked, SelectProjectRoot } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelSetup';
import { BuildToolCheckRequest, SelectToolCheckKey } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTools';
import type {
    BootstrapBasePanelProblem,
    RootCheckResult,
    ToolCheckResult,
} from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';
import { ConfirmLayeredPanelId } from '@/panels/layered/ConfirmLayeredPanel/ConfirmLayeredPanelInterface';

export interface PrepareCreateInput
{
    // Ctrl+Enter로 불렸는지. 단축키는 설정 화면의 만들기 버튼과 같아서, 설정 화면이 아니면 할 일이 없다.
    IsShortcut: boolean;
}

// 만들기 전의 확인. 설정, 도구, 폴더를 다시 확인해서 기록하고, 기존 폴더를 쓰면 확인 창으로 한 번 더 묻는다.
// 다 되면 Success(true)이고, 부른 곳이 이어서 실행을 시작한다 (StartGenerationAction).
// 만들기 버튼 둘(설정 화면, 미리 실행을 마친 화면), Ctrl+Enter, 실패한 화면의 다시 시도가 부른다. 부른 곳은 이어서 설정 검사를 부른다.
// 실행을 마친 화면에서 막히면(Fail) 부른 곳이 설정 화면으로 돌아가서 안내를 보인다 (ReturnToSetupAction).
export class PrepareCreateAction extends Action<PrepareCreateInput, boolean, BootstrapBasePanelActionContext, BootstrapBasePanelProblem>
{
    protected async Run(Input: PrepareCreateInput, Context: BootstrapBasePanelActionContext): Promise<ActionResult<boolean, BootstrapBasePanelProblem>>
    {
        const Current = Context.GetState();
        const Request = BuildToolCheckRequest(Current);
        const Key = SelectToolCheckKey(Current);

        // 이미 실행 중이거나, 설정 화면이 아닌 곳에서 단축키를 눌렀다. 할 일이 없으므로 시작하지 않는다.
        if (Current.Run.Phase === 'Running' || (Input.IsShortcut && Current.Run.Phase !== 'Idle'))
        {
            return Success(false);
        }

        // 여기부터는 만들기 버튼이 꺼져 있을 때다 (Ctrl+Enter로 들어올 수 있다). 타입을 고르지 않았으면 Request도 없다.
        if (SelectIsBlocked(Current) || Request == null || Key == null)
        {
            return Fail({ Key: 'SetupBlocked' });
        }

        if (Current.ToolNoticeSection.ToolNotice.Install.Phase === 'Installing')
        {
            return Fail({ Key: 'ToolsInstalling' });
        }

        // 실제로 만들기 전에는 도구도 다시 확인한다. 없으면 설정 화면의 안내에서 설치한다.
        const Tools: ToolCheckResult = { Key, Missing: await RemoteManagerOf('ToolReadinessManager').Check(Request) };

        if (Tools.Missing.length > 0)
        {
            this.Record(Context, Tools, null);
            return Fail({ Key: 'ToolsMissing' });
        }

        // 입력 직후에 눌러도 오래된 확인 결과로 실행하지 않도록 폴더를 다시 확인한다.
        const ProjectRoot = SelectProjectRoot(Current);
        const Root: RootCheckResult = { ProjectRoot, Exists: await RemoteManagerOf('DesktopShellManager').CheckProjectRoot(ProjectRoot) };

        this.Record(Context, Tools, Root);

        // 같은 이름의 폴더가 있는데 쓰겠다고 하지 않았다. 이름 칸 아래의 안내에서 사용자가 고른다.
        if (Root.Exists && Context.GetState().ProjectFieldsSection.Reuse.IsOn === false)
        {
            return Fail({ Key: 'FolderExists' });
        }

        if (Root.Exists === false)
        {
            return Success(true);
        }

        // 확인 창에서 취소했으면 사용자가 하지 않기로 고른 것이라 Success(false)다.
        return Success(await this.ConfirmReuse(Context));
    }

    // 다시 확인한 도구와 폴더를 기록한다. 폴더를 아직 확인하지 않았으면(Root가 null) 도구만.
    // 답을 기다리는 사이에 설정이나 이름, 위치가 바뀌었으면 그 결과는 지금 것이 아니라서 기록하지 않는다.
    private Record(Context: BootstrapBasePanelActionContext, Tools: ToolCheckResult, Root: RootCheckResult | null): void
    {
        const Current = Context.GetState();

        if (Tools.Key === SelectToolCheckKey(Current))
        {
            Context.UIStateEdit.ToolNoticeSection.SetToolCheck(Tools);
        }

        if (Root != null && Root.ProjectRoot === SelectProjectRoot(Current))
        {
            Context.UIStateEdit.ProjectFieldsSection.SetRootCheck(Root);
        }
    }

    // 기존 폴더를 건드리므로 한 번 더 묻는다. 무엇을 남기고, 더하고, 덮어쓰는지 보여준다.
    // 확인 창은 한 번에 하나다. 이미 떠 있으면 쓰지 않기로 한 것으로 본다.
    private async ConfirmReuse(Context: BootstrapBasePanelActionContext): Promise<boolean>
    {
        if (Context.GetState().LayeredStack.some((Entry) => Entry.PanelId === ConfirmLayeredPanelId))
        {
            return false;
        }

        return Context.Screen.Confirm({
            Title: Strings.Confirm.ReuseTitle,
            Path: SelectProjectRoot(Context.GetState()),
            Rows: [
                { Label: Strings.Confirm.ReuseKeepLabel, Value: Strings.Confirm.ReuseKeepValue },
                { Label: Strings.Confirm.ReuseAddLabel, Value: Strings.Confirm.ReuseAddValue },
                { Label: Strings.Confirm.ReuseOverwriteLabel, Value: Strings.Confirm.ReuseOverwriteValue },
            ],
            ConfirmLabel: Strings.Confirm.ReuseConfirm,
            CancelLabel: Strings.Confirm.Cancel,
        });
    }
}
