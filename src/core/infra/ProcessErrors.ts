// 외부 명령을 실행하다가 나는 실패. 명령 실행기(ProcessRunner)와 설치기가 던진다.

// 필요한 실행 파일(node, npx, flutter, git 등)을 찾지 못했다.
export class MissingToolError extends Error
{
}

// 외부 명령이 0이 아닌 코드로 끝났다.
export class CommandFailedError extends Error
{
    public readonly ExitCode: number | null;

    public constructor(Command: string[], ExitCode: number | null)
    {
        super(`Command failed with exit code ${ExitCode}: ${Command.join(' ')}`);
        this.ExitCode = ExitCode;
    }
}

// 사용자가 실행을 취소했다.
export class RunCancelledError extends Error
{
    public constructor()
    {
        super('Run was cancelled.');
    }
}
