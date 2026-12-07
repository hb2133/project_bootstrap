import type { ConfirmLayeredPanelRow } from '@/panels/layered/ConfirmLayeredPanel/ConfirmLayeredPanelInterface';

type ConfirmContentSectionProps = {
    TitleId: string;
    Title: string;
    Path: string | null;
    Rows: ConfirmLayeredPanelRow[];
};

export function ConfirmContentSection(Props: ConfirmContentSectionProps)
{
    return (
        <div data-ue-component="ConfirmContentSection" data-ue-root>
            <h2 className="ConfirmContent__title" id={Props.TitleId} data-ue-name="ConfirmTitle">{Props.Title}</h2>
            {Props.Path != null && <p className="ConfirmContent__path Mono" data-ue-name="ConfirmPath">{Props.Path}</p>}
            {Props.Rows.length > 0 && (
                <dl className="ConfirmContent__rows">
                    {Props.Rows.map((Row) => (
                        <div key={Row.Label} style={{ display: 'contents' }}>
                            <dt>{Row.Label}</dt>
                            <dd>{Row.Value}</dd>
                        </div>
                    ))}
                </dl>
            )}
        </div>
    );
}
