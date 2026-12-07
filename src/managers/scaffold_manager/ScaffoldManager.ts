import { EnsureDirectory, JoinPath, JoinRelative, PathExists, ReadTextNormalized, WriteText } from '@/core/infra/FileSystemAdapter';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import { GenerationValidationError, MissingFileError } from '@/managers/generation_manager/GenerationErrors';
import type { GenerationContext } from '@/managers/generation_manager/GenerationManagerTypes';
import { Manager } from '@/managers/Manager';
import { ManagerType } from '@/managers/ManagerTypes';
import { ProjectFileManager } from '@/managers/project_file_manager/ProjectFileManager';
import type { ScaffoldFileSpec } from '@/managers/scaffold_manager/ScaffoldManagerTypes';

// 시작 파일 안에서 프로젝트 이름으로 바뀌는 자리.
export const ProjectNamePlaceholder = '{project_name}';

// 모든 프로젝트에 만드는 표준 폴더와, 타입별 panel-section 뼈대를 만든다.
export class ScaffoldManager extends Manager
{
    public readonly Type = ManagerType.Integration;

    // 만든(또는 dry-run에서 만들 예정인) 폴더 목록을 돌려준다.
    public CreateStandardDirectories(Context: GenerationContext): string[]
    {
        const AgentWorksDirectory = JoinPath(Context.ProjectRoot, 'AgentWorks');
        const DocsDirectory = JoinPath(AgentWorksDirectory, 'docs');
        const Directories = [
            AgentWorksDirectory,
            DocsDirectory,
            JoinPath(DocsDirectory, 'project-rules'),
            JoinPath(DocsDirectory, 'reports'),
            JoinPath(DocsDirectory, 'architecture'),
            JoinPath(AgentWorksDirectory, 'WorkDocs'),
            JoinPath(AgentWorksDirectory, 'planning'),
            JoinPath(Context.ProjectRoot, 'log'),
        ];

        if (Context.Request.DryRun === false)
        {
            Directories.forEach(EnsureDirectory);
        }

        return Directories;
    }

    // 타입 데이터의 scaffold_dirs와 scaffold_files를 만든다. 이미 있는 파일은 덮어쓰지 않는다.
    public CreateTypeScaffold(Context: GenerationContext): string[]
    {
        const TypeInfo = ProjectTypeDataManager.InfoOf(Context);
        const Directories = TypeInfo.ScaffoldDirs.map((RelativePath) =>
            JoinRelative(Context.ProjectRoot, RelativePath));

        if (Context.Request.DryRun)
        {
            return Directories;
        }

        Directories.forEach(EnsureDirectory);

        TypeInfo.ScaffoldFiles.forEach((FileSpec) =>
        {
            const FilePath = JoinRelative(Context.ProjectRoot, FileSpec.path);

            if (PathExists(FilePath) === false)
            {
                WriteText(FilePath, this.ResolveScaffoldContent(Context, FileSpec));
            }
        });

        return Directories;
    }

    // 타입별 시작 파일은 타입 데이터의 scaffold_files 한 곳에만 적는다. 내용은 거기에 바로 적거나(content), 거기서 가리키는 파일에 둔다(content_file).
    // 스캐폴드 단계는 없는 파일만 쓰고, 프레임워크 템플릿이 이미 만든 파일을 바꿔야 할 때는 정리 코드가 여기서 같은 내용을 가져와 덮어쓴다.
    // 그래서 프레임워크 초기화를 켰을 때와 껐을 때의 시작 파일이 같다.
    // Electron의 src/main.ts만 다르다. 프레임워크가 넣어 주는 값을 쓰는 파일이라 정리 코드가 따로 쓰고, 초기화를 껐을 때는 할 일을 적은 한 줄만 남는다.

    // 시작 파일의 원래 내용. 프로젝트 이름 자리는 아직 바꾸지 않은 것이다.
    public ReadScaffoldSource(EngineRoot: string, FileSpec: ScaffoldFileSpec): string
    {
        if (FileSpec.content_file == null)
        {
            return FileSpec.content ?? '';
        }

        const SourcePath = JoinRelative(EngineRoot, FileSpec.content_file);

        if (PathExists(SourcePath) === false)
        {
            throw new MissingFileError(`Missing starter file: ${SourcePath}`);
        }

        return ReadTextNormalized(SourcePath);
    }

    public ResolveScaffoldContent(Context: GenerationContext, FileSpec: ScaffoldFileSpec): string
    {
        return this.ReadScaffoldSource(Context.EngineRoot, FileSpec).split(ProjectNamePlaceholder).join(Context.Request.ProjectName);
    }

    // 타입 데이터에 적힌 시작 파일로 덮어쓴다. 데이터에 없는 경로를 달라고 하면 데이터가 잘못된 것이므로 멈춘다.
    // FileSpecs는 그 타입의 시작 파일 목록이다. 부르는 매니저가 타입 표에서 찾아 넘긴다.
    public WriteScaffoldFile(Context: GenerationContext, FileSpecs: ScaffoldFileSpec[], RelativePath: string): void
    {
        const FileSpec = FileSpecs.find((Candidate) => Candidate.path === RelativePath);

        if (FileSpec == null)
        {
            throw new GenerationValidationError({
                Key: 'ProjectFileProblem',
                Detail: `No starter file in scaffold_files of the type data: ${Context.Request.ProjectType} / ${RelativePath}`,
            });
        }

        ProjectFileManager.GetInstance().WriteProjectFile(JoinRelative(Context.ProjectRoot, RelativePath), this.ResolveScaffoldContent(Context, FileSpec), Context.Request.DryRun);
    }
}
