import { spawn } from 'child_process';
import path from 'path';

// Windows에 딸린 PowerShell(Windows PowerShell 5.1)로 짧은 스크립트를 실행한다.
// 레지스트리(사용자 PATH)와 프로세스의 실행 파일 경로처럼 Node.js가 직접 다루지 못하는 것에 쓴다. 따로 받는 것이 없어 종속성이 늘지 않는다.
// 언제나 끝나기를 기다리는 방식(비동기)으로만 부른다. 창이 있는 메인 프로세스에서 spawnSync로 불렀을 때,
// PowerShell은 끝났는데 spawnSync가 돌아오지 않아 앱이 멈춘 적이 있다 (2026-10-17 Windows Sandbox).
// 스크립트에 넘길 값은 명령줄이 아니라 환경 변수로 넘긴다. 한글 경로와 따옴표가 섞여도 그대로 넘어간다.

const DefaultTimeoutMs = 30_000;

// 모든 스크립트 앞에 붙인다. 오류가 나면 거기서 멈추고 0이 아닌 코드로 끝난다. 출력은 UTF-8로 낸다 (기본은 콘솔 코드 페이지).
const Prelude = `
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
`;

// PATH가 불완전해도 동작하도록 Windows에 기본으로 있는 PowerShell을 경로로 지정한다.
export function ResolvePowerShell(): string
{
    return path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
}

// 스크립트를 실행하고 표준 출력을 돌려준다.
// 시작하지 못했거나, 0이 아닌 코드로 끝났거나, 제한 시간을 넘기면 그 까닭(표준 오류 포함)을 담은 Error로 끝난다.
export function RunPowerShell(Script: string, ExtraEnvironment: Record<string, string>, TimeoutMs: number = DefaultTimeoutMs): Promise<string>
{
    return new Promise<string>((Resolve, Reject) =>
    {
        const Child = spawn(ResolvePowerShell(), ['-NoProfile', '-NonInteractive', '-Command', `${Prelude}${Script}`], {
            env: { ...process.env, ...ExtraEnvironment },
            stdio: ['ignore', 'pipe', 'pipe'],
            windowsHide: true,
        });
        let Output = '';
        let ErrorOutput = '';
        let IsSettled = false;

        const Settle = (Problem: Error | null) =>
        {
            if (IsSettled)
            {
                return;
            }

            IsSettled = true;
            clearTimeout(Timer);

            if (Problem != null)
            {
                Reject(Problem);
                return;
            }

            Resolve(Output);
        };

        const Timer = setTimeout(() =>
        {
            Child.kill();
            Settle(new Error(`PowerShell did not finish within ${TimeoutMs} ms`));
        }, TimeoutMs);

        Child.stdout.setEncoding('utf8');
        Child.stdout.on('data', (Chunk: string) =>
        {
            Output += Chunk;
        });
        Child.stderr.setEncoding('utf8');
        Child.stderr.on('data', (Chunk: string) =>
        {
            ErrorOutput += Chunk;
        });
        Child.on('error', (Problem: Error) => Settle(new Error(`Could not start PowerShell: ${Problem.message}`)));
        Child.on('close', (ExitCode: number | null) =>
        {
            if (ExitCode === 0)
            {
                Settle(null);
                return;
            }

            Settle(new Error(`PowerShell exited with code ${ExitCode}: ${ErrorOutput.trim()}`));
        });
    });
}
