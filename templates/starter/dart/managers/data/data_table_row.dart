// 표의 행 하나. 표마다 상속하고 열을 필드로 선언한다.
// 행 클래스의 생성자는 원본에서 읽은 그대로의 행(DataTableRecord)을 받아,
// ReadText, ReadNumber, ReadFlag로 열을 하나씩 읽는다:
//
//   FruitRow(DataTableRecord Source)
//       : Name = Source.ReadText('Name'),
//         Price = Source.ReadNumber('Price'),
//         super(Source.ReadText('Id'));
abstract class DataTableRow
{
  // 표 안에서 이 행을 가리키는 값. 한 표의 두 행이 같은 값을 갖지 않는다.
  final String Key;

  DataTableRow(this.Key);
}
