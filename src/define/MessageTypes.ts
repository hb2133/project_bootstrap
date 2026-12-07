// Manager가 화면과 명령에 알리는 일의 값. 문장이 아니라 값이다: Key로 종류를 가르고, 나머지 칸에 그 일의 값을 담는다.
// 화면은 core/localization/Strings.ts의 한국어 표로, 명령은 bootstrap_task_manager/BootstrapTaskStrings.ts의 영어 표로 글로 바꾼다.
// Key를 더하면 두 표에도 더한다. 빠뜨리면 타입 검사가 알린다 (core/localization/MessageTable.ts).
// 화면과 명령, core/localization이 함께 쓰므로 여기에 둔다.
// 새 프로젝트의 파일에 써 넣는 글(AGENTS.md, 문서, 시작 파일)은 여기에 두지 않는다. 그것은 만드는 쪽의 내용이다.

// ---------- 도구 쪽: ToolInstallManager와 도구 클래스, 화면과 이어 주는 ToolReadinessManager ----------

// 설치하면서 받거나 실행하는 일의 이름. 받기와 실행의 진행 줄, 실패의 까닭에 들어간다.
//   ReleaseIndex     Node.js의 공식 배포 목록 받기
//   Sha256List       SHA-256 목록 받기
//   LatestRelease    GitHub의 최신 릴리스 정보 받기
//   ReleaseManifest  Flutter의 공식 릴리스 목록 받기
//   Archive          설치 파일 받기
//   Extract          압축 풀기
//   FirstRun         Flutter의 처음 실행 (Dart SDK 준비)
export type ToolStep =
    | 'ReleaseIndex'
    | 'Sha256List'
    | 'LatestRelease'
    | 'ReleaseManifest'
    | 'Archive'
    | 'Extract'
    | 'FirstRun';

// 도구의 폴더에서 돌고 있는 프로그램 하나. Name은 확장자 없는 이름(예: node), Id는 프로세스 번호.
export interface ToolProcess
{
    Name: string;
    Id: number;
}

