import type { ActionDockLabels } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';

type CommandPopoverProps = {
    Labels: Pick<ActionDockLabels, 'CommandTitle' | 'Copy'>;
    Command: string;
    OnCopy: () => void;
};

// 현재 설정으로 실행되는 명령을 보여주는 가벼운 부유 조각.
export function CommandPopover(Props: CommandPopoverProps)
{
    return (
        <div className="ActionDock__command" data-command-popover data-ue-name="CommandPopover">
            <h3 className="ActionDock__commandTitle">{Props.Labels.CommandTitle}</h3>
            <div className="ActionDock__commandLine">
                <code data-ue-name="CommandLine">{Props.Command}</code>
                <button className="Btn Btn--small" type="button" data-ue-name="CopyCommand" onClick={Props.OnCopy}>
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
                        <path d="M10.5 3.2H4.2c-.6 0-1 .4-1 1v6.3" />
                    </svg>
                    {Props.Labels.Copy}
                </button>
            </div>
        </div>
    );
}
