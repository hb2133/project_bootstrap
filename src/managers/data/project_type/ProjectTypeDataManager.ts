import ProjectTypes from '@/assets/text_data/json_data/project_types.json';
import { ReadEngineDataOverride } from '@/core/infra/EngineOverride';
import { JsonDataManager } from '@/managers/data/JsonDataManager';
import type { ProjectTypeConfig } from '@/managers/data/project_type/ProjectTypeDataTypes';
import { ProjectTypeInfo } from '@/managers/data/project_type/ProjectTypeInfo';
import type { GenerationContext } from '@/managers/generation_manager/GenerationManagerTypes';

// 타입 데이터(project_types.json)를 맡는다. 키가 타입 이름이고, 값에 목록과 중첩된 값이 붙는 묶음 데이터다.
// 원본 말고, 빠진 값을 빈 값으로 채운 정보(ProjectTypeInfo)를 가공해 함께 들고 있다.
export class ProjectTypeDataManager extends JsonDataManager<ProjectTypeConfig>
{
    // 실행 문맥이 가리키는 타입의 정보. 타입이 데이터에 있는지는 실행 문맥을 만들기 전에 확인한다.
    public static InfoOf(Context: GenerationContext): ProjectTypeInfo
    {
        return ProjectTypeDataManager.GetInstance().GetInfo(Context.Request.ProjectType);
    }

    protected readonly DataName = 'project_types';

    private LoadedInfos: Map<string, ProjectTypeInfo> | null = null;

    // 데이터 파일에 적힌 순서다.
    public get Infos(): ProjectTypeInfo[]
    {
        return Array.from(this.InfosByKey.values());
    }

    // 없으면 null.
    public FindInfo(Key: string): ProjectTypeInfo | null
    {
        return this.InfosByKey.get(Key) ?? null;
    }

    // 없으면 멈춘다. 있는지 이미 확인한 타입에 쓴다.
    public GetInfo(Key: string): ProjectTypeInfo
    {
        // 없는 키면 바탕 클래스가 어느 데이터의 어느 키인지 알리며 멈춘다.
        this.Get(Key);

        return this.InfosByKey.get(Key) as ProjectTypeInfo;
    }

    // 엔진 폴더를 바꿔 실행했고 그 폴더에 같은 이름의 데이터 파일이 있으면 그것이 먼저다.
    protected ReadSource(): Record<string, ProjectTypeConfig>
    {
        // JSON의 글자열은 안내의 이름(PostCreateNote)으로 좁혀지지 않는다. 적힌 이름이 표에 있는지는 검사가 본다 (tests/message_tables.test.ts).
        return ReadEngineDataOverride<ProjectTypeConfig>(this.DataName) ?? (ProjectTypes as Record<string, ProjectTypeConfig>);
    }

    private get InfosByKey(): Map<string, ProjectTypeInfo>
    {
        if (this.LoadedInfos == null)
        {
            this.LoadedInfos = new Map(this.Keys.map((Key) => [Key, new ProjectTypeInfo(Key, this.Get(Key))]));
        }

        return this.LoadedInfos;
    }
}
