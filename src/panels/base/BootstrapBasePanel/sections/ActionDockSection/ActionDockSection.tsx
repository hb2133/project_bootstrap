import { UseBootstrapBasePanelActions } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelActionMap';
import { UseBootstrapBasePanelUIStateEdit } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';
import type { ActionDockLabels } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';
import type { ActionDockSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/ActionDockSectionState';
import { CommandPopover } from '@/panels/base/BootstrapBasePanel/sections/ActionDockSection/fragments/CommandPopover';
import './ActionDockSection.css';

type ActionDockSectionProps = {
    Labels: ActionDockLabels;
    State: ActionDockSectionState;
};

function FolderIcon()
{
    return (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
            <path d="M1.8 4.2c0-.7.5-1.2 1.2-1.2h3l1.4 1.6H13c.7 0 1.2.5 1.2 1.2v6c0 .7-.5 1.2-1.2 1.2H3c-.7 0-1.2-.5-1.2-1.2z" />
        </svg>
    );
}

function ToolIcon()
{
    return (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2.5 4h11M2.5 8h11M2.5 12h11" />
            <circle cx="5.5" cy="4" r="1.3" fill="currentColor" />
            <circle cx="10.5" cy="8" r="1.3" fill="currentColor" />
            <circle cx="7" cy="12" r="1.3" fill="currentColor" />
        </svg>
    );
}

function CodeIcon()
{
    return (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 4.5L2.5 8 6 11.5M10 4.5L13.5 8 10 11.5" />
        </svg>
    );
}

function DockButtons(Props: ActionDockSectionProps)
{
    const UIStateEdit = UseBootstrapBasePanelUIStateEdit();
    const Actions = UseBootstrapBasePanelActions();

    const State = Props.State;

    // 설정 화면의 만들기: 확인을 마치면 실행을 시작한다 (root의 Ctrl+Enter도 같다). 확인하면서 확인 결과를 기록했으므로 확인 뒤에 설정을 검사한다.
    const HandleCreate = async () =>
    {
        const Ready = await Actions.PrepareCreate({ IsShortcut: false });

        await Actions.CheckSetup();

        if (Ready.Ok === false || Ready.Value === false)
        {
            return;
        }

        await Actions.StartGeneration({ IsDryRun: false });
        await Actions.ShowRunState();
        await Actions.CheckSetup();
    };

    // 실행을 마친 화면의 만들기와 다시 시도. 확인에서 막히면 설정 화면으로 돌아가서 그 안내(도구, 같은 이름의 폴더)를 보인다.
    // 돌아오면 확인 결과가 지워지므로 도구는 찾아 둔 것으로 다시 판단한다. 폴더는 Controller가 다시 확인한다.
    const HandleCreateAgain = async () =>
    {
        const Ready = await Actions.PrepareCreate({ IsShortcut: false });

        if (Ready.Ok === false)
        {
            await Actions.ReturnToSetup({ IsNewProject: false });
            await Actions.ShowRunState();
            await Actions.CheckSetup();
            await Actions.CheckTools({ IsFresh: false });
            await Actions.CheckSetup();
            return;
        }

        await Actions.CheckSetup();

        if (Ready.Value === false)
        {
            return;
        }

        await Actions.StartGeneration({ IsDryRun: false });
        await Actions.ShowRunState();
        await Actions.CheckSetup();
    };

    const HandleDryRun = async () =>
    {
        const Ready = await Actions.PrepareDryRun();

        await Actions.CheckSetup();

        if (Ready.Ok === false || Ready.Value === false)
        {
            return;
        }

        await Actions.StartGeneration({ IsDryRun: true });
        await Actions.ShowRunState();
        await Actions.CheckSetup();
    };

    // 설정 화면으로 돌아오면(새 프로젝트도) 실행하는 동안 도구가 달라졌을 수 있으므로 이 PC에서 다시 찾는다.
    const HandleBackToSetup = async () =>
    {
        await Actions.ReturnToSetup({ IsNewProject: false });
        await Actions.ShowRunState();
        await Actions.CheckSetup();
        await Actions.CheckTools({ IsFresh: true });
        await Actions.CheckSetup();
    };

    const HandleNewProject = async () =>
    {
        await Actions.ReturnToSetup({ IsNewProject: true });
        await Actions.ShowRunState();
        await Actions.CheckSetup();
        await Actions.CheckTools({ IsFresh: true });
        await Actions.CheckSetup();
    };

    switch (State.Dock.Mode)
    {
        case 'Setup':
            return (
                <>
                    <button className="Btn Btn--ghost" type="button" data-ue-name="OpenToolStatus" onClick={() => void Actions.OpenToolStatus()}>
                        <ToolIcon />
                        {Props.Labels.ToolStatus}
                    </button>
                    <button className="Btn Btn--ghost" type="button" data-command-toggle data-ue-name="ToggleCommand" onClick={() => UIStateEdit.ActionDockSection.SetCommandOpen(State.CommandPopover.IsOpen === false)}>
                        <CodeIcon />
                        {Props.Labels.Command}
                    </button>
                    <span className="ActionDock__grow" />
                    <button className="Btn" type="button" data-ue-name="DryRun" disabled={State.DryRun.IsEnabled === false} title={Props.Labels.DryRunTooltip} onClick={() => void HandleDryRun()}>
                        {Props.Labels.DryRun}
                    </button>
                    <button className="Btn Btn--primary" type="button" data-ue-name="Create" disabled={State.Create.IsEnabled === false} onClick={() => void HandleCreate()}>
                        {Props.Labels.Create}
                    </button>
                </>
            );

        case 'Running':
            return (
                <>
                    <div className="ActionDock__grow">
                        <span className="ActionDock__progress" data-ue-name="Progress">{State.Progress.Label}</span>
                        <div className="ActionDock__bar"><i style={{ width: `${State.Progress.Percent}%` }} /></div>
                    </div>
                    <button className="Btn Btn--danger" type="button" data-ue-name="Cancel" onClick={() => void Actions.CancelRun()}>{Props.Labels.Cancel}</button>
                </>
            );

        case 'Succeeded':
            return (
                <>
                    <span className="ActionDock__grow" />
                    <button className="Btn" type="button" data-ue-name="NewProject" onClick={() => void HandleNewProject()}>{Props.Labels.NewProject}</button>
                    <button className="Btn Btn--primary" type="button" data-ue-name="OpenFolder" onClick={() => void Actions.RevealProject()}>
                        <FolderIcon />
                        {Props.Labels.OpenFolder}
                    </button>
                </>
            );

        case 'DrySucceeded':
            return (
                <>
                    <span className="ActionDock__grow" />
                    <button className="Btn" type="button" data-ue-name="BackToSetup" onClick={() => void HandleBackToSetup()}>{Props.Labels.BackToSetup}</button>
                    <button className="Btn Btn--primary" type="button" data-ue-name="Create" onClick={() => void HandleCreateAgain()}>{Props.Labels.Create}</button>
                </>
            );

        case 'Failed':
            return (
                <>
                    <span className="ActionDock__grow" />
                    <button className="Btn" type="button" data-ue-name="BackToSetup" onClick={() => void HandleBackToSetup()}>{Props.Labels.BackToSetup}</button>
                    <button className="Btn Btn--primary" type="button" data-ue-name="Retry" onClick={() => void HandleCreateAgain()}>{Props.Labels.Retry}</button>
                </>
            );

        default:
            return (
                <>
                    <span className="ActionDock__grow" />
                    <button className="Btn Btn--primary" type="button" data-ue-name="BackToSetup" onClick={() => void HandleBackToSetup()}>{Props.Labels.BackToSetup}</button>
                </>
            );
    }
}

export function ActionDockSection(Props: ActionDockSectionProps)
{
    const Actions = UseBootstrapBasePanelActions();

    return (
        <footer className="ActionDock" data-ue-component="ActionDockSection" data-ue-root>
            <DockButtons {...Props} />
            {Props.State.CommandPopover.IsOpen && (
                <CommandPopover Labels={Props.Labels} Command={Props.State.CommandLine.Text} OnCopy={() => void Actions.CopyCommand()} />
            )}
            {Props.State.Toast.Message != null && <div className="ActionDock__toast" role="status" data-ue-name="Toast">{Props.State.Toast.Message}</div>}
        </footer>
    );
}
