// 에이전트가 반드시 읽는 자리(AGENTS.md)와 규칙 문서에 타입 검사 · 애드온 규칙이 들어가는지 확인한다.
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { AddonManager, AddonSetupSkippedRule } from '@/managers/addon_manager/AddonManager';
import { AddonDataManager } from '@/managers/data/addon/AddonDataManager';
import type { GenerationContext } from '@/managers/generation_manager/GenerationManagerTypes';
import { NodejsFront } from '@/managers/project_builder_manager/builders/NodejsFront';
import { NextTypecheckScript } from '@/managers/project_builder_manager/builders/NodejsFrontSupport';
import { ExtractManagedBlocks } from '@/managers/template_manager/TemplateManager';
import { CreateRequest, EngineRoot, RunGeneration, WithTempDirectory } from './EngineTestSupport';

const AddonData = AddonDataManager.GetInstance();
const RulesDirectory = path.join(EngineRoot, 'templates', 'types', 'nodejs-front', 'AgentWorks', 'docs', 'project-rules');

function ReadAgents(Directory: string): string
{
    return fs.readFileSync(path.join(Directory, 'probe', 'AGENTS.md'), 'utf8');
}

test('애드온을 고르지 않으면 AGENTS.md에 애드온 항목이 없다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        await RunGeneration(CreateRequest({ TargetPath: Directory }));

        const Agents = ReadAgents(Directory);

        // 타입 폴더의 AGENTS.md가 그대로 들어간다.
        assert.equal(Agents, fs.readFileSync(path.join(EngineRoot, 'templates', 'types', 'nodejs-front', 'AGENTS.md'), 'utf8'));
        assert.equal(/Add-ons|cloudflare|supabase/i.test(Agents), false);
    });
});

test('프레임워크를 초기화하지 않으면 애드온의 규칙 대신 설치하지 않았다는 사실을 적는다', async () =>
{
    // 애드온의 규칙은 설치와 설정을 마친 상태를 전제로 적혀 있다 (npm 스크립트, 꺼 둔 설정). 하지 않은 일을 한 것처럼 적지 않는다.
    await WithTempDirectory(async (Directory) =>
    {
        const Outcome = await RunGeneration(CreateRequest({ TargetPath: Directory, Addons: ['cloudflare-workers'], InitFramework: false }));
        const Agents = ReadAgents(Directory);

        assert.equal(Outcome.Result.ExitCode, 0, Outcome.Lines.join('\n'));
        assert.match(Agents, /^### Cloudflare Workers \(Node\.js\)$/m);
        assert.ok(Agents.includes(AddonSetupSkippedRule));
        assert.equal(Agents.includes('만들 때 꺼 두었다'), false);
        assert.equal(Agents.includes('npm run cloudflare:check'), false);
        // 문서의 위치는 그대로 알린다.
        assert.match(Agents, /AgentWorks\/docs\/addons\/cloudflare-workers\/CLOUDFLARE_WORKERS_NODEJS_GUIDE\.md/);
    });
});

test('프레임워크까지 초기화한 프로젝트에는 Cloudflare 애드온의 규칙이 그대로 들어간다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        // 프레임워크 초기화는 네트워크가 필요하므로, 기본 문서가 복사된 뒤의 폴더를 놓고 애드온 문서 단계만 돌린다.
        const Root = path.join(Directory, 'probe');
        const TypeRoot = path.join(EngineRoot, 'templates', 'types', 'nodejs-front');
        const Context: GenerationContext = {
            EngineRoot,
            Request: CreateRequest({ TargetPath: Directory, Addons: ['cloudflare-workers'], InitFramework: true }),
            ProjectRoot: Root,
            Runner: { Run: () => Promise.resolve(), ThrowIfCancelled: () => undefined },
            Log: () => undefined,
            Emit: () => undefined,
            Warn: () => undefined,
        };

        fs.mkdirSync(path.join(Root, 'AgentWorks', 'docs'), { recursive: true });
        fs.copyFileSync(path.join(TypeRoot, 'AGENTS.md'), path.join(Root, 'AGENTS.md'));
        fs.copyFileSync(path.join(TypeRoot, 'AgentWorks', 'docs', 'INDEX.md'), path.join(Root, 'AgentWorks', 'docs', 'INDEX.md'));
        AddonManager.GetInstance().CopyDocuments(Context);

        const Agents = ReadAgents(Directory);
        const Rules = fs.readFileSync(
            path.join(EngineRoot, 'templates', 'addons', 'cloudflare-workers', 'profiles', 'nodejs-front', 'AGENT_RULES.md'),
            'utf8',
        ).replace(/\r\n/g, '\n').trimEnd();

        assert.equal(Agents.includes(AddonSetupSkippedRule), false);
        assert.match(Agents, /^## Add-ons$/m);
        assert.match(Agents, /^### Cloudflare Workers \(Node\.js\)$/m);
        assert.ok(Agents.replace(/\r\n/g, '\n').includes(Rules), '규칙 파일의 내용이 그대로 들어가야 한다');
        assert.match(Agents, /npm run typecheck/);
        assert.match(Agents, /AgentWorks\/docs\/addons\/cloudflare-workers\/CLOUDFLARE_WORKERS_NODEJS_GUIDE\.md/);
        assert.equal(/supabase/i.test(Agents), false);

        // 기본 안내는 그대로 남아 있어야 한다.
        assert.match(Agents, /먼저 `AgentWorks\/INDEX\.md`를 읽는다/);
    });
});

