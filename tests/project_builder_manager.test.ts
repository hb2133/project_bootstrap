// 프로젝트 타입마다 그 타입을 만드는 클래스(project_builder_manager/builders)의 짜임.
// 상위 클래스(ProjectBuilder)가 단계를 정하고, 타입의 클래스가 모든 단계를 오버라이드한다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { DefaultWxtUiEntry } from '@/core/config/RuntimeProfile';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import { GenerationValidationError } from '@/managers/generation_manager/GenerationErrors';
import { ProjectBuilderManager } from '@/managers/project_builder_manager/ProjectBuilderManager';
import { CreateRequest, EngineRoot } from './EngineTestSupport';

const Builders = ProjectBuilderManager.GetInstance();
// 상위 클래스가 정한 단계. GenerationManager가 이 순서로 부른다.
const Steps = ['Validate', 'InitFramework', 'WriteScaffold', 'PostProcess', 'ApplyAddons', 'CopyDocuments', 'InitRepository', 'Verify'];

test('타입의 클래스는 타입의 데이터와 같은 타입을 같은 순서로 가진다', () =>
{
    // 타입을 늘릴 때 클래스, 데이터, 템플릿 폴더 중 하나를 빠뜨리면 여기서 드러난다.
    assert.deepEqual(Builders.ListBuilders().map((Builder) => Builder.Id), ProjectTypeDataManager.GetInstance().Keys);
});

test('타입의 클래스는 모든 단계를 오버라이드한다', () =>
{
    // 다를 것이 없는 단계도 오버라이드해서 상위를 부른다. 타입의 파일 하나만 열어도 단계가 모두 보이게 하려는 것이다.
    for (const Builder of Builders.ListBuilders())
    {
        const Own = Object.getOwnPropertyNames(Object.getPrototypeOf(Builder));

        assert.deepEqual(Steps.filter((Step) => Own.includes(Step) === false), [], Builder.Id);
    }
});

test('타입의 클래스는 실행하는 명령을 필드로 보여 준다', () =>
{
    for (const Builder of Builders.ListBuilders())
    {
        // 초기화 명령은 프로젝트 이름의 자리를 가진다. 프레임워크 도구가 그 이름으로 폴더를 만든다.
        assert.ok(Builder.InitCommand.includes('{project_name}'), Builder.Id);
        assert.ok(Builder.VerifyCommands.length > 0, Builder.Id);
    }
});

test('명령 위에 적은 원형은 그 명령과 같다', () =>
{
    // 원형("// > " 줄)은 사람이 읽는 것이라 컴파일러가 보지 않는다. 명령을 고치고 원형을 두고 가면 여기서 드러난다.
    const BuildersRoot = path.join(EngineRoot, 'src', 'managers', 'project_builder_manager', 'builders');
    const PrototypesAbove = (Lines: string[], Index: number) =>
    {
        const Found: string[] = [];

        for (let Line = Index - 1; Line >= 0 && Lines[Line].trim().startsWith('// > '); Line -= 1)
        {
            Found.unshift(Lines[Line].trim().slice('// > '.length));
        }

        return Found;
    };

    for (const Builder of Builders.ListBuilders())
    {
        const Lines = fs.readFileSync(path.join(BuildersRoot, `${Builder.constructor.name}.ts`), 'utf8').split('\n');
        const InitAt = Lines.findIndex((Line) => Line.includes('public readonly InitCommand = '));
        const VerifyAt = Lines.findIndex((Line) => Line.includes('public readonly VerifyCommands = '));

        assert.deepEqual(PrototypesAbove(Lines, InitAt), [Builder.InitCommand.join(' ').split('{project_name}').join('<프로젝트 이름>')], Builder.Id);
        assert.deepEqual(PrototypesAbove(Lines, VerifyAt), Builder.VerifyCommands.map((Command) => Command.join(' ')), Builder.Id);
    }

    // 배열이 글자로만 된 명령은 원형과 글자 단위로 맞춘다. 실행할 때 정해지는 값(<...>)이 든 원형은 사람이 본다.
    for (const File of fs.readdirSync(BuildersRoot).filter((Name) => Name.endsWith('.ts')))
    {
        const Lines = fs.readFileSync(path.join(BuildersRoot, File), 'utf8').split('\n');

        Lines.forEach((Line, Index) =>
        {
            const Literal = /RunCommand\(Context, '[^']*', \[((?:'[^']*'(?:, )?)+)\]\)/.exec(Line);
            const Prototype = PrototypesAbove(Lines, Index);

            if (Line.includes('RunCommand(Context') && Line.includes('protected') === false)
            {
                assert.equal(Prototype.length, 1, `${File}:${Index + 1} 원형이 없다`);
            }

            if (Literal != null && Prototype[0].includes('<') === false)
            {
                const Command = Array.from(Literal[1].matchAll(/'([^']*)'/g)).map((Match) => Match[1]).join(' ');

                assert.equal(Prototype[0].split('"').join(''), Command, `${File}:${Index + 1}`);
            }
        });
    }
});

test('화면(Screen) 선택은 브라우저 확장만 받는다', () =>
{
    for (const Builder of Builders.ListBuilders())
    {
        const Request = CreateRequest({ ProjectType: Builder.Id, WxtUiEntry: 'sidepanel' });

        // 기본 화면이면 어느 타입이든 통과한다.
        Builder.Validate(CreateRequest({ ProjectType: Builder.Id, WxtUiEntry: DefaultWxtUiEntry }));

        if (Builder.Id === 'wxt-browser-extension')
        {
            Builder.Validate(Request);
        }
        else
        {
            assert.throws(() => Builder.Validate(Request), GenerationValidationError, Builder.Id);
        }
    }
});

test('없는 타입의 클래스를 찾으면 멈춘다', () =>
{
    assert.throws(() => Builders.FindBuilder('no-such-type'), /no-such-type/);
});
