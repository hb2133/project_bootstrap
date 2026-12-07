import { BrowserWindow, clipboard, dialog, shell } from 'electron';

// 운영체제의 창과 기능을 부르는 곳: 폴더 고르기, 폴더 열기, 주소 열기, 클립보드. 메인 프로세스에서만 부른다.

// 폴더를 고르는 창을 띄운다. 취소하면 null을 돌려준다.
export async function ShowDirectoryPicker(DefaultPath: string): Promise<string | null>
{
    const Owner = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0] ?? null;
    const Options = {
        defaultPath: DefaultPath,
        properties: ['openDirectory', 'createDirectory'] as Array<'openDirectory' | 'createDirectory'>,
    };
    const Result = Owner != null
        ? await dialog.showOpenDialog(Owner, Options)
        : await dialog.showOpenDialog(Options);

    if (Result.canceled || Result.filePaths.length === 0)
    {
        return null;
    }

    return Result.filePaths[0];
}

export async function OpenPathInShell(TargetPath: string): Promise<void>
{
    await shell.openPath(TargetPath);
}

export async function OpenExternalUrl(Url: string): Promise<void>
{
    await shell.openExternal(Url);
}

export function WriteClipboardText(Text: string): void
{
    clipboard.writeText(Text);
}