test('AGENTS.md에 적힌 애드온 문서는 실제로 그 자리에 있다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        await RunGeneration(CreateRequest({ TargetPath: Directory, Addons: ['supabase', 'cloudflare-workers'] }));

        const Agents = ReadAgents(Directory);
        const DocPaths = Array.from(Agents.matchAll(/^- 문서: `(.+)`$/gm)).map((Match) => Match[1]);

        assert.equal(DocPaths.length, 4);
        DocPaths.forEach((DocPath) => assert.ok(fs.existsSync(path.join(Directory, 'probe', DocPath)), DocPath));
        assert.ok(Agents.indexOf('### Supabase (Node.js)') < Agents.indexOf('### Cloudflare Workers (Node.js)'));
    });
});

test('규칙 파일을 적어 둔 애드온은 그 파일이 실제로 있다', () =>
{
    AddonData.Infos.forEach((Addon) =>
    {
        Addon.ProjectTypes.map((ProjectType) => Addon.FindProfile(ProjectType)).forEach((Profile) =>
        {
            if (Profile?.agent_rules != null)
            {
                assert.ok(fs.existsSync(path.join(EngineRoot, Profile.agent_rules)), Profile.agent_rules);
            }
        });
    });
});

test('Next.js 규칙 문서는 타입 검사를 npm run typecheck로 안내한다', () =>
{
    const Architecture = fs.readFileSync(
        path.join(RulesDirectory, 'ARCHITECTURE_RULES_PANEL_SECTION_NODEJS_NEXTJS_V1.md'), 'utf8');
    const Review = fs.readFileSync(
        path.join(RulesDirectory, 'REVIEW_SCORING_GUIDE_PANEL_SECTION_NODEJS_NEXTJS_V1.md'), 'utf8');

    assert.match(Architecture, /^- `npm run typecheck`$/m);
    assert.equal(/^- `npx tsc --noEmit`/m.test(Architecture), false);
    // 문서에 적힌 스크립트(package.json에 쓰는 형태)가 실제로 넣는 것과 같아야 한다.
    assert.ok(Architecture.includes(`"typecheck": ${JSON.stringify(NextTypecheckScript)}`));
    assert.match(Review, /`npm run typecheck` 실패/);
    assert.equal(Review.includes('npx tsc --noEmit'), false);
});

test('Next.js 프로젝트의 package.json에 typecheck 스크립트를 넣는다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const PackageJsonPath = path.join(Directory, 'package.json');
        const Context: GenerationContext = {
            EngineRoot,
            Request: CreateRequest({ TargetPath: Directory, InitFramework: true }),
            ProjectRoot: Directory,
            Runner: { Run: () => Promise.resolve(), ThrowIfCancelled: () => undefined },
            Log: () => undefined,
            Emit: () => undefined,
            Warn: () => undefined,
        };

        fs.writeFileSync(PackageJsonPath, JSON.stringify({ name: 'probe', scripts: { dev: 'next dev', lint: 'eslint' } }));
        await new NodejsFront().PostProcess(Context);

        const Scripts = (JSON.parse(fs.readFileSync(PackageJsonPath, 'utf8')) as { scripts: Record<string, string> }).scripts;

        assert.deepEqual(Scripts, { dev: 'next dev', lint: 'eslint', typecheck: NextTypecheckScript });
        assert.match(NextTypecheckScript, / && next typegen && tsc --noEmit$/);
    });
});

