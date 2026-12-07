import type {
    ConfirmLayeredPanelBindings,
    ConfirmLayeredPanelPayload,
} from '@/panels/layered/ConfirmLayeredPanel/ConfirmLayeredPanelInterface';
import { ConfirmLayeredPanelActionBundle } from '@/panels/layered/ConfirmLayeredPanel/controller/ConfirmLayeredPanelActionMap';
import { UseConfirmLayeredPanelController } from '@/panels/layered/ConfirmLayeredPanel/controller/ConfirmLayeredPanelController';
import { ConfirmActionSection } from '@/panels/layered/ConfirmLayeredPanel/sections/ConfirmActionSection/ConfirmActionSection';
import { ConfirmContentSection } from '@/panels/layered/ConfirmLayeredPanel/sections/ConfirmContentSection/ConfirmContentSection';
import './ConfirmLayeredPanel.css';

type ConfirmLayeredPanelProps = {
    Payload: ConfirmLayeredPanelPayload;
    Bindings: ConfirmLayeredPanelBindings;
};

const TitleId = 'ConfirmLayeredPanelTitle';

// 확인이 필요한 작업 전에 여는 공용 LayeredPanel. 결과만 돌려주고 실행은 BasePanel이 맡는다.
export function ConfirmLayeredPanel(Props: ConfirmLayeredPanelProps)
{
    const Controller = UseConfirmLayeredPanelController(Props.Payload, Props.Bindings);

    return (
        <ConfirmLayeredPanelActionBundle.Provider value={Controller.Actions}>
            <div
                className="ConfirmLayeredPanel"
                role="dialog"
                aria-modal="true"
                aria-labelledby={TitleId}
                data-ue-page="ConfirmLayeredPanel"
            >
                <ConfirmContentSection
                    TitleId={TitleId}
                    Title={Controller.Title}
                    Path={Controller.Path}
                    Rows={Controller.Rows}
                />
                <ConfirmActionSection ConfirmLabel={Controller.ConfirmLabel} CancelLabel={Controller.CancelLabel} />
            </div>
        </ConfirmLayeredPanelActionBundle.Provider>
    );
}
