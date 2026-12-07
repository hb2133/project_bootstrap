// 표를 읽다가 찾은 문제. 메시지에 표의 이름이 들어가고, 행과 열이 있으면 그것도 들어간다.
class DataTableError implements Exception
{
  final String Message;

  DataTableError(this.Message);

  @override
  String toString()
  {
    return 'DataTableError: $Message';
  }
}

final RegExp _NumberPattern = RegExp(r'^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$');

bool _IsEmpty(Object? Value)
{
  return Value == null || (Value is String && Value.trim().isEmpty);
}

// 글자는 따옴표로 감싸 보여 준다. 잘못 들어간 공백이 보이게 하려는 것이다.
String _Describe(Object? Value)
{
  return Value is String ? '"$Value"' : '$Value';
}

// 원본에서 온 그대로의 행 하나. 행 객체가 되기 전의 것이다.
// CSV에서 온 행은 글자만 들고 있다. JSON에서 온 행은 파일에 적힌 타입을 그대로 들고 있다. 읽는 법은 둘이 같다.
// 열마다 가져야 할 타입으로 읽는다. 값이 없거나 틀리면 읽어 들이는 이 자리에서 멈추고,
// 메시지에 표, 행, 열을 적는다.
class DataTableRecord
{
  final String _TableName;
  // 첫 데이터 행이 1이다.
  final int _RowNumber;
  final Map<String, Object?> _Values;

  const DataTableRecord(String TableName, int RowNumber, Map<String, Object?> Values)
      : _TableName = TableName,
        _RowNumber = RowNumber,
        _Values = Values;

  String ReadText(String Column)
  {
    final Value = ReadOptionalText(Column);

    if (Value == null)
    {
      throw _CreateError(Column, 'is empty');
    }

    return Value;
  }

  // 열이 없거나 비어 있으면 null.
  String? ReadOptionalText(String Column)
  {
    final Value = _Values[Column];

    if (_IsEmpty(Value))
    {
      return null;
    }

    if (Value is String)
    {
      return Value;
    }

    if (Value is num || Value is bool)
    {
      return Value.toString();
    }

    throw _CreateError(Column, 'is not text');
  }

  num ReadNumber(String Column)
  {
    final Value = ReadOptionalNumber(Column);

    if (Value == null)
    {
      throw _CreateError(Column, 'is empty');
    }

    return Value;
  }

  // 열이 없거나 비어 있으면 null.
  num? ReadOptionalNumber(String Column)
  {
    final Value = _Values[Column];

    if (_IsEmpty(Value))
    {
      return null;
    }

    if (Value is num && Value.isFinite)
    {
      return Value;
    }

    if (Value is String && _NumberPattern.hasMatch(Value.trim()))
    {
      return num.parse(Value.trim());
    }

    throw _CreateError(Column, 'is not a number (${_Describe(Value)})');
  }

  bool ReadFlag(String Column)
  {
    final Value = ReadOptionalFlag(Column);

    if (Value == null)
    {
      throw _CreateError(Column, 'is empty');
    }

    return Value;
  }

  // true / false와 1 / 0을 값으로도 글자로도 받는다. 열이 없거나 비어 있으면 null.
  bool? ReadOptionalFlag(String Column)
  {
    final Value = _Values[Column];

    if (_IsEmpty(Value))
    {
      return null;
    }

    final Text = Value.toString().trim().toLowerCase();

    if (Text == 'true' || Text == '1')
    {
      return true;
    }

    if (Text == 'false' || Text == '0')
    {
      return false;
    }

    throw _CreateError(Column, 'is not true or false (${_Describe(Value)})');
  }

  DataTableError _CreateError(String Column, String Problem)
  {
    return DataTableError("Table '$_TableName', row $_RowNumber, column '$Column' $Problem.");
  }
}
