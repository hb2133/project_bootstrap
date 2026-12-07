import type { RunStepState, RunTone } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';
import type { RunProgressSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/RunProgressSectionState';
import { StateGlyph } from '@/panels/base/BootstrapBasePanel/sections/RunProgressSection/fragments/StateGlyph';
import './RunProgressSection.css';

type RunProgressSectionProps = {
    State: RunProgressSectionState;
};

// 표시(Tone)와 단계의 상태마다 그리는 기호.
function ToneGlyph(Tone: RunTone): 'Check' | 'Cross' | 'Info' | 'None'
{
    if (Tone === 'Success')
    {
        return 'Check';
    }

    if (Tone === 'Error')
    {
        return 'Cross';
    }

    return Tone === 'Info' || Tone === 'Warning' ? 'Info' : 'None';
}

function StepGlyph(State: RunStepState): 'Check' | 'Cross' | 'None'
{
    if (State === 'Done')
    {
        return 'Check';
    }

    return State === 'Failed' ? 'Cross' : 'None';
}

export function RunProgressSection(Props: RunProgressSectionProps)
{
    const State = Props.State;

    return (
        <section data-ue-component="RunProgressSection" data-ue-root>
            <span className="RunProgress__orb" data-tone={State.RunTitle.Tone}>
                <StateGlyph Glyph={ToneGlyph(State.RunTitle.Tone)} />
            </span>
            <h1 className="RunProgress__title" data-ue-name="RunTitle">{State.RunTitle.Text}</h1>
            <p className={State.RunSubtitle.IsPath ? 'RunProgress__subtitle Mono' : 'RunProgress__subtitle'} data-ue-name="RunSubtitle">
                {State.RunSubtitle.Text}
            </p>
            <ol className="RunProgress__steps Card">
                {State.Step.Items.map((Step) => (
                    <li key={Step.Id} className="RunProgress__step" data-state={Step.State} data-ue-name={`Step.${Step.Id}`}>
                        <span className="RunProgress__dot"><StateGlyph Glyph={StepGlyph(Step.State)} /></span>
                        <span>
                            <b className="RunProgress__stepTitle">{Step.Title}</b>
                            <small className="RunProgress__stepDetail">{Step.Detail}</small>
                        </span>
                    </li>
                ))}
            </ol>
            {State.RunNote.Text != null && <div className="RunProgress__note" data-ue-name="RunNote">{State.RunNote.Text}</div>}
        </section>
    );
}
