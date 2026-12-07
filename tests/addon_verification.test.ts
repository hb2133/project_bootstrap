// 애드온을 넣은 뒤 그 애드온의 검증 명령을 실행하는 단계.
// 애드온이 기대는 외부 도구가 바뀌어 스크립트가 맞지 않게 됐을 때, 만든 직후에 드러나게 한다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { CommandFailedError } from '@/core/infra/ProcessErrors';
import type { CommandRunner } from '@/core/infra/ProcessRunner';
import { AddonManager, AddTsconfigIncludes, ListNewIgnoredDirectories } from '@/managers/addon_manager/AddonManager';
import { AddonDataManager } from '@/managers/data/addon/AddonDataManager';
import type { GenerationWarning } from '@/define/MessageTypes';
import type { GenerationContext } from '@/managers/generation_manager/GenerationManagerTypes';
import { CatalogManager } from '@/managers/process_bridge/catalog_manager/CatalogManager';
import { CreateRequest, EngineRoot, RunGeneration, WithTempDirectory } from './EngineTestSupport';

const AddonData = AddonDataManager.GetInstance();

function CreateContext(Runner: CommandRunner, InitFramework: boolean, Addons: string[]): GenerationContext
{
    return {
        EngineRoot,
        Request: CreateRequest({ ProjectType: 'nodejs-front', TargetPath: 'C:/unused', InitFramework, Addons }),
        ProjectRoot: 'C:/unused/probe',
        Runner,
        Log: () => undefined,
        Emit: () => undefined,
        Warn: () => undefined,
    };
}

test('Cloudflare 애드온의 스크립트는 특정 CLI 이름을 쓰지 않고 vinext가 넣은 스크립트에 맡긴다', () =>
{
    const Profile = AddonData.FindInfo('cloudflare-workers')?.FindProfile('nodejs-front');
    const ConfigText = fs.readFileSync(path.join(EngineRoot, 'src', 'assets', 'text_data', 'json_data', 'addons.json'), 'utf8');

    assert.equal(/wrangler/i.test(ConfigText), false);
    assert.match(Profile?.package_scripts?.['cloudflare:deploy'] ?? '', /^npm run deploy:vinext\b/);
    assert.match(Profile?.package_scripts?.['cloudflare:verify'] ?? '', /npm run build:vinext && npm run deploy:vinext -- --dry-run\b/);
});

test('vinext 빌드를 돌리는 스크립트는 끝에서 Next.js의 타입을 되돌린다', () =>
{
    // vinext 빌드는 .next/types/routes.d.ts를 자기 형식으로 덮어쓴다. 되돌리지 않으면 이후 타입 검사가 깨진다.
    const Scripts = AddonData.FindInfo('cloudflare-workers')?.FindProfile('nodejs-front')?.package_scripts ?? {};

    assert.match(Scripts['cloudflare:verify'], /&& next typegen$/);
    assert.match(Scripts['cloudflare:deploy'], /&& next typegen$/);
    assert.equal(/next typegen/.test(Scripts['cloudflare:check']), false);
});

test('만든 직후의 검증은 빌드를 하지 않는 점검이다', () =>
{
    // 빌드까지 돌리면 결과물이 남고 Next.js의 타입 파일이 덮어써져, 방금 만든 프로젝트의 타입 검사가 실패한다.
    const Profile = AddonData.FindInfo('cloudflare-workers')?.FindProfile('nodejs-front');

    assert.deepEqual(Profile?.verify_commands, [['npm', 'run', 'cloudflare:check']]);
    assert.equal(/build/.test(Profile?.package_scripts?.['cloudflare:check'] ?? 'build'), false);
});

test('Cloudflare 안내서에 적힌 스크립트 셋은 애드온이 넣는 것과 글자까지 같다', () =>
{
    // 프레임워크 초기화 없이 만든 프로젝트는 안내서를 보고 스크립트를 직접 넣는다. 둘이 어긋나면 그 프로젝트만 다른 명령을 쓰게 된다.
    const Scripts = AddonData.FindInfo('cloudflare-workers')?.FindProfile('nodejs-front')?.package_scripts ?? {};
    const Guide = fs.readFileSync(
        path.join(EngineRoot, 'templates', 'addons', 'cloudflare-workers', 'profiles', 'nodejs-front', 'docs', 'CLOUDFLARE_WORKERS_NODEJS_GUIDE.md'),
        'utf8',
    );
    const Names = Object.keys(Scripts).filter((Name) => Name.startsWith('cloudflare:'));

    assert.deepEqual(Names.sort(), ['cloudflare:check', 'cloudflare:deploy', 'cloudflare:verify']);

    for (const Name of Names)
    {
        assert.ok(Guide.includes(`"${Name}": "${Scripts[Name]}"`), `안내서에 ${Name} 스크립트가 애드온과 같은 글자로 없다`);
    }
});

test('초기화 도구가 .gitignore에 새로 넣은 폴더를 린트 제외 경로로 바꾼다', () =>
{
    const Before = '/node_modules\n/.next/\n/out/\n*.pem\n';
    const After = `${Before}\n# vinext\n/dist/\n.vinext/\n.cloudflare/\n*.log\n!keep/\nnested/output/\n`;

    assert.deepEqual(ListNewIgnoredDirectories(Before, After), ['dist/**', '.vinext/**', '.cloudflare/**']);
    assert.deepEqual(ListNewIgnoredDirectories(Before, Before), []);
    assert.deepEqual(ListNewIgnoredDirectories('', ''), []);
});

