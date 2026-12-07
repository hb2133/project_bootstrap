import { useEffect } from 'react';
import { GenerationRunEventName, ToolInstallEventName } from '@/define/ProcessBridgeEventTypes';
import type { RunEvent } from '@/managers/process_bridge/generation_run_manager/GenerationRunManagerTypes';
import { SubscribeRemoteEvent } from '@/managers/process_bridge/ProcessBridgeRemote';
import type { ToolEvent } from '@/managers/process_bridge/tool_readiness_manager/ToolReadinessManagerTypes';
import type { BootstrapBasePanelActions } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelActionMap';

// 구독 Controller. 이 Panel이 듣는 Manager의 이벤트를 모두 여기서 구독하고, Panel이 사라질 때 듣기를 멈춘다.
// 상태는 갖지 않고 계산하지 않는다. 받은 이벤트는 메인 Controller가 건넨 Action에 넘기고, 이어서 화면의 표시 칸을 정하는 Action을 부른다.
// 어떤 명령이나 화면이 그 이벤트를 일으켰는지는 보지 않는다.
export function UseBootstrapBasePanelSubscriptionController(Actions: BootstrapBasePanelActions): void
{
    useEffect(() =>
    {
        try
        {
            const Stops = [
                // 생성의 진행 상황: 출력 한 줄, 단계의 시작과 끝, 종료.
                SubscribeRemoteEvent<RunEvent>(GenerationRunEventName, (Event) =>
                {
                    void Actions.RecordRunEvent({ Event }).then(() => Actions.ShowRunState());
                }),
                // 도구 설치의 진행 상황: 도구의 차례, 진행률, 한 일 하나.
                SubscribeRemoteEvent<ToolEvent>(ToolInstallEventName, (Event) =>
                {
                    void Actions.RecordToolEvent({ Event }).then(() => Actions.CheckSetup());
                }),
            ];

            return () => Stops.forEach((Stop) => Stop());
        }
        catch
        {
            // process bridge가 없는 환경(화면만 띄운 경우)에서는 듣지 않는다.
            return undefined;
        }
    }, [Actions]);
}
