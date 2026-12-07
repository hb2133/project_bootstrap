// 프로젝트를 다 만든 뒤 타입 자체의 검증 명령을 실행하는 단계.
// starter나 여기서 넣은 도구가 바뀌어 방금 만든 프로젝트가 자기 검사를 통과하지 못할 때, 만든 직후에 드러나게 한다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { CommandFailedError } from '@/core/infra/ProcessErrors';
import type { CommandRunner } from '@/core/infra/ProcessRunner';
import type { GenerationWarning } from '@/define/MessageTypes';
import type { GenerationContext, GenerationRequest } from '@/managers/generation_manager/GenerationManagerTypes';
import { CatalogManager } from '@/managers/process_bridge/catalog_manager/CatalogManager';
import { ProjectBuilderManager } from '@/managers/project_builder_manager/ProjectBuilderManager';
import { CreateRequest, EngineRoot, RunGeneration, WithTempDirectory } from './EngineTestSupport';

const Builders = ProjectBuilderManager.GetInstance();
const WxtType = 'wxt-browser-extension';

function CreateContext(Runner: CommandRunner, Overrides: Partial<GenerationRequest>): GenerationContext
{
    return {
        EngineRoot,
        Request: CreateRequest({ ProjectType: WxtType, TargetPath: 'C:/unused', InitFramework: true, ...Overrides }),
        ProjectRoot: 'C:/unused/probe',
        Runner,
        Log: () => undefined,
        Emit: () => undefined,
        Warn: () => undefined,
    };
}

function CreateRunner(Commands: string[][], ExitCode: number | null): CommandRunner
{
    return {
        Run: (Command: string[]) =>
        {
            Commands.push(Command);

            return ExitCode == null ? Promise.resolve() : Promise.reject(new CommandFailedError(Command, ExitCode));
        },
        ThrowIfCancelled: () => undefined,
    };
}

test('브라우저 확장은 만든 직후에 린트를 돌려 확인한다', () =>
{
    assert.deepEqual(Builders.FindBuilder(WxtType).VerifyCommands, [['npm', 'run', 'lint']]);
});

test('목록에는 타입 자체의 검증 명령이 함께 나온다', () =>
{
    // 화면이 진행 단계에 "만든 뒤 검증"을 보여줄지, 무엇을 돌리는지 정하는 데 쓴다.
    const Catalog = CatalogManager.GetInstance().BuildCatalog(EngineRoot, 'C:/unused');

    assert.deepEqual(Catalog.VerifyCommandsByType, {
        'nodejs-front': ['npm run lint', 'npm run typecheck'],
        [WxtType]: ['npm run lint'],
        'electron-desktop': ['npm run lint', 'npx tsc --noEmit'],
        'flutter-desktop': ['dart analyze --fatal-infos', 'flutter test'],
        'flutter-mobile': ['dart analyze --fatal-infos', 'flutter test'],
    });
});

test('검증 단계는 애드온이 없어도 맨 마지막에 실행된다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Outcome = await RunGeneration(CreateRequest({
            ProjectType: WxtType, TargetPath: Directory, DryRun: true, InitFramework: true, Git: true,
        }));
        const Output = Outcome.Lines.join('\n');

        assert.deepEqual(Outcome.Steps.slice(-4), ['Git:started', 'Git:finished', 'Verify:started', 'Verify:finished']);
        assert.match(Output, /프로젝트 검증 실행: npm run lint/);
        assert.match(Output, /- 통과한 검증 명령:\n {2}- npm run lint/);
        assert.match(Output, /ESLint 구성 추가: eslint\.config\.mjs/);
        // 린트 도구는 버전을 정해 두지 않고 최신을 넣는다.
        assert.match(Output, /의존성 설치: npm install -D @eslint\/js@latest eslint@latest eslint-plugin-react-hooks@latest globals@latest typescript-eslint@latest/);
    });
});

test('애드온을 넣은 뒤에는 브라우저 확장에서만 최신 린트 도구를 한 번 더 확인한다', async () =>
{
    const Commands: string[][] = [];
    const Runner = CreateRunner(Commands, null);
    // 고른 애드온이 없어도 애드온 단계의 일은 명령을 하나도 실행하지 않는다. 남는 것은 브라우저 확장이 더한 린트 확인뿐이다.
    const ApplyAddons = (Context: GenerationContext) => Builders.FindBuilder(Context.Request.ProjectType).ApplyAddons(Context);

    await ApplyAddons(CreateContext(Runner, { ProjectType: 'nodejs-front' }));
    await ApplyAddons(CreateContext(Runner, { InitFramework: false }));
    await ApplyAddons(CreateContext(Runner, { UseExistingRoot: true }));
    await ApplyAddons(CreateContext(Runner, { DryRun: true }));
    assert.deepEqual(Commands, []);

    await ApplyAddons(CreateContext(Runner, {}));
    assert.deepEqual(Commands, [['npm', 'run', 'lint']]);
});

