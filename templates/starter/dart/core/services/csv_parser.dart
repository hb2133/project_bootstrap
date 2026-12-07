// CSV 글을 줄 단위의 칸 목록으로 읽는다.
// 따옴표로 감싼 칸, 따옴표 안의 겹따옴표와 줄바꿈, CRLF, 맨 앞의 BOM을 처리한다.

class CsvParseError implements Exception
{
  final String Message;

  CsvParseError(this.Message);

  @override
  String toString()
  {
    return 'CsvParseError: $Message';
  }
}

// 모든 줄의 모든 칸을 글자로 돌려준다. 칸이 모두 빈 줄은 건너뛴다.
List<List<String>> ParseCsv(String Text)
{
  final Source = Text.startsWith('\uFEFF') ? Text.substring(1) : Text;
  final Rows = <List<String>>[];
  var Row = <String>[];
  final Cell = StringBuffer();
  var IsInsideQuotes = false;
  var IsQuotedCell = false;
  var Line = 1;

  void EndCell()
  {
    Row.add(Cell.toString());
    Cell.clear();
    IsQuotedCell = false;
  }

  void EndRow()
  {
    EndCell();

    if (Row.any((Value) => Value.isNotEmpty))
    {
      Rows.add(Row);
    }

    Row = <String>[];
  }

  for (var Index = 0; Index < Source.length; Index += 1)
  {
    final Char = Source[Index];
    final Next = Index + 1 < Source.length ? Source[Index + 1] : '';

    if (IsInsideQuotes)
    {
      if (Char != '"')
      {
        Line += Char == '\n' ? 1 : 0;
        Cell.write(Char);
      }
      else if (Next == '"')
      {
        Cell.write('"');
        Index += 1;
      }
      else
      {
        IsInsideQuotes = false;
      }
    }
    else if (Char == ',')
    {
      EndCell();
    }
    else if (Char == '\n' || Char == '\r')
    {
      if (Char == '\r' && Next == '\n')
      {
        Index += 1;
      }

      EndRow();
      Line += 1;
    }
    else if (IsQuotedCell)
    {
      throw CsvParseError('Line $Line: text follows a closing quote.');
    }
    else if (Char != '"')
    {
      Cell.write(Char);
    }
    else if (Cell.isEmpty)
    {
      IsInsideQuotes = true;
      IsQuotedCell = true;
    }
    else
    {
      throw CsvParseError('Line $Line: a quote appears in the middle of a cell that is not quoted.');
    }
  }

  if (IsInsideQuotes)
  {
    throw CsvParseError('Line $Line: a quoted cell is never closed.');
  }

  EndRow();

  return Rows;
}

// 첫 줄은 머리줄이다. 그 뒤의 줄은 { 열 이름: 칸의 글자 }가 된다.
// 머리줄보다 칸이 적은 줄은 모자란 칸을 빈 글자로 채운다.
List<Map<String, String>> ParseCsvRecords(String Text)
{
  final Lines = ParseCsv(Text);
  final Records = <Map<String, String>>[];

  if (Lines.isEmpty)
  {
    return Records;
  }

  final Columns = Lines.first.map((Name) => Name.trim()).toList();

  for (var Index = 0; Index < Columns.length; Index += 1)
  {
    if (Columns[Index].isEmpty)
    {
      throw CsvParseError('Header: column ${Index + 1} has no name.');
    }

    if (Columns.indexOf(Columns[Index]) != Index)
    {
      throw CsvParseError("Header: column '${Columns[Index]}' appears twice.");
    }
  }

  for (var LineIndex = 1; LineIndex < Lines.length; LineIndex += 1)
  {
    final Cells = Lines[LineIndex];

    if (Cells.length > Columns.length)
    {
      throw CsvParseError('Row $LineIndex: ${Cells.length} cells for ${Columns.length} columns.');
    }

    final Values = <String, String>{};

    for (var Index = 0; Index < Columns.length; Index += 1)
    {
      Values[Columns[Index]] = Index < Cells.length ? Cells[Index] : '';
    }

    Records.add(Values);
  }

  return Records;
}
