import type { GenerationMessage, MissingToolItem } from '@/define/MessageTypes';
import type { ToolId } from '@/define/ToolTypes';

// 생성 과정에서 구분해서 안내해야 하는 실패 유형. 외부 명령의 실패는 core/infra의 ProcessErrors에 있다.
// 사람이 고칠 수 있는 까닭은 값(GenerationMessage)으로 담는다. 글로 바꾸는 것은 받는 쪽(화면, 명령)이 한다.
// 내부의 진단(파일이 없음 등)은 오류의 말(영어 기술 문장)로 담고, 받는 쪽이 "상세 원인"으로 보인다.

// 같은 이름의 프로젝트 폴더가 이미 있다. 말은 겹친 경로를 담은 기술 문장이다.
export class ProjectRootExistsError extends Error
{
}

// 입력값이나 설정이 규칙에 맞지 않는다. 까닭은 Reason에 값으로 담는다.
export class GenerationValidationError extends Error
{
    public readonly Reason: GenerationMessage;

    public constructor(Reason: GenerationMessage)
    {
        super(`GenerationValidationError: ${Reason.Key}`);
        this.Reason = Reason;
    }
}

// 프레임워크의 생성 도구가 만든 파일이 생성기가 아는 모양과 달라서 고치지 못했다. 까닭은 Reason에 값으로 담는다.
// 생성은 멈추지 않는다. 그 일을 감싼 ProjectFileManager.EditFrameworkFile이 받아 경고로 남기고 다음 일로 넘어간다.
// 감싸지 않은 곳에서 나오면 다른 GenerationValidationError처럼 실패로 알린다.
export class FrameworkFileChangedError extends GenerationValidationError
{
}

// 만들기 전에 준비되어 있어야 하는 도구가 없다. Items는 없는 도구마다의 이름, 까닭, 설치 안내 주소다.
// ToolIds는 없는 도구의 ID다. 실패를 받은 쪽이 도구를 다시 조사하지 않고도 설치 안내를 할 수 있게 한다.
export class PrerequisiteMissingError extends Error
{
    public readonly Items: MissingToolItem[];
    public readonly ToolIds: ToolId[];

    public constructor(Items: MissingToolItem[], ToolIds: ToolId[] = [])
    {
        super(`PrerequisiteMissingError: ${Items.map((Item) => Item.Tool).join(', ')}`);
        this.Items = Items;
        this.ToolIds = ToolIds;
    }
}

// 엔진이 읽어야 하는 원본 파일이나 고쳐야 할 대상 파일이 없다.
export class MissingFileError extends Error
{
}
