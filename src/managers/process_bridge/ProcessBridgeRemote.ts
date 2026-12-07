import { GetProcessBridge } from '@/core/infra/ProcessBridgeClient';
import type { ProcessBridgeManagerMap } from '@/managers/process_bridge/ProcessBridgeManagerMap';

type RegisteredManagers = typeof ProcessBridgeManagerMap;
type RegisteredName = keyof RegisteredManagers & string;
type InstanceOf<TName extends RegisteredName> = RegisteredManagers[TName] extends new () => infer TManager ? TManager : never;
type ExposedOf<TManager> = TManager extends { Exposed: readonly (infer TMethod)[] } ? TMethod : never;

// 화면이 보는 Manager의 모양. 열어 둔 메서드만 있고, 인자는 같고, 결과는 모두 Promise로 온다.
export type RemoteManager<TManager> = {
    [TMethod in ExposedOf<TManager> & keyof TManager]: TManager[TMethod] extends (...Args: infer TArgs) => infer TResult
        ? (...Args: TArgs) => Promise<Awaited<TResult>>
        : never;
};

// 화면 뒤에서 도는 Manager의 대리 객체를 화면에 준다.
// 대리 객체의 메서드를 부르면 호출이 process bridge를 건너가고, 결과가 Promise로 돌아온다.
// 이 파일은 화면 쪽의 것이다. 목록에서 타입만 가져오므로 화면 뒤의 코드가 딸려 오지 않는다.
export function RemoteManagerOf<TName extends RegisteredName>(ManagerName: TName): RemoteManager<InstanceOf<TName>>
{
    const Methods: Record<string, unknown> = {};

    return new Proxy(Methods, {
        get: (Target, MethodName) =>
        {
            // 대리 객체는 Promise가 아니다. 이 줄이 없으면 await할 때 "then"이라는 이름의 호출이 나간다.
            if (typeof MethodName !== 'string' || MethodName === 'then')
            {
                return undefined;
            }

            Target[MethodName] ??= (...Args: unknown[]) => GetProcessBridge().Invoke(ManagerName, MethodName, Args);

            return Target[MethodName];
        },
    }) as RemoteManager<InstanceOf<TName>>;
}

// 화면 뒤의 Manager가 보내는 이벤트를 듣는다. 듣기를 멈추는 함수를 돌려준다.
// 화면은 이 파일로 듣는다. 그래서 core/infra를 직접 가져올 일이 없다.
export function SubscribeRemoteEvent<TPayload>(EventName: string, Listener: (Payload: TPayload) => void): () => void
{
    return GetProcessBridge().Subscribe(EventName, (Payload) => Listener(Payload as TPayload));
}
