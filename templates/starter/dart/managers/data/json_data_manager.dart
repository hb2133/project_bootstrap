import 'dart:convert';

import 'package:{project_name}/managers/manager.dart';
import 'package:{project_name}/managers/manager_types.dart';

// JSON 데이터를 읽다가 찾은 문제. 메시지에 데이터의 이름이 들어가고, 키가 있으면 그것도 들어간다.
class JsonDataError implements Exception
{
  final String Message;

  JsonDataError(this.Message);

  @override
  String toString()
  {
    return 'JsonDataError: $Message';
  }
}

// 키마다 값의 묶음이 붙는 JSON 파일 하나를 맡는다. 목록과 겹친 값이 들어 있어도 된다.
// 행과 열로 된 데이터가 아닐 때 쓴다. 행과 열은 DataTableManager가 맡는다.
// 파일은 assets/text_data/json_data에 둔다.
// 파일마다 상속한다. ReadSource에서 JSON 글을 돌려주고, Convert에서 항목 하나를 그 타입으로 바꾼다.
// 항목을 키별로 들고 있고, 쓰는 쪽을 위해 가공해 둔 결과를 함께 들고 있을 수 있다.
// 읽기와 조회만 한다. 자기 밖의 것은 아무것도 바꾸지 않는다.
// Manager 클래스마다 인스턴스 하나를 그 클래스의 static 필드로 둔다.
// Action과 다른 Manager가 그 인스턴스를 쓴다. Panel root, Section, Controller는 부르지 않는다.
abstract class JsonDataManager<TValue> extends Manager
{
  Map<String, TValue>? _LoadedEntries;
  // 진행 중이거나 끝난 읽기. 겹친 호출이 읽기 하나를 함께 쓰도록 들고 있다.
  Future<void>? _Loading;

  @override
  ManagerType get Type
  {
    return ManagerType.ReferenceData;
  }

  // 오류 메시지에 쓴다.
  String get DataName;

  // JSON 글을 읽는다. Load가 부른다. 실패하면 다음 Load가 다시 부른다.
  Future<String> ReadSource();

  // 파일의 항목 하나를 그 타입으로 바꾼다.
  TValue Convert(String Key, Map<String, Object?> Entry);

  // 데이터를 읽는다. asset을 읽는 데는 시간이 걸리므로 데이터를 처음 쓰기 전에 부른다. 다시 불러도 더 읽지 않는다.
  Future<void> Load()
  {
    return _Loading ??= _Read();
  }

  Future<void> _Read() async
  {
    try
    {
      _LoadedEntries = await _ReadEntries();
    }
    catch (_)
    {
      // 다음 호출이 다시 해 보게 한다.
      _Loading = null;
      rethrow;
    }
  }

  Future<Map<String, TValue>> _ReadEntries() async
  {
    final Object? Source = jsonDecode(await ReadSource());

    if (Source is! Map)
    {
      throw JsonDataError("Data '$DataName' is not an object with one entry per key.");
    }

    final Entries = <String, TValue>{};

    for (final Item in Source.entries)
    {
      final Key = Item.key.toString();
      final Entry = Item.value;

      if (Entry is! Map)
      {
        throw JsonDataError("Data '$DataName', key '$Key' is not an object.");
      }

      Entries[Key] = Convert(Key, Entry.map((Name, Value) => MapEntry(Name.toString(), Value as Object?)));
    }

    return Entries;
  }

  List<String> get Keys
  {
    return _Entries.keys.toList();
  }

  bool Has(String Key)
  {
    return _Entries.containsKey(Key);
  }

  // 그런 항목이 없으면 null.
  TValue? Find(String Key)
  {
    return _Entries[Key];
  }

  // 그런 항목이 없으면 멈춘다. 있다는 것을 아는 키에 쓴다.
  TValue Get(String Key)
  {
    final Entry = _Entries[Key];

    if (Entry == null)
    {
      throw JsonDataError("Data '$DataName' has no entry with the key '$Key'.");
    }

    return Entry;
  }

  Map<String, TValue> get _Entries
  {
    final Loaded = _LoadedEntries;

    if (Loaded == null)
    {
      throw JsonDataError("Data '$DataName' is used before Load.");
    }

    return Loaded;
  }
}
