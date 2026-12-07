import {
    IsDirectory,
    MoveDirectoryContents,
    MovePath,
    PathExists,
    ReadTextNormalized,
    RemoveFile,
    WriteText,
} from '@/core/infra/FileSystemAdapter';
import type { GenerationMessage } from '@/define/MessageTypes';
import { FrameworkFileChangedError, MissingFileError, ProjectRootExistsError } from '@/managers/generation_manager/GenerationErrors';
import type { GenerationContext } from '@/managers/generation_manager/GenerationManagerTypes';
import { Manager } from '@/managers/Manager';
import { ManagerType } from '@/managers/ManagerTypes';

// 생성된 프로젝트 안의 파일을 고친다 (쓰기, 지우기, JSON 고치기, 폴더 옮기기).
// 파일을 다루는 core/infra의 호출을 묶은 것이고, 프레임워크, 추가 기능, 시작 파일을 맡는 Manager들이 함께 쓴다.
// 파일을 쓰거나 옮기는 메서드는 dry-run이면 아무것도 바꾸지 않는다.
export class ProjectFileManager extends Manager
{
    public readonly Type = ManagerType.Integration;

    // 프레임워크의 생성 도구가 만든 파일을 고치는 일 하나를 한다. Intent는 그 일이다 (진행 알림 하나).
    // 파일의 모양이 달라 고치지 못하면(FrameworkFileChangedError) 생성을 멈추지 않고, 하려던 일과 까닭을 경고로 남기고 돌아간다.
    // 경고는 끝에 경고 문서로 모여, 만든 프로젝트의 에이전트가 처리한다. 다른 오류는 그대로 올린다.
    public async EditFrameworkFile(Context: GenerationContext, Intent: GenerationMessage, Edit: () => void | Promise<void>): Promise<void>
    {
        try
        {
            await Edit();
        }
        catch (Problem)
        {
            if ((Problem instanceof FrameworkFileChangedError) === false)
            {
                throw Problem;
            }

            Context.Warn({ Key: 'EditSkipped', Intent, Reason: Problem.Reason });
        }
    }

    public WriteProjectFile(TargetPath: string, Content: string, DryRun: boolean): void
    {
        if (DryRun)
        {
            return;
        }

        WriteText(TargetPath, Content);
    }

    public DeleteFileIfExists(TargetPath: string, DryRun: boolean): void
    {
        if (DryRun)
        {
            return;
        }

        if (PathExists(TargetPath))
        {
            RemoveFile(TargetPath);
        }
    }

    public UpdateJsonFile(
        TargetPath: string,
        Update: (Data: Record<string, unknown>) => Record<string, unknown>,
        DryRun: boolean,
    ): void
    {
        if (PathExists(TargetPath) === false)
        {
            if (DryRun)
            {
                return;
            }

            throw new MissingFileError(`Missing JSON file to update: ${TargetPath}`);
        }

        const Data = JSON.parse(ReadTextNormalized(TargetPath)) as Record<string, unknown>;
        const Updated = Update(Data);

        if (DryRun)
        {
            return;
        }

        WriteText(TargetPath, `${JSON.stringify(Updated, null, 2)}\n`);
    }

    // 폴더를 옮긴다. 옮길 자리에 폴더가 이미 있으면 그 안으로 내용을 합친다.
    // 스캐폴드 단계가 먼저 만든 폴더(예: 데이터 파일을 두는 src/assets/text_data)와 템플릿의 폴더가 같은 자리로 모일 때 쓴다.
    public MoveDirectoryInto(SourcePath: string, DestinationPath: string, DryRun: boolean): void
    {
        if (PathExists(SourcePath) === false || DryRun)
        {
            return;
        }

        if (IsDirectory(DestinationPath) === false)
        {
            this.MovePathIfExists(SourcePath, DestinationPath, DryRun);
            return;
        }

        try
        {
            MoveDirectoryContents(SourcePath, DestinationPath);
        }
        catch (Problem)
        {
            throw new ProjectRootExistsError(`Target path already exists while moving scaffold: ${Problem instanceof Error ? Problem.message : DestinationPath}`);
        }
    }

    public MovePathIfExists(SourcePath: string, DestinationPath: string, DryRun: boolean): void
    {
        if (PathExists(SourcePath) === false || DryRun)
        {
            return;
        }

        if (PathExists(DestinationPath))
        {
            throw new ProjectRootExistsError(`Target path already exists while moving scaffold: ${DestinationPath}`);
        }

        MovePath(SourcePath, DestinationPath);
    }

}
