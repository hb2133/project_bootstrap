import type { PostCreateNote } from '@/define/MessageTypes';
import type { ProjectTypeConfig } from '@/managers/data/project_type/ProjectTypeDataTypes';
import type { ScaffoldFileSpec } from '@/managers/scaffold_manager/ScaffoldManagerTypes';

// 타입 하나의 정보. 키는 타입 이름(nodejs-front 등)이다.
// 데이터 파일에서 빠진 값은 여기서 빈 값으로 채운다. 쓰는 쪽이 빠졌는지를 다시 묻지 않게 하려는 것이다.
// 값의 뜻은 ProjectTypeDataTypes.ts의 ProjectTypeConfig에 적혀 있다.
export class ProjectTypeInfo
{
    public readonly Key: string;
    public readonly ScaffoldDirs: string[];
    public readonly ScaffoldFiles: ScaffoldFileSpec[];
    public readonly NodeRequirementPackages: string[];
    // 조사해 둔 가장 낮은 Node.js 버전. 데이터에 없으면 null.
    public readonly NodeMinimum: string | null;
    public readonly PostCreateNotes: PostCreateNote[];

    public constructor(Key: string, Source: ProjectTypeConfig)
    {
        this.Key = Key;
        this.ScaffoldDirs = Source.scaffold_dirs ?? [];
        this.ScaffoldFiles = Source.scaffold_files ?? [];
        this.NodeRequirementPackages = Source.node_requirement_packages ?? [];
        this.NodeMinimum = Source.node_minimum ?? null;
        this.PostCreateNotes = Source.post_create_notes ?? [];
    }
}