// Tool 칸은 그 도구의 짧은 이름(RequiredTool.ShortName)이다. Detail 칸은 아래에서 올라온 오류의 말을 그대로 담는다.
export type ToolMessage =
    // 2. 판정: 준비되지 않은 까닭
    | { Key: 'NotFound' }
    | { Key: 'Unanswered'; Path: string }
    | { Key: 'Unlisted'; Folder: string }
    // Required는 필요한 가장 낮은 버전. 알아내지 못했으면 null.
    | { Key: 'VersionUnread'; Required: string | null }
    // Packages는 그 버전을 요구한 패키지. 기본 최소 버전으로 판정했으면 빈 목록.
    | { Key: 'VersionTooOld'; Current: string; Required: string; Packages: string[] }
    | { Key: 'VersionNoMatch'; Current: string; Ranges: string[] }

    // 3. 설치 가능 여부: 자동으로 설치할 수 없는 까닭
    | { Key: 'UnsupportedOs' }
    | { Key: 'ForeignUnanswered'; Path: string }
    | { Key: 'ForeignUnlisted'; Folder: string }
    | { Key: 'ForeignInUse'; Path: string }

    // 4와 7. 설치와 지우기의 진행
    | { Key: 'Fetching'; Tool: string; Step: ToolStep; Url: string }
    | { Key: 'ChosenVersion'; Tool: string; Version: string }
    | { Key: 'WorkFolder'; Tool: string; Folder: string }
    | { Key: 'DownloadedBytes'; Tool: string; Megabytes: number }
    | { Key: 'DownloadedPercent'; Tool: string; Percent: number; Megabytes: number; TotalMegabytes: number }
    | { Key: 'CheckingSha256'; Tool: string; Expected: string }
    | { Key: 'Running'; Tool: string; Step: ToolStep; Command: string }
    // 실행한 외부 명령이 낸 줄. 받은 그대로 보인다.
    | { Key: 'Output'; Text: string }
    | { Key: 'MovingPrevious'; Tool: string; Folder: string }
    | { Key: 'Placing'; Tool: string; Folder: string }
    | { Key: 'AddingPath'; Tool: string; Folder: string }
    // Node.js: npm의 설정 파일에 전역 설치의 자리를 쓴다.
    | { Key: 'WritingNpmConfig'; Tool: string; File: string }
    | { Key: 'CheckingInUse'; Tool: string; Folder: string }
    | { Key: 'MovingAside'; Tool: string; Folder: string }
    | { Key: 'RemovingPath'; Tool: string; Folder: string }
    | { Key: 'WorkFolderLeft'; Tool: string; Folder: string }
    // 맞추기: 설치나 지우기가 끊겨 남은 임시 폴더를 지운다.
    | { Key: 'RemovingLeftover'; Tool: string; Folder: string }
    // 새것으로 바꾸다가 끊긴 임시 폴더에 남은 이전 설치를 제자리로 되돌린다.
    | { Key: 'RestoringPrevious'; Tool: string; Folder: string }

    // 4와 7. 설치와 지우기가 멈춘 까닭
    | { Key: 'NoInstallFolder'; Variable: string }
    | { Key: 'InstallFolderTaken'; Folder: string }
    | { Key: 'StepFailed'; Step: ToolStep; Detail: string }
    | { Key: 'ReleaseUnreadable' }
    | { Key: 'ReleaseAssetIncomplete'; Name: string }
    | { Key: 'ReleaseAssetMissing'; Pattern: string }
    | { Key: 'Sha256Mismatch'; Actual: string }
    | { Key: 'TarMissing' }
    | { Key: 'PreviousInUse'; Detail: string }
    | { Key: 'PlaceFailed'; Detail: string }
    | { Key: 'AddPathFailed'; Detail: string }
    | { Key: 'RemovePathFailed'; Detail: string }
    | { Key: 'NothingInstalledHere'; Folder: string }
    | { Key: 'RemoveInUse'; Detail: string }
    // 그 폴더의 실행 파일로 돌고 있는 프로그램이 있다. 지우기와 새것으로 바꾸기를 하지 않았다.
    | { Key: 'FolderInUse'; Folder: string; Processes: ToolProcess[] }
    // 그 폴더에서 돌고 있는 프로그램을 확인하지 못했다. 확인하지 못한 채로는 바꾸지 않는다.
    | { Key: 'InUseCheckFailed'; Detail: string }
    // 다른 창이나 명령이 도구를 설치하거나 지우고 있다. 한 번에 하나만 한다.
    | { Key: 'ToolsBusy' }
    | { Key: 'NodeIndexUnreadable' }
    | { Key: 'NodeNoMatchingLts' }
    | { Key: 'NodeSha256Missing'; File: string }
    | { Key: 'FlutterNoStable' }
    | { Key: 'FlutterNoStableHash' }
    | { Key: 'FlutterNoDownload' }
    | { Key: 'FlutterBadArchivePath' }
    | { Key: 'GitPostInstallUnfinished' }
    // 도구 쪽이 구분하지 못한 실패. 오류의 말을 그대로 담는다.
    | { Key: 'Unexpected'; Detail: string }

    // 6. 직접 설치 안내: 준비되지 않은 채로 끝났을 때. 안의 Reason과 Issue는 위의 알림 하나다.
    | { Key: 'GuideBlocked'; Tool: string; Reason: ToolMessage }
    | { Key: 'GuideFailed'; Tool: string; Reason: ToolMessage }
    | { Key: 'GuideStillOutdated'; Tool: string; Issue: ToolMessage }
    // 설치는 끝났는데 명령을 찾지 못했다. 앱(화면)이나 터미널(명령)을 다시 열어 보라고 한다.
    | { Key: 'GuideStillMissing'; Tool: string }

    // 화면과 이어 주는 쪽(ToolReadinessManager)이 받지 않은 까닭
    | { Key: 'BadRequest' }
    | { Key: 'AlreadyInstalling' }
    | { Key: 'BusyResetting' }
    | { Key: 'InstallCancelled' }
    | { Key: 'BusyInstalling' }
    | { Key: 'AlreadyResetting' }

    // 개발 실행의 흉내 (SimulatedTool)
    | { Key: 'SimulatedMissing' }
    | { Key: 'SimulatedManual' }
    | { Key: 'SimulatedPreparing'; Tool: string }
    | { Key: 'SimulatedDownload'; Percent: number }
    | { Key: 'SimulatedExtracting' }
    | { Key: 'SimulatedFailure' }
    | { Key: 'SimulatedRemoved'; Tool: string };

// ---------- 생성 쪽: GenerationManager, 타입의 빌더, AddonManager, CatalogManager, 화면과 이어 주는 GenerationRunManager ----------

// 빌더가 실행하는 명령의 이름. 진행 줄("<이름>: <명령>")에 들어간다.
//   InitFramework    프레임워크 초기화 실행
//   GitInit          Git 저장소 초기화
//   GitAdd           Git 추적 파일 추가
//   GitIdentity      Git 임시 작성자 설정
//   GitCommit        Git 첫 커밋 생성
//   Dependencies     의존성 설치
//   WxtDependencies  WXT 의존성 설치
//   LatestLintCheck  최신 린트 도구 확인
export type BuildStep =
    | 'InitFramework'
    | 'GitInit'
    | 'GitAdd'
    | 'GitIdentity'
    | 'GitCommit'
    | 'Dependencies'
    | 'WxtDependencies'
    | 'LatestLintCheck';

