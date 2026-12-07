// 화면에 표시하는 문자열 리소스 (한국어).
import { SayMessage } from '@/core/localization/MessageTable';
import type { MessageTable } from '@/core/localization/MessageTable';
import { WarningsFilePath } from '@/define/GenerationTypes';
import type { BuildStep, GenerationMessage, GenerationSummary, PostCreateNote, ToolMessage, ToolStep } from '@/define/MessageTypes';

// 도구 쪽이 알린 값(ToolMessage)을 화면에 보일 글로 바꾸는 표. 명령의 영어 표는 BootstrapTaskStrings.ts에 있다.
const ToolStepNames: Record<ToolStep, string> = {
    ReleaseIndex: '공식 배포 목록 받기',
    Sha256List: 'SHA-256 목록 받기',
    LatestRelease: '최신 릴리스 정보 받기',
    ReleaseManifest: '공식 릴리스 목록 받기',
    Archive: '받기',
    Extract: '압축 풀기',
    FirstRun: '처음 실행 (Dart SDK 준비)',
};

const ToolMessageTexts: MessageTable<ToolMessage> = {
    NotFound: () => '명령을 찾지 못함',
    Unanswered: (M) => `명령이 응답하지 않음 (${M.Path})`,
    Unlisted: (M) => `설치돼 있지만 PATH에 없음 (${M.Folder})`,
    VersionUnread: (M) => `버전 확인 실패 (필요: ${M.Required ?? '확인 불가'} 이상)`,
    VersionTooOld: (M) => `현재 ${M.Current} / 필요 ${M.Required} 이상${M.Packages.length > 0 ? ` (${M.Packages.join(', ')} 기준)` : ''}`,
    VersionNoMatch: (M) => `현재 ${M.Current} / 맞는 버전 없음 (${M.Ranges.join(', ')})`,

    UnsupportedOs: () => '이 운영체제에서는 자동 설치를 지원하지 않습니다. 설치 안내에 따라 준비한 뒤 다시 확인해 주세요.',
    ForeignUnanswered: (M) => `찾은 명령(${M.Path})이 응답하지 않습니다. 그 설치를 고치거나 지운 뒤 다시 확인해 주세요.`,
    ForeignUnlisted: (M) => `${M.Folder}에 설치돼 있지만 PATH에 없습니다. 그 폴더를 PATH에 넣은 뒤 다시 확인해 주세요.`,
    ForeignInUse: (M) => `지금 쓰이는 것(${M.Path})은 이 프로그램이 설치한 것이 아니라서 대신 바꾸지 않습니다. 직접 맞춘 뒤 다시 확인해 주세요.`,

    Fetching: (M) => `[${M.Tool}] ${ToolStepNames[M.Step]}: ${M.Url}`,
    ChosenVersion: (M) => `[${M.Tool}] 설치할 버전: ${M.Version}`,
    WorkFolder: (M) => `[${M.Tool}] 임시 폴더: ${M.Folder}`,
    DownloadedBytes: (M) => `[${M.Tool}] 다운로드 ${M.Megabytes} MB`,
    DownloadedPercent: (M) => `[${M.Tool}] 다운로드 ${M.Percent}% (${M.Megabytes} / ${M.TotalMegabytes} MB)`,
    CheckingSha256: (M) => `[${M.Tool}] SHA-256 확인: ${M.Expected}`,
    Running: (M) => `[${M.Tool}] ${ToolStepNames[M.Step]}: ${M.Command}`,
    Output: (M) => M.Text,
    MovingPrevious: (M) => `[${M.Tool}] 이전 설치 치우기: ${M.Folder}`,
    Placing: (M) => `[${M.Tool}] 설치 자리에 놓기: ${M.Folder}`,
    WritingNpmConfig: (M) => `[${M.Tool}] npm 전역 설치 위치 설정: ${M.File}`,
    AddingPath: (M) => `[${M.Tool}] 사용자 PATH에 등록: ${M.Folder}`,
    CheckingInUse: (M) => `[${M.Tool}] 쓰는 중인 프로그램 확인: ${M.Folder}`,
    MovingAside: (M) => `[${M.Tool}] 치우기: ${M.Folder}`,
    RemovingPath: (M) => `[${M.Tool}] 사용자 PATH에서 빼기: ${M.Folder}`,
    WorkFolderLeft: (M) => `[${M.Tool}] 임시 폴더를 지우지 못했습니다: ${M.Folder}`,
    RemovingLeftover: (M) => `[${M.Tool}] 남은 임시 폴더 지우기: ${M.Folder}`,
    RestoringPrevious: (M) => `[${M.Tool}] 이전 설치를 제자리로 되돌리기: ${M.Folder}`,

    NoInstallFolder: (M) => `설치할 폴더를 정하지 못했습니다: 환경 변수 ${M.Variable}이 없습니다.`,
    InstallFolderTaken: (M) => `설치할 자리에 다른 파일이 있어 덮어쓰지 않습니다: ${M.Folder}`,
    StepFailed: (M) => `${ToolStepNames[M.Step]}에 실패했습니다: ${M.Detail}`,
    ReleaseUnreadable: () => '릴리스 정보를 읽지 못했습니다.',
    ReleaseAssetIncomplete: (M) => `릴리스 파일의 주소나 SHA-256이 없습니다: ${M.Name}`,
    ReleaseAssetMissing: (M) => `릴리스에서 받을 파일을 찾지 못했습니다: ${M.Pattern}`,
    Sha256Mismatch: (M) => `받은 파일의 SHA-256이 공식 값과 다릅니다 (받은 파일: ${M.Actual}).`,
    TarMissing: () => '압축을 풀 Windows의 tar.exe를 찾지 못했습니다.',
    PreviousInUse: (M) => `이전 설치를 치우지 못했습니다. 그 폴더의 프로그램을 쓰고 있으면 닫고 다시 해 주세요: ${M.Detail}`,
    PlaceFailed: (M) => `설치 자리로 옮기지 못했습니다: ${M.Detail}`,
    AddPathFailed: (M) => `사용자 PATH에 등록하지 못했습니다: ${M.Detail}`,
    RemovePathFailed: (M) => `사용자 PATH에서 빼지 못했습니다: ${M.Detail}`,
    NothingInstalledHere: (M) => `이 프로그램이 설치해 둔 것이 없습니다: ${M.Folder}`,
    // 지우기의 실패는 화면이 "지우지 못했습니다." 뒤에 붙여 보인다. 그래서 같은 말을 되풀이하지 않는다.
    RemoveInUse: (M) => `폴더를 쓰는 프로그램을 닫고 다시 해 주세요: ${M.Detail}`,
    FolderInUse: (M) => `실행 중인 프로그램을 닫아 주세요: ${M.Processes.map((P) => `${P.Name} (${P.Id})`).join(', ')}`,
    InUseCheckFailed: (M) => `실행 중인 프로그램을 확인하지 못해 그대로 두었습니다: ${M.Detail}`,
    ToolsBusy: () => '다른 창이나 명령에서 도구 작업 중입니다. 끝난 뒤 다시 해 주세요.',
    NodeIndexUnreadable: () => 'Node.js 공식 배포 목록을 읽지 못했습니다.',
    NodeNoMatchingLts: () => '요구 범위에 맞는 Node.js LTS를 공식 배포 목록에서 찾지 못했습니다.',
    NodeSha256Missing: (M) => `SHA-256 목록에 ${M.File}이 없습니다.`,
    FlutterNoStable: () => 'Flutter 릴리스 목록에 stable 채널 정보가 없습니다.',
    FlutterNoStableHash: () => '최신 Flutter stable 릴리스 해시를 찾지 못했습니다.',
    FlutterNoDownload: () => '최신 Flutter stable 릴리스의 다운로드 정보를 찾지 못했습니다.',
    FlutterBadArchivePath: () => 'Flutter 릴리스의 다운로드 경로가 올바르지 않습니다.',
    GitPostInstallUnfinished: () => 'PortableGit의 마무리 스크립트(post-install.bat)가 끝나지 않았습니다.',
    Unexpected: (M) => M.Detail,

    // 도구 안내의 제목이 이미 "설치하지 못했습니다"라서, 실패의 안내는 도구 이름과 까닭만 적는다.
    GuideBlocked: (M, Say) => `${M.Tool}: ${Say(M.Reason)}`,
    GuideFailed: (M, Say) => `${M.Tool}: ${Say(M.Reason)}`,
    GuideStillOutdated: (M, Say) => `설치는 끝났지만 아직 요구 버전에 맞지 않습니다: ${M.Tool} (${Say(M.Issue)})`,
    GuideStillMissing: (M) => `설치는 끝났지만 ${M.Tool} 명령을 찾지 못했습니다. 앱을 다시 열어 주세요.`,

    BadRequest: () => '요청이 올바르지 않습니다.',
    AlreadyInstalling: () => '이미 설치하는 중입니다.',
    BusyResetting: () => '도구를 지우는 중입니다.',
    InstallCancelled: () => '설치를 취소했습니다.',
    BusyInstalling: () => '도구를 설치하는 중이라 지울 수 없습니다.',
    AlreadyResetting: () => '이미 지우는 중입니다.',

    SimulatedMissing: () => '준비되지 않음 (시뮬레이션)',
    SimulatedManual: () => '자동 설치 불가 (시뮬레이션)',
    SimulatedPreparing: (M) => `[시뮬레이션] ${M.Tool} 설치를 준비합니다.`,
    SimulatedDownload: (M) => `[시뮬레이션] 다운로드 ${M.Percent}%`,
    SimulatedExtracting: () => '[시뮬레이션] 압축을 푸는 중입니다.',
    SimulatedFailure: () => '시뮬레이션으로 만든 설치 실패입니다.',
    SimulatedRemoved: (M) => `[시뮬레이션] ${M.Tool}을(를) 지운 것으로 둡니다.`,
};

