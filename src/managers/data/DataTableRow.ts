// 표의 행 하나. 표마다 상속하고 열을 필드로 선언한다.
// 행 클래스의 생성자는 원본에서 읽은 그대로의 행(DataTableRecord)을 받아,
// ReadText, ReadNumber, ReadFlag로 열을 하나씩 읽는다:
//
//     public constructor(Source: DataTableRecord)
//     {
//         super(Source.ReadText('Id'));
//         this.Name = Source.ReadText('Name');
//         this.Price = Source.ReadNumber('Price');
//     }
export abstract class DataTableRow
{
    // 표 안에서 이 행을 가리키는 값. 한 표의 두 행이 같은 값을 갖지 않는다.
    public readonly Key: string;

    protected constructor(Key: string)
    {
        this.Key = Key;
    }
}
