// 웹 앱(Next.js) 프로젝트를 만든 뒤의 정리: 시작 화면, AppShell, 타입 검사 스크립트.
// 프레임워크 초기화는 네트워크가 필요하므로, create-next-app이 만든 것과 같은 모양의 폴더를 놓고 정리 단계만 돌린다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import type { GenerationContext } from '@/managers/generation_manager/GenerationManagerTypes';
import { NodejsFront } from '@/managers/project_builder_manager/builders/NodejsFront';
import { NextTypecheckScript } from '@/managers/project_builder_manager/builders/NodejsFrontSupport';
import { CreateRequest, EngineRoot, ListScaffoldPaths, RunScaffoldStep, WithTempDirectory } from './EngineTestSupport';

const TypeData = ProjectTypeDataManager.GetInstance();
const WebApp = new NodejsFront();
// 태그 사이에 글자를 직접 적은 자리. 예: <p>Hello</p>
const TextInMarkup = />[^<>{}\n]*[A-Za-z][^<>{}\n]*<\//;

function CreateContext(ProjectRoot: string): GenerationContext
{
    return {
        EngineRoot,
        Request: CreateRequest({ ProjectType: 'nodejs-front', ProjectName: 'my-web', TargetPath: path.dirname(ProjectRoot), InitFramework: true }),
        ProjectRoot,
        Runner: { Run: () => Promise.resolve(), ThrowIfCancelled: () => undefined },
        Log: () => undefined,
        Emit: () => undefined,
        Warn: () => undefined,
    };
}

// create-next-app이 만드는 것 가운데 정리 단계가 보는 파일.
function WriteStarter(Root: string): void
{
    fs.mkdirSync(path.join(Root, 'src', 'app'), { recursive: true });
    fs.writeFileSync(path.join(Root, 'package.json'), JSON.stringify({ name: 'my-web', scripts: { dev: 'next dev', lint: 'eslint' } }));
    fs.writeFileSync(path.join(Root, 'src', 'app', 'layout.tsx'), 'export default function RootLayout() { return <html lang="en"><body>Next.js layout</body></html>; }\n');
    fs.writeFileSync(path.join(Root, 'src', 'app', 'page.tsx'), 'export default function Home() { return <main>Next.js starter</main>; }\n');
    fs.writeFileSync(path.join(Root, 'README.md'), 'Deploy on Vercel\n');
}

test('layout이 AppShell을 "@/" 경로로 가져와 올리고, page는 첫 BasePanel이 들어올 자리다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Root = path.join(Directory, 'my-web');
        const Context = CreateContext(Root);
        const Read = (File: string) => fs.readFileSync(path.join(Root, File), 'utf8');

        WriteStarter(Root);
        RunScaffoldStep(Context);
        await WebApp.PostProcess(Context);

        // 규칙 문서: src 아래는 "@/" 경로로 가져오고, 상대 경로는 같은 폴더의 파일에만 쓴다.
        // AppShell은 route가 바뀌어도 남아야 하므로 page가 아니라 layout이 올린다.
        assert.equal(Read('src/app/layout.tsx').includes('Next.js layout'), false);
        assert.match(Read('src/app/layout.tsx'), /import \{ AppShell \} from '@\/app\/shell\/AppShell';/);
        assert.match(Read('src/app/layout.tsx'), /<AppShell>\{Props\.children\}<\/AppShell>/);
        assert.match(Read('src/app/layout.tsx'), /import '\.\/globals\.css';/);
        assert.equal(Read('src/app/page.tsx').includes('Next.js starter'), false);
        assert.equal(Read('src/app/page.tsx').includes('AppShell'), false);
        // 웹 앱의 AppShell은 받은 것을 그대로 그리는 껍데기다. 자리 표시 글은 page가 문자열 파일에서 읽어 보여 준다.
        assert.match(Read('src/app/shell/AppShell.tsx'), /export function AppShell\(Props: PropsWithChildren\)/);
        assert.match(Read('src/app/page.tsx'), /import \{ Strings \} from '@\/core\/localization\/Strings';/);
        // 화면에 보이는 글과 문서의 제목은 문자열 파일에 있다. 제목은 프로젝트 이름이다.
        assert.match(Read('src/core/localization/Strings.ts'), /Title: 'my-web',/);
        assert.equal(TextInMarkup.test(Read('src/app/page.tsx')), false);
        // create-next-app의 README는 다른 배포 서비스를 안내한다. 명령만 적은 것으로 바꾼다.
        assert.equal(Read('README.md').includes('Vercel'), false);
        assert.match(Read('README.md'), /^# my-web\n/);
        assert.deepEqual(JSON.parse(Read('package.json')).scripts, { dev: 'next dev', lint: 'eslint', typecheck: NextTypecheckScript });
    });
});