// 생성 쪽이 알린 값(GenerationMessage)을 화면의 실행 로그에 보일 글로 바꾸는 표. 화면에서 만든 프로젝트의 실행 기록(log/bootstrap.log)도 이 글로 남는다.
// 명령의 영어 표는 BootstrapTaskStrings.ts에 있다. 여러 줄인 알림은 줄바꿈으로 잇고, 받는 쪽이 줄마다 나눠 보인다.
const BuildStepNames: Record<BuildStep, string> = {
    InitFramework: '프레임워크 초기화 실행',
    GitInit: 'Git 저장소 초기화',
    GitAdd: 'Git 추적 파일 추가',
    GitIdentity: 'Git 임시 작성자 설정',
    GitCommit: 'Git 첫 커밋 생성',
    Dependencies: '의존성 설치',
    WxtDependencies: 'WXT 의존성 설치',
    LatestLintCheck: '최신 린트 도구 확인',
};

const PostCreateNoteTexts: Record<PostCreateNote, string> = {
    FlutterMobileDevice: '기기나 에뮬레이터에서 실행하려면 Android SDK와 Java(Android)나 Xcode(iOS, macOS에서만)가 필요합니다. 프로젝트 폴더에서 flutter doctor로 준비 상태를 확인하세요.',
    FlutterMobileDeviceGuide: '준비하는 순서와 확인 방법은 AgentWorks/docs/project-rules/MOBILE_DEVICE_SETUP_GUIDE_V1.md에 있습니다.',
};