// 타입의 데이터(post_create_notes)가 가리키는 "다음에 확인할 것"의 이름. 글은 두 표에 있다.
//   FlutterMobileDevice       기기나 에뮬레이터에서 실행하려면 필요한 것
//   FlutterMobileDeviceGuide  그 준비 순서가 적힌 문서
export type PostCreateNote = 'FlutterMobileDevice' | 'FlutterMobileDeviceGuide';

// 도구가 없어서 만들지 못할 때, 없는 도구 하나.
export interface MissingToolItem
{
    Tool: string;
    Issue: ToolMessage;
    GuideUrl: string;
}

// 만든 결과의 요약. 폴더는 프로젝트 폴더 안에서의 경로다.
export interface GenerationSummary
{
    ProjectType: string;
    ProjectRoot: string;
    UseExistingRoot: boolean;
    // 브라우저 확장일 때만 채운다.
    WxtUiEntry: string | null;
    InitFramework: boolean;
    Git: boolean;
    DryRun: boolean;
    Addons: string[];
    StandardDirectories: string[];
    ScaffoldDirectories: string[];
    AddonDirectories: string[];
    InitCommand: string | null;
    AddonSetupCommands: string[];
    VerifyCommands: string[];
    Notes: PostCreateNote[];
    // 만든 프로젝트에 읽을 AGENTS.md가 있는지 (만들지 않은 실행에서는 없다).
    HasAgentsGuide: boolean;
    // 생성기가 끝내지 못한 일의 수와, 그 일을 적은 경고 문서(프로젝트 폴더 안의 경로). 경고가 없거나 만들지 않은 실행이면 0과 null이다.
    WarningCount: number;
    WarningsFile: string | null;
}

