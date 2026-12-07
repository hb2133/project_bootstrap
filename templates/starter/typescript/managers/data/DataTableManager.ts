import { DataTable } from '@/managers/data/DataTable';
import { DataTableError, DataTableRecord } from '@/managers/data/DataTableRecord';
import type { DataTableRow } from '@/managers/data/DataTableRow';
import { Manager } from '@/managers/Manager';
import { ManagerType } from '@/managers/ManagerTypes';

// 표 하나를 맡는다. 표는 행과 열로 된 데이터다. 키 하나에 값의 묶음이 붙는 데이터는 JsonDataManager가 맡는다.
// 파일은 assets/text_data/table에 둔다.
// 표마다 상속한다. 파일을 import하고, 어느 행 클래스가 읽는지 적는다.
// 읽은 표를 그대로 들고 있고, 쓰는 쪽을 위해 가공해 둔 결과를 함께 들고 있을 수 있다.
// 읽기와 조회만 한다. 자기 밖의 것은 아무것도 바꾸지 않는다.
// Action과 다른 Manager가 GetInstance로 얻어 쓴다. Panel root, Section, Controller는 부르지 않는다.
export abstract class DataTableManager<TRow extends DataTableRow> extends Manager
{
    public readonly Type = ManagerType.ReferenceData;

    private LoadedTable: DataTable<TRow> | null = null;

    // 오류 메시지에 쓴다.
    protected abstract readonly TableName: string;

    // 원본을 행으로 바꾼다. 표가 처음 필요해질 때 한 번 불린다.
    protected abstract ReadRows(): TRow[];

    public get Table(): DataTable<TRow>
    {
        if (this.LoadedTable == null)
        {
            this.LoadedTable = new DataTable(this.TableName, this.ReadRows());
        }

        return this.LoadedTable;
    }

    // 원본의 행을 행 클래스가 읽을 수 있게 감싼다.
    // 행마다 객체 하나가 든 목록을 넘긴다. 키는 열 이름이다.
    protected RecordsFrom(Value: unknown): DataTableRecord[]
    {
        if (Array.isArray(Value) === false)
        {
            throw new DataTableError(`Table '${this.TableName}' is not a list of rows.`);
        }

        return (Value as unknown[]).map((Item, Index) =>
        {
            if (typeof Item !== 'object' || Item === null || Array.isArray(Item))
            {
                throw new DataTableError(`Table '${this.TableName}', row ${Index + 1} is not an object.`);
            }

            return new DataTableRecord(this.TableName, Index + 1, Item as Record<string, unknown>);
        });
    }
}
