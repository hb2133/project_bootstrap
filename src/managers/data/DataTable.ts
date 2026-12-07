import { DataTableError } from '@/managers/data/DataTableRecord';
import type { DataTableRow } from '@/managers/data/DataTableRow';

// 행을 원본의 순서대로 들고 있고, 키로 찾아 준다.
// 표마다 상속하지 않는다. 표마다 달라지는 것은 행(DataTableRow)이다.
export class DataTable<TRow extends DataTableRow>
{
    public readonly Name: string;
    public readonly Rows: readonly TRow[];
    private readonly RowsByKey = new Map<string, TRow>();

    public constructor(Name: string, Rows: readonly TRow[])
    {
        this.Name = Name;
        this.Rows = [...Rows];

        this.Rows.forEach((Row) =>
        {
            if (this.RowsByKey.has(Row.Key))
            {
                throw new DataTableError(`Table '${Name}' has the key '${Row.Key}' twice.`);
            }

            this.RowsByKey.set(Row.Key, Row);
        });
    }

    public get Keys(): string[]
    {
        return this.Rows.map((Row) => Row.Key);
    }

    public Has(Key: string): boolean
    {
        return this.RowsByKey.has(Key);
    }

    // 그런 행이 없으면 null.
    public Find(Key: string): TRow | null
    {
        return this.RowsByKey.get(Key) ?? null;
    }

    // 그런 행이 없으면 멈춘다. 있다는 것을 아는 키에 쓴다.
    public Get(Key: string): TRow
    {
        const Row = this.RowsByKey.get(Key);

        if (Row == null)
        {
            throw new DataTableError(`Table '${this.Name}' has no row with the key '${Key}'.`);
        }

        return Row;
    }
}
