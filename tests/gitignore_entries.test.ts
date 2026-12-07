// 만든 프로젝트의 .gitignore에 엔진이 덧붙이는 항목.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import type { GenerationContext } from '@/managers/generation_manager/GenerationManagerTypes';
import { GitManager } from '@/managers/git_manager/GitManager';
import { CreateRequest, EngineRoot, WithTempDirectory } from './EngineTestSupport';

// `wxt init --template react`가 만드는 .gitignore에서 가져온 줄. 환경값 파일은 들어 있지 않다.
const WxtStarterGitignore = '# Logs\nlogs\n*.log\n\nnode_modules\n.output\n.wxt\nweb-ext.config.ts\n';

function CreateContext(ProjectRoot: string, ProjectType: string): GenerationContext
{
    return {
        EngineRoot,
        Request: CreateRequest({ ProjectType, TargetPath: path.dirname(ProjectRoot) }),
        ProjectRoot,
        Runner: { Run: () => Promise.resolve(), ThrowIfCancelled: () => undefined },
        Log: () => undefined,
        Emit: () => undefined,
        Warn: () => undefined,
    };
}

function ReadLines(Root: string): string[]
{
    return fs.readFileSync(path.join(Root, '.gitignore'), 'utf8').split('\n').filter((Line) => Line !== '');
}

test('브라우저 확장은 환경값 파일을 Git에 넣지 않는다', async () =>
{
    // .env.publish와 .env.submit에는 스토어 제출용 비밀값이 들어간다. WXT 예제의 .gitignore는 이것을 막지 않는다.
    await WithTempDirectory((Directory) =>
    {
        fs.writeFileSync(path.join(Directory, '.gitignore'), WxtStarterGitignore);
        GitManager.GetInstance().EnsureGitignoreEntries(CreateContext(Directory, 'wxt-browser-extension'));

        const Lines = ReadLines(Directory);

        assert.ok(Lines.includes('.env*'));
        // 이미 있는 줄은 다시 넣지 않는다.
        assert.equal(Lines.filter((Line) => Line === 'web-ext.config.ts').length, 1);
        assert.deepEqual(Lines.slice(Lines.indexOf('# project-bootstrap managed')), [
            '# project-bootstrap managed', 'log/', '.env*',
        ]);

        return Promise.resolve();
    });
});

test('비슷한 줄이 있어도 필요한 줄은 넣고, 두 번 실행해도 늘어나지 않는다', async () =>
{
    await WithTempDirectory((Directory) =>
    {
        const Git = GitManager.GetInstance();
        const Context = CreateContext(Directory, 'wxt-browser-extension');

        // ".env.example"에는 ".env"라는 글자가 들어 있지만 환경값 파일을 막는 줄이 아니다.
        fs.writeFileSync(path.join(Directory, '.gitignore'), '!.env.example\nlogs\n');
        Git.EnsureGitignoreEntries(Context);

        const First = ReadLines(Directory);

        assert.ok(First.includes('.env*'));
        assert.ok(First.includes('log/'));
        assert.ok(First.includes('web-ext.config.ts'));

        Git.EnsureGitignoreEntries(Context);
        assert.deepEqual(ReadLines(Directory), First);

        return Promise.resolve();
    });
});

test('데스크톱 앱은 빌드 결과물 폴더를 Git에 넣지 않는다', async () =>
{
    // Electron Forge의 템플릿이 .webpack을 빠뜨리는 버전이 있다. 빠지면 빌드 결과물이 커밋되고 린트 대상이 된다.
    await WithTempDirectory((Directory) =>
    {
        fs.writeFileSync(path.join(Directory, '.gitignore'), 'node_modules/\nout\nout/\n');
        GitManager.GetInstance().EnsureGitignoreEntries(CreateContext(Directory, 'electron-desktop'));

        const Lines = ReadLines(Directory);

        assert.ok(Lines.includes('.webpack/'));
        assert.equal(Lines.filter((Line) => Line === 'out/').length, 1);
        assert.equal(Lines.includes('.env*'), false);

        return Promise.resolve();
    });
});

test('다른 타입에는 브라우저 확장의 항목을 넣지 않는다', async () =>
{
    await WithTempDirectory((Directory) =>
    {
        GitManager.GetInstance().EnsureGitignoreEntries(CreateContext(Directory, 'flutter-desktop'));

        assert.deepEqual(ReadLines(Directory), ['# project-bootstrap managed', 'log/']);

        return Promise.resolve();
    });
});
