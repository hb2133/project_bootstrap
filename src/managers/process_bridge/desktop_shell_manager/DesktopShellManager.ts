import { OpenPathInShell, ShowDirectoryPicker, WriteClipboardText } from '@/core/infra/DesktopShell';
import { IsDirectory, PathExists } from '@/core/infra/FileSystemAdapter';
import { ManagerType } from '@/managers/ManagerTypes';
import { ProcessBridgeManager } from '@/managers/process_bridge/ProcessBridgeManager';

// 화면이 운영체제에 시키는 일: 폴더 고르기, 폴더가 있는지 보기, 폴더 열기, 클립보드에 복사.
export class DesktopShellManager extends ProcessBridgeManager
{
    public readonly Type = ManagerType.Integration;
    public readonly Exposed = ['SelectDirectory', 'CheckProjectRoot', 'RevealPath', 'CopyText'] as const;

    // 폴더를 고르는 창을 연다. 취소하면 null.
    public SelectDirectory(DefaultPath: string): Promise<string | null>
    {
        return ShowDirectoryPicker(DefaultPath);
    }

    // 만들려는 위치에 같은 이름의 폴더가 이미 있는지.
    public CheckProjectRoot(ProjectRoot: string): boolean
    {
        return PathExists(ProjectRoot);
    }

    // 폴더를 탐색기에서 연다. bridge를 건너온 값이므로, 있는 폴더일 때만 연다 (파일이면 그 파일이 실행될 수 있다).
    public async RevealPath(TargetPath: string): Promise<void>
    {
        if (typeof TargetPath !== 'string' || IsDirectory(TargetPath) === false)
        {
            return;
        }

        await OpenPathInShell(TargetPath);
    }

    public CopyText(Text: string): void
    {
        WriteClipboardText(Text);
    }
}
