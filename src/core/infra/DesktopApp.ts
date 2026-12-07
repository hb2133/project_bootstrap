import { app } from 'electron';
import path from 'path';
import { EngineProfile } from '@/core/config/RuntimeProfile';
import { ReadEngineRootOverride } from '@/core/infra/EngineOverride';

// 끄기를 미룬 동안, 일이 끝났는지 보는 간격.
const QuitPollMs = 100;

// 이 앱이 Electron에 묻는 것: 어디에 놓여 있는지, 묶은 앱인지. 메인 프로세스에서만 부른다.

// 생성에 쓰는 템플릿은 이 앱과 함께 있다.
// 개발 실행에서는 프로젝트 루트, 패키징된 앱에서는 resources 폴더다. 환경 변수로 다른 폴더를 주면 그 폴더다.
export function ResolveEngineRoot(): string
{
    return ReadEngineRootOverride() ?? (app.isPackaged ? process.resourcesPath : app.getAppPath());
}

// 새 프로젝트를 만들 기본 위치. 앱 폴더 안에 만들지 않도록 한다.
export function ResolveDefaultTargetPath(): string
{
    return app.isPackaged ? app.getPath('documents') : path.dirname(app.getAppPath());
}

// 묶은 앱으로 돌고 있는지. 개발 실행에서만 켜는 기능이 본다.
export function IsPackagedApp(): boolean
{
    return app.isPackaged;
}

// 앱이 꺼지기 직전에 할 일을 건다.
export function OnBeforeAppQuit(Handler: () => void): void
{
    app.on('before-quit', Handler);
}

// 일이 끝날 때까지 끄기를 미루는 것을 건다. 앱이 꺼지려 할 때 IsBusy가 참이면, 끄기를 멈추고 OnQuitRequested를 부른 뒤
// IsBusy가 거짓이 되면 그때 끈다. 창은 먼저 닫히고, 이 프로세스는 일을 마칠 때까지 남는다.
// 강제 종료와 정전은 이것으로 막을 수 없다. 그때 남은 것은 다음에 켤 때 치운다 (ToolInstallManager의 맞추기).
export function DelayAppQuitWhileBusy(IsBusy: () => boolean, OnQuitRequested: () => void): void
{
    let IsWaiting = false;

    app.on('before-quit', (Event) =>
    {
        if (IsBusy() === false)
        {
            return;
        }

        Event.preventDefault();
        OnQuitRequested();

        if (IsWaiting)
        {
            return;
        }

        IsWaiting = true;

        const Timer = setInterval(() =>
        {
            if (IsBusy() === false)
            {
                clearInterval(Timer);
                app.quit();
            }
        }, QuitPollMs);
    });
}

// 이 프로세스를 실행한 폴더. 명령으로 실행됐을 때는 명령을 친 폴더다.
export function ResolveCurrentDirectory(): string
{
    return process.cwd();
}

// 안내에 보여줄 실행 파일 이름. 개발 실행에서는 묶은 앱의 이름을 쓴다.
export function ResolveExecutableName(): string
{
    return app.isPackaged ? path.basename(process.execPath, '.exe') : EngineProfile.CliCommand;
}

// 진행 상황 한 줄을 표준 오류로 내보낸다. 명령의 답(JSON)은 표준 출력으로 나가므로 섞이지 않는다.
export function WriteProgressLine(Line: string): void
{
    try
    {
        process.stderr.write(`${Line}\n`);
    }
    catch
    {
        // 받는 쪽이 먼저 닫혔다. 하던 일은 끝까지 한다.
    }
}

// Ctrl+C를 받았을 때 할 일을 건다.
export function OnProcessInterrupt(Handler: () => void): void
{
    process.on('SIGINT', Handler);
}