test('typecheck는 검사 전에 개발 서버가 남긴 타입을 지운다', async () =>
{
    // 개발 서버가 꺼진 동안 page를 지우면 .next/dev/types가 지운 파일을 계속 가리켜 tsc가 실패한다.
    const RemoveStep = NextTypecheckScript.split(' && ')[0];

    await WithTempDirectory(async (Directory) =>
    {
        const DevTypes = path.join(Directory, '.next', 'dev', 'types');
        const BuildTypes = path.join(Directory, '.next', 'types');

        fs.mkdirSync(DevTypes, { recursive: true });
        fs.mkdirSync(BuildTypes, { recursive: true });
        fs.writeFileSync(path.join(DevTypes, 'validator.ts'), 'export {};\n');
        fs.writeFileSync(path.join(BuildTypes, 'routes.d.ts'), 'export {};\n');

        // "type": "module"인 프로젝트(Cloudflare 애드온)에서도 돌아야 한다.
        fs.writeFileSync(path.join(Directory, 'package.json'), JSON.stringify({ type: 'module' }));
        execSync(RemoveStep, { cwd: Directory, stdio: 'pipe' });

        assert.equal(fs.existsSync(DevTypes), false);
        assert.ok(fs.existsSync(path.join(BuildTypes, 'routes.d.ts')), '.next/types는 건드리지 않는다');

        // 지울 것이 없어도 실패하지 않는다.
        execSync(RemoveStep, { cwd: Directory, stdio: 'pipe' });
    });
});

test('프레임워크가 AGENTS.md에 넣어 둔 블록은 템플릿으로 덮어쓴 뒤에도 남는다', async () =>
{
    // create-next-app은 AGENTS.md에 <!-- BEGIN:nextjs-agent-rules --> 블록을 넣는다. 버리면 next dev가 다시 써 넣어서
    // 방금 만든 프로젝트에 커밋되지 않은 변경이 생긴다.
    const Block = '<!-- BEGIN:nextjs-agent-rules -->\n\n# This is NOT the Next.js you know\n\n본문\n\n<!-- END:nextjs-agent-rules -->';
    const Template = fs.readFileSync(path.join(EngineRoot, 'templates', 'types', 'nodejs-front', 'AGENTS.md'), 'utf8').replace(/\r\n/g, '\n');

    assert.deepEqual(ExtractManagedBlocks(`앞\n${Block}\n뒤`), [Block]);
    assert.deepEqual(ExtractManagedBlocks('<!-- BEGIN:a -->\n1\n<!-- END:b -->'), [], '시작과 끝의 이름이 다르면 블록이 아니다');
    assert.deepEqual(ExtractManagedBlocks(Template), []);

    await WithTempDirectory(async (Directory) =>
    {
        const ProjectRoot = path.join(Directory, 'probe');

        fs.mkdirSync(ProjectRoot);
        fs.writeFileSync(path.join(ProjectRoot, 'AGENTS.md'), `${Block.replace(/\n/g, '\r\n')}\r\n`);

        const Outcome = await RunGeneration(CreateRequest({ TargetPath: Directory, UseExistingRoot: true, Addons: ['cloudflare-workers'] }));
        const Agents = ReadAgents(Directory).replace(/\r\n/g, '\n');

        assert.equal(Outcome.Result.ExitCode, 0, Outcome.Lines.join('\n'));
        assert.ok(Agents.startsWith(`${Template.trimEnd()}\n\n${Block}\n`), '템플릿 내용 뒤에 블록이 그대로 붙어야 한다');
        assert.ok(Agents.indexOf(Block) < Agents.indexOf('## Add-ons'), '애드온 항목은 그 뒤에 온다');
        assert.equal(Agents.split('BEGIN:nextjs-agent-rules').length, 2, '블록은 하나만 있어야 한다');

        // 같은 폴더에 다시 만들어도 블록이 늘어나지 않는다.
        await RunGeneration(CreateRequest({ TargetPath: Directory, UseExistingRoot: true, Addons: ['cloudflare-workers'] }));
        assert.equal(ReadAgents(Directory).split('BEGIN:nextjs-agent-rules').length, 2);
        assert.equal(ReadAgents(Directory).split('## Add-ons').length, 2);
    });
});