const FailedHeader = '[bootstrap] 만들지 못했습니다';

function SayFlag(Value: boolean): string
{
    return Value ? '예' : '아니오';
}

// 목록 하나를 "- 제목:" 아래에 "  - 항목"으로 적는다. 비어 있으면 적지 않는다.
function SayList(Title: string, Items: string[]): string[]
{
    return Items.length > 0 ? [`- ${Title}:`, ...Items.map((Item) => `  - ${Item}`)] : [];
}

function SaySummary(Summary: GenerationSummary): string
{
    return [
        '부트스트랩 요약',
        `- 프로젝트 타입: ${Summary.ProjectType}`,
        `- 프로젝트 루트: ${Summary.ProjectRoot}`,
        `- 기존 루트 재사용: ${SayFlag(Summary.UseExistingRoot)}`,
        ...(Summary.WxtUiEntry == null ? [] : [`- WXT 기본 UI 엔트리: ${Summary.WxtUiEntry}`]),
        `- 프레임워크 초기화: ${SayFlag(Summary.InitFramework)}`,
        `- Git 초기화: ${SayFlag(Summary.Git)}`,
        `- 드라이런: ${SayFlag(Summary.DryRun)}`,
        `- 선택한 add-on: ${Summary.Addons.length > 0 ? Summary.Addons.join(', ') : '없음'}`,
        '- 생성한 표준 폴더:',
        ...Summary.StandardDirectories.map((Folder) => `  - ${Folder}`),
        ...SayList('생성한 타입별 스캐폴드 폴더', Summary.ScaffoldDirectories),
        ...SayList('생성한 add-on 폴더', Summary.AddonDirectories),
        ...SayList('실행한 프레임워크 초기화 명령', Summary.InitCommand == null ? [] : [Summary.InitCommand]),
        ...SayList('실행한 add-on 초기화 명령', Summary.AddonSetupCommands),
        ...SayList('통과한 검증 명령', Summary.VerifyCommands),
        ...SayList('다음에 확인할 것', Summary.Notes.map((Note) => PostCreateNoteTexts[Note])),
        ...(Summary.HasAgentsGuide ? ['- 이 프로젝트에서 작업하기 전에 읽을 것: AGENTS.md'] : []),
        ...(Summary.WarningsFile == null ? [] : [`- 생성기가 끝내지 못한 일 ${Summary.WarningCount}건: ${Summary.WarningsFile} (프로젝트의 에이전트가 먼저 읽고 처리한다)`]),
    ].join('\n');
}

