import { useEffect } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import type { LayeredPanelEntry } from '@/app/frontend/panel_layer/PanelLayerTypes';
import './PanelLayerHost.css';

type PanelLayerHostProps = {
    Stack: LayeredPanelEntry[];
    RenderPanel: (Entry: LayeredPanelEntry) => ReactNode;
};

// 현재 BasePanel이 가진 layered stack을 그린다. stack 원본 상태는 소유하지 않는다.
export function PanelLayerHost(Props: PanelLayerHostProps)
{
    const TopEntry = Props.Stack.length > 0 ? Props.Stack[Props.Stack.length - 1] : null;

    useEffect(() =>
    {
        if (TopEntry == null)
        {
            return undefined;
        }

        const HandleKeyDown = (Event: KeyboardEvent) =>
        {
            // Dismissible을 적지 않은 항목은 닫을 수 있는 것으로 본다.
            if (Event.key === 'Escape' && TopEntry.Dismissible !== false)
            {
                TopEntry.OnRequestClose?.('escape');
            }
        };

        window.addEventListener('keydown', HandleKeyDown);

        return () =>
        {
            window.removeEventListener('keydown', HandleKeyDown);
        };
    }, [TopEntry]);

    if (TopEntry == null)
    {
        return null;
    }

    const HandleBackdrop = (Event: MouseEvent<HTMLDivElement>) =>
    {
        if (Event.target === Event.currentTarget && TopEntry.Dismissible !== false)
        {
            TopEntry.OnRequestClose?.('backdrop');
        }
    };

    return (
        <>
            {Props.Stack.map((Entry) => (
                <div
                    key={Entry.PanelId}
                    className="PanelLayerHost"
                    data-phase={Entry.Phase}
                    onMouseDown={Entry === TopEntry ? HandleBackdrop : undefined}
                >
                    {Props.RenderPanel(Entry)}
                </div>
            ))}
        </>
    );
}
