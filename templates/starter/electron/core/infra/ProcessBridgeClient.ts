import { ProcessBridgeGlobalName } from '@/core/infra/ProcessBridgeContract';
import type { ProcessBridgeApi } from '@/core/infra/ProcessBridgeContract';

// process bridge의 화면 쪽 끝. 화면이 시작되기 전에 preload.ts가 bridge를 window에 올려 둔다.
export function GetProcessBridge(): ProcessBridgeApi
{
    const Bridge = (globalThis as unknown as Record<string, unknown>)[ProcessBridgeGlobalName];

    if (Bridge == null)
    {
        throw new Error('The process bridge is missing. preload.ts did not run for this window.');
    }

    return Bridge as ProcessBridgeApi;
}