const GenerationMessageTexts: MessageTable<GenerationMessage> = {
    BootstrapLine: (M, Say) => `[bootstrap] ${Say(M.Line)}`,
    Output: (M) => M.Text,

    UnsupportedType: (M) => `지원하지 않는 타입입니다: ${M.ProjectType}`,
    ProjectType: (M) => `프로젝트 타입: ${M.ProjectType}`,
    ProjectRoot: (M) => `프로젝트 루트: ${M.ProjectRoot}`,
    NodeRanges: (M) => `Node.js 요구 버전 확인 (npm): ${M.Ranges}`,
    Summary: (M) => SaySummary(M.Summary),
    Finished: () => '프로젝트 부트스트랩 완료',
    VerifyFailed: (M) => [
        '경고: 프로젝트는 만들었지만 만든 뒤 검증이 통과하지 않았습니다',
        `- 검증 대상: ${M.Addon == null ? '프로젝트 기본 구성' : `추가 기능 ${M.Addon}`}`,
        `- 통과하지 않은 명령: ${M.Command} (종료 코드 ${M.ExitCode})`,
        '- 프로젝트 폴더에서 이 명령을 다시 실행하면 첫 번째 오류를 볼 수 있습니다. 프로젝트가 기대는 외부 도구가 바뀌었을 수 있습니다.',
    ].join('\n'),
    EditSkipped: (M, Say) => [
        '경고: 프레임워크 파일을 고치는 일 하나를 하지 못하고 넘어갔습니다',
        `- 하려던 일: ${Say(M.Intent)}`,
        `- 하지 못한 까닭: ${Say(M.Reason)}`,
    ].join('\n'),
    Cancelled: () => '[bootstrap] 실행을 취소했습니다.',

    FailedRootExists: () => [
        FailedHeader,
        '- 같은 이름의 프로젝트 폴더가 이미 있습니다.',
        '- 새로 만들려면 이름을 바꾸거나 기존 폴더를 치우세요.',
        '- 기존 폴더 안에 추가하려면 설정 화면에서 "기존 폴더에 추가"를 고르세요.',
    ].join('\n'),
    FailedValidation: (M, Say) => [FailedHeader, `- ${Say(M.Reason)}`].join('\n'),
    FailedPrerequisite: (M) => [
        FailedHeader,
        '- 준비되지 않은 것이 있습니다.',
        ...M.Items.map((Item) => `- ${Item.Tool}: ${SayMessage(ToolMessageTexts, Item.Issue)} (${Item.GuideUrl})`),
    ].join('\n'),
    FailedMissingTool: (M) => [
        FailedHeader,
        '- 필요한 실행 파일을 찾지 못했습니다.',
        '- Node.js, npm/npx, Flutter, Git 중 현재 타입에 필요한 도구가 PATH에 잡혀 있는지 확인하세요.',
        `- 상세 원인: ${M.Detail}`,
    ].join('\n'),
    FailedMissingFile: (M) => [FailedHeader, '- 필요한 파일을 찾지 못했습니다.', `- 상세 원인: ${M.Detail}`].join('\n'),
    FailedCommand: (M) => [
        FailedHeader,
        '- 프레임워크 초기화 또는 Git 명령 실행 중 오류가 발생했습니다.',
        '- 위에 나온 영문 오류 메시지에서 첫 번째 원인 줄을 확인하세요.',
        '- 자주 있는 원인: 프로젝트 이름 규칙 위반, 이미 존재하는 폴더, 누락된 실행 도구, 잠긴 파일.',
        ...(M.IsFlutter ? ['- Flutter 프로젝트 이름으로는 Dart의 예약어(class 등)나 Flutter가 쓰는 패키지 이름(flutter, flutter_test 등)을 쓸 수 없습니다.'] : []),
        `- 실패 명령 종료 코드: ${M.ExitCode}`,
    ].join('\n'),
    FailedUnexpected: (M) => [FailedHeader, `- 예기치 않은 오류가 발생했습니다: ${M.Detail}`].join('\n'),

    NameUppercase: (M) => `${M.ProjectType} 프로젝트 이름은 npm 패키지 규칙상 대문자를 사용할 수 없습니다. 현재 입력값: '${M.Name}'. 소문자, 숫자, 하이픈(-) 위주 이름으로 바꿔서 다시 실행하세요. 예: my-app`,
    NameCharset: (M) => `${M.ProjectType} 프로젝트 이름은 소문자, 숫자, 점(.), 밑줄(_), 하이픈(-)만 사용하는 것이 안전합니다. 현재 입력값: '${M.Name}'. 예: my-app`,
    NameDart: (M) => `${M.ProjectType} 프로젝트 이름은 Dart 패키지 규칙상 소문자, 숫자, 밑줄(_)만 쓸 수 있고 숫자로 시작할 수 없습니다. 현재 입력값: '${M.Name}'. 예: my_app`,
    ScreenOnlyWxt: (M) => `화면(Screen)은 wxt-browser-extension 타입에서만 고를 수 있습니다. 현재 타입: '${M.ProjectType}'.`,
    AddonUnknown: (M) => `지원하지 않는 add-on 입니다: '${M.Addon}'. 지원 목록: ${M.Supported.length > 0 ? M.Supported.join(', ') : '없음'}`,
    AddonIncompatible: (M) => `add-on '${M.Addon}'은(는) '${M.ProjectType}' 타입과 호환되지 않습니다.${M.Compatible == null ? '' : ` 호환 타입: ${M.Compatible.length > 0 ? M.Compatible.join(', ') : '없음'}`}`,
    RootIsFile: (M) => `같은 이름의 파일이 있어서 폴더를 만들 수 없습니다: ${M.ProjectRoot}`,
    TemplateChanged: (M) => `${M.Framework} 템플릿의 모양이 달라져 정리하지 못했습니다: ${M.Detail}`,
    ProjectFileProblem: (M) => `만들던 프로젝트의 파일을 고치지 못했습니다: ${M.Detail}`,

    Running: (M) => `${BuildStepNames[M.Step]}: ${M.Command}`,
    StandardFolders: () => '표준 폴더 생성',
    TypeScaffold: () => '타입별 스캐폴드 생성',
    AddonScaffold: (M) => `선택한 add-on 스캐폴드 생성: ${M.Addons.join(', ')}`,
    AgentDocuments: () => 'AgentWorks/에이전트 템플릿 복사',
    AddonManuals: (M) => `선택한 add-on 매뉴얼 복사: ${M.Addons.join(', ')}`,
    Gitignore: () => '.gitignore 갱신',
    FrameworkRepository: () => '프레임워크가 생성한 Git 저장소 사용',
    GitFallbackIdentity: (M) => `Git 사용자 정보가 없어 이 저장소에만 임시 작성자를 넣음: ${M.Name} <${M.Email}>`,
    VerifyProject: (M) => `프로젝트 검증 실행: ${M.Command}`,
    NextStarter: () => 'Next.js starter 후처리: App Router 기본 layout과 page를 AppShell 기준으로 교체',
    NextTypecheckScript: () => 'package.json 스크립트 추가: typecheck',
    WxtStarter: () => 'WXT starter 후처리: srcDir 기반 구조와 package 설정 정리',
    WxtUiEntrySwitch: (M) => `WXT 기본 UI 엔트리 전환: popup -> ${M.UiEntry}`,
    WxtUiEntryTidy: (M) => `WXT UI 엔트리 정리: ${M.UiEntry}의 시작점을 AppShell 기준으로 교체, 예제 파일 제거`,
    WxtBackground: () => 'WXT background 정리: 시작점이 process bridge를 잇게 교체',
    WxtSrcDir: () => "wxt.config.ts에 srcDir: 'src' 추가 (폴더를 src 아래로 옮겼으므로)",
    WxtEslint: () => 'ESLint 구성 추가: eslint.config.mjs, package.json의 lint 스크립트',
    WxtLintLatest: () => '린트 도구 설치: 최신 버전을 먼저 넣는다',
    WxtLintFallback: () => '최신 린트 도구끼리 맞지 않아 설치하지 못했습니다. 확인된 버전으로 넣습니다.',
    WxtLintRevert: () => '최신 린트 도구로는 린트가 통과하지 않습니다. 확인된 버전으로 되돌립니다.',
    WxtLintRevertFailed: () => '확인된 버전으로 되돌리지 못했습니다. 최신 린트 도구를 그대로 둡니다.',
    ElectronStarter: () => 'Electron starter 후처리: Forge 기본 starter를 app/desktop + app/frontend 구조로 교체',
    ElectronLint: () => '린트 정리: 포매터 검사를 빼고, 린트가 문제를 찾으면 통과하지 않게 함',
    ElectronPinVersions: () => 'Forge가 골라 깐 판을 package.json에 고정해 적음 (잠금 파일 없이 다시 설치해도 같은 판이 깔리게)',
    ElectronRendererEntry: (M) => `Forge 설정의 renderer 시작점 바꾸기: ${M.From} -> ${M.To}`,
    ElectronPreloadConfig: () => "Forge 설정에서 preload를 개발 서버를 끈 webpack 설정으로 묶기: const preloadConfig = { ...rendererConfig, devServer: false }를 선언하고, preload 항목(js: './src/preload.ts')에 config: preloadConfig를 넣는다. 개발 서버가 넣는 코드가 sandbox의 preload에서 돌지 않는다",
    ElectronWebpackAlias: (M) => `webpack 설정에 "@/" 경로(src) 넣기: ${M.File}`,
    ElectronCsvImport: (M) => `CSV 파일을 글로 가져오기: ${M.Rules}의 규칙 목록 맨 앞에 { test: /\\.csv$/, type: 'asset/source' }, ${M.Declarations}에 '*.csv' 모듈 선언`,
    ElectronTsconfig: () => 'tsconfig.json의 compilerOptions에 jsx: "react-jsx"와 paths "@/*": ["./src/*"] 넣기',
    FlutterStarter: () => 'Flutter starter 후처리: 기본 main과 widget_test를 AppShell 기준으로 교체',
    FlutterPubspec: (M) => `pubspec 정리: 데이터 폴더를 asset으로 등록 (${M.Folders.join(', ')})`,
    FlutterLints: (M) => `분석 설정 정리: 규칙 문서의 이름 규칙(PascalCase)과 맞지 않는 린트를 analysis_options.yaml의 linter.rules에서 "이름: false"로 끔 (${M.Lints.join(', ')})`,
    KeepManagedBlocks: (M) => `프레임워크가 AGENTS.md에 넣은 안내를 유지: ${M.Count}개`,

    ManifestPermissions: (M) => `확장 manifest 권한 추가: ${M.Permissions.join(', ')}`,
    ManifestPermissionsManual: (M) => `wxt.config.ts에 manifest 설정이 이미 있어 권한을 자동으로 넣지 못했습니다. permissions에 직접 추가하세요: ${M.Permissions.join(', ')} (${M.Path})`,
    AddonVerify: (M) => `add-on 검증 실행 (${M.Addon}): ${M.Command}`,
    AddonSetup: (M) => `add-on 초기화 실행 (${M.Addon}): ${M.Command}`,
    AddonOptionsToDisable: (M) => `설정에서 끌 옵션 (${M.Addon}): ${M.Path}의 ${M.Options.join(', ')}`,
    AddonOptionsDisabled: (M) => `설정에서 끔 (${M.Addon}): ${M.Path}의 ${M.Removed.join(', ')}`,
    AddonVitePlugin: (M) => `Vite 플러그인 연결 (${M.Addon}): ${M.Path}에 ${M.Package}${M.WhenPackages.length > 0 ? ` (프로젝트가 ${M.WhenPackages.join(', ')}로 연결돼 있을 때)` : ''}`,
    ScriptsSorted: (M) => `package.json 스크립트 정렬: ${M.Scripts.join(', ')}`,
    PackageScripts: (M) => `package.json의 scripts에 넣기: ${Object.entries(M.Scripts).map(([Name, Command]) => `"${Name}": "${Command}"`).join(', ')}`,
    EslintIgnores: (M) => `ESLint 생성물 제외 경로 추가: ${M.Paths.join(', ')}`,
    TsconfigIncludes: (M) => `tsconfig 타입 경로 추가 (${M.Addon}): ${M.Paths.join(', ')}`,

    BadRequest: () => '요청이 올바르지 않습니다.',
    AlreadyRunning: () => '이미 실행 중인 작업이 있습니다.',
    RunCrashed: (M) => `[bootstrap] 실행 실패: ${M.Detail}`,
};

