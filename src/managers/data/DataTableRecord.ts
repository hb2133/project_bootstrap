// 표를 읽다가 찾은 문제. 메시지에 표의 이름이 들어가고, 행과 열이 있으면 그것도 들어간다.
export class DataTableError extends Error
{
}

function IsEmpty(Value: unknown): boolean
{
    return Value == null || (typeof Value === 'string' && Value.trim() === '');
}

// 원본에서 온 그대로의 행 하나. 행 객체가 되기 전의 것이다.
// CSV에서 온 행은 글자만 들고 있다. JSON에서 온 행은 파일에 적힌 타입을 그대로 들고 있다. 읽는 법은 둘이 같다.
// 열마다 가져야 할 타입으로 읽는다. 값이 없거나 틀리면 읽어 들이는 이 자리에서 멈추고,
// 메시지에 표, 행, 열을 적는다.
export class DataTableRecord
{
    private readonly TableName: string;
    // 첫 데이터 행이 1이다.
    private readonly RowNumber: number;
    private readonly Values: Record<string, unknown>;

    public constructor(TableName: string, RowNumber: number, Values: Record<string, unknown>)
    {
        this.TableName = TableName;
        this.RowNumber = RowNumber;
        this.Values = Values;
    }

    public ReadText(Column: string): string
    {
        const Value = this.ReadOptionalText(Column);

        if (Value == null)
        {
            throw this.CreateError(Column, 'is empty');
        }

        return Value;
    }

    // 열이 없거나 비어 있으면 null.
    public ReadOptionalText(Column: string): string | null
    {
        const Value = this.Find(Column);

        if (IsEmpty(Value))
        {
            return null;
        }

        if (typeof Value === 'string')
        {
            return Value;
        }

        if (typeof Value === 'number' || typeof Value === 'boolean')
        {
            return String(Value);
        }

        throw this.CreateError(Column, 'is not text');
    }

    public ReadNumber(Column: string): number
    {
        const Value = this.ReadOptionalNumber(Column);

        if (Value == null)
        {
            throw this.CreateError(Column, 'is empty');
        }

        return Value;
    }

    // 열이 없거나 비어 있으면 null.
    public ReadOptionalNumber(Column: string): number | null
    {
        const Value = this.Find(Column);

        if (IsEmpty(Value))
        {
            return null;
        }

        if (typeof Value === 'number' && Number.isFinite(Value))
        {
            return Value;
        }

        if (typeof Value === 'string' && /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(Value.trim()))
        {
            return Number(Value.trim());
        }

        throw this.CreateError(Column, `is not a number (${JSON.stringify(Value)})`);
    }

    public ReadFlag(Column: string): boolean
    {
        const Value = this.ReadOptionalFlag(Column);

        if (Value == null)
        {
            throw this.CreateError(Column, 'is empty');
        }

        return Value;
    }

    // true / false와 1 / 0을 값으로도 글자로도 받는다. 열이 없거나 비어 있으면 null.
    public ReadOptionalFlag(Column: string): boolean | null
    {
        const Value = this.Find(Column);

        if (IsEmpty(Value))
        {
            return null;
        }

        const Text = String(Value).trim().toLowerCase();

        if (Text === 'true' || Text === '1')
        {
            return true;
        }

        if (Text === 'false' || Text === '0')
        {
            return false;
        }

        throw this.CreateError(Column, `is not true or false (${JSON.stringify(Value)})`);
    }

    private Find(Column: string): unknown
    {
        return Object.prototype.hasOwnProperty.call(this.Values, Column) ? this.Values[Column] : undefined;
    }

    private CreateError(Column: string, Problem: string): DataTableError
    {
        return new DataTableError(`Table '${this.TableName}', row ${this.RowNumber}, column '${Column}' ${Problem}.`);
    }
}