test('린트를 넣지 않은 프로젝트에서는 타입의 검증을 실행하지 않는다', async () =>
{
    // 린트는 starter를 정리할 때 넣는다. 프레임워크를 초기화하지 않았거나 기존 폴더에 추가할 때는 정리하지 않는다.
    await WithTempDirectory(async (Directory) =>
    {
        const WithoutInit = await RunGeneration(CreateRequest({
            ProjectType: WxtType, TargetPath: Directory, DryRun: true, InitFramework: false,
        }));
        const Reused = await RunGeneration(CreateRequest({
            ProjectType: WxtType, TargetPath: Directory, DryRun: true, InitFramework: true, UseExistingRoot: true,
        }));
        const WebApp = await RunGeneration(CreateRequest({
            ProjectType: 'nodejs-front', TargetPath: Directory, DryRun: true, InitFramework: true,
        }));

        assert.equal(WithoutInit.Steps.includes('Verify:started'), false);
        assert.equal(Reused.Steps.includes('Verify:started'), false);
        // 웹 앱도 layout과 page를 바꿔 쓰므로 만든 직후에 문서의 완료 기준 둘을 돌린다.
        assert.equal(WebApp.Steps.includes('Verify:started'), true);
        assert.match(WebApp.Lines.join('\n'), /- 통과한 검증 명령:\n {2}- npm run lint\n {2}- npm run typecheck/);
    });
});

test('타입의 검증이 통과하지 않으면 애드온이 아니라 프로젝트 기본 구성의 것으로 경고에 남긴다', async () =>
{
    const Commands: string[][] = [];
    const Warnings: GenerationWarning[] = [];
    const Wxt = Builders.FindBuilder(WxtType);
    const Context: GenerationContext = { ...CreateContext(CreateRunner(Commands, 1), {}), Warn: (Warning) => { Warnings.push(Warning); } };

    assert.equal(Wxt.IsStarterManaged(Context), true);
    assert.deepEqual(await Wxt.Verify(Context), []);
    assert.deepEqual(Warnings, [{ Key: 'VerifyFailed', Addon: null, Command: 'npm run lint', ExitCode: 1 }]);
    assert.deepEqual(Commands, [['npm', 'run', 'lint']]);
});

test('검증 명령 하나가 통과하지 않아도 나머지 검증 명령을 끝까지 돌린다', async () =>
{
    const Commands: string[][] = [];
    const Warnings: GenerationWarning[] = [];
    const Electron = Builders.FindBuilder('electron-desktop');
    const Context: GenerationContext = { ...CreateContext(CreateRunner(Commands, 1), { ProjectType: 'electron-desktop' }), Warn: (Warning) => { Warnings.push(Warning); } };

    assert.deepEqual(await Electron.Verify(Context), []);
    // 린트가 통과하지 않아도 타입 검사를 돌린다. 둘 다 경고로 남아, 만든 프로젝트의 에이전트가 무엇을 고칠지 안다.
    assert.deepEqual(Commands, Electron.VerifyCommands);
    assert.deepEqual(Warnings.map((Warning) => Warning.Key === 'VerifyFailed' ? Warning.Command : ''), Electron.VerifyCommands.map((Command) => Command.join(' ')));
});

test('검증 조건에 맞지 않으면 명령을 실행하지 않는다', async () =>
{
    const Commands: string[][] = [];
    const Runner = CreateRunner(Commands, null);
    const Verify = (Context: GenerationContext) => Builders.FindBuilder(Context.Request.ProjectType).Verify(Context);

    assert.deepEqual(await Verify(CreateContext(Runner, { InitFramework: false })), []);
    assert.deepEqual(await Verify(CreateContext(Runner, { UseExistingRoot: true })), []);
    assert.deepEqual(Commands, []);
    assert.deepEqual(await Verify(CreateContext(Runner, {})), [['npm', 'run', 'lint']]);
    assert.deepEqual(
        await Verify(CreateContext(Runner, { ProjectType: 'nodejs-front' })),
        [['npm', 'run', 'lint'], ['npm', 'run', 'typecheck']],
    );
});
