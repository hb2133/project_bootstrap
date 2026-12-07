// 같아야 하는 문서 사본이 실제로 같은지, 타입 문서가 시작 코드의 파일을 빠뜨리지 않는지 확인한다.
// 사본 하나만 고치고 지나가거나, 시작 파일을 더하고 문서에 적지 않는 일을 막는다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import { EngineRoot } from './EngineTestSupport';

const ProjectTypes = ['nodejs-front', 'wxt-browser-extension', 'electron-desktop', 'flutter-desktop', 'flutter-mobile'];
const CoreName = 'ARCHITECTURE_RULES_PANEL_SECTION_CORE_V1.md';
// 타입마다 플랫폼 문서(타입 문서)의 파일 이름이 다르다.
const TypeDocumentNames: Record<string, string> = {
    'nodejs-front': 'ARCHITECTURE_RULES_PANEL_SECTION_NODEJS_NEXTJS_V1.md',
    'wxt-browser-extension': 'ARCHITECTURE_RULES_PANEL_SECTION_WXT_V1.md',
    'electron-desktop': 'ARCHITECTURE_RULES_PANEL_SECTION_ELECTRON_V1.md',
    'flutter-desktop': 'ARCHITECTURE_RULES_PANEL_SECTION_FLUTTER_V1.md',
    'flutter-mobile': 'ARCHITECTURE_RULES_PANEL_SECTION_FLUTTER_V1.md',
};

function Read(...Parts: string[]): string
{
    return fs.readFileSync(path.join(EngineRoot, ...Parts), 'utf8');
}

function ReadTypeFile(ProjectType: string, ...Parts: string[]): string
{
    return Read('templates', 'types', ProjectType, ...Parts);
}

function ReadRule(ProjectType: string, Name: string): string
{
    return ReadTypeFile(ProjectType, 'AgentWorks', 'docs', 'project-rules', Name);
}

// 이 도구 자신의 규칙 문서. 새 Electron 프로젝트와 같은 자리에 있다.
function ReadOwnRule(Name: string): string
{
    return Read('AgentWorks', 'docs', 'project-rules', Name);
}

test('공용 규칙 문서는 다섯 타입과 이 도구의 사본이 글자까지 같다', () =>
{
    const Base = ReadRule('electron-desktop', CoreName);

    ProjectTypes.forEach((ProjectType) => assert.equal(ReadRule(ProjectType, CoreName), Base, ProjectType));
    assert.equal(ReadOwnRule(CoreName), Base, '이 도구의 사본');
});

test('Flutter 두 타입의 레이어 문서와 채점 문서는 글자까지 같다', () =>
{
    [
        'ARCHITECTURE_RULES_PANEL_LAYER_FLUTTER_V1.md',
        'REVIEW_SCORING_GUIDE_PANEL_SECTION_FLUTTER_V1.md',
    ].forEach((Name) => assert.equal(ReadRule('flutter-mobile', Name), ReadRule('flutter-desktop', Name), Name));
});

test('Flutter 두 타입의 타입 문서는 명령 계통의 글 말고는 같다', () =>
{
    // 데스크톱의 타입 문서에는 명령 계통(밖에서 명령으로 앱을 부르는 길)의 글이 더 있다. 모바일에는 그 길이 없다.
    // 모바일의 줄은 명령 계통 때문에 데스크톱에서 바뀐 줄 말고는 모두 데스크톱에도 그대로 있어야 한다. 함께 고칠 줄을 한쪽만 고치면 여기서 걸린다.
    const Name = TypeDocumentNames['flutter-desktop'];
    const DesktopLines = new Set(ReadRule('flutter-desktop', Name).split('\n'));
    const OnlyInMobile = ReadRule('flutter-mobile', Name).split('\n').filter((Line) => DesktopLines.has(Line) === false);

    // 구조도의 core/config 줄, 8-1의 config와 infra, 8-3의 유형 줄과 1번과 4번, 13절의 State 칸 이름(이름표는 화면 조작 명령 때문에 데스크톱에만 있다),
    // 13절의 Controller가 Action을 시작하는 경우(데스크톱은 Manager가 보낸 이벤트를 받은 일이 더 있다), 14-1의 허용,
    // Action 공용 파일과 State, UIState 파일의 절 번호(데스크톱은 14-20이 명령 Manager라서 하나씩 뒤), 17절의 Manager 금지 줄(데스크톱은 이벤트를 구독하는 함수를 뺀다).
    assert.deepEqual(OnlyInMobile.map((Line) => Line.slice(0, 24)), [
        '│  ├─ config/           ',
        '- `config/`: 환경값, 런타임 프로',
        '- `infra/`: API client, ',
        '- `ManagerType`의 값은 기준 데',
        '1. 맡길 책임이 공용 코어 문서의 유형 가',
        '4. Panel 안의 파일을 참조하지 않고 ',
        '- 이 플랫폼은 요소에 이름표를 붙이지 않는',
        '- Controller가 Action을 시작',
        '- 허용: app bootstrap, rou',
        '### 14-20) `lib/panels/a',
        '### 14-21) `lib/panels/b',
        '### 14-22) `lib/panels/b',
        '- 금지: `controller -> man',
    ]);
});

