import { UseBootstrapBasePanelActions } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelActionMap';
import type { TypePickerLabels } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';
import type { TypePickerSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/TypePickerSectionState';
import { TypeIcon } from '@/panels/base/BootstrapBasePanel/sections/TypePickerSection/fragments/TypeIcon';
import './TypePickerSection.css';

type TypePickerSectionProps = {
    Labels: TypePickerLabels;
    State: TypePickerSectionState;
};

export function TypePickerSection(Props: TypePickerSectionProps)
{
    const Actions = UseBootstrapBasePanelActions();

    // 고른 타입을 바로 보이고, 타입이 바뀌면 이름 규칙과 필요한 도구도 달라지므로 이름을 다시 확인하고 찾아 둔 도구로 다시 판단한 뒤 다시 검사한다.
    const HandlePick = async (TypeId: string) =>
    {
        await Actions.PickType({ TypeId });
        await Actions.CheckSetup();
        await Actions.CheckName();
        await Actions.CheckTools({ IsFresh: false });
        await Actions.CheckSetup();
    };

    return (
        <section data-ue-component="TypePickerSection" data-ue-root>
            <h1 className="TypePicker__heading">{Props.Labels.Heading}</h1>
            <p className="TypePicker__question">{Props.Labels.Question}</p>
            <div className="TypePicker__tiles" role="radiogroup" aria-label={Props.Labels.TypeGroupLabel}>
                {Props.State.Type.Tiles.map((Tile) => (
                    <button
                        key={Tile.Id}
                        className="TypePicker__tile"
                        type="button"
                        role="radio"
                        data-ue-name={`Type.${Tile.Id}`}
                        aria-checked={Tile.IsSelected}
                        title={Tile.Id}
                        onClick={() => void HandlePick(Tile.Id)}
                    >
                        <span className="TypePicker__tick">
                            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M3.5 8.5l3 3 6-7" />
                            </svg>
                        </span>
                        <TypeIcon IconId={Tile.IconId} />
                        <b className="TypePicker__label">{Tile.Label}</b>
                        <small className="TypePicker__tech">{Tile.Tech}</small>
                    </button>
                ))}
            </div>
            {Props.State.EngineNotice.Message != null && (
                <div className="TypePicker__notice" role="alert" data-ue-name="EngineNotice">{Props.State.EngineNotice.Message}</div>
            )}
        </section>
    );
}
