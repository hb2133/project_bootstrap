// 타입별 템플릿 폴더의 내용을 확인한다: 그 타입에 필요한 이야기만 있는지, 없는 폴더를 가리키지 않는지.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { AddonDataManager } from '@/managers/data/addon/AddonDataManager';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import { CreateRequest, EngineRoot, ListFiles, RunGeneration, WithTempDirectory } from './EngineTestSupport';

const ProjectTypes = ProjectTypeDataManager.GetInstance().Keys;
const AddonData = AddonDataManager.GetInstance();
const TemplatesRoot = path.join(EngineRoot, 'templates');
const TypesRoot = path.join(TemplatesRoot, 'types');
const AddonsRoot = path.join(TemplatesRoot, 'addons');
const IndexDocuments = ['AGENTS.md', 'AgentWorks/INDEX.md', 'AgentWorks/docs/INDEX.md'];

// 그 타입의 프로젝트에 나오면 안 되는, 다른 플랫폼의 낱말.
const ForeignWords: Record<string, RegExp> = {
    'nodejs-front': /Flutter|flutter|Dart\b|\.dart|Electron|electron|preload|BrowserWindow|WXT|wxt|entrypoints/,
    'wxt-browser-extension': /Flutter|flutter|\.dart|Electron|electron|BrowserWindow|Next\.js|nextjs|page\.tsx/,
    'electron-desktop': /Flutter|flutter|\.dart|WXT|wxt|entrypoints|Next\.js|nextjs|page\.tsx/,
    'flutter-desktop': /Electron|electron|preload|BrowserWindow|WXT|wxt|entrypoints|Next\.js|nextjs|\.tsx/,
    'flutter-mobile': /Electron|electron|preload|BrowserWindow|WXT|wxt|entrypoints|Next\.js|nextjs|\.tsx/,
};

function ListMarkdownFiles(Root: string): string[]
{
    return ListFiles(Root).filter((File) => File.toLowerCase().endsWith('.md'));
}

// 규칙 문서(project-rules)는 그 타입 전용으로 쓴 문서라 낱말 검사에서 뺀다.
function AssertNoForeignWords(Root: string, ProjectType: string): void
{
    ListMarkdownFiles(Root)
        .filter((File) => File.startsWith('AgentWorks/docs/project-rules/') === false)
        .forEach((File) =>
        {
            fs.readFileSync(path.join(Root, File), 'utf8').split(/\r?\n/).forEach((Line, Index) =>
            {
                assert.equal(ForeignWords[ProjectType].test(Line), false, `${File}:${Index + 1}: ${Line.trim()}`);
            });
        });
}

function CompatibleAddons(ProjectType: string): string[]
{
    return AddonData.Infos
        .filter((Addon) => Addon.FindProfile(ProjectType) != null)
        .map((Addon) => Addon.Key);
}

test('템플릿과 애드온 문서에 줄 조건 표시가 남아 있지 않다', () =>
{
    // 한때 줄 끝의 표시로 타입별 줄을 걸러 냈다. 지금은 타입 폴더를 그대로 복사하므로 표시가 있으면 그대로 새 프로젝트에 들어간다.
    // templates 아래에는 타입별 문서, 공용 문서, 애드온(templates/addons)이 모두 있다.
    const Files = ListMarkdownFiles(TemplatesRoot);

    assert.ok(Files.some((File) => File.startsWith('addons/')), '애드온 문서도 templates 아래에 있다');
    Files.forEach((File) =>
    {
        assert.equal(fs.readFileSync(path.join(TemplatesRoot, File), 'utf8').includes('<!-- only:'), false, `templates/${File}`);
    });
});

test('새 프로젝트로 나가는 문서에 이 도구의 시점으로 쓴 문장이 없다', () =>
{
    // "부트스트랩이 복사하는 …" 같은 문장은 만들어진 프로젝트 안에서는 뜻이 통하지 않는다.
    // 규칙 문서의 bootstrap은 앱이 시작되는 코드를 가리키는 말이라 검사하지 않는다.
    const ToolWords = /부트스트랩|bootstrap이|bootstrap은|템플릿 저장소/;
    // 애드온 폴더에서는 새 프로젝트로 나가는 것만 본다. 애드온마다 있는 README.md는 이 도구 쪽의 설명이다.
    const Sources = [
        ...ListMarkdownFiles(TemplatesRoot)
            .filter((File) => File.startsWith('addons/') === false && File.includes('/docs/project-rules/') === false)
            .map((File) => path.join(TemplatesRoot, File)),
        ...ListMarkdownFiles(AddonsRoot)
            .filter((File) => File.includes('/docs/') || File.includes('/scaffold/') || File.endsWith('AGENT_RULES.md'))
            .map((File) => path.join(AddonsRoot, File)),
    ];

    assert.ok(Sources.length > 20);
    Sources.forEach((SourcePath) =>
    {
        fs.readFileSync(SourcePath, 'utf8').split(/\r?\n/).forEach((Line, Index) =>
        {
            assert.equal(ToolWords.test(Line), false, `${SourcePath}:${Index + 1}: ${Line.trim()}`);
        });
    });
});

