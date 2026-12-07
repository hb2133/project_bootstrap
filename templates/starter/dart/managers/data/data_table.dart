import 'package:{project_name}/managers/data/data_table_record.dart';
import 'package:{project_name}/managers/data/data_table_row.dart';

// 행을 원본의 순서대로 들고 있고, 키로 찾아 준다.
// 표마다 상속하지 않는다. 표마다 달라지는 것은 행(DataTableRow)이다.
class DataTable<TRow extends DataTableRow>
{
  final String Name;
  final List<TRow> Rows;
  final Map<String, TRow> _RowsByKey = <String, TRow>{};

  DataTable(this.Name, List<TRow> Rows) : Rows = List<TRow>.unmodifiable(Rows)
  {
    for (final Row in this.Rows)
    {
      if (_RowsByKey.containsKey(Row.Key))
      {
        throw DataTableError("Table '$Name' has the key '${Row.Key}' twice.");
      }

      _RowsByKey[Row.Key] = Row;
    }
  }

  List<String> get Keys
  {
    return Rows.map((Row) => Row.Key).toList();
  }

  bool Has(String Key)
  {
    return _RowsByKey.containsKey(Key);
  }

  // 그런 행이 없으면 null.
  TRow? Find(String Key)
  {
    return _RowsByKey[Key];
  }

  // 그런 행이 없으면 멈춘다. 있다는 것을 아는 키에 쓴다.
  TRow Get(String Key)
  {
    final Row = _RowsByKey[Key];

    if (Row == null)
    {
      throw DataTableError("Table '$Name' has no row with the key '$Key'.");
    }

    return Row;
  }
}
