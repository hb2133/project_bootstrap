import { ToolStatusLayeredPanelActionBundle } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelActionMap';
import { UseToolStatusLayeredPanelController } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelController';
import { ToolStatusLayeredPanelUIStateEditBundle } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelUIState';
import { ToolStatusActionSection } from '@/panels/layered/ToolStatusLayeredPanel/sections/ToolStatusActionSection/ToolStatusActionSection';
import { ToolStatusHeaderSection } from '@/panels/layered/ToolStatusLayeredPanel/sections/ToolStatusHeaderSection/ToolStatusHeaderSection';
import { ToolStatusListSection } from '@/panels/layered/ToolStatusLayeredPanel/sections/ToolStatusListSection/ToolStatusListSection';
import type { ToolStatusLayeredPanelBindings } from '@/panels/layered/ToolStatusLayeredPanel/ToolStatusLayeredPanelInterface';
import './ToolStatusLayeredPanel.css';

type ToolStatusLayeredPanelProps = {
    Bindings: ToolStatusLayeredPanelBindings;
};

const TitleId = 'ToolStatusLayeredPanelTitle';

// 프로젝트를 만드는 데 쓰는 도구가 이 PC에서 어떤지 보여 주는 창. 이 앱이 설치해 둔 도구는 여기서 지울 수 있다.
export function ToolStatusLayeredPanel(Props: ToolStatusLayeredPanelProps)
{
    const Controller = UseToolStatusLayeredPanelController(Props.Bindings);

    return (
        <ToolStatusLayeredPanelUIStateEditBundle.Provider value={Controller.UIStateEdit}>
            <ToolStatusLayeredPanelActionBundle.Provider value={Controller.Actions}>
                <div
                    className="ToolStatusLayeredPanel"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby={TitleId}
                    data-ue-page="ToolStatusLayeredPanel"
                >
                    <ToolStatusHeaderSection TitleId={TitleId} Title={Controller.Labels.Title} />
                    <ToolStatusListSection LoadingLabel={Controller.Labels.Loading} State={Controller.State.ToolStatusListSection} />
                    <ToolStatusActionSection Labels={Controller.Labels} State={Controller.State.ToolStatusActionSection} />
                </div>
            </ToolStatusLayeredPanelActionBundle.Provider>
        </ToolStatusLayeredPanelUIStateEditBundle.Provider>
    );
}
