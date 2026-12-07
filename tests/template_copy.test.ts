// 생성된 프로젝트의 에이전트 문서는 타입 폴더(templates/types/<타입>)와 공용 폴더(templates/common)를
// 통째로 복사한 것이어야 한다. 이 저장소 자신의 작업 문서나 기획이 새 프로젝트로 새는 것도 막는다.
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import test from 'node:test';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import {
    CreateRequest,
    EngineRoot,
    ListFiles,
    RunGeneration,
    WithTempDirectory,
} from './EngineTestSupport';

const TypesRoot = path.join(EngineRoot, 'templates', 'types');
const CommonRoot = path.join(EngineRoot, 'templates', 'common');

// 모든 타입이 함께 쓰는 문서. WorkDocs와, 원격 저장소에 올리는 절차 하나다.
const ExpectedCommonFiles = [
    'AgentWorks/WorkDocs/README.md',
    'AgentWorks/WorkDocs/WORKDOCS_GUIDELINES.md',
    'AgentWorks/WorkDocs/bugfix/.gitkeep',
    'AgentWorks/WorkDocs/cooperation/.gitkeep',
    'AgentWorks/WorkDocs/tags/README.md',
    'AgentWorks/WorkDocs/templates/todo/Checklist.md',
    'AgentWorks/WorkDocs/templates/todo/Task.md',
    'AgentWorks/WorkDocs/templates/todo/review/README.md',
    'AgentWorks/WorkDocs/templates/work-root/Meta.md',
    'AgentWorks/WorkDocs/templates/work-root/README.md',
    'AgentWorks/WorkDocs/templates/work-root/TODO.md',
    'AgentWorks/docs/project-rules/GIT_REMOTE_WORKFLOW_V1.md',
];

// 타입 폴더마다 똑같이 있어야 하는 문서.
const ExpectedTypeFiles = [
    'AGENTS.md',
    'AgentWorks/INDEX.md',
    'AgentWorks/docs/INDEX.md',
    // 비어 있는 폴더도 Git에 들어가도록 자리 파일을 둔다.
    'AgentWorks/docs/architecture/.gitkeep',
    'AgentWorks/docs/reports/.gitkeep',
    'AgentWorks/planning/MANAGERS/.gitkeep',
    'AgentWorks/planning/PANELS/.gitkeep',
    'AgentWorks/planning/README.md',
    'AgentWorks/planning/reference/GEMINI_PANEL_SECTION_SCAFFOLD_PERSONA_V1.md',
    'AgentWorks/planning/reference/IMPLEMENTATION_STEP_WORKFLOW_V1.md',
    'AgentWorks/planning/reference/PROJECT_REQUEST_BRIEF_V1.md',
    'AgentWorks/planning/reference/STEP_1_BRIEF_TO_PANEL_BOOTSTRAP_V1.md',
    'AgentWorks/planning/reference/STEP_2_PANEL_CONTROLLER_ACTION_INTERACTION_V1.md',
    'AgentWorks/planning/reference/STEP_3_MANAGER_EXTRACTION_V1.md',
];

// 타입마다 다른 규칙 문서. project-rules 바로 아래에 둔다 (하위 폴더 없음).
const ExpectedRuleFiles: Record<string, string[]> = {
    'nodejs-front': [
        'ARCHITECTURE_RULES_PANEL_LAYER_NODEJS_NEXTJS_V1.md',
        'ARCHITECTURE_RULES_PANEL_SECTION_CORE_V1.md',
        'ARCHITECTURE_RULES_PANEL_SECTION_NODEJS_NEXTJS_V1.md',
        'REVIEW_SCORING_GUIDE_PANEL_SECTION_NODEJS_NEXTJS_V1.md',
    ],
    'wxt-browser-extension': [
        'ARCHITECTURE_RULES_PANEL_LAYER_WXT_V1.md',
        'ARCHITECTURE_RULES_PANEL_SECTION_CORE_V1.md',
        'ARCHITECTURE_RULES_PANEL_SECTION_WXT_V1.md',
        'REVIEW_SCORING_GUIDE_PANEL_SECTION_WXT_V1.md',
    ],
    'electron-desktop': [
        'ARCHITECTURE_RULES_PANEL_LAYER_ELECTRON_V1.md',
        'ARCHITECTURE_RULES_PANEL_SECTION_CORE_V1.md',
        'ARCHITECTURE_RULES_PANEL_SECTION_ELECTRON_V1.md',
        'ELECTRON_PLATFORM_PROFILE_DESKTOP_V1.md',
        'REVIEW_SCORING_GUIDE_PANEL_SECTION_ELECTRON_V1.md',
    ],
    'flutter-desktop': [
        'ARCHITECTURE_RULES_PANEL_LAYER_FLUTTER_V1.md',
        'ARCHITECTURE_RULES_PANEL_SECTION_CORE_V1.md',
        'ARCHITECTURE_RULES_PANEL_SECTION_FLUTTER_V1.md',
        'FLUTTER_PLATFORM_PROFILE_DESKTOP_V2.md',
        'REVIEW_SCORING_GUIDE_PANEL_SECTION_FLUTTER_V1.md',
    ],
    'flutter-mobile': [
        'ARCHITECTURE_RULES_PANEL_LAYER_FLUTTER_V1.md',
        'ARCHITECTURE_RULES_PANEL_SECTION_CORE_V1.md',
        'ARCHITECTURE_RULES_PANEL_SECTION_FLUTTER_V1.md',
        'FLUTTER_PLATFORM_PROFILE_MOBILE_V2.md',
        'MOBILE_DEVICE_SETUP_GUIDE_V1.md',
        'REVIEW_SCORING_GUIDE_PANEL_SECTION_FLUTTER_V1.md',
    ],
};

