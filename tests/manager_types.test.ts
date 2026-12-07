// Manager는 모두 뿌리 클래스를 상속하고, 어느 유형으로 봤는지를 적는다. 여기에 적힌 표가 구조 문서의 표와 같아야 한다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { AddonManager } from '@/managers/addon_manager/AddonManager';
import { BootstrapTaskManager } from '@/managers/bootstrap_task_manager/BootstrapTaskManager';
import { ProjectCommandManager } from '@/managers/command/project_command_manager/ProjectCommandManager';
import { ScreenCommandManager } from '@/managers/command/screen_command_manager/ScreenCommandManager';
import { ToolCommandManager } from '@/managers/command/tool_command_manager/ToolCommandManager';
import { AddonDataManager } from '@/managers/data/addon/AddonDataManager';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import { ExternalProcessManager } from '@/managers/external_process_manager/ExternalProcessManager';
import { GenerationManager } from '@/managers/generation_manager/GenerationManager';
import { GitManager } from '@/managers/git_manager/GitManager';
import { Manager } from '@/managers/Manager';
import { ManagerType } from '@/managers/ManagerTypes';
import { NodeRequirementManager } from '@/managers/node_requirement_manager/NodeRequirementManager';
import { CatalogManager } from '@/managers/process_bridge/catalog_manager/CatalogManager';
import { DesktopShellManager } from '@/managers/process_bridge/desktop_shell_manager/DesktopShellManager';
import { GenerationRunManager } from '@/managers/process_bridge/generation_run_manager/GenerationRunManager';
import { ToolReadinessManager } from '@/managers/process_bridge/tool_readiness_manager/ToolReadinessManager';
import { ProjectBuilderManager } from '@/managers/project_builder_manager/ProjectBuilderManager';
import { ProjectFileManager } from '@/managers/project_file_manager/ProjectFileManager';
import { ProjectNameRuleManager } from '@/managers/project_name_rule_manager/ProjectNameRuleManager';
import { ScaffoldManager } from '@/managers/scaffold_manager/ScaffoldManager';
import { TemplateManager } from '@/managers/template_manager/TemplateManager';
import { ToolInstallManager } from '@/managers/tool_install_manager/ToolInstallManager';
import { EngineRoot, ListFiles } from './EngineTestSupport';

const Expected: Array<[Manager, ManagerType]> = [
    [GenerationManager.GetInstance(), ManagerType.Conductor],
    [BootstrapTaskManager.GetInstance(), ManagerType.Conductor],
    [ProjectCommandManager.GetInstance(), ManagerType.Command],
    [ToolCommandManager.GetInstance(), ManagerType.Command],
    [ScreenCommandManager.GetInstance(), ManagerType.Command],
    [ToolReadinessManager.GetInstance(), ManagerType.Conductor],
    [GenerationRunManager.GetInstance(), ManagerType.Keeper],
    [DesktopShellManager.GetInstance(), ManagerType.Integration],
    [CatalogManager.GetInstance(), ManagerType.Rule],
    [ToolInstallManager.GetInstance(), ManagerType.Integration],
    [ProjectBuilderManager.GetInstance(), ManagerType.Integration],
    [ScaffoldManager.GetInstance(), ManagerType.Integration],
    [AddonManager.GetInstance(), ManagerType.Integration],
    [TemplateManager.GetInstance(), ManagerType.Integration],
    [GitManager.GetInstance(), ManagerType.Integration],
    [ProjectTypeDataManager.GetInstance(), ManagerType.ReferenceData],
    [AddonDataManager.GetInstance(), ManagerType.ReferenceData],
    [NodeRequirementManager.GetInstance(), ManagerType.Rule],
    [ProjectNameRuleManager.GetInstance(), ManagerType.Rule],
    [ProjectFileManager.GetInstance(), ManagerType.Integration],
    [ExternalProcessManager.GetInstance(), ManagerType.Integration],
];

test('Manager마다 뿌리 클래스를 상속하고 유형을 적는다', () =>
{
    for (const [Instance, Type] of Expected)
    {
        assert.ok(Instance instanceof Manager, Instance.constructor.name);
        assert.equal(Instance.Type, Type, Instance.constructor.name);
    }
});

test('managers 아래에서 Manager로 끝나는 클래스는 빠짐없이 위의 표에 있다', () =>
{
    const ManagersRoot = path.join(EngineRoot, 'src', 'managers');
    // 뿌리 클래스와 데이터 Manager의 상위 클래스는 직접 만들지 않는다.
    const AbstractNames = ['Manager', 'DataTableManager', 'JsonDataManager', 'ProcessBridgeManager', 'CommandManager', 'TaskCommandManager'];
    const Declared = ListFiles(ManagersRoot)
        .filter((File) => File.endsWith('.ts'))
        .flatMap((File) => Array.from(fs.readFileSync(path.join(ManagersRoot, File), 'utf8').matchAll(/^export (?:abstract )?class (\w*Manager)\b/gm)))
        .map((Match) => Match[1])
        .filter((Name) => AbstractNames.includes(Name) === false);

    assert.deepEqual([...Declared].sort(), Expected.map(([instance]) => instance.constructor.name).sort());
});

test('데이터 Manager는 managers/data 아래에만 있다', () =>
{
    const ManagersRoot = path.join(EngineRoot, 'src', 'managers');

    for (const File of ListFiles(ManagersRoot).filter((File) => File.endsWith('.ts')))
    {
        const ExtendsDataTableManager = /class \w+ extends (?:DataTableManager|JsonDataManager)</.test(fs.readFileSync(path.join(ManagersRoot, File), 'utf8'));

        assert.equal(ExtendsDataTableManager, File.startsWith('data/') && File.endsWith('DataManager.ts'), File);
    }
});