test('생성 명령은 시작 코드에 영향을 주는 선택을 모두 적는다', () =>
{
    // create-next-app의 --yes는 적지 않은 선택을 그 PC에 저장된 값으로 채운다. 적어 두지 않으면 PC마다 시작 코드가 달라진다.
    const Command = WebApp.InitCommand;

    ['--ts', '--app', '--src-dir', '--eslint', '--tailwind', '--no-react-compiler', '--cache-components', '--agents-md', '--empty', '--use-npm']
        .forEach((Option) => assert.ok(Command.includes(Option), Option));
});

test('프레임워크 초기화를 꺼도 시작 파일은 같다', async () =>
{
    // 시작 파일의 내용은 타입 데이터 한 곳에만 있다. 정리 코드가 같은 파일을 따로 적으면 켰을 때와 껐을 때의 결과가 갈린다.
    await WithTempDirectory(async (Directory) =>
    {
        const WithFramework = path.join(Directory, 'on', 'my-web');
        const WithoutFramework = path.join(Directory, 'off', 'my-web');
        const OnContext = CreateContext(WithFramework);
        const OffContext = CreateContext(WithoutFramework);

        WriteStarter(WithFramework);
        RunScaffoldStep(OnContext);
        await WebApp.PostProcess(OnContext);
        RunScaffoldStep(OffContext);

        const Different = ListScaffoldPaths(OnContext).filter((File) =>
            fs.readFileSync(path.join(WithFramework, File), 'utf8') !== fs.readFileSync(path.join(WithoutFramework, File), 'utf8'));

        assert.deepEqual(Different, []);
    });
});

test('브라우저 확장과 데스크톱 앱의 AppShell은 같은 내용이고, 화면의 글은 어느 타입이든 문자열 파일에서 읽는다', () =>
{
    const Find = (Type: string, File: string) =>
        TypeData.GetInfo(Type).ScaffoldFiles.find((Spec) => Spec.path === File)?.content;
    const ExtensionShell = Find('wxt-browser-extension', 'src/app/shell/AppShell.tsx');

    // 자식이 없으면 자리 표시를 보여 준다. 웹 앱은 layout이 AppShell을 올리므로 자식이 늘 있어서 이 모양을 쓰지 않는다.
    assert.ok(ExtensionShell != null && ExtensionShell.includes('if (Props.children == null)'));
    assert.equal(Find('electron-desktop', 'src/app/frontend/shell/AppShell.tsx'), ExtensionShell);
    assert.equal(Find('nodejs-front', 'src/app/shell/AppShell.tsx')?.includes('Props.children == null'), false);

    // 시작 코드의 화면 파일에 글자가 직접 적혀 있지 않다 (규칙 문서: 사용자에게 보이는 문자열은 core/localization에 둔다).
    for (const [type, files] of Object.entries({
        'nodejs-front': ['src/app/page.tsx', 'src/app/layout.tsx', 'src/app/shell/AppShell.tsx'],
        'wxt-browser-extension': ['src/app/shell/AppShell.tsx'],
        'electron-desktop': ['src/app/frontend/App.tsx', 'src/app/frontend/shell/AppShell.tsx'],
    }))
    {
        files.forEach((File) => assert.equal(TextInMarkup.test(Find(type, File) ?? ''), false, `${type} / ${File}`));
        assert.ok(Find(type, 'src/core/localization/Strings.ts')?.includes("Description: 'Panel-Section bootstrap shell.'"), type);
    }

    for (const Type of ['flutter-desktop', 'flutter-mobile'])
    {
        assert.equal(/Text\('/.test(Find(Type, 'lib/app/shell/app_shell.dart') ?? ''), false, Type);
        assert.ok(Find(Type, 'lib/core/localization/strings.dart')?.includes("ShellDescription = 'Panel-Section bootstrap shell.'"), Type);
    }
});
