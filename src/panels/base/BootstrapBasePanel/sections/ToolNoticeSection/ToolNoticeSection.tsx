import { UseBootstrapBasePanelActions } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelActionMap';
import type { ToolNoticeLabels, ToolNoticeView } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';
import type { ToolNoticeSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/ToolNoticeSectionState';
import './ToolNoticeSection.css';

type ToolNoticeSectionProps = {
    Labels: ToolNoticeLabels;
    State: ToolNoticeSectionState;
};

function NoticeIcon(Props: { Mode: ToolNoticeView['Mode'] })
{
    if (Props.Mode === 'Installing')
    {
        return <span className="ToolNotice__spinner" aria-hidden="true" />;
    }

    if (Props.Mode === 'Done')
    {
        return (
            <svg className="ToolNotice__icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3.5 8.5l3 3 6-7" />
            </svg>
        );
    }

    return (
        <svg className="ToolNotice__icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
            <circle cx="8" cy="8" r="6.2" />
            <path d="M8 4.8v3.8M8 11.1v.1" />
        </svg>
    );
}

// 필요한 도구가 없을 때 화면 아래에서 올라오는 안내. 설치하는 동안 진행을 보여주고, 끝나면 내려간다.
// 닫히는 동안에도 마지막 내용(Shown)을 그대로 보여준다.
export function ToolNoticeSection(Props: ToolNoticeSectionProps)
{
    const Actions = UseBootstrapBasePanelActions();
    const IsOpen = Props.State.ToolNotice.IsOpen;
    const Notice = Props.State.ToolNotice.Shown;

    const HandleInstall = async () =>
    {
        await Actions.InstallTools();
        await Actions.CheckSetup();
    };

    const HandleRecheck = async () =>
    {
        await Actions.CheckTools({ IsFresh: true });
        await Actions.CheckSetup();
    };

    return (
        <section
            className="ToolNotice"
            data-ue-component="ToolNoticeSection"
            data-ue-root
            data-open={IsOpen}
            aria-hidden={IsOpen === false}
        >
            <div className="ToolNotice__clip">
                {Notice != null && (
                    <div className="ToolNotice__card" data-mode={Notice.Mode} role="status" data-ue-name="ToolNotice">
                        <NoticeIcon Mode={Notice.Mode} />
                        <div className="ToolNotice__text">
                            <span className="ToolNotice__message" data-ue-name="ToolMessage">{Notice.Message}</span>
                            {Notice.Detail != null && <span className="ToolNotice__detail" data-ue-name="ToolDetail">{Notice.Detail}</span>}
                        </div>
                        {Notice.NeedsGuide && (
                            <button className="Btn Btn--small Btn--ghost" type="button" data-ue-name="OpenDownload" disabled={IsOpen === false} onClick={() => void Actions.OpenToolDownload()}>
                                {Notice.GuideLabel}
                            </button>
                        )}
                        {Notice.CanRecheck && (
                            <button className="Btn Btn--small" type="button" data-ue-name="Recheck" disabled={IsOpen === false} onClick={() => void HandleRecheck()}>
                                {Props.Labels.Recheck}
                            </button>
                        )}
                        {Notice.CanInstall && (
                            <button className="Btn Btn--small Btn--primary" type="button" data-ue-name="InstallTools" disabled={IsOpen === false} onClick={() => void HandleInstall()}>
                                {Notice.InstallLabel}
                            </button>
                        )}
                        {Notice.Mode === 'Installing' && (
                            <span className="ToolNotice__bar" data-determinate={Notice.Percent != null} aria-hidden="true">
                                {Notice.Percent != null && <i style={{ width: `${Notice.Percent}%` }} />}
                            </span>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}
