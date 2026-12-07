import { EngineProfile } from '@/core/config/RuntimeProfile';
import {
    BaseName,
    CopyDirectoryContents,
    CopyFile,
    CopyTopLevelFiles,
    EditText,
    IsDirectory,
    IsFile,
    JoinPath,
    JoinRelative,
    PathExists,
    ReadTextNormalized,
} from '@/core/infra/FileSystemAdapter';
import { MissingFileError } from '@/managers/generation_manager/GenerationErrors';
import type { GenerationContext } from '@/managers/generation_manager/GenerationManagerTypes';
import { Manager } from '@/managers/Manager';
import { ManagerType } from '@/managers/ManagerTypes';
import type { DocumentCopySpec } from '@/managers/template_manager/TemplateManagerTypes';

// 프레임워크 도구가 AGENTS.md에 넣고 스스로 관리하는 블록. <!-- BEGIN:이름 --> 에서 <!-- END:이름 --> 까지.
// 예: create-next-app과 next dev가 넣는 nextjs-agent-rules.
const ManagedBlockPattern = /<!-- BEGIN:([A-Za-z0-9_-]+) -->[\s\S]*?<!-- END:\1 -->/g;

// AGENTS.md에서 프레임워크가 관리하는 블록을 찾아 돌려준다.
export function ExtractManagedBlocks(Content: string): string[]
{
    return Content.match(ManagedBlockPattern) ?? [];
}

// 새 프로젝트에 에이전트 문서를 넣는다.
// 타입마다 폴더가 하나씩 있고(templates/types/<타입>), 그 안의 내용을 프로젝트 루트에 통째로 복사한다.
// 모든 타입이 함께 쓰는 문서(templates/common)도 같은 방식으로 복사한다. 템플릿의 내용을 걸러 내거나 고쳐 쓰지 않는다.
export class TemplateManager extends Manager
{
    public readonly Type = ManagerType.Integration;

    public CopyBaseDocuments(Context: GenerationContext): void
    {
        const Sources = [
            JoinRelative(Context.EngineRoot, `${EngineProfile.TypeTemplatesPath}/${Context.Request.ProjectType}`),
            JoinRelative(Context.EngineRoot, EngineProfile.CommonTemplatePath),
        ];

        // dry-run이어도 원본 폴더가 있는지는 확인한다. 타입을 추가하고 폴더를 빠뜨린 것을 미리 알기 위해서다.
        Sources.forEach((SourcePath) =>
        {
            if (IsDirectory(SourcePath) === false)
            {
                throw new MissingFileError(`Missing template directory: ${SourcePath}`);
            }
        });

        if (Context.Request.DryRun)
        {
            return;
        }

        const AgentsPath = JoinPath(Context.ProjectRoot, 'AGENTS.md');
        // 프레임워크가 먼저 만든 AGENTS.md는 템플릿의 것으로 덮어쓴다. 그 안에 프레임워크가 관리하는 블록이 있으면 떼어 두었다가 다시 붙인다.
        // 버리면 프레임워크의 개발 서버가 그 블록을 다시 써 넣어서, 방금 만든 프로젝트에 커밋되지 않은 변경이 생긴다.
        const ManagedBlocks = IsFile(AgentsPath) ? ExtractManagedBlocks(ReadTextNormalized(AgentsPath)) : [];

        Sources.forEach((SourcePath) => CopyDirectoryContents(SourcePath, Context.ProjectRoot));

        if (ManagedBlocks.length > 0)
        {
            Context.Log({ Key: 'KeepManagedBlocks', Count: ManagedBlocks.length });
            EditText(AgentsPath, (Content) => `${Content.trimEnd()}\n\n${ManagedBlocks.join('\n\n')}\n`);
        }
    }

    // 애드온 데이터의 복사 목록(path, destination, mode)을 그대로 수행한다. 애드온 매뉴얼을 넣을 때 쓴다.
    // dry-run이어도 원본이 있는지는 확인한다. 데이터가 가리키는 파일이 빠진 것을 미리 알기 위해서다.
    public CopyDocumentSpecs(
        EngineRoot: string,
        DestinationRoot: string,
        Specs: DocumentCopySpec[],
        DryRun: boolean,
    ): void
    {
        Specs.forEach((Spec) =>
        {
            const SourcePath = JoinRelative(EngineRoot, Spec.path);
            const DestinationDirectory = JoinRelative(DestinationRoot, Spec.destination ?? '');

            if (PathExists(SourcePath) === false)
            {
                throw new MissingFileError(
                    Spec.mode === 'file' ? `Missing source document: ${SourcePath}` : `Missing template directory: ${SourcePath}`,
                );
            }

            if (DryRun)
            {
                return;
            }

            if (Spec.mode === 'file')
            {
                CopyFile(SourcePath, JoinPath(DestinationDirectory, BaseName(SourcePath)));
            }
            else if (Spec.mode === 'files')
            {
                CopyTopLevelFiles(SourcePath, DestinationDirectory);
            }
            else
            {
                CopyDirectoryContents(SourcePath, DestinationDirectory);
            }
        });
    }
}
