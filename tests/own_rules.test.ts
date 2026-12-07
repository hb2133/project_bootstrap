// 이 도구의 코드가 자기 규칙 문서(AgentWorks/docs/project-rules)를 지키는지를 파일의 모양으로 본다.
// 볼 수 있는 것은 파일의 자리와 선언의 종류뿐이다. 책임을 맞게 나눴는지는 사람이 본다.
// 여기 있는 것은 2026-10-10에 규칙을 바꾸면서 코드를 맞춘 자리다. 그 자리가 되돌아가지 않게 둔다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { EngineRoot } from './EngineTestSupport';

const SourceRoot = path.join(EngineRoot, 'src');

function ListSources(Directory: string): string[]
{
    return fs.readdirSync(Directory, { withFileTypes: true }).flatMap((Entry) =>
    {
        const FullPath = path.join(Directory, Entry.name);

        if (Entry.isDirectory())
        {
            return ListSources(FullPath);
        }

        return /\.tsx?$/.test(Entry.name) ? [path.relative(SourceRoot, FullPath).split(path.sep).join('/')] : [];
    });
}

const Sources = ListSources(SourceRoot);
const ReadLines = (RelativePath: string) => fs.readFileSync(path.join(SourceRoot, RelativePath), 'utf8').split(/\r?\n/);
// 파일의 맨 바깥에 선언한 함수. 타입 안의 함수 모양(() => void)은 들여쓰기 안에 있어서 걸리지 않는다.
const FunctionLines = (Lines: string[]) => Lines.filter((Line) =>
    /^(export )?(async )?function /.test(Line) || /^(export )?const \w+ = (async )?\(.*=>/.test(Line));

test('Manager에 State 파일이 없다', () =>
{
    assert.deepEqual(Sources.filter((File) => /^managers\/.*State\.ts$/.test(File)), []);
});

// Panel의 상태는 Section마다 정의 파일 하나와, 그것을 모은 Panel의 정의 파일 하나다. 모두 controller/state/에 둔다.
// 정의(모양과 처음 값)만 두고, 바꾸는 길은 Controller의 UIState 파일(setter 묶음 UIStateEdit)이다.
test('Panel의 state/ 폴더에는 State 파일만 있고 함수가 없다', () =>
{
    const StateFiles = Sources.filter((File) => /^panels\/.+\/controller\/state\//.test(File));

    assert.ok(StateFiles.length > 0);
    StateFiles.forEach((File) =>
    {
        assert.match(File, /\/controller\/state\/[A-Z][A-Za-z0-9]*State\.ts$/, File);
        assert.deepEqual(FunctionLines(ReadLines(File)), [], File);
    });
});

// setter는 받은 값을 그 칸에 기록하기만 한다. 조건(늦게 온 답 버리기, 함께 바뀌어야 하는 칸 맞추기)은 Action이 판단한다.
// 목록 칸에서 받은 키의 항목을 빼는 것(`filter`)은 기록이라 여기서 보지 않는다.
test('Panel의 UIStateEdit setter에는 조건이 없다', () =>
{
    const UIStateFiles = Sources.filter((File) => /^panels\/.+\/controller\/[^/]+UIState\.ts$/.test(File));

    assert.ok(UIStateFiles.length > 0);
    UIStateFiles.forEach((File) =>
    {
        const Lines = ReadLines(File);
        const Start = Lines.findIndex((Line) => /^export function Create\w+UIStateEdit\(/.test(Line));
        const End = Lines.findIndex((Line, Index) => Index > Start && Line === '}');

        assert.ok(Start >= 0 && End > Start, File);
        assert.deepEqual(Lines.slice(Start, End).filter((Line) => /\bif \(|\bswitch \(| \? | \?\? | && | \|\| /.test(Line)), [], File);
    });
});

// Action은 동사 하나에 파일 하나이고, 모두 그 화면의 기능 영역 폴더에 든다.
test('Panel의 Action 파일은 actions/<영역>/ 아래에 있다', () =>
{
    const ActionFiles = Sources.filter((File) => /^panels\/.+\/controller\/actions\//.test(File));

    assert.ok(ActionFiles.length > 0);
    ActionFiles.forEach((File) => assert.match(File, /\/controller\/actions\/[a-z][a-z0-9_]*\/[A-Z][A-Za-z0-9]*Action\.ts$/, File));
});

test('Panel의 Types 파일에는 선언만 있다', () =>
{
    const TypesFiles = Sources.filter((File) => /^panels\/.+\/controller\/[^/]+Types\.ts$/.test(File));

    assert.ok(TypesFiles.length > 0);
    TypesFiles.forEach((File) =>
    {
        const Lines = ReadLines(File);

        // 값을 가져오지 않는다. 다른 파일의 값으로 만드는 목록과 초기값을 여기에 둘 수 없게 된다.
        assert.deepEqual(Lines.filter((Line) => /^import (?!type )/.test(Line)), [], File);
        assert.deepEqual(FunctionLines(Lines), [], File);
        // State와 UIState 파일은 Types를 가져온다. 거꾸로 가져오면 서로 가져오게 되므로, Action의 Context 자료형은 UIState 파일에 둔다.
        assert.deepEqual(Lines.filter((Line) => /from '@\/panels\/.+\/controller\/(?:state\/|[^/']+UIState')/.test(Line)), [], File);
    });
});

test('define의 파일은 다른 계층을 가져오지 않고 함수가 없다', () =>
{
    assert.ok(fs.existsSync(path.join(SourceRoot, 'define')));
    Sources.filter((File) => File.startsWith('define/')).forEach((File) =>
    {
        const Lines = ReadLines(File);

        assert.match(File, /^define\/[A-Z]\w*Types\.ts$/);
        assert.deepEqual(Lines.filter((Line) => /^import /.test(Line)), [], File);
        assert.deepEqual(FunctionLines(Lines), [], File);
    });
});

test('Manager를 쓰는 자리에서 new로 만들지 않는다', () =>
{
    const Found = Sources.flatMap((File) => ReadLines(File)
        .filter((Line) => /\bnew [A-Z][A-Za-z]*Manager\(/.test(Line))
        .map((Line) => `${File}: ${Line.trim()}`));

    assert.deepEqual(Found, []);
});

test('AppShell은 Panel을 가져오지 않는다', () =>
{
    // 첫 BasePanel은 App.tsx가 골라 AppShell의 자식으로 넣는다.
    const ShellFiles = Sources.filter((file) => file.startsWith('app/frontend/shell/'));
    const Found = ShellFiles.flatMap((file) => ReadLines(file)
        .filter((line) => /^import .*from '@\/panels\//.test(line))
        .map((line) => `${file}: ${line.trim()}`));

    assert.ok(ShellFiles.length > 0);
    assert.deepEqual(Found, []);
    assert.ok(ReadLines('app/frontend/App.tsx').some((line) => /^import .*from '@\/panels\/base\//.test(line)));
});

test('core는 Manager를 가져오지 않는다', () =>
{
    const Found = Sources.filter((File) => File.startsWith('core/')).flatMap((File) => ReadLines(File)
        // 여러 줄로 쓴 import는 마지막 줄에만 from이 있으므로, 줄의 어디에 있든 잡는다.
        .filter((Line) => /\bfrom\s+'@\/managers\//.test(Line))
        .map((Line) => `${File}: ${Line.trim()}`));

    assert.deepEqual(Found, []);
});

test('데이터 Manager 폴더에 그 데이터의 자료형 파일이 있다', () =>
{
    const DataManagers = Sources.filter((File) => /^managers\/data\/[^/]+\/[^/]+DataManager\.ts$/.test(File));

    assert.ok(DataManagers.length > 0);
    DataManagers.forEach((File) =>
    {
        const Text = ReadLines(File).join('\n');
        const DataName = path.basename(File, 'DataManager.ts');
        // 묶음 데이터는 객체 하나의 타입을, 표는 행 클래스를 옆에 둔다.
        const Expected = Text.includes('extends JsonDataManager') ? `${DataName}DataTypes.ts` : `${DataName}Row.ts`;

        assert.ok(Sources.includes(`${path.posix.dirname(File)}/${Expected}`), `${File} -> ${Expected}`);
    });
});

test('화면으로 가는 이벤트는 Manager만 보내고, 구독하는 호출은 구독 Controller에만 있다', () =>
{
    // 보내는 호출(this.Emit)은 managers 아래에만 있다.
    const Emitters = Sources.filter((File) => ReadLines(File).some((Line) => /\bthis\.Emit\(/.test(Line)));

    assert.ok(Emitters.length > 0);
    assert.deepEqual(Emitters.filter((File) => File.startsWith('managers/') === false), []);

    // 구독하는 함수를 부르는 것은 Panel의 구독 Controller뿐이다. 메인 Controller와 Action은 부르지 않는다. 그 함수를 내놓는 파일은 뺀다.
    const Subscribers = Sources.filter((File) => File !== 'managers/process_bridge/ProcessBridgeRemote.ts'
        && ReadLines(File).some((Line) => /\bSubscribeRemoteEvent\b/.test(Line)));

    assert.ok(Subscribers.length > 0);
    assert.deepEqual(Subscribers.filter((File) => /^panels\/.+\/controller\/[^/]+SubscriptionController\.ts$/.test(File) === false), []);
});

test('구독 Controller는 상태를 갖지 않고, 메인 Controller가 부른다', () =>
{
    const Controllers = Sources.filter((File) => /^panels\/.+\/controller\/[^/]+SubscriptionController\.ts$/.test(File));

    assert.ok(Controllers.length > 0);
    Controllers.forEach((File) =>
    {
        const Name = path.basename(File, '.ts');
        const Main = `${path.posix.dirname(File)}/${Name.replace(/SubscriptionController$/, 'Controller')}.ts`;

        assert.deepEqual(ReadLines(File).filter((Line) => /\buse(?:State|Reducer|Ref)\b/.test(Line)), [], File);
        assert.ok(ReadLines(Main).some((Line) => new RegExp(`\\bUse${Name}\\(`).test(Line)), `${Main}이 Use${Name}을 부르지 않는다`);
    });
});

test('명령 Manager는 managers/command 아래에만 있고, 화면 쪽은 그 클래스를 값으로 가져오지 않는다', () =>
{
    const CommandManagers = Sources.filter((File) => ReadLines(File).some((Line) => /^export (?:abstract )?class \w+ extends (?:Task)?CommandManager\b/.test(Line)));

    assert.ok(CommandManagers.length > 0);
    assert.deepEqual(CommandManagers.filter((File) => File.startsWith('managers/command/') === false), []);

    const ValueImports = Sources
        .filter((File) => File.startsWith('panels/') || File.startsWith('app/frontend/'))
        .flatMap((File) => ReadLines(File)
            .filter((Line) => /^import (?!type ).*from '@\/managers\/command\//.test(Line))
            .map((Line) => `${File}: ${Line.trim()}`));

    assert.deepEqual(ValueImports, []);
});

test('명령 Manager는 core의 외부 연동 코드를 직접 부르지 않는다', () =>
{
    // 일은 그 일을 맡은 Manager에게 시킨다. 시작 코드의 화면 조작(ScreenCommandManager -> ScreenOperator)만 예외다.
    const Found = Sources
        .filter((File) => File.startsWith('managers/command/'))
        .flatMap((File) => ReadLines(File)
            .filter((Line) => /\bfrom\s+'@\/core\/(?:infra|services)\//.test(Line))
            .map((Line) => `${File}: ${Line.trim()}`));

    assert.ok(Found.length > 0);
    Found.forEach((Line) => assert.match(Line, /^managers\/command\/screen_command_manager\/ScreenCommandManager\.ts: import .* from '@\/core\/infra\/ScreenOperator';$/, Line));
});

test('명령 Manager의 메서드를 부르는 것은 명령을 넘기는 파일뿐이다', () =>
{
    // 다른 Manager, Controller, Action이 명령 Manager를 얻어 쓰지 않는다. 등록 목록과 넘기는 함수만 그 클래스를 안다.
    const Users = Sources
        .filter((File) => File.startsWith('managers/command/') === false)
        .flatMap((File) => ReadLines(File)
            .filter((Line) => /\b\w+CommandManager\.GetInstance\(\)/.test(Line))
            .map((Line) => `${File}: ${Line.trim()}`));

    assert.deepEqual(Users, []);
});