for (const ProjectType of ProjectTypes)
{
    const TypeRoot = path.join(TypesRoot, ProjectType);
    const Read = (File: string) => fs.readFileSync(path.join(TypeRoot, File), 'utf8');

    test(`${ProjectType}: 타입 폴더의 문서에 다른 플랫폼 이야기가 없다`, () =>
    {
        AssertNoForeignWords(TypeRoot, ProjectType);
    });

    test(`${ProjectType}: 색인 문서는 실제로 있는 것만 가리킨다`, () =>
    {
        const RulesDirectory = path.join(TypeRoot, 'AgentWorks', 'docs', 'project-rules');
        const Rules = fs.readdirSync(RulesDirectory, { withFileTypes: true });
        const HasPlatformProfile = Rules.some((Entry) => Entry.name.includes('PLATFORM_PROFILE'));

        assert.equal(Rules.every((Entry) => Entry.isFile()), true, 'project-rules 아래에 하위 폴더를 두지 않는다');

        IndexDocuments.forEach((File) =>
        {
            assert.equal(/project-rules\/(architecture|review|platform)/.test(Read(File)), false, `${File}이 없는 하위 폴더를 가리킨다`);
        });

        // 플랫폼 프로필 문서는 있는 타입의 색인에만 나온다. 애드온 이야기는 타입 폴더에 없다.
        assert.equal(Read('AgentWorks/docs/INDEX.md').includes('PLATFORM_PROFILE'), HasPlatformProfile);
        IndexDocuments.forEach((File) => assert.equal(/addons/i.test(Read(File)), false, `${File}의 애드온 언급`));

        // 원격 저장소에 올리는 절차는 모든 타입이 함께 쓰는 문서다. 색인이 가리키고, 공용 폴더에 있어서 어느 타입에나 들어간다.
        assert.ok(Read('AgentWorks/docs/INDEX.md').includes('`GIT_REMOTE_WORKFLOW_*`'), '색인에 원격 저장소 절차가 없다');
        assert.ok(fs.existsSync(path.join(TemplatesRoot, 'common', 'AgentWorks', 'docs', 'project-rules', 'GIT_REMOTE_WORKFLOW_V1.md')));

        // 색인이 이름 패턴으로 가리키는 규칙 문서가 실제로 있다.
        ['ARCHITECTURE_RULES_PANEL_SECTION_', 'ARCHITECTURE_RULES_PANEL_LAYER_', 'REVIEW_SCORING_GUIDE_'].forEach((Prefix) =>
        {
            assert.ok(Rules.some((Entry) => Entry.name.startsWith(Prefix)), `${Prefix}* 문서가 없다`);
        });
    });

    test(`${ProjectType}: 번호 목록에 빈 번호가 없고, 대상 플랫폼과 진입점 예시는 한 줄이다`, () =>
    {
        IndexDocuments.forEach((File) =>
        {
            let Expected = 1;

            Read(File).split(/\r?\n/).forEach((Line) =>
            {
                const Item = /^(\d+)\. /.exec(Line);

                if (Line.startsWith('#'))
                {
                    Expected = 1;
                }
                else if (Item != null)
                {
                    assert.equal(Number(Item[1]), Expected, `${File}: ${Line}`);
                    Expected += 1;
                }
            });
        });

        const Brief = Read('AgentWorks/planning/reference/PROJECT_REQUEST_BRIEF_V1.md');
        const Workflow = Read('AgentWorks/planning/reference/IMPLEMENTATION_STEP_WORKFLOW_V1.md');

        assert.equal((Brief.match(/^- 대상 플랫폼: /gm) ?? []).length, 1);
        assert.equal((Workflow.split('예시 메모:')[1].split(/\r?\n\r?\n/)[0].match(/^- /gm) ?? []).length, 1);
    });

    const Addons = CompatibleAddons(ProjectType);

    test(`${ProjectType}: 애드온을 넣으면 색인에 애드온이 더해지고, 애드온 문서에도 다른 플랫폼 이야기가 없다`, { skip: Addons.length === 0 }, async () =>
    {
        await WithTempDirectory(async (Directory) =>
        {
            const Outcome = await RunGeneration(CreateRequest({ ProjectType, TargetPath: Directory, Addons }));
            const Root = path.join(Directory, 'probe');
            const DocsIndex = fs.readFileSync(path.join(Root, 'AgentWorks', 'docs', 'INDEX.md'), 'utf8').replace(/\r\n/g, '\n');

            assert.equal(Outcome.Result.ExitCode, 0, Outcome.Lines.join('\n'));
            assert.ok(DocsIndex.includes('docs/\n├─ INDEX.md\n├─ addons/\n├─ project-rules/\n'), '구조도에 addons/가 있어야 한다');
            assert.match(DocsIndex, /^## 설치된 애드온$/m);
            // 타입 폴더의 색인 내용은 그대로 남아 있다.
            assert.ok(DocsIndex.includes(Read('AgentWorks/docs/INDEX.md').replace(/\r\n/g, '\n').split('## 3) 폴더 역할')[1].trimEnd()));
            AssertNoForeignWords(Root, ProjectType);
        });
    });
}