export const Strings = {
    App: {
        Title: 'Project Bootstrap',
    },
    Setup: {
        Heading: '새 프로젝트',
        Question: '무엇을 만드나요?',
        TypeGroupLabel: '프로젝트 타입',
        NameLabel: '이름',
        NamePlaceholder: '예: my-app',
        LocationLabel: '위치',
        ChangeLocation: '변경',
        ScreenLabel: '화면',
        ScreenGroupLabel: '확장 프로그램 기본 화면',
        SettingsLabel: '설정',
        InitFramework: '프레임워크 초기화',
        Git: 'Git 저장소 만들기',
        AddonsLabel: '추가 기능',
    },
    Types: {
        WebApp: '웹 앱',
        BrowserExtension: '브라우저 확장',
        DesktopApp: '데스크톱 앱',
        MobileApp: '모바일 앱',
    },
    WxtEntries: {
        Popup: '팝업',
        SidePanel: '사이드 패널',
        Options: '옵션 페이지',
        NewTab: '새 탭',
    },
    Hints: {
        NpmUppercase: '이 타입은 npm 규칙상 대문자를 쓸 수 없습니다. 예: my-app',
        NpmCharset: '소문자, 숫자, 점(.), 밑줄(_), 하이픈(-)만 쓸 수 있습니다.',
        DartPackageName: '이 타입은 소문자, 숫자, 밑줄(_)만 쓸 수 있고 숫자로 시작할 수 없습니다. 예: my_app',
        InvalidFolderName: '폴더 이름에 쓸 수 없는 문자가 들어 있습니다.',
        FolderExistsBefore: '같은 이름의 폴더가 이미 있습니다. 이름을 바꾸거나 ',
        FolderExistsAction: '기존 폴더에 추가',
        FolderExistsAfter: '할 수 있습니다.',
        ReusingBefore: '기존 폴더 ',
        ReusingAfter: '에 추가합니다. ',
        ReusingAction: '되돌리기',
    },
    Notice: {
        EngineMissing: (EngineRoot: string) => `생성 엔진을 찾지 못했습니다: ${EngineRoot}`,
    },
    Tools: {
        NeedInstall: (Names: string) => `${Names} 설치가 필요합니다.`,
        NeedUpdate: (Names: string) => `${Names} 업데이트가 필요합니다.`,

        Install: '설치',
        Update: '업데이트',
        OpenGuide: '설치 안내',
        Recheck: '다시 확인',
        Retry: '다시 시도',
        Preparing: '설치를 준비하는 중',
        Installing: (Name: string) => `${Name} 설치 중`,
        InstallingOf: (Name: string, Index: number, Total: number) => `${Name} 설치 중 (${Index}/${Total})`,
        Done: '설치했습니다.',
        Failed: '설치하지 못했습니다.',
    },
    // 도구 쪽이 알린 값을 글로 바꾸는 표. SayMessage(Strings.ToolMessages, 알림)로 쓴다.
    ToolMessages: ToolMessageTexts,
    // 생성 쪽이 알린 값을 글로 바꾸는 표. SayMessage(Strings.GenerationMessages, 알림)로 쓴다.
    GenerationMessages: GenerationMessageTexts,
    // 추가 기능을 고를 때 보이는 설명. 키는 애드온의 Id(addons.json의 키)다.
    AddonSummaries: {
        supabase: 'Supabase Database/Auth 연동을 준비하는 플랫폼별 기반 골격과 매뉴얼',
        'cloudflare-workers': 'Git 연결 없이 로컬 프로젝트를 바로 Cloudflare Workers에 검증·배포하는 vinext 코드와 명령',
    } as Record<string, string>,
    Dock: {
        ToolStatus: '도구 상태',
        Command: '실행 명령',
        CommandTitle: '이 설정으로 실행되는 명령',
        Copy: '복사',
        Copied: '실행 명령을 복사했습니다',
        DryRun: '미리 실행',
        DryRunTooltip: '파일을 만들지 않고 과정만 확인합니다 (Dry Run)',
        Create: '프로젝트 만들기',
        Cancel: '취소',
        NewProject: '새 프로젝트',
        OpenFolder: '폴더 열기',
        BackToSetup: '설정으로 돌아가기',
        Retry: '다시 시도',
        StepProgress: (Current: number, Total: number) => `${Total}단계 중 ${Current}단계`,
    },
    Run: {
        LogLabel: '실행 로그',
        TitleRunning: '프로젝트를 만드는 중입니다',
        TitleDryRunning: '미리 실행하는 중입니다',
        TitleSucceeded: '프로젝트를 만들었습니다',
        TitleSucceededWithWarnings: (Count: number) => `프로젝트를 만들었습니다. 생성기가 끝내지 못한 일이 ${Count}건 있습니다`,
        WarningsNote: `끝내지 못한 일은 프로젝트의 ${WarningsFilePath}에 적었습니다. 그 프로젝트의 에이전트가 먼저 읽고 처리합니다.`,
        TitleDrySucceeded: '미리 실행을 마쳤습니다',
        TitleFailed: '만들지 못했습니다',
        TitleVerifyFailed: '만든 뒤 검증에 실패했습니다',
        SubVerifyFailed: '프로젝트는 만들어졌습니다.',
        TitleCancelled: '취소했습니다',
        SubDrySucceeded: '실제 파일은 만들지 않았습니다.',
        SubFailedAt: (StepTitle: string) => `${StepTitle} 단계에서 멈췄습니다.`,
        SubFailed: '첫 단계를 시작하기 전에 멈췄습니다.',
        SubCancelled: '이미 만들어진 파일이 있으면 위치에 남아 있을 수 있습니다.',
        FailureNote: '실행 로그의 첫 번째 오류 줄을 확인하세요. 설정은 그대로 남아 있습니다.',
        StartFailed: '실행을 시작하지 못했습니다.',
    },
    Steps: {
        Framework: '프레임워크 초기화',
        FrameworkDetail: (Tool: string) => `${Tool} 실행`,
        Scaffold: 'panel-section 구조 만들기',
        ScaffoldDetail: (SourceRoot: string) => `${SourceRoot}/app · core · design · managers · panels`,
        Addons: '추가 기능 넣기',
        Documents: '에이전트 문서 넣기',
        DocumentsDetail: 'AGENTS.md, AgentWorks 규칙 · 작업 문서',
        Git: 'Git 첫 커밋',
        GitDetail: '"Initialize project scaffold"',
        Verify: '만든 뒤 검증',
    },
    ToolStatus: {
        Title: '도구 상태',
        Loading: '도구를 확인하는 중입니다',
        // 준비된 도구는 줄의 오른쪽에 버전을 보인다. 버전을 읽지 못했으면(흉내 도구 등) 이것을 보인다.
        Ready: '준비됨',
        Missing: '없음',
        Unanswered: '응답 없음',
        Unlisted: 'PATH에 없음',
        Reset: '지우기',
        Resetting: '지우는 중',
        Recheck: '다시 확인',
        Rechecking: '확인 중',
        Close: '닫기',
        ResetDone: (Name: string) => `지웠습니다: ${Name}`,
        ResetFailed: (Message: string) => `지우지 못했습니다. ${Message}`,
        ConfirmTitle: (Name: string) => `${Name} 지우기`,
        ConfirmPathLabel: 'PATH에서 뺌',
        ConfirmAction: '지우기',
    },
    Confirm: {
        ReuseTitle: '기존 폴더에 추가할까요?',
        ReuseKeepLabel: '그대로 둠',
        ReuseKeepValue: '기존 파일, Git 기록과 커밋하지 않은 변경',
        ReuseAddLabel: '새로 넣음',
        ReuseAddValue: '에이전트 문서, 아직 없는 구조 파일',
        ReuseOverwriteLabel: '덮어씀',
        ReuseOverwriteValue: '같은 이름의 AGENTS.md와 AgentWorks 템플릿 문서',
        ReuseConfirm: '추가하고 만들기',
        Cancel: '취소',
    },
};
