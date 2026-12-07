// 타입별 시작 파일은 타입 데이터의 scaffold_files 한 곳에서 나온다. 스캐폴드 단계와 starter 정리 코드가 같은 내용을 쓴다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import { SayMessage } from '@/core/localization/MessageTable';
import { Strings } from '@/core/localization/Strings';
import { GenerationValidationError } from '@/managers/generation_manager/GenerationErrors';
import type { GenerationContext } from '@/managers/generation_manager/GenerationManagerTypes';
import { ProjectNamePlaceholder, ScaffoldManager } from '@/managers/scaffold_manager/ScaffoldManager';
import { CreateRequest, EngineRoot, RunScaffoldStep, WithTempDirectory } from './EngineTestSupport';

const TypeData = ProjectTypeDataManager.GetInstance();

function CreateContext(ProjectType: string, ProjectRoot: string, Overrides: { DryRun?: boolean } = {}): GenerationContext
{
    return {
        EngineRoot,
        Request: CreateRequest({
            ProjectType, ProjectName: path.basename(ProjectRoot), TargetPath: path.dirname(ProjectRoot), InitFramework: true, ...Overrides,
        }),
        ProjectRoot,
        Runner: { Run: () => Promise.resolve(), ThrowIfCancelled: () => undefined },
        Log: () => undefined,
        Emit: () => undefined,
        Warn: () => undefined,
    };
}

test('시작 파일 안의 프로젝트 이름 자리는 입력한 이름으로 바뀐다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Root = path.join(Directory, 'My App');
        const Context = CreateContext('electron-desktop', Root);

        RunScaffoldStep(Context);

        const Html = fs.readFileSync(path.join(Root, 'src', 'index.html'), 'utf8');

        assert.match(Html, /<title>My App<\/title>/);
        assert.equal(Html.includes(ProjectNamePlaceholder), false);
    });
});

test('정리 코드가 템플릿의 파일을 바꿀 때는 타입 데이터의 내용으로 덮어쓴다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Root = path.join(Directory, 'my-web');
        const Context = CreateContext('nodejs-front', Root);
        const PagePath = path.join(Root, 'src', 'app', 'page.tsx');

        fs.mkdirSync(path.dirname(PagePath), { recursive: true });
        fs.writeFileSync(PagePath, 'starter\n');
        // 스캐폴드 단계는 이미 있는 파일을 덮어쓰지 않는다.
        RunScaffoldStep(Context);
        assert.equal(fs.readFileSync(PagePath, 'utf8'), 'starter\n');

        ScaffoldManager.GetInstance().WriteScaffoldFile(Context, TypeData.GetInfo('nodejs-front').ScaffoldFiles, 'src/app/page.tsx');
        assert.match(fs.readFileSync(PagePath, 'utf8'), /import \{ Strings \} from '@\/core\/localization\/Strings';/);

        // 타입 데이터에 없는 파일을 달라고 하면 조용히 넘기지 않는다.
        assert.throws(() => ScaffoldManager.GetInstance().WriteScaffoldFile(Context, TypeData.GetInfo('nodejs-front').ScaffoldFiles, 'src/app/missing.tsx'), (Problem: unknown) =>
        {
            assert.ok(Problem instanceof GenerationValidationError);
            assert.match(SayMessage(Strings.GenerationMessages, Problem.Reason), /nodejs-front \/ src\/app\/missing\.tsx/);

            return true;
        });
    });
});

test('dry-run에서는 시작 파일을 쓰지 않는다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Root = path.join(Directory, 'my-web');

        ScaffoldManager.GetInstance().WriteScaffoldFile(CreateContext('nodejs-front', Root, { DryRun: true }), TypeData.GetInfo('nodejs-front').ScaffoldFiles, 'src/app/page.tsx');
        assert.equal(fs.existsSync(Root), false);
    });
});

// 함수와 화살표 함수의 매개변수 목록에서 소문자로 시작하는 이름을 모두 찾는다.
// 매개변수 목록은 괄호 뒤에 본문("{")이나 "=>"가 오는 것으로 가린다. 호출의 인자나 객체의 키는 세지 않는다.
function ListLowercaseParameters(Content: string): string[]
{
    const ParameterList = /\(([^()]*)\)\s*(?::\s*[^={;]+?)?\s*(?:=>|\{)/g;
    const Found: string[] = [];

    for (const Match of Content.matchAll(ParameterList))
    {
        for (const Part of Match[1].split(','))
        {
            const Name = /^\s*(?:\.\.\.)?([A-Za-z_][A-Za-z0-9_]*)\s*\??\s*:/.exec(Part);

            if (Name != null && /^[a-z_]/.test(Name[1]))
            {
                Found.push(Name[1]);
            }
        }
    }

    return Found;
}

test('TypeScript 타입의 시작 코드는 매개변수 이름도 규칙 문서대로 PascalCase다', () =>
{
    // 규칙 문서는 식별자를 PascalCase로 쓰라고 한다. 시작 코드의 매개변수만 소문자였을 때,
    // 새 세션들이 문서와 시작 코드 가운데 서로 다른 쪽을 따라서 한 타입 안에서도 표기가 갈렸다.
    const TypeScriptTypes = ['nodejs-front', 'wxt-browser-extension', 'electron-desktop'];

    // 검사가 실제로 잡는지 먼저 본다. 첫 매개변수만 보던 때에는 둘째 이후가 소문자여도 통과했다.
    assert.deepEqual(ListLowercaseParameters('function A(Options: X, extra: string): void\n{\n}'), ['extra']);
    assert.deepEqual(ListLowercaseParameters('const B = (First: number, second: number) => First + second;'), ['second']);
    assert.deepEqual(ListLowercaseParameters('public Navigate(intent: AppRouteIntent): void\n    {\n    }'), ['intent']);
    assert.deepEqual(ListLowercaseParameters('function C(Props: PropsWithChildren)\n{\n    Call({ width: 1, height: 2 });\n}'), []);

    for (const ProjectType of TypeScriptTypes)
    {
        for (const FileSpec of TypeData.GetInfo(ProjectType).ScaffoldFiles)
        {
            if (/\.(ts|tsx)$/.test(FileSpec.path) === false)
            {
                continue;
            }

            // 내용이 타입 데이터에 바로 적힌 파일과, 타입 데이터가 가리키는 파일에 있는 것을 모두 본다.
            const Found = ListLowercaseParameters(ScaffoldManager.GetInstance().ReadScaffoldSource(EngineRoot, FileSpec));

            assert.deepEqual(Found, [], `${ProjectType}의 ${FileSpec.path}에 소문자로 시작하는 매개변수가 있다`);
        }
    }
});
