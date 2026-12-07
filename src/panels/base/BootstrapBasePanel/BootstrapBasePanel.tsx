import type { KeyboardEvent, MouseEvent } from 'react';
import { PanelLayerHost } from '@/app/frontend/panel_layer/PanelLayerHost';
import type { LayeredPanelEntry } from '@/app/frontend/panel_layer/PanelLayerTypes';
import { BootstrapBasePanelActionBundle } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelActionMap';
import { UseBootstrapBasePanelController } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelController';
import { BootstrapBasePanelUIStateEditBundle } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';
import { ActionDockSection } from '@/panels/base/BootstrapBasePanel/sections/ActionDockSection/ActionDockSection';
import { OptionsSection } from '@/panels/base/BootstrapBasePanel/sections/OptionsSection/OptionsSection';
import { ProjectFieldsSection } from '@/panels/base/BootstrapBasePanel/sections/ProjectFieldsSection/ProjectFieldsSection';
import { RunLogSection } from '@/panels/base/BootstrapBasePanel/sections/RunLogSection/RunLogSection';
import { RunProgressSection } from '@/panels/base/BootstrapBasePanel/sections/RunProgressSection/RunProgressSection';
import { ToolNoticeSection } from '@/panels/base/BootstrapBasePanel/sections/ToolNoticeSection/ToolNoticeSection';
import { TypePickerSection } from '@/panels/base/BootstrapBasePanel/sections/TypePickerSection/TypePickerSection';
import type { BootstrapBasePanelController } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelController';
import { ConfirmLayeredPanel } from '@/panels/layered/ConfirmLayeredPanel/ConfirmLayeredPanel';
import { ConfirmLayeredPanelId } from '@/panels/layered/ConfirmLayeredPanel/ConfirmLayeredPanelInterface';
import type { ConfirmLayeredPanelPayload } from '@/panels/layered/ConfirmLayeredPanel/ConfirmLayeredPanelInterface';
import { ToolStatusLayeredPanel } from '@/panels/layered/ToolStatusLayeredPanel/ToolStatusLayeredPanel';
import { ToolStatusLayeredPanelId } from '@/panels/layered/ToolStatusLayeredPanel/ToolStatusLayeredPanelInterface';
import './BootstrapBasePanel.css';

// layered stack의 항목 하나를 그린다. 이 화면이 연 창에 넘겨줄 공개 함수는 Controller가 만든 것을 쓴다.
function RenderLayeredPanel(Entry: LayeredPanelEntry, Controller: BootstrapBasePanelController)
{
    if (Entry.PanelId === ConfirmLayeredPanelId)
    {
        return (
            <ConfirmLayeredPanel
                Payload={Entry.Payload as ConfirmLayeredPanelPayload}
                Bindings={{
                    OnComplete: () => Entry.OnComplete?.(undefined),
                    OnRequestClose: (Reason) => Entry.OnRequestClose?.(Reason),
                }}
            />
        );
    }

    if (Entry.PanelId === ToolStatusLayeredPanelId)
    {
        return (
            <ToolStatusLayeredPanel
                Bindings={{
                    OnRequestClose: (Reason) => Entry.OnRequestClose?.(Reason),
                    OnRequestResetConfirm: Controller.ToolStatusBindings.OnRequestResetConfirm,
                    OnToolsChanged: Controller.ToolStatusBindings.OnToolsChanged,
                }}
            />
        );
    }

    return null;
}

// 새 프로젝트를 설정하고, 만들고, 결과를 확인하는 화면.
export function BootstrapBasePanel()
{
    const Controller = UseBootstrapBasePanelController();
    const State = Controller.State;

    // Ctrl+Enter는 설정 화면의 만들기 버튼과 같다 (ActionDockSection의 HandleCreate). 설정 화면이 아니면 PrepareCreate가 할 일이 없다고 답한다.
    const HandleCreateShortcut = async () =>
    {
        const Ready = await Controller.Actions.PrepareCreate({ IsShortcut: true });

        // 확인하면서 확인 결과를 기록했다.
        await Controller.Actions.CheckSetup();

        if (Ready.Ok === false || Ready.Value === false)
        {
            return;
        }

        await Controller.Actions.StartGeneration({ IsDryRun: false });
        await Controller.Actions.ShowRunState();
        await Controller.Actions.CheckSetup();
    };

    const HandleKeyDown = (Event: KeyboardEvent<HTMLDivElement>) =>
    {
        if (Event.key === 'Escape')
        {
            Controller.UIStateEdit.ActionDockSection.SetCommandOpen(false);
        }

        if (Event.ctrlKey && Event.key === 'Enter')
        {
            Event.preventDefault();
            void HandleCreateShortcut();
        }
    };

    // 실행 명령 창 바깥을 누르면 닫는다.
    const HandleMouseDown = (Event: MouseEvent<HTMLDivElement>) =>
    {
        const Target = Event.target as HTMLElement;

        if (Target.closest('[data-command-popover], [data-command-toggle]') == null)
        {
            Controller.UIStateEdit.ActionDockSection.SetCommandOpen(false);
        }
    };

    return (
        <BootstrapBasePanelUIStateEditBundle.Provider value={Controller.UIStateEdit}>
            <BootstrapBasePanelActionBundle.Provider value={Controller.Actions}>
                <div
                    className="BootstrapBasePanel"
                    data-ue-page="BootstrapBasePanel"
                    onKeyDown={HandleKeyDown}
                    onMouseDown={HandleMouseDown}
                >
                    <main className="BootstrapBasePanel__stage">
                        {State.ViewMode === 'Setup' && (
                            <div className="BootstrapBasePanel__setup">
                                <TypePickerSection Labels={Controller.Labels.TypePicker} State={State.TypePickerSection} />
                                <ProjectFieldsSection Labels={Controller.Labels.ProjectFields} State={State.ProjectFieldsSection} />
                                <OptionsSection Labels={Controller.Labels.Options} State={State.OptionsSection} />
                            </div>
                        )}
                        {State.ViewMode === 'Run' && (
                            <div className="BootstrapBasePanel__run">
                                <RunProgressSection State={State.RunProgressSection} />
                                <RunLogSection Labels={Controller.Labels.RunLog} State={State.RunLogSection} />
                            </div>
                        )}
                    </main>
                    <ToolNoticeSection Labels={Controller.Labels.ToolNotice} State={State.ToolNoticeSection} />
                    <ActionDockSection Labels={Controller.Labels.ActionDock} State={State.ActionDockSection} />
                    <PanelLayerHost Stack={State.LayeredStack} RenderPanel={(Entry) => RenderLayeredPanel(Entry, Controller)} />
                </div>
            </BootstrapBasePanelActionBundle.Provider>
        </BootstrapBasePanelUIStateEditBundle.Provider>
    );
}
