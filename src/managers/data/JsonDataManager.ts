import { Manager } from '@/managers/Manager';
import { ManagerType } from '@/managers/ManagerTypes';

// JSON 데이터를 읽다가 찾은 문제. 메시지에 데이터의 이름이 들어가고, 키가 있으면 그것도 들어간다.
export class JsonDataError extends Error
{
}

// 키마다 값의 묶음이 붙는 JSON 파일 하나를 맡는다. 목록과 겹친 값이 들어 있어도 된다.
// 행과 열로 된 데이터가 아닐 때 쓴다. 행과 열은 DataTableManager가 맡는다.
// 파일은 assets/text_data/json_data에 둔다.
// 파일마다 상속한다. 항목 하나의 타입을 선언하고, ReadSource에서 import한 JSON을 돌려준다.
// 그러면 컴파일러가 파일을 그 타입과 맞춰 본다.
//
//     import Drops from '@/assets/text_data/json_data/drops.json';
//
//     export class DropDataManager extends JsonDataManager<DropInfo>
//     {
//         protected readonly DataName = 'drops';
//
//         protected ReadSource(): Record<string, DropInfo>
//         {
//             return Drops;
//         }
//     }
//
// 항목을 키별로 들고 있고, 쓰는 쪽을 위해 가공해 둔 결과를 함께 들고 있을 수 있다.
// 읽기와 조회만 한다. 자기 밖의 것은 아무것도 바꾸지 않는다.
// Action과 다른 Manager가 GetInstance로 얻어 쓴다. Panel root, Section, Controller는 부르지 않는다.
export abstract class JsonDataManager<TValue> extends Manager
{
    public readonly Type = ManagerType.ReferenceData;

    private LoadedEntries: Map<string, TValue> | null = null;

    // 오류 메시지에 쓴다.
    protected abstract readonly DataName: string;

    // import한 그대로의 JSON. 키가 id인 객체다. 데이터가 처음 필요해질 때 한 번 불린다.
    protected abstract ReadSource(): Record<string, TValue>;

    public get Keys(): string[]
    {
        return Array.from(this.Entries.keys());
    }

    public Has(Key: string): boolean
    {
        return this.Entries.has(Key);
    }

    // 그런 항목이 없으면 null.
    public Find(Key: string): TValue | null
    {
        return this.Entries.get(Key) ?? null;
    }

    // 그런 항목이 없으면 멈춘다. 있다는 것을 아는 키에 쓴다.
    public Get(Key: string): TValue
    {
        const Entry = this.Entries.get(Key);

        if (Entry == null)
        {
            throw new JsonDataError(`Data '${this.DataName}' has no entry with the key '${Key}'.`);
        }

        return Entry;
    }

    private get Entries(): Map<string, TValue>
    {
        if (this.LoadedEntries == null)
        {
            const Source: unknown = this.ReadSource();

            if (typeof Source !== 'object' || Source === null || Array.isArray(Source))
            {
                throw new JsonDataError(`Data '${this.DataName}' is not an object with one entry per key.`);
            }

            this.LoadedEntries = new Map(Object.entries(Source as Record<string, TValue>));
        }

        return this.LoadedEntries;
    }
}
