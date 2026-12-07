import { ProjectCommandManager } from '@/managers/command/project_command_manager/ProjectCommandManager';
import { ScreenCommandManager } from '@/managers/command/screen_command_manager/ScreenCommandManager';
import { ToolCommandManager } from '@/managers/command/tool_command_manager/ToolCommandManager';

// 밖에서 명령으로 부를 수 있는 Manager의 목록. 여기에 없는 Manager의 명령은 밖에서 닿지 않는다.
// 키는 클래스 이름이고, 명령의 이름은 키에서 "CommandManager"를 뗀 것으로 시작한다 (Project.Create, Tool.Check, Screen.Read).
export const CommandManagerMap = {
    ProjectCommandManager,
    ScreenCommandManager,
    ToolCommandManager,
};
