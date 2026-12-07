import { CommandFailedError } from '@/core/infra/ProcessErrors';
import type { GenerationContext } from '@/managers/generation_manager/GenerationManagerTypes';
import { Manager } from '@/managers/Manager';
import { ManagerType } from '@/managers/ManagerTypes';

// 생성 중에 외부 명령을 실행한다 (dry-run이면 건너뛰기, npm 패키지 설치, 검증 명령).
// 명령 실행기(core/infra)의 호출을 묶은 것이고, 타입의 클래스(ProjectBuilder)와 AddonManager가 함께 쓴다.
export class ExternalProcessManager extends Manager
{
    public readonly Type = ManagerType.Integration;

    // dry-run이면 실행하지 않는다. 외부 명령 출력은 그대로 내보낸다.
    public async Run(Context: GenerationContext, Command: string[], Cwd: string): Promise<void>
    {
        if (Context.Request.DryRun)
        {
            return;
        }

        await Context.Runner.Run(Command, Cwd, Context.Emit);
    }

    // 생성된 프로젝트에 npm 패키지를 설치한다. IsExact면 package.json에 범위가 아니라 그 판 하나로 적는다.
    public async InstallNpmPackages(Context: GenerationContext, Packages: string[], IsDev: boolean, IsExact = false): Promise<void>
    {
        if (Packages.length === 0)
        {
            return;
        }

        const Command = ['npm', 'install', ...(IsDev ? ['-D'] : []), ...(IsExact ? ['--save-exact'] : []), ...Packages];

        Context.Log({ Key: 'Running', Step: 'Dependencies', Command: Command.join(' ') });
        await this.Run(Context, Command, Context.ProjectRoot);
    }

    // 검증 명령 하나를 프로젝트 루트에서 실행한다. addon이 null이면 타입 자체의 검증이다. 통과하면 true다.
    // 프로젝트는 이미 다 만들어졌으므로, 명령이 실패하면 어느 쪽의 검증인지 담아 경고로 남기고 false를 돌려준다 (부르는 쪽은 다음 명령을 이어 간다).
    // 그 밖의 실패(취소, 실행 파일 없음)는 그대로 올린다.
    public async RunVerifyCommand(Context: GenerationContext, Addon: string | null, Command: string[]): Promise<boolean>
    {
        try
        {
            await this.Run(Context, Command, Context.ProjectRoot);
            return true;
        }
        catch (Problem)
        {
            if ((Problem instanceof CommandFailedError) === false)
            {
                throw Problem;
            }

            Context.Warn({ Key: 'VerifyFailed', Addon, Command: Command.join(' '), ExitCode: Problem.ExitCode });
            return false;
        }
    }
}
