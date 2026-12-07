// CSV 글을 줄 단위의 칸 목록으로 읽는다.
// 따옴표로 감싼 칸, 따옴표 안의 겹따옴표와 줄바꿈, CRLF, 맨 앞의 BOM을 처리한다.

export class CsvParseError extends Error
{
}

// 모든 줄의 모든 칸을 글자로 돌려준다. 칸이 모두 빈 줄은 건너뛴다.
export function ParseCsv(Text: string): string[][]
{
    const Source = Text.charCodeAt(0) === 0xFEFF ? Text.slice(1) : Text;
    const Rows: string[][] = [];
    let Row: string[] = [];
    let Cell = '';
    let IsInsideQuotes = false;
    let IsQuotedCell = false;
    let Line = 1;

    const EndCell = (): void =>
    {
        Row.push(Cell);
        Cell = '';
        IsQuotedCell = false;
    };
    const EndRow = (): void =>
    {
        EndCell();

        if (Row.some((Value) => Value !== ''))
        {
            Rows.push(Row);
        }

        Row = [];
    };

    for (let Index = 0; Index < Source.length; Index += 1)
    {
        const Char = Source.charAt(Index);

        if (IsInsideQuotes)
        {
            if (Char !== '"')
            {
                Line += Char === '\n' ? 1 : 0;
                Cell += Char;
            }
            else if (Source.charAt(Index + 1) === '"')
            {
                Cell += '"';
                Index += 1;
            }
            else
            {
                IsInsideQuotes = false;
            }
        }
        else if (Char === ',')
        {
            EndCell();
        }
        else if (Char === '\n' || Char === '\r')
        {
            if (Char === '\r' && Source.charAt(Index + 1) === '\n')
            {
                Index += 1;
            }

            EndRow();
            Line += 1;
        }
        else if (IsQuotedCell)
        {
            throw new CsvParseError(`Line ${Line}: text follows a closing quote.`);
        }
        else if (Char !== '"')
        {
            Cell += Char;
        }
        else if (Cell === '')
        {
            IsInsideQuotes = true;
            IsQuotedCell = true;
        }
        else
        {
            throw new CsvParseError(`Line ${Line}: a quote appears in the middle of a cell that is not quoted.`);
        }
    }

    if (IsInsideQuotes)
    {
        throw new CsvParseError(`Line ${Line}: a quoted cell is never closed.`);
    }

    EndRow();

    return Rows;
}

// 첫 줄은 머리줄이다. 그 뒤의 줄은 { 열 이름: 칸의 글자 }가 된다.
// 머리줄보다 칸이 적은 줄은 모자란 칸을 빈 글자로 채운다.
export function ParseCsvRecords(Text: string): Record<string, string>[]
{
    const [Header, ...Lines] = ParseCsv(Text);

    if (Header == null)
    {
        return [];
    }

    const Columns = Header.map((Name) => Name.trim());

    Columns.forEach((Name, Index) =>
    {
        if (Name === '')
        {
            throw new CsvParseError(`Header: column ${Index + 1} has no name.`);
        }

        if (Columns.indexOf(Name) !== Index)
        {
            throw new CsvParseError(`Header: column '${Name}' appears twice.`);
        }
    });

    return Lines.map((Cells, LineIndex) =>
    {
        if (Cells.length > Columns.length)
        {
            throw new CsvParseError(`Row ${LineIndex + 1}: ${Cells.length} cells for ${Columns.length} columns.`);
        }

        const Values: Record<string, string> = {};

        Columns.forEach((Name, Index) =>
        {
            Values[Name] = Cells[Index] ?? '';
        });

        return Values;
    });
}
