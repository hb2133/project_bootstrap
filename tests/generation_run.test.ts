// GenerationManager가 요청을 검사하고, 단계를 순서대로 알리는지 확인한다.
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import test from 'node:test';
import {
    CreateRequest,
    ListFiles,
    RunGeneration,
    WithTempDirectory,
} from './EngineTestSupport';

test('지원하지 않는 타입은 종료 코드 2로 끝난다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Outcome = await RunGeneration(CreateRequest({ ProjectType: 'unknown-type', TargetPath: Directory }));

        assert.equal(Outcome.Result.ExitCode, 2);
        assert.deepEqual(fs.readdirSync(Directory), []);
    });
});

test('npm 이름을 쓰는 타입은 대문자 이름을 거절한다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Outcome = await RunGeneration(CreateRequest({ ProjectName: 'MyApp', TargetPath: Directory }));

        assert.equal(Outcome.Result.ExitCode, 1);
        assert.match(Outcome.Lines.join('\n'), /대문자를 사용할 수 없습니다/);
        assert.deepEqual(fs.readdirSync(Directory), []);
    });
});

test('Electron은 대문자 이름을 받는다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Outcome = await RunGeneration(CreateRequest({
            ProjectType: 'electron-desktop',
            ProjectName: 'MyApp',
            TargetPath: Directory,
        }));

        assert.equal(Outcome.Result.ExitCode, 0, Outcome.Lines.join('\n'));
    });
});

test('타입과 맞지 않는 애드온은 거절한다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Outcome = await RunGeneration(CreateRequest({
            ProjectType: 'flutter-desktop',
            Addons: ['cloudflare-workers'],
            TargetPath: Directory,
        }));

        assert.equal(Outcome.Result.ExitCode, 1);
        assert.deepEqual(fs.readdirSync(Directory), []);
    });
});

test('WXT가 아닌 타입에 UI 엔트리를 지정하면 거절한다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Outcome = await RunGeneration(CreateRequest({ WxtUiEntry: 'sidepanel', TargetPath: Directory }));

        assert.equal(Outcome.Result.ExitCode, 1);
        assert.match(Outcome.Lines.join('\n'), /화면\(Screen\)은 wxt-browser-extension 타입에서만/);
    });
});

test('같은 이름의 폴더가 있으면 멈추고, 재사용을 켜면 이어서 만든다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        fs.mkdirSync(path.join(Directory, 'probe'));

        const Blocked = await RunGeneration(CreateRequest({ TargetPath: Directory }));

        assert.equal(Blocked.Result.ExitCode, 1);
        assert.match(Blocked.Lines.join('\n'), /같은 이름의 프로젝트 폴더가 이미 있습니다/);
        assert.deepEqual(fs.readdirSync(path.join(Directory, 'probe')), []);

        const Reused = await RunGeneration(CreateRequest({ TargetPath: Directory, UseExistingRoot: true }));

        assert.equal(Reused.Result.ExitCode, 0, Reused.Lines.join('\n'));
        assert.ok(fs.existsSync(path.join(Directory, 'probe', 'AGENTS.md')));
    });
});

test('미리 실행은 아무것도 만들지 않는다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Outcome = await RunGeneration(CreateRequest({
            TargetPath: Directory,
            DryRun: true,
            InitFramework: true,
            Git: true,
            Addons: ['supabase'],
        }));

        assert.equal(Outcome.Result.ExitCode, 0, Outcome.Lines.join('\n'));
        assert.deepEqual(fs.readdirSync(Directory), []);
        assert.deepEqual(Outcome.Steps, [
            'Framework:started', 'Framework:finished',
            'Scaffold:started', 'Scaffold:finished',
            'Addons:started', 'Addons:finished',
            'Documents:started', 'Documents:finished',
            'Git:started', 'Git:finished',
            'Verify:started', 'Verify:finished',
        ]);
    });
});

test('고르지 않은 단계는 알리지 않는다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Outcome = await RunGeneration(CreateRequest({ TargetPath: Directory }));

        assert.equal(Outcome.Result.ExitCode, 0, Outcome.Lines.join('\n'));
        assert.deepEqual(Outcome.Steps, [
            'Scaffold:started', 'Scaffold:finished',
            'Documents:started', 'Documents:finished',
        ]);
    });
});

test('실행 기록을 log/bootstrap.log에 남긴다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        await RunGeneration(CreateRequest({ TargetPath: Directory }));

        const Log = fs.readFileSync(path.join(Directory, 'probe', 'log', 'bootstrap.log'), 'utf8');

        assert.match(Log, /부트스트랩 요약/);
        assert.match(Log, /프로젝트 부트스트랩 완료/);
    });
});

test('만든 뒤의 요약은 작업하기 전에 읽을 문서를 알린다', async () =>
{
    // 도구로 만든 뒤 같은 자리에서 이어서 작업하는 에이전트는 새 프로젝트의 AGENTS.md를 저절로 읽지 않는다.
    await WithTempDirectory(async (Directory) =>
    {
        const Created = await RunGeneration(CreateRequest({ TargetPath: Directory }));
        const Previewed = await RunGeneration(CreateRequest({ TargetPath: Directory, ProjectName: 'other', DryRun: true }));

        assert.match(Created.Lines.join('\n'), /- 이 프로젝트에서 작업하기 전에 읽을 것: AGENTS\.md/);
        assert.equal(fs.existsSync(path.join(Directory, 'probe', 'AGENTS.md')), true);
        assert.equal(Previewed.Lines.join('\n').includes('작업하기 전에 읽을 것'), false);
    });
});

test('애드온을 고르면 애드온 문서와 스캐폴드가 함께 들어간다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Outcome = await RunGeneration(CreateRequest({ TargetPath: Directory, Addons: ['supabase'] }));
        const Files = ListFiles(path.join(Directory, 'probe'));

        assert.equal(Outcome.Result.ExitCode, 0, Outcome.Lines.join('\n'));
        assert.ok(Files.includes('AgentWorks/docs/addons/supabase/SUPABASE_INTEGRATION_WORKFLOW.md'));
        assert.ok(Files.includes('AgentWorks/docs/addons/supabase/SUPABASE_NODEJS_GUIDE.md'));
        assert.ok(
            Files.some((File) => File.startsWith('src/core/addons/supabase/')),
            'src/core/addons/supabase 아래에 스캐폴드가 있어야 한다',
        );
    });
});
