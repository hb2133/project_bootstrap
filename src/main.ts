import { app, BrowserWindow } from 'electron';
import Started from 'electron-squirrel-startup';
import { ReadCommandArguments, StartCommandMode } from '@/app/desktop/CommandMode';
import { CreateMainWindow } from '@/app/desktop/CreateMainWindow';
import { RegisterCommandChannel } from '@/app/desktop/RegisterCommandChannel';
import { RegisterProcessBridge } from '@/app/desktop/RegisterProcessBridge';

declare const MAIN_WINDOW_WEBPACK_ENTRY: string;
declare const MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY: string;

// "<앱> call ..."로 실행됐으면 창을 열지 않고 그 명령만 처리한다.
const CommandArguments = ReadCommandArguments();

if (Started)
{
    app.quit();
}
else if (CommandArguments != null)
{
    StartCommandMode(CommandArguments);
}
else
{
    app.on('ready', () =>
    {
        // 화면에서 managers/process_bridge에 등록된 Manager로 가는 길을 연다. 창이 뜨기 전에 한다.
        RegisterProcessBridge();
        // 밖에서 온 명령이 managers/command에 등록된 Manager로 가는 길을 연다.
        RegisterCommandChannel();
        CreateMainWindow({
            MainWindowEntry: MAIN_WINDOW_WEBPACK_ENTRY,
            PreloadEntry: MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY,
        });
    });

    app.on('window-all-closed', () =>
    {
        if (process.platform !== 'darwin')
        {
            app.quit();
        }
    });

    app.on('activate', () =>
    {
        if (BrowserWindow.getAllWindows().length === 0)
        {
            CreateMainWindow({
                MainWindowEntry: MAIN_WINDOW_WEBPACK_ENTRY,
                PreloadEntry: MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY,
            });
        }
    });
}