export type GenerationMessage =
    // 엔진이 한 일 한 줄. 받는 쪽이 "[bootstrap] "을 붙여 보인다. 안의 Line은 아래의 알림 하나다.
    | { Key: 'BootstrapLine'; Line: GenerationMessage }
    // 실행한 외부 명령이 낸 줄. 받은 그대로 보인다.
    | { Key: 'Output'; Text: string }

    // GenerationManager: 시작과 끝
    | { Key: 'UnsupportedType'; ProjectType: string }
    | { Key: 'ProjectType'; ProjectType: string }
    | { Key: 'ProjectRoot'; ProjectRoot: string }
    | { Key: 'NodeRanges'; Ranges: string }
    | { Key: 'Summary'; Summary: GenerationSummary }
    | { Key: 'Finished' }
    // 아래 둘은 경고다(GenerationWarning). 생성은 멈추지 않고, 끝에 경고 문서와 결과에 모인다.
    // 만든 직후의 검증 명령이 실패했다. Addon이 null이면 타입 자체의 검증이다.
    | { Key: 'VerifyFailed'; Addon: string | null; Command: string; ExitCode: number | null }
    // 프레임워크 파일을 고치는 일 하나를 하지 못하고 넘어갔다. Intent는 하려던 일(아래 진행 알림 하나), Reason은 하지 못한 까닭이다.
    | { Key: 'EditSkipped'; Intent: GenerationMessage; Reason: GenerationMessage }
    | { Key: 'Cancelled' }

    // GenerationManager: 만들지 못했을 때의 안내. 쪽마다 사람이 할 일을 제 말로 적는다.
    | { Key: 'FailedRootExists' }
    | { Key: 'FailedValidation'; Reason: GenerationMessage }
    | { Key: 'FailedPrerequisite'; Items: MissingToolItem[] }
    | { Key: 'FailedMissingTool'; Detail: string }
    | { Key: 'FailedMissingFile'; Detail: string }
    | { Key: 'FailedCommand'; ExitCode: number | null; IsFlutter: boolean }
    | { Key: 'FailedUnexpected'; Detail: string }

    // 만들기 전 검사에서 받지 않은 까닭 (FailedValidation의 Reason)
    | { Key: 'NameUppercase'; ProjectType: string; Name: string }
    | { Key: 'NameCharset'; ProjectType: string; Name: string }
    | { Key: 'NameDart'; ProjectType: string; Name: string }
    | { Key: 'ScreenOnlyWxt'; ProjectType: string }
    | { Key: 'AddonUnknown'; Addon: string; Supported: string[] }
    // Compatible은 그 애드온을 쓸 수 있는 타입. 알 수 없으면 null.
    | { Key: 'AddonIncompatible'; Addon: string; ProjectType: string; Compatible: string[] | null }
    | { Key: 'RootIsFile'; ProjectRoot: string }
    // 프레임워크의 생성 도구가 만든 것의 모양이 달라져 고치지 못했다. Detail은 무엇이 다른지의 기술 문장이다.
    | { Key: 'TemplateChanged'; Framework: string; Detail: string }
    // 만들던 프로젝트의 파일을 고치지 못했다. Detail은 무엇이 문제인지의 기술 문장이다.
    | { Key: 'ProjectFileProblem'; Detail: string }

    // 빌더: 단계의 진행
    | { Key: 'Running'; Step: BuildStep; Command: string }
    | { Key: 'StandardFolders' }
    | { Key: 'TypeScaffold' }
    | { Key: 'AddonScaffold'; Addons: string[] }
    | { Key: 'AgentDocuments' }
    | { Key: 'AddonManuals'; Addons: string[] }
    | { Key: 'Gitignore' }
    | { Key: 'FrameworkRepository' }
    | { Key: 'GitFallbackIdentity'; Name: string; Email: string }
    | { Key: 'VerifyProject'; Command: string }
    | { Key: 'NextStarter' }
    | { Key: 'NextTypecheckScript' }
    | { Key: 'WxtStarter' }
    | { Key: 'WxtUiEntrySwitch'; UiEntry: string }
    | { Key: 'WxtUiEntryTidy'; UiEntry: string }
    | { Key: 'WxtBackground' }
    | { Key: 'WxtSrcDir' }
    | { Key: 'WxtEslint' }
    | { Key: 'WxtLintLatest' }
    | { Key: 'WxtLintFallback' }
    | { Key: 'WxtLintRevert' }
    | { Key: 'WxtLintRevertFailed' }
    | { Key: 'ElectronStarter' }
    | { Key: 'ElectronLint' }
    | { Key: 'ElectronPinVersions' }
    // Electron starter 정리의 일 하나씩. 고치지 못하면 경고(EditSkipped)의 하려던 일로 들어간다.
    | { Key: 'ElectronRendererEntry'; From: string; To: string }
    | { Key: 'ElectronPreloadConfig' }
    | { Key: 'ElectronWebpackAlias'; File: string }
    | { Key: 'ElectronCsvImport'; Rules: string; Declarations: string }
    | { Key: 'ElectronTsconfig' }
    | { Key: 'FlutterStarter' }
    | { Key: 'FlutterPubspec'; Folders: string[] }
    | { Key: 'FlutterLints'; Lints: string[] }
    | { Key: 'KeepManagedBlocks'; Count: number }

    // AddonManager: 추가 기능의 진행
    | { Key: 'ManifestPermissions'; Permissions: string[] }
    // wxt.config.ts에 manifest 설정이 이미 있어 권한을 넣지 못했다. 사람이 직접 넣어야 한다.
    | { Key: 'ManifestPermissionsManual'; Permissions: string[]; Path: string }
    | { Key: 'AddonVerify'; Addon: string; Command: string }
    | { Key: 'AddonSetup'; Addon: string; Command: string }
    | { Key: 'AddonOptionsToDisable'; Addon: string; Path: string; Options: string[] }
    | { Key: 'AddonOptionsDisabled'; Addon: string; Path: string; Removed: string[] }
    // WhenPackages는 그 플러그인을 넣는 조건(프로젝트가 이 패키지로 연결돼 있을 때). 조건 없이 넣으면 빈 목록.
    | { Key: 'AddonVitePlugin'; Addon: string; Path: string; Package: string; WhenPackages: string[] }
    | { Key: 'ScriptsSorted'; Scripts: string[] }
    // package.json의 scripts에 넣을 것(이름과 명령). 넣지 못했을 때 경고의 하려던 일로 쓴다.
    | { Key: 'PackageScripts'; Scripts: Record<string, string> }
    | { Key: 'EslintIgnores'; Paths: string[] }
    | { Key: 'TsconfigIncludes'; Addon: string; Paths: string[] }

    // 화면과 이어 주는 쪽(GenerationRunManager)이 받지 않은 까닭과, 실행이 예외로 끝났을 때
    | { Key: 'BadRequest' }
    | { Key: 'AlreadyRunning' }
    | { Key: 'RunCrashed'; Detail: string };

// 생성기가 끝내지 못한 일 하나. 프로젝트는 끝까지 만들고, 이 값은 실행 줄과 경고 문서(AgentWorks/GENERATION_WARNINGS.md), 결과에 남는다.
export type GenerationWarning = Extract<GenerationMessage, { Key: 'VerifyFailed' | 'EditSkipped' }>;