test('tsconfig의 include에 없는 경로만 마지막 항목 뒤에 더하고, 다른 줄은 그대로 둔다', () =>
{
    const Before = '{\n  "compilerOptions": {\n    "lib": ["dom", "esnext"]\n  },\n  "include": [\n    "next-env.d.ts",\n    "**/*.ts",\n    "**/*.mts"\n  ],\n  "exclude": ["node_modules"]\n}\n';
    const Result = AddTsconfigIncludes(Before, ['.cloudflare/types/**/*.ts']);

    assert.equal(Result?.Text, Before.replace('    "**/*.mts"\n', '    "**/*.mts",\n    ".cloudflare/types/**/*.ts"\n'));
    assert.deepEqual(Result?.Added, ['.cloudflare/types/**/*.ts']);
    assert.deepEqual((JSON.parse(Result?.Text ?? '{}') as { include: string[] }).include.at(-1), '.cloudflare/types/**/*.ts');
    assert.deepEqual(AddTsconfigIncludes(Result?.Text ?? '', ['.cloudflare/types/**/*.ts'])?.Added, []);
    assert.equal(AddTsconfigIncludes('{ "files": [] }', ['.cloudflare/types/**/*.ts']), null);
    assert.equal(AddTsconfigIncludes('{ "include": [\n    "a.ts",\n  ] }', ['b.ts'])?.Text, '{ "include": [\n    "a.ts",\n    "b.ts"\n  ] }');
});

test('Cloudflare 애드온은 binding의 타입을 tsconfig에 넣고, 안내서가 같은 경로를 적어 둔다', () =>
{
    // 이 경로가 없으면 binding을 쓰는 코드(cloudflare:workers)에서 타입 검사가 실패한다. 초기화 없이 만든 프로젝트는 안내서를 보고 직접 넣는다.
    const Profile = AddonData.FindInfo('cloudflare-workers')?.FindProfile('nodejs-front');
    const Guide = fs.readFileSync(
        path.join(EngineRoot, 'templates', 'addons', 'cloudflare-workers', 'profiles', 'nodejs-front', 'docs', 'CLOUDFLARE_WORKERS_NODEJS_GUIDE.md'),
        'utf8',
    );

    assert.deepEqual(Profile?.tsconfig_include, ['.cloudflare/types/**/*.ts']);

    for (const IncludePath of Profile?.tsconfig_include ?? [])
    {
        assert.ok(Guide.includes(`\`${IncludePath}\``), `안내서에 ${IncludePath}가 없다`);
    }
});

test('목록에는 검증 명령을 가진 타입이 함께 나온다', () =>
{
    const Catalog = CatalogManager.GetInstance().BuildCatalog(EngineRoot, 'C:/unused');
    const Find = (AddonId: string) => Catalog.Addons.find((Addon) => Addon.Id === AddonId);

    assert.deepEqual(Find('cloudflare-workers')?.VerifyProjectTypes, ['nodejs-front']);
    assert.deepEqual(Find('supabase')?.VerifyProjectTypes, []);
});

test('검증 단계는 맨 마지막에 실행되고, 프레임워크를 초기화하지 않으면 실행되지 않는다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const WithInit = await RunGeneration(CreateRequest({
            TargetPath: Directory, DryRun: true, InitFramework: true, Git: true, Addons: ['cloudflare-workers'],
        }));
        const WithoutInit = await RunGeneration(CreateRequest({
            TargetPath: Directory, DryRun: true, InitFramework: false, Git: true, Addons: ['cloudflare-workers'],
        }));
        const SupabaseOnly = await RunGeneration(CreateRequest({
            TargetPath: Directory, DryRun: true, InitFramework: true, Git: true, Addons: ['supabase'],
        }));

        assert.deepEqual(WithInit.Steps.slice(-4), ['Git:started', 'Git:finished', 'Verify:started', 'Verify:finished']);
        assert.match(WithInit.Lines.join('\n'), /add-on 검증 실행 \(cloudflare-workers\): npm run cloudflare:check/);
        assert.match(WithInit.Lines.join('\n'), /통과한 검증 명령/);
        assert.equal(WithoutInit.Steps.includes('Verify:started'), false);
        // 웹 앱 타입에 타입 자체의 검증이 있으므로, 검증 명령이 없는 애드온만 골라도 단계가 있다.
        assert.equal(SupabaseOnly.Steps.includes('Verify:started'), true);
        assert.equal(SupabaseOnly.Lines.join('\n').includes('add-on 검증 실행'), false);
    });
});

test('검증 명령이 통과하지 않으면 어느 애드온의 어떤 명령인지 경고로 남긴다', async () =>
{
    const Commands: string[][] = [];
    const FailingRunner: CommandRunner = {
        Run: (Command: string[]) =>
        {
            Commands.push(Command);

            return Promise.reject(new CommandFailedError(Command, 1));
        },
        ThrowIfCancelled: () => undefined,
    };
    const Addons = AddonManager.GetInstance();
    const Warnings: GenerationWarning[] = [];
    const Context: GenerationContext = { ...CreateContext(FailingRunner, true, ['supabase', 'cloudflare-workers']), Warn: (Warning) => { Warnings.push(Warning); } };

    assert.equal(Addons.HasVerification(Context), true);
    // 프로젝트는 이미 만들어졌으므로 던지지 않는다. 통과한 명령만 돌려주고, 통과하지 않은 것은 경고로 남는다.
    assert.deepEqual(await Addons.RunVerification(Context), []);
    assert.deepEqual(Warnings, [{ Key: 'VerifyFailed', Addon: 'cloudflare-workers', Command: 'npm run cloudflare:check', ExitCode: 1 }]);
    assert.deepEqual(Commands, [['npm', 'run', 'cloudflare:check']]);
    assert.equal(Addons.HasVerification(CreateContext(FailingRunner, false, ['cloudflare-workers'])), false);
});
