import { useEffect, useRef } from 'react';
import type { RunLogLabels } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';
import type { RunLogSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/RunLogSectionState';
import './RunLogSection.css';

type RunLogSectionProps = {
    Labels: RunLogLabels;
    State: RunLogSectionState;
};

const StickToBottomThreshold = 48;

// 생성 엔진이 내보내는 출력을 빠짐없이 그대로 보여준다.
export function RunLogSection(Props: RunLogSectionProps)
{
    const ViewRef = useRef<HTMLDivElement>(null);
    const IsPinnedRef = useRef(true);

    // 사용자가 위로 올려 읽는 중이 아니면 새 줄을 따라 내려간다.
    useEffect(() =>
    {
        const View = ViewRef.current;

        if (View != null && IsPinnedRef.current)
        {
            View.scrollTop = View.scrollHeight;
        }
    }, [Props.State.Log.Lines]);

    const HandleScroll = () =>
    {
        const View = ViewRef.current;

        if (View != null)
        {
            IsPinnedRef.current = View.scrollHeight - View.scrollTop - View.clientHeight < StickToBottomThreshold;
        }
    };

    return (
        <section className="RunLog" data-ue-component="RunLogSection" data-ue-root>
            <h2 className="GroupLabel">{Props.Labels.LogLabel}</h2>
            <div className="RunLog__view" role="log" data-ue-name="Log" ref={ViewRef} onScroll={HandleScroll}>
                {Props.State.Log.Lines.map((Line) => (
                    <div key={Line.Key} className="RunLog__line" data-kind={Line.Kind}>
                        <time className="RunLog__time">{Line.Time}</time>
                        <span className="RunLog__text">{Line.Text}</span>
                    </div>
                ))}
            </div>
        </section>
    );
}