const ProjectTypes = ProjectTypeDataManager.GetInstance().Keys;

function ExpectedDocuments(ProjectType: string): string[]
{
    return [
        ...ExpectedCommonFiles,
        ...ExpectedTypeFiles,
        ...ExpectedRuleFiles[ProjectType].map((Name) => `AgentWorks/docs/project-rules/${Name}`),
    ].sort();
}

test('타입 데이터의 타입마다 템플릿 폴더가 하나씩 있고, 남는 폴더가 없다', () =>
{
    assert.deepEqual(fs.readdirSync(TypesRoot).sort(), [...ProjectTypes].sort());
    assert.deepEqual(Object.keys(ExpectedRuleFiles).sort(), [...ProjectTypes].sort());
    assert.deepEqual(ListFiles(CommonRoot), [...ExpectedCommonFiles].sort());
});

for (const ProjectType of ProjectTypes)
{
    test(`${ProjectType}: 타입 폴더에는 정해진 문서만 있고, 규칙 문서는 project-rules 바로 아래에 있다`, () =>
    {
        const Expected = [
            ...ExpectedTypeFiles,
            ...ExpectedRuleFiles[ProjectType].map((Name) => `AgentWorks/docs/project-rules/${Name}`),
        ].sort();

        assert.deepEqual(ListFiles(path.join(TypesRoot, ProjectType)), Expected);
    });

    test(`${ProjectType}: 만들어진 문서는 타입 폴더와 공용 폴더를 그대로 복사한 것이다`, async () =>
    {
        await WithTempDirectory(async (Directory) =>
        {
            const ProjectName = ProjectType.startsWith('flutter') ? 'probe_app' : 'probe';
            const Outcome = await RunGeneration(CreateRequest({ ProjectType, ProjectName, TargetPath: Directory }));
            const Root = path.join(Directory, ProjectName);
            const Documents = ListFiles(Root).filter((File) => File === 'AGENTS.md' || File.startsWith('AgentWorks/'));

            assert.equal(Outcome.Result.ExitCode, 0, Outcome.Lines.join('\n'));
            assert.deepEqual(Documents, ExpectedDocuments(ProjectType));

            // 걸러 내거나 고쳐 쓰지 않는다. 템플릿의 파일과 한 바이트도 다르지 않아야 한다.
            Documents.forEach((File) =>
            {
                const FromType = path.join(TypesRoot, ProjectType, File);
                const Source = fs.existsSync(FromType) ? FromType : path.join(CommonRoot, File);

                assert.ok(fs.readFileSync(path.join(Root, File)).equals(fs.readFileSync(Source)), `${File}이 템플릿과 다르다`);
            });
        });
    });
}

test('생성된 태그 사전에는 이 저장소의 태그가 없다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        await RunGeneration(CreateRequest({ TargetPath: Directory }));

        const Generated = fs.readFileSync(
            path.join(Directory, 'probe', 'AgentWorks', 'WorkDocs', 'tags', 'README.md'),
            'utf8',
        );
        const OwnTagHeadings = fs.readFileSync(path.join(EngineRoot, 'AgentWorks', 'WorkDocs', 'tags', 'README.md'), 'utf8')
            .split(/\r?\n/)
            .filter((Line) => Line.startsWith('## ') && Line !== '## tag_name');

        assert.ok(OwnTagHeadings.length > 0);

        for (const Heading of OwnTagHeadings)
        {
            assert.equal(Generated.includes(Heading), false, `${Heading} 태그가 새 프로젝트로 넘어갔다`);
        }
    });
});

test('이 저장소의 작업 문서와 기획은 새 프로젝트로 넘어가지 않는다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        await RunGeneration(CreateRequest({ ProjectType: 'electron-desktop', ProjectName: 'Probe', TargetPath: Directory }));

        const AgentWorks = path.join(Directory, 'Probe', 'AgentWorks');

        assert.deepEqual(fs.readdirSync(path.join(AgentWorks, 'WorkDocs', 'cooperation')), ['.gitkeep']);
        assert.deepEqual(fs.readdirSync(path.join(AgentWorks, 'WorkDocs', 'bugfix')), ['.gitkeep']);
        assert.deepEqual(fs.readdirSync(path.join(AgentWorks, 'planning', 'PANELS')), ['.gitkeep']);
    });
});
