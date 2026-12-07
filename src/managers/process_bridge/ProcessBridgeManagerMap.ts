// 화면이 process bridge로 부를 수 있는 Manager의 목록. 여기에 없는 Manager는 화면에서 닿지 않는다.
// Manager마다 한 줄씩 더한다. 키는 클래스 이름이다:
//     import { SomethingManager } from '@/managers/process_bridge/something_manager/SomethingManager';
//
import { CatalogManager } from '@/managers/process_bridge/catalog_manager/CatalogManager';
import { DesktopShellManager } from '@/managers/process_bridge/desktop_shell_manager/DesktopShellManager';
import { GenerationRunManager } from '@/managers/process_bridge/generation_run_manager/GenerationRunManager';
import { ToolReadinessManager } from '@/managers/process_bridge/tool_readiness_manager/ToolReadinessManager';

export const ProcessBridgeManagerMap = {
    CatalogManager,
    DesktopShellManager,
    GenerationRunManager,
    ToolReadinessManager,
};
