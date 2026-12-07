import type { FieldHintLabels, FieldHintView } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';

type FieldHintProps = {
    Labels: FieldHintLabels;
    Hint: FieldHintView;
    OnEnableReuse: () => void;
    OnDisableReuse: () => void;
};

function WarningIcon()
{
    return (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M8 3.5v5.2M8 11.8v.2" />
        </svg>
    );
}

// 이름 · 위치에 문제가 있을 때만 나타나는 안내 줄.
export function FieldHint(Props: FieldHintProps)
{
    if (Props.Hint.Kind === 'Error')
    {
        return (
            <p className="ProjectFields__hint ProjectFields__hint--error" role="alert" data-ue-name="Hint">
                <WarningIcon />
                <span>{Props.Hint.Message}</span>
            </p>
        );
    }

    if (Props.Hint.Kind === 'FolderExists')
    {
        return (
            <p className="ProjectFields__hint ProjectFields__hint--warn" role="alert" data-ue-name="Hint">
                <WarningIcon />
                <span>
                    {Props.Labels.FolderExistsBefore}
                    <button className="TextLink" type="button" data-ue-name="EnableReuse" onClick={Props.OnEnableReuse}>{Props.Labels.FolderExistsAction}</button>
                    {Props.Labels.FolderExistsAfter}
                </span>
            </p>
        );
    }

    return (
        <p className="ProjectFields__hint ProjectFields__hint--warn" data-ue-name="Hint">
            <WarningIcon />
            <span>
                {Props.Labels.ReusingBefore}
                <b className="Mono">{Props.Hint.ProjectRoot}</b>
                {Props.Labels.ReusingAfter}
                <button className="TextLink" type="button" data-ue-name="DisableReuse" onClick={Props.OnDisableReuse}>{Props.Labels.ReusingAction}</button>
            </span>
        </p>
    );
}
