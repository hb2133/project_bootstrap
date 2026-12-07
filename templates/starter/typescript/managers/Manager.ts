import type { ManagerType } from '@/managers/ManagerTypes';

// 모든 Manager의 뿌리. Manager마다 자기 유형을 적게 하고, Manager 클래스마다 인스턴스 하나를 둔다.
// Manager는 GetInstance로 얻는다. new로 만들지 않고, 생성자에 인자를 두지 않는다.
export abstract class Manager
{
    // Manager 클래스마다 인스턴스 하나.
    private static readonly Instances = new Map<unknown, unknown>();

    public static GetInstance<TManager>(this: new () => TManager): TManager
    {
        if (Manager.Instances.has(this) === false)
        {
            Manager.Instances.set(this, new this());
        }

        return Manager.Instances.get(this) as TManager;
    }

    public abstract readonly Type: ManagerType;
}
