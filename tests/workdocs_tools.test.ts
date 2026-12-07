// 새 프로젝트에 들어가는 WorkDocs 템플릿. 에이전트는 이 템플릿을 복사하고 자리표시를 바꿔 새 작업을 만든다.
// 안내 문서(WorkDocs/README.md)가 바꾸라고 하는 자리표시가 템플릿에 그대로 있어야 한다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { CreateRequest, RunGeneration, WithTempDirectory } from './EngineTestSupport';

test('WorkDocs 템플릿에는 새 작업을 만들 때 바꿀 자리가 있다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        await RunGeneration(CreateRequest({ TargetPath: Directory }));

        const Templates = path.join(Directory, 'probe', 'AgentWorks', 'WorkDocs', 'templates');
        const Read = (File: string) => fs.readFileSync(path.join(Templates, File), 'utf8');
        const TodoPlaceholder = 'TODO_01_첫번째_TODO_이름으로_교체';

        // Meta.md는 "Key: Value" 줄로 되어 있다. 검색으로 작업을 찾을 수 있게 하려는 것이다.
        assert.deepEqual(Read('work-root/Meta.md').split('\n'), ['# Meta', '', 'Title: 작업 제목으로 교체', 'Type: cooperation', 'Tags:', 'Status: in_progress', '']);
        assert.equal(Read('work-root/README.md').split('\n')[0], '# Work Root');
        assert.ok(Read('work-root/TODO.md').includes(TodoPlaceholder));
        assert.ok(Read('todo/review/README.md').includes(`Todo: ${TodoPlaceholder}`));
        assert.deepEqual(fs.readdirSync(path.join(Templates, 'todo')).sort(), ['Checklist.md', 'Task.md', 'review']);

        // 안내 문서의 3절이 바꾸라고 하는 자리표시가 템플릿의 것과 같다.
        const Guide = fs.readFileSync(path.join(Directory, 'probe', 'AgentWorks', 'WorkDocs', 'README.md'), 'utf8');

        ['`# Work Root`', `\`${TodoPlaceholder}\``, '`작업 제목으로 교체`'].forEach((Placeholder) => assert.ok(Guide.includes(Placeholder), Placeholder));
    });
});
