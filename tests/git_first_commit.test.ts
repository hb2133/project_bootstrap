// 첫 커밋을 만들 때, Windows의 Git이 파일마다 내는 줄바꿈 경고가 실행 로그를 채우지 않는지 확인한다.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { FindExecutable } from '@/core/infra/ProcessRunner';
import { CreateRequest, RunGeneration, WithTempDirectory } from './EngineTestSupport';

const HasGit = FindExecutable(process.platform === 'win32' ? 'git.exe' : 'git') != null;
const CrlfWarning = 'LF will be replaced by CRLF';
const ManagedVariables = [
    'GIT_AUTHOR_NAME', 'GIT_AUTHOR_EMAIL', 'GIT_COMMITTER_NAME', 'GIT_COMMITTER_EMAIL',
    'GIT_CONFIG_GLOBAL', 'GIT_CONFIG_NOSYSTEM', 'GIT_CONFIG_COUNT', 'GIT_CONFIG_KEY_0', 'GIT_CONFIG_VALUE_0',
];

// 이 PC의 Git 설정과 무관하게, Windows의 기본값(core.autocrlf=true)과 같은 상태를 만들어 work를 실행한다.
async function WithAutoCrlf<T>(Directory: string, Work: () => Promise<T>): Promise<T>
{
    const Saved = ManagedVariables.map((Name) => [Name, process.env[Name]] as const);
    const EmptyConfig = path.join(Directory, 'empty.gitconfig');

    fs.writeFileSync(EmptyConfig, '');
    Object.assign(process.env, {
        GIT_AUTHOR_NAME: 'Probe Person',
        GIT_AUTHOR_EMAIL: 'probe@example.invalid',
        GIT_COMMITTER_NAME: 'Probe Person',
        GIT_COMMITTER_EMAIL: 'probe@example.invalid',
        GIT_CONFIG_GLOBAL: EmptyConfig,
        GIT_CONFIG_NOSYSTEM: '1',
        GIT_CONFIG_COUNT: '1',
        GIT_CONFIG_KEY_0: 'core.autocrlf',
        GIT_CONFIG_VALUE_0: 'true',
    });

    try
    {
        return await Work();
    }
    finally
    {
        Saved.forEach(([name, value]) =>
        {
            if (value == null)
            {
                delete process.env[name];
            }
            else
            {
                process.env[name] = value;
            }
        });
    }
}

test('첫 커밋 때 줄바꿈 경고가 로그를 채우지 않는다', { skip: HasGit === false }, async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Target = path.join(Directory, 'target');
        const ProjectRoot = path.join(Target, 'probe');

        fs.mkdirSync(Target);

        await WithAutoCrlf(Directory, async () =>
        {
            const Outcome = await RunGeneration(CreateRequest({ TargetPath: Target, Git: true }));
            const Git = (Args: string[]) => spawnSync('git', ['-C', ProjectRoot, ...Args], { encoding: 'utf-8' });

            assert.equal(Outcome.Result.ExitCode, 0, Outcome.Lines.join('\n'));
            assert.equal(Outcome.Lines.filter((Line) => Line.includes(CrlfWarning)).length, 0);
            assert.ok(Git(['ls-files']).stdout.split('\n').length > 20, '파일은 그대로 커밋되어야 한다');
            assert.equal(Git(['status', '--porcelain']).stdout.trim(), '');
            // 경고만 끈 것이다. 프로젝트의 저장소 설정에는 아무것도 적지 않는다.
            assert.equal(Git(['config', '--local', 'core.safecrlf']).stdout.trim(), '');

            // 같은 조건에서 그냥 git add를 하면 경고가 나온다는 것을 확인해, 위 검사가 빈 검사가 아님을 보인다.
            fs.writeFileSync(path.join(ProjectRoot, 'probe.txt'), 'line\n');
            assert.ok(`${Git(['add', 'probe.txt']).stderr}`.includes(CrlfWarning));
        });
    });
});
