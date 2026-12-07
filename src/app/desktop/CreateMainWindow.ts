import { app, BrowserWindow, Menu, nativeTheme } from 'electron';
import { WindowProfile } from '@/core/config/RuntimeProfile';

export type CreateMainWindowOptions = {
    MainWindowEntry: string;
    PreloadEntry: string;
};

export function CreateMainWindow(Options: CreateMainWindowOptions): BrowserWindow
{
    // 앱은 라이트 테마만 쓴다. OS가 다크 모드여도 스크롤바 같은 기본 요소를 밝게 유지한다.
    nativeTheme.themeSource = 'light';
    // 기본 메뉴는 쓰지 않는다.
    Menu.setApplicationMenu(null);

    const MainWindow = new BrowserWindow({
        title: WindowProfile.Title,
        width: WindowProfile.Width,
        height: WindowProfile.Height,
        minWidth: WindowProfile.MinWidth,
        minHeight: WindowProfile.MinHeight,
        show: false,
        // 제목 표시줄과 창의 아이콘은 정하지 않는다. Electron의 기본을 쓴다.
        webPreferences: {
            preload: Options.PreloadEntry,
        },
    });

    // 기본 메뉴를 없앴으므로 개발 중에는 F12로 DevTools를 연다.
    if (app.isPackaged === false)
    {
        MainWindow.webContents.on('before-input-event', (_Event, Input) =>
        {
            if (Input.type === 'keyDown' && Input.key === 'F12')
            {
                MainWindow.webContents.toggleDevTools();
            }
        });
    }

    MainWindow.loadURL(Options.MainWindowEntry);
    MainWindow.once('ready-to-show', () =>
    {
        MainWindow.show();
    });

    return MainWindow;
}
