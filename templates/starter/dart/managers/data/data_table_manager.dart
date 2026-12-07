import 'package:{project_name}/managers/data/data_table.dart';
import 'package:{project_name}/managers/data/data_table_record.dart';
import 'package:{project_name}/managers/data/data_table_row.dart';
import 'package:{project_name}/managers/manager.dart';
import 'package:{project_name}/managers/manager_types.dart';

// 표 하나를 맡는다. 표는 행과 열로 된 데이터다. 키 하나에 값의 묶음이 붙는 데이터는 JsonDataManager가 맡는다.
// 파일은 assets/text_data/table에 둔다.
// 표마다 상속한다. 파일을 읽고, 어느 행 클래스가 읽는지 적는다.
// 읽은 표를 그대로 들고 있고, 쓰는 쪽을 위해 가공해 둔 결과를 함께 들고 있을 수 있다.
// 읽기와 조회만 한다. 자기 밖의 것은 아무것도 바꾸지 않는다.
// Manager 클래스마다 인스턴스 하나를 그 클래스의 static 필드로 둔다.
// Action과 다른 Manager가 그 인스턴스를 쓴다. Panel root, Section, Controller는 부르지 않는다.
abstract class DataTableManager<TRow extends DataTableRow> extends Manager
{
  DataTable<TRow>? _LoadedTable;
  // 진행 중이거나 끝난 읽기. 겹친 호출이 읽기 하나를 함께 쓰도록 들고 있다.
  Future<void>? _Loading;

  @override
  ManagerType get Type
  {
    return ManagerType.ReferenceData;
  }

  // 오류 메시지에 쓴다.
  String get TableName;

  // 원본을 읽어 행으로 바꾼다. Load가 부른다. 실패하면 다음 Load가 다시 부른다.
  Future<List<TRow>> ReadRows();

  // 표를 읽는다. asset을 읽는 데는 시간이 걸리므로 표를 처음 쓰기 전에 부른다. 다시 불러도 더 읽지 않는다.
  Future<void> Load()
  {
    return _Loading ??= _Read();
  }

  Future<void> _Read() async
  {
    try
    {
      // Future.sync는 ReadRows가 Future를 돌려주기 전에 던지는 경우도 받아 준다.
      _LoadedTable = DataTable<TRow>(TableName, await Future<List<TRow>>.sync(ReadRows));
    }
    catch (_)
    {
      // 다음 호출이 다시 해 보게 한다.
      _Loading = null;
      rethrow;
    }
  }

  DataTable<TRow> get Table
  {
    final Loaded = _LoadedTable;

    if (Loaded == null)
    {
      throw DataTableError("Table '$TableName' is used before Load.");
    }

    return Loaded;
  }

  // 원본의 행을 행 클래스가 읽을 수 있게 감싼다.
  // 행마다 map 하나가 든 목록을 넘긴다. 키는 열 이름이다.
  List<DataTableRecord> RecordsFrom(Object? Value)
  {
    if (Value is! List)
    {
      throw DataTableError("Table '$TableName' is not a list of rows.");
    }

    final Records = <DataTableRecord>[];

    for (var Index = 0; Index < Value.length; Index += 1)
    {
      final Object? Item = Value[Index];

      if (Item is! Map)
      {
        throw DataTableError("Table '$TableName', row ${Index + 1} is not an object.");
      }

      Records.add(DataTableRecord(TableName, Index + 1, Item.map((Name, Cell) => MapEntry(Name.toString(), Cell as Object?))));
    }

    return Records;
  }
}