test('이 도구의 지침 문서는 Electron 템플릿과 글자까지 같다', () =>
{
    // 이 도구도 Electron 프로젝트다. 새 Electron 프로젝트가 받는 문서를 그대로 둔다 (규칙 문서, 색인, 기획 참고 문서).
    // 이 도구만의 문서(docs/architecture, planning의 요청서와 panel 정의, WorkDocs)는 여기서 보지 않는다.
    const TypeRoot = path.join(EngineRoot, 'templates', 'types', 'electron-desktop');
    const Documents = fs.readdirSync(TypeRoot, { recursive: true, encoding: 'utf8' })
        .map((File) => File.split(path.sep).join('/'))
        .filter((File) => File.endsWith('.md'))
        .sort();

    assert.equal(Documents.length, 15);
    Documents.forEach((File) => assert.equal(Read(File), ReadTypeFile('electron-desktop', File), File));

    // 모든 타입이 함께 받는 규칙 문서(원격 저장소에 올리는 절차)도 같다.
    const Shared = ['AgentWorks', 'docs', 'project-rules', 'GIT_REMOTE_WORKFLOW_V1.md'];

    assert.equal(Read(...Shared), Read('templates', 'common', ...Shared));
    assert.equal(ReadOwnRule(TypeDocumentNames['electron-desktop']), ReadRule('electron-desktop', TypeDocumentNames['electron-desktop']));
});

test('다섯 타입에서 같아야 하는 색인과 기획 문서는 글자까지 같다', () =>
{
    const Same = [
        ['AGENTS.md'],
        ['AgentWorks', 'INDEX.md'],
        ['AgentWorks', 'planning', 'README.md'],
        ['AgentWorks', 'planning', 'reference', 'GEMINI_PANEL_SECTION_SCAFFOLD_PERSONA_V1.md'],
        ['AgentWorks', 'planning', 'reference', 'STEP_1_BRIEF_TO_PANEL_BOOTSTRAP_V1.md'],
        ['AgentWorks', 'planning', 'reference', 'STEP_2_PANEL_CONTROLLER_ACTION_INTERACTION_V1.md'],
        ['AgentWorks', 'planning', 'reference', 'STEP_3_MANAGER_EXTRACTION_V1.md'],
    ];

    Same.forEach((Parts) =>
    {
        const Base = ReadTypeFile('electron-desktop', ...Parts);

        ProjectTypes.forEach((ProjectType) => assert.equal(ReadTypeFile(ProjectType, ...Parts), Base, `${ProjectType} / ${Parts.join('/')}`));
    });
});

test('타입마다 한두 줄만 다른 기획 문서는 그 줄 말고는 같다', () =>
{
    // 구현 순서 문서는 Step 0의 예시 한 줄이, 요청서 양식은 대상 플랫폼 줄이 타입마다 다르다 (브라우저 확장은 entrypoint를 묻는 줄이 하나 더 있다).
    const Cases: [string[], number][] = [
        [['AgentWorks', 'planning', 'reference', 'IMPLEMENTATION_STEP_WORKFLOW_V1.md'], 1],
        [['AgentWorks', 'planning', 'reference', 'PROJECT_REQUEST_BRIEF_V1.md'], 2],
    ];

    Cases.forEach(([parts, allowed]) =>
    {
        const BaseLines = ReadTypeFile('electron-desktop', ...parts).split('\n');

        ProjectTypes.forEach((ProjectType) =>
        {
            const Lines = ReadTypeFile(ProjectType, ...parts).split('\n');
            const Different = Lines.filter((Line) => BaseLines.includes(Line) === false);

            assert.ok(Different.length <= allowed, `${ProjectType} / ${parts.join('/')}: ${Different.join(' | ')}`);
        });
    });
});

test('타입 문서는 시작 코드가 넣는 파일의 이름을 모두 적는다', () =>
{
    // 구조도나 본문 어디에든 파일 이름이 나오면 된다. 시작 파일을 더하고 문서에 적지 않으면 여기서 걸린다.
    ProjectTypes.forEach((ProjectType) =>
    {
        const Document = ReadRule(ProjectType, TypeDocumentNames[ProjectType]);
        const Missing = ProjectTypeDataManager.GetInstance().GetInfo(ProjectType).ScaffoldFiles
            .map((File) => path.posix.basename(File.path))
            .filter((Name) => Name !== '.gitkeep' && Document.includes(Name) === false);

        assert.deepEqual(Missing, [], ProjectType);
    });
});

test('템플릿의 규칙 문서는 줄 끝이 LF다', () =>
{
    ProjectTypes.forEach((ProjectType) =>
    {
        const Folder = path.join(EngineRoot, 'templates', 'types', ProjectType, 'AgentWorks', 'docs', 'project-rules');

        fs.readdirSync(Folder).filter((Name) => Name.endsWith('.md')).forEach((Name) =>
        {
            assert.equal(fs.readFileSync(path.join(Folder, Name)).includes(13), false, `${ProjectType} / ${Name}`);
        });
    });
});
