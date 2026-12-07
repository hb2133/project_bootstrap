import type { Manager } from '@/managers/Manager';
import type { ProcessBridgeManager } from '@/managers/process_bridge/ProcessBridgeManager';
import { ProcessBridgeManagerMap } from '@/managers/process_bridge/ProcessBridgeManagerMap';

type ProcessBridgeManagerClass = (new () => ProcessBridgeManager) & Pick<typeof Manager, 'GetInstance'>;

// 목록의 항목은 모두 ProcessBridgeManager 클래스여야 한다. 잘못된 항목은 컴파일할 때 여기서 걸린다.
const Registered: Record<string, ProcessBridgeManagerClass> = ProcessBridgeManagerMap;

// process bridge를 건너온 호출 하나를 실행한다. 등록된 Manager의 열어 둔 메서드가 아니면 거절한다.
export async function CallProcessBridgeManager(ManagerName: unknown, MethodName: unknown, Args: unknown): Promise<unknown>
{
    const ManagerClass = typeof ManagerName === 'string' && Object.prototype.hasOwnProperty.call(Registered, ManagerName)
        ? Registered[ManagerName]
        : undefined;

    if (ManagerClass == null)
    {
        throw new Error(`Process bridge: no Manager is registered as "${String(ManagerName)}".`);
    }

    const Target = ManagerClass.GetInstance();

    if (typeof MethodName !== 'string' || Target.Exposed.includes(MethodName) === false)
    {
        throw new Error(`Process bridge: ${String(ManagerName)} does not expose "${String(MethodName)}".`);
    }

    const Method = (Target as unknown as Record<string, unknown>)[MethodName];

    if (typeof Method !== 'function' || Array.isArray(Args) === false)
    {
        throw new Error(`Process bridge: ${String(ManagerName)}.${MethodName} cannot be called.`);
    }

    return await (Method as (...Received: unknown[]) => unknown).apply(Target, Args as unknown[]);
}
