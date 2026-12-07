// 첫 커밋의 작성자는 각자의 Git 설정에서 온다. 설정이 없는 PC에서는 멈추지 않고, 새 프로젝트의 저장소에만 임시 작성자를 넣는다.
// 이 PC의 Git 설정에 좌우되지 않도록, 환경 변수로 "설정 없음"과 "설정 있음"을 만들어 확인한다.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { GitFallbackIdentity } from '@/core/config/RuntimeProfile';
import { FindExecutable } from '@/core/infra/ProcessRunner';
import { ToolInstallManager } from '@/managers/tool_install_manager/ToolInstallManager';
import { CreateRequest, EngineRoot, RunGeneration, WithTempDirectory } from './EngineTestSupport';

const HasGit = FindExecutable(process.platform === 'win32' ? 'git.exe' : 'git') != null;
const IdentityVariables = ['GIT_AUTHOR_NAME', 'GIT_AUTHOR_EMAIL', 'GIT_COMMITTER_NAME', 'GIT_COMMITTER_EMAIL'];
const ManagedVariables = [
    ...IdentityVariables,
    'GIT_CONFIG_GLOBAL', 'GIT_CONFIG_NOSYSTEM', 'GIT_CONFIG_COUNT', 'GIT_CONFIG_KEY_0', 'GIT_CONFIG_VALUE_0',
];

// 전역, 시스템 설정을 가리고 자동 추측도 끈 상태에서 work를 실행한다. identity를 주면 그 값만 쓰인다.
async function WithGitIdentity<T>(
    Directory: string,
    Identity: { Name: string; Email: string } | null,
    Work: () => Promise<T>,
): Promise<T>
{
    const Saved = ManagedVariables.map((Name) => [Name, process.env[Name]] as const);
    const EmptyConfig = path.join(Directory, 'empty.gitconfig');

    fs.writeFileSync(EmptyConfig, '');
    IdentityVariables.forEach((Name) => delete process.env[Name]);
    process.env.GIT_CONFIG_GLOBAL = EmptyConfig;
    process.env.GIT_CONFIG_NOSYSTEM = '1';
    process.env.GIT_CONFIG_COUNT = '1';
    process.env.GIT_CONFIG_KEY_0 = 'user.useConfigOnly';
    process.env.GIT_CONFIG_VALUE_0 = 'true';

    if (Identity != null)
    {
        process.env.GIT_AUTHOR_NAME = Identity.Name;
        process.env.GIT_AUTHOR_EMAIL = Identity.Email;
        process.env.GIT_COMMITTER_NAME = Identity.Name;
        process.env.GIT_COMMITTER_EMAIL = Identity.Email;
    }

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

function Git(ProjectRoot: string, Args: string[]): { Status: number | null; Output: string }
{
    const Result = spawnSync('git', ['-C', ProjectRoot, ...Args], { encoding: 'utf-8' });

    return { Status: Result.status, Output: `${Result.stdout ?? ''}`.trim() };
}

test('설정 파일에 Git 사용자 이름이나 이메일이 들어 있지 않다', () =>
{
    // 생성기의 데이터는 타입 데이터와 애드온 데이터 두 파일에 있다.
    const DataRoot = path.join(EngineRoot, 'src', 'assets', 'text_data', 'json_data');
    const ConfigText = ['project_types.json', 'addons.json'].map((Name) => fs.readFileSync(path.join(DataRoot, Name), 'utf8')).join('\n');

    assert.equal(/git_defaults|user_name|user_email|users\.noreply\.github\.com/.test(ConfigText), false);
});

test('Git 사용자 정보가 없어도 준비되지 않은 것으로 보지 않는다', { skip: HasGit === false }, async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        await WithGitIdentity(Directory, null, async () =>
        {
            const Tools = ToolInstallManager.GetInstance();

            // 사용자 정보를 가린 지금의 상태에서 도구를 찾는다. Git은 이 PC의 것을 그대로 본다.
            await Tools.RefreshTools();

            const FindMissingIds = (Git: boolean) => Tools.JudgeTools({ ProjectType: 'flutter-desktop', InitFramework: false, Git, Addons: [] })
                .filter((Result) => Result.Judgement.Issue != null)
                .map((Result) => Result.Tool.Id);

            // 사용자 정보는 점검 항목이 아니다. 없다고 만들기를 막지 않는다.
            assert.deepEqual(FindMissingIds(true), []);
            assert.deepEqual(FindMissingIds(false), []);
        });
    });
});

test('Git 사용자 정보가 없으면 새 프로젝트의 저장소에만 임시 작성자를 넣고 첫 커밋을 만든다', { skip: HasGit === false }, async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Target = path.join(Directory, 'target');
        const ProjectRoot = path.join(Target, 'probe');
        const Fallback = `${GitFallbackIdentity.Name} <${GitFallbackIdentity.Email}>`;

        fs.mkdirSync(Target);

        const Outcome = await WithGitIdentity(Directory, null, () =>
            RunGeneration(CreateRequest({ ProjectType: 'flutter-desktop', TargetPath: Target, Git: true })));

        assert.equal(Outcome.Result.ExitCode, 0, Outcome.Lines.join('\n'));
        assert.equal(Git(ProjectRoot, ['log', '--format=%an <%ae> | %cn <%ce> | %s']).Output,
            `${Fallback} | ${Fallback} | Initialize project scaffold`);
        // 임시 작성자는 그 프로젝트의 저장소 설정에만 들어간다.
        assert.equal(Git(ProjectRoot, ['config', '--local', 'user.name']).Output, GitFallbackIdentity.Name);
        assert.equal(Git(ProjectRoot, ['config', '--local', 'user.email']).Output, GitFallbackIdentity.Email);
        // 이 PC의 전역 설정(여기서는 빈 파일로 가려 둔 것)은 건드리지 않는다.
        assert.equal(fs.readFileSync(path.join(Directory, 'empty.gitconfig'), 'utf8'), '');
        // 임시 작성자를 썼다는 것을 로그로 알린다.
        assert.ok(Outcome.Lines.join('\n').includes(`임시 작성자를 넣음: ${Fallback}`), Outcome.Lines.join('\n'));
    });
});

test('첫 커밋은 이 PC의 Git 사용자 정보로 만들고, 프로젝트에 따로 적지 않는다', { skip: HasGit === false }, async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Target = path.join(Directory, 'target');
        const ProjectRoot = path.join(Target, 'probe');

        fs.mkdirSync(Target);

        await WithGitIdentity(Directory, { Name: 'Probe Person', Email: 'probe@example.invalid' }, async () =>
        {
            const Outcome = await RunGeneration(CreateRequest({ ProjectType: 'flutter-desktop', TargetPath: Target, Git: true }));

            assert.equal(Outcome.Result.ExitCode, 0, Outcome.Lines.join('\n'));
            assert.equal(Git(ProjectRoot, ['log', '--format=%an <%ae> | %cn <%ce> | %s']).Output,
                'Probe Person <probe@example.invalid> | Probe Person <probe@example.invalid> | Initialize project scaffold');
            // 저장소 설정에는 이름과 이메일을 쓰지 않는다.
            assert.equal(Git(ProjectRoot, ['config', '--local', 'user.name']).Output, '');
            assert.equal(Git(ProjectRoot, ['config', '--local', 'user.email']).Output, '');
            assert.equal(Outcome.Lines.join('\n').includes('임시 작성자'), false);
        });
    });
});
