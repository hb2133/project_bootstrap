import { SayMessage } from '@/core/localization/MessageTable';
import type { MessageTable } from '@/core/localization/MessageTable';
import type { BuildStep, GenerationMessage, GenerationSummary, PostCreateNote, ToolMessage, ToolStep } from '@/define/MessageTypes';

// 명령(터미널)에 보이는 글 가운데, 도구 쪽이 값으로 알린 것(ToolMessage)을 글로 바꾸는 영어 표.
// 화면의 한국어 표는 core/localization/Strings.ts에 있다. 같은 알림을 쪽마다 제 말로 적는다.
// 명령의 글은 화면에 나오는 글이 아니므로 Strings.ts에 두지 않는다.

const ToolStepNames: Record<ToolStep, string> = {
    ReleaseIndex: 'Fetch the official release index',
    Sha256List: 'Fetch the SHA-256 list',
    LatestRelease: 'Fetch the latest release info',
    ReleaseManifest: 'Fetch the official release list',
    Archive: 'Download',
    Extract: 'Extract',
    FirstRun: 'First run (prepares the Dart SDK)',
};

const ToolMessageTexts: MessageTable<ToolMessage> = {
    NotFound: () => 'command not found',
    Unanswered: (M) => `command does not answer (${M.Path})`,
    Unlisted: (M) => `installed but not on PATH (${M.Folder})`,
    VersionUnread: (M) => `could not read the version (needs ${M.Required ?? 'unknown'} or later)`,
    VersionTooOld: (M) => `current ${M.Current} / needs ${M.Required} or later${M.Packages.length > 0 ? ` (required by ${M.Packages.join(', ')})` : ''}`,
    VersionNoMatch: (M) => `current ${M.Current} / no version fits (${M.Ranges.join(', ')})`,

    UnsupportedOs: () => 'Automatic install is not supported on this operating system. Install it by following the guide, then check again.',
    ForeignUnanswered: (M) => `The command found (${M.Path}) does not answer. Repair or remove that installation, then check again.`,
    ForeignUnlisted: (M) => `It is installed in ${M.Folder} but not on PATH. Add that folder to PATH, then check again.`,
    ForeignInUse: (M) => `The one in use (${M.Path}) was not installed by this app, so it is left alone. Fix it yourself, then check again.`,

    Fetching: (M) => `[${M.Tool}] ${ToolStepNames[M.Step]}: ${M.Url}`,
    ChosenVersion: (M) => `[${M.Tool}] Version to install: ${M.Version}`,
    WorkFolder: (M) => `[${M.Tool}] Temp folder: ${M.Folder}`,
    DownloadedBytes: (M) => `[${M.Tool}] Downloaded ${M.Megabytes} MB`,
    DownloadedPercent: (M) => `[${M.Tool}] Downloaded ${M.Percent}% (${M.Megabytes} / ${M.TotalMegabytes} MB)`,
    CheckingSha256: (M) => `[${M.Tool}] Check SHA-256: ${M.Expected}`,
    Running: (M) => `[${M.Tool}] ${ToolStepNames[M.Step]}: ${M.Command}`,
    Output: (M) => M.Text,
    MovingPrevious: (M) => `[${M.Tool}] Move the previous install aside: ${M.Folder}`,
    Placing: (M) => `[${M.Tool}] Put it in place: ${M.Folder}`,
    WritingNpmConfig: (M) => `[${M.Tool}] Set the npm global folder: ${M.File}`,
    AddingPath: (M) => `[${M.Tool}] Add to the user PATH: ${M.Folder}`,
    CheckingInUse: (M) => `[${M.Tool}] Check for running programs: ${M.Folder}`,
    MovingAside: (M) => `[${M.Tool}] Move aside: ${M.Folder}`,
    RemovingPath: (M) => `[${M.Tool}] Remove from the user PATH: ${M.Folder}`,
    WorkFolderLeft: (M) => `[${M.Tool}] Could not delete the temp folder: ${M.Folder}`,
    RemovingLeftover: (M) => `[${M.Tool}] Delete a leftover temp folder: ${M.Folder}`,
    RestoringPrevious: (M) => `[${M.Tool}] Put the previous install back: ${M.Folder}`,

    NoInstallFolder: (M) => `Could not decide the install folder: the environment variable ${M.Variable} is not set.`,
    InstallFolderTaken: (M) => `Other files are in the install folder, so it is not overwritten: ${M.Folder}`,
    StepFailed: (M) => `${ToolStepNames[M.Step]} failed: ${M.Detail}`,
    ReleaseUnreadable: () => 'Could not read the release info.',
    ReleaseAssetIncomplete: (M) => `The release file has no URL or SHA-256: ${M.Name}`,
    ReleaseAssetMissing: (M) => `No release file matches: ${M.Pattern}`,
    Sha256Mismatch: (M) => `The SHA-256 of the downloaded file does not match the official value (downloaded: ${M.Actual}).`,
    TarMissing: () => 'Could not find the Windows tar.exe to extract the archive.',
    PreviousInUse: (M) => `Could not move the previous install aside. If a program in that folder is running, close it and try again: ${M.Detail}`,
    PlaceFailed: (M) => `Could not move it into the install folder: ${M.Detail}`,
    AddPathFailed: (M) => `Could not add it to the user PATH: ${M.Detail}`,
    RemovePathFailed: (M) => `Could not remove it from the user PATH: ${M.Detail}`,
    NothingInstalledHere: (M) => `This app has not installed anything here: ${M.Folder}`,
    RemoveInUse: (M) => `If a program in that folder is running, close it and try again: ${M.Detail}`,
    FolderInUse: (M) => `Programs from that folder are running. Close them and try again: ${M.Processes.map((P) => `${P.Name} (${P.Id})`).join(', ')}`,
    InUseCheckFailed: (M) => `Could not check for running programs, so nothing was changed: ${M.Detail}`,
    ToolsBusy: () => 'Another window or command is installing or removing tools. Try again when it finishes.',
    NodeIndexUnreadable: () => 'Could not read the official Node.js release index.',
    NodeNoMatchingLts: () => 'No Node.js LTS in the official release index fits the required range.',
    NodeSha256Missing: (M) => `${M.File} is not in the SHA-256 list.`,
    FlutterNoStable: () => 'The Flutter release list has no stable channel.',
    FlutterNoStableHash: () => 'Could not find the hash of the latest Flutter stable release.',
    FlutterNoDownload: () => 'Could not find the download info of the latest Flutter stable release.',
    FlutterBadArchivePath: () => 'The download path of the Flutter release is not valid.',
    GitPostInstallUnfinished: () => 'The PortableGit post-install script (post-install.bat) did not finish.',
    Unexpected: (M) => M.Detail,

    GuideBlocked: (M, Say) => `${M.Tool}: ${Say(M.Reason)}`,
    GuideFailed: (M, Say) => `Could not install ${M.Tool}: ${Say(M.Reason)}`,
    GuideStillOutdated: (M, Say) => `Installed, but ${M.Tool} still does not meet the required version (${Say(M.Issue)})`,
    GuideStillMissing: (M) => `Installed, but the ${M.Tool} command was not found. Open a new terminal and check again.`,

    BadRequest: () => 'The request is not valid.',
    AlreadyInstalling: () => 'An install is already running.',
    BusyResetting: () => 'A tool is being removed.',
    InstallCancelled: () => 'The install was cancelled.',
    BusyInstalling: () => 'Tools are being installed, so nothing can be removed now.',
    AlreadyResetting: () => 'A tool is already being removed.',

    SimulatedMissing: () => 'not ready (simulation)',
    SimulatedManual: () => 'cannot install automatically (simulation)',
    SimulatedPreparing: (M) => `[simulation] Preparing to install ${M.Tool}.`,
    SimulatedDownload: (M) => `[simulation] Downloaded ${M.Percent}%`,
    SimulatedExtracting: () => '[simulation] Extracting.',
    SimulatedFailure: () => 'Install failure made by the simulation.',
    SimulatedRemoved: (M) => `[simulation] ${M.Tool} is treated as removed.`,
};

// 생성 쪽이 알린 값(GenerationMessage)을 명령에 보일 영어로 바꾸는 표. 명령으로 만든 프로젝트의 실행 기록(log/bootstrap.log)도 이 글로 남는다.
// 화면의 한국어 표는 core/localization/Strings.ts에 있다. 여러 줄인 알림은 줄바꿈으로 잇는다.
const BuildStepNames: Record<BuildStep, string> = {
    InitFramework: 'Initialize the framework',
    GitInit: 'Create the Git repository',
    GitAdd: 'Add files to Git',
    GitIdentity: 'Set a temporary Git author',
    GitCommit: 'Create the first Git commit',
    Dependencies: 'Install dependencies',
    WxtDependencies: 'Install WXT dependencies',
    LatestLintCheck: 'Check the latest lint tools',
};

const PostCreateNoteTexts: Record<PostCreateNote, string> = {
    FlutterMobileDevice: 'To run on a device or emulator you need the Android SDK and Java (Android), or Xcode (iOS, on macOS only). Run flutter doctor in the project folder to check.',
    FlutterMobileDeviceGuide: 'The steps and checks are in AgentWorks/docs/project-rules/MOBILE_DEVICE_SETUP_GUIDE_V1.md.',
};

const FailedHeader = '[bootstrap] Could not create the project';

function SayFlag(Value: boolean): string
{
    return Value ? 'yes' : 'no';
}

// 목록 하나를 "- 제목:" 아래에 "  - 항목"으로 적는다. 비어 있으면 적지 않는다.
function SayList(Title: string, Items: string[]): string[]
{
    return Items.length > 0 ? [`- ${Title}:`, ...Items.map((Item) => `  - ${Item}`)] : [];
}

function SaySummary(Summary: GenerationSummary): string
{
    return [
        'Bootstrap summary',
        `- Project type: ${Summary.ProjectType}`,
        `- Project root: ${Summary.ProjectRoot}`,
        `- Reuse existing root: ${SayFlag(Summary.UseExistingRoot)}`,
        ...(Summary.WxtUiEntry == null ? [] : [`- WXT default UI entry: ${Summary.WxtUiEntry}`]),
        `- Initialize framework: ${SayFlag(Summary.InitFramework)}`,
        `- Initialize Git: ${SayFlag(Summary.Git)}`,
        `- Dry run: ${SayFlag(Summary.DryRun)}`,
        `- Add-ons: ${Summary.Addons.length > 0 ? Summary.Addons.join(', ') : 'none'}`,
        '- Standard folders created:',
        ...Summary.StandardDirectories.map((Folder) => `  - ${Folder}`),
        ...SayList('Type scaffold folders created', Summary.ScaffoldDirectories),
        ...SayList('Add-on folders created', Summary.AddonDirectories),
        ...SayList('Framework init command run', Summary.InitCommand == null ? [] : [Summary.InitCommand]),
        ...SayList('Add-on setup commands run', Summary.AddonSetupCommands),
        ...SayList('Verification commands passed', Summary.VerifyCommands),
        ...SayList('Check next', Summary.Notes.map((Note) => PostCreateNoteTexts[Note])),
        ...(Summary.HasAgentsGuide ? ['- Read before working in this project: AGENTS.md'] : []),
        ...(Summary.WarningsFile == null ? [] : [`- Work the generator could not finish (${Summary.WarningCount}): ${Summary.WarningsFile} (the project's agent reads and handles it first)`]),
    ].join('\n');
}

const GenerationMessageTexts: MessageTable<GenerationMessage> = {
    BootstrapLine: (M, Say) => `[bootstrap] ${Say(M.Line)}`,
    Output: (M) => M.Text,

    UnsupportedType: (M) => `Unsupported project type: ${M.ProjectType}`,
    ProjectType: (M) => `Project type: ${M.ProjectType}`,
    ProjectRoot: (M) => `Project root: ${M.ProjectRoot}`,
    NodeRanges: (M) => `Node.js version required (npm): ${M.Ranges}`,
    Summary: (M) => SaySummary(M.Summary),
    Finished: () => 'Project bootstrap finished',
    VerifyFailed: (M) => [
        'Warning: the project was created, but the check after creation did not pass',
        `- Checked: ${M.Addon == null ? 'the project itself' : `add-on ${M.Addon}`}`,
        `- Command that did not pass: ${M.Command} (exit code ${M.ExitCode})`,
        '- Run this command again in the project folder to see the first error. An external tool the project relies on may have changed.',
    ].join('\n'),
    EditSkipped: (M, Say) => [
        'Warning: one change to a framework file was skipped',
        `- What the generator meant to do: ${Say(M.Intent)}`,
        `- Why it could not: ${Say(M.Reason)}`,
    ].join('\n'),
    Cancelled: () => '[bootstrap] The run was cancelled.',

    FailedRootExists: () => [
        FailedHeader,
        '- A project folder with the same name already exists.',
        '- To create a new one, change the name or move the existing folder away.',
        '- To add into the existing folder, pass `--Reuse=true`.',
    ].join('\n'),
    FailedValidation: (M, Say) => [FailedHeader, `- ${Say(M.Reason)}`].join('\n'),
    FailedPrerequisite: (M) => [
        FailedHeader,
        '- Some tools are not ready.',
        ...M.Items.map((Item) => `- ${Item.Tool}: ${SayMessage(ToolMessageTexts, Item.Issue)} (${Item.GuideUrl})`),
    ].join('\n'),
    FailedMissingTool: (M) => [
        FailedHeader,
        '- A required program was not found.',
        '- Check that the tools this type needs (Node.js, npm/npx, Flutter, Git) are on PATH.',
        `- Detail: ${M.Detail}`,
    ].join('\n'),
    FailedMissingFile: (M) => [FailedHeader, '- A required file was not found.', `- Detail: ${M.Detail}`].join('\n'),
    FailedCommand: (M) => [
        FailedHeader,
        '- A framework init or Git command failed.',
        '- Look for the first cause in the error output above.',
        '- Common causes: a project name that breaks the rules, an existing folder, a missing program, a locked file.',
        ...(M.IsFlutter ? ['- A Flutter project cannot be named with a Dart reserved word (class, ...) or a package name Flutter uses (flutter, flutter_test, ...).'] : []),
        `- Exit code of the failed command: ${M.ExitCode}`,
    ].join('\n'),
    FailedUnexpected: (M) => [FailedHeader, `- Unexpected error: ${M.Detail}`].join('\n'),

    NameUppercase: (M) => `A ${M.ProjectType} project name cannot use uppercase letters (npm package rules). Given: '${M.Name}'. Use lowercase letters, digits and hyphens, then run again. Example: my-app`,
    NameCharset: (M) => `A ${M.ProjectType} project name should use only lowercase letters, digits, dots (.), underscores (_) and hyphens (-). Given: '${M.Name}'. Example: my-app`,
    NameDart: (M) => `A ${M.ProjectType} project name can use only lowercase letters, digits and underscores (_), and cannot start with a digit (Dart package rules). Given: '${M.Name}'. Example: my_app`,
    ScreenOnlyWxt: (M) => `Screen can be chosen only for the wxt-browser-extension type. Given type: '${M.ProjectType}'.`,
    AddonUnknown: (M) => `Unsupported add-on: '${M.Addon}'. Supported: ${M.Supported.length > 0 ? M.Supported.join(', ') : 'none'}`,
    AddonIncompatible: (M) => `Add-on '${M.Addon}' cannot be used with the '${M.ProjectType}' type.${M.Compatible == null ? '' : ` Compatible types: ${M.Compatible.length > 0 ? M.Compatible.join(', ') : 'none'}`}`,
    RootIsFile: (M) => `A file with the same name exists, so the folder cannot be created: ${M.ProjectRoot}`,
    TemplateChanged: (M) => `The ${M.Framework} template has changed and could not be adjusted: ${M.Detail}`,
    ProjectFileProblem: (M) => `Could not adjust a file of the new project: ${M.Detail}`,

    Running: (M) => `${BuildStepNames[M.Step]}: ${M.Command}`,
    StandardFolders: () => 'Create the standard folders',
    TypeScaffold: () => 'Create the type scaffold',
    AddonScaffold: (M) => `Create the add-on scaffold: ${M.Addons.join(', ')}`,
    AgentDocuments: () => 'Copy the AgentWorks agent templates',
    AddonManuals: (M) => `Copy the add-on manuals: ${M.Addons.join(', ')}`,
    Gitignore: () => 'Update .gitignore',
    FrameworkRepository: () => 'Use the Git repository the framework created',
    GitFallbackIdentity: (M) => `No Git user identity, so a temporary author is set for this repository only: ${M.Name} <${M.Email}>`,
    VerifyProject: (M) => `Check the project: ${M.Command}`,
    NextStarter: () => 'Next.js starter: replace the App Router default layout and page with the AppShell',
    NextTypecheckScript: () => 'Add a package.json script: typecheck',
    WxtStarter: () => 'WXT starter: srcDir-based layout and package settings',
    WxtUiEntrySwitch: (M) => `Switch the WXT default UI entry: popup -> ${M.UiEntry}`,
    WxtUiEntryTidy: (M) => `Tidy the WXT UI entry: point the ${M.UiEntry} entry at the AppShell, remove the sample files`,
    WxtBackground: () => 'Tidy the WXT background: the entry connects the process bridge',
    WxtSrcDir: () => "Add srcDir: 'src' to wxt.config.ts (the folders were moved under src)",
    WxtEslint: () => 'Add the ESLint setup: eslint.config.mjs, the package.json lint script',
    WxtLintLatest: () => 'Install the lint tools: latest versions first',
    WxtLintFallback: () => 'The latest lint tools do not fit together, so they could not be installed. Installing the verified versions.',
    WxtLintRevert: () => 'Lint does not pass with the latest lint tools. Going back to the verified versions.',
    WxtLintRevertFailed: () => 'Could not go back to the verified versions. Keeping the latest lint tools.',
    ElectronStarter: () => 'Electron starter: replace the Forge default starter with the app/desktop + app/frontend layout',
    ElectronLint: () => 'Tidy lint: drop the formatter check, and fail when lint finds a problem',
    ElectronPinVersions: () => 'Pin the versions Forge installed in package.json (so a reinstall without a lock file gets the same versions)',
    ElectronRendererEntry: (M) => `Change the renderer entry in the Forge config: ${M.From} -> ${M.To}`,
    ElectronPreloadConfig: () => "Bundle the preload in the Forge config with a webpack config that turns the dev server off: declare const preloadConfig = { ...rendererConfig, devServer: false } and add config: preloadConfig to the preload entry (js: './src/preload.ts'). The code the dev server adds does not run in a sandboxed preload",
    ElectronWebpackAlias: (M) => `Add the "@/" path (src) to the webpack config: ${M.File}`,
    ElectronCsvImport: (M) => `Import CSV files as text: { test: /\\.csv$/, type: 'asset/source' } at the start of the rule list in ${M.Rules}, and a '*.csv' module declaration in ${M.Declarations}`,
    ElectronTsconfig: () => 'Add jsx: "react-jsx" and paths "@/*": ["./src/*"] to compilerOptions in tsconfig.json',
    FlutterStarter: () => 'Flutter starter: replace the default main and widget_test with the AppShell',
    FlutterPubspec: (M) => `Tidy pubspec: register the data folders as assets (${M.Folders.join(', ')})`,
    FlutterLints: (M) => `Tidy the analysis options: turn off lints that clash with the naming rule (PascalCase) as "name: false" under linter.rules in analysis_options.yaml (${M.Lints.join(', ')})`,
    KeepManagedBlocks: (M) => `Keep the guidance the framework put in AGENTS.md: ${M.Count}`,

    ManifestPermissions: (M) => `Add extension manifest permissions: ${M.Permissions.join(', ')}`,
    ManifestPermissionsManual: (M) => `wxt.config.ts already has a manifest setting, so the permissions could not be added automatically. Add them to permissions yourself: ${M.Permissions.join(', ')} (${M.Path})`,
    AddonVerify: (M) => `Check the add-on (${M.Addon}): ${M.Command}`,
    AddonSetup: (M) => `Set up the add-on (${M.Addon}): ${M.Command}`,
    AddonOptionsToDisable: (M) => `Options to turn off (${M.Addon}): ${M.Options.join(', ')} in ${M.Path}`,
    AddonOptionsDisabled: (M) => `Turned off (${M.Addon}): ${M.Removed.join(', ')} in ${M.Path}`,
    AddonVitePlugin: (M) => `Connect the Vite plugin (${M.Addon}): ${M.Package} in ${M.Path}${M.WhenPackages.length > 0 ? ` (when the project uses ${M.WhenPackages.join(', ')})` : ''}`,
    ScriptsSorted: (M) => `Sort the package.json scripts: ${M.Scripts.join(', ')}`,
    PackageScripts: (M) => `Add to the package.json scripts: ${Object.entries(M.Scripts).map(([Name, Command]) => `"${Name}": "${Command}"`).join(', ')}`,
    EslintIgnores: (M) => `Add ESLint ignore paths for generated files: ${M.Paths.join(', ')}`,
    TsconfigIncludes: (M) => `Add type paths to tsconfig (${M.Addon}): ${M.Paths.join(', ')}`,

    BadRequest: () => 'The request is not valid.',
    AlreadyRunning: () => 'Another run is already in progress.',
    RunCrashed: (M) => `[bootstrap] The run failed: ${M.Detail}`,
};

export const TaskStrings = {
    // 도구 쪽이 알린 값을 글로 바꾸는 표. SayMessage(TaskStrings.ToolMessages, 알림)로 쓴다.
    ToolMessages: ToolMessageTexts,
    // 생성 쪽이 알린 값을 글로 바꾸는 표. SayMessage(TaskStrings.GenerationMessages, 알림)로 쓴다.
    GenerationMessages: GenerationMessageTexts,
    // Project.Types가 타입 이름 옆에 보이는 이름. 키는 타입 이름(project_types.json의 키)이다.
    TypeLabels: {
        'nodejs-front': 'Web app (Next.js)',
        'wxt-browser-extension': 'Browser extension (WXT, React)',
        'electron-desktop': 'Desktop app (Electron)',
        'flutter-desktop': 'Desktop app (Flutter)',
        'flutter-mobile': 'Mobile app (Flutter)',
    } as Record<string, string>,
    // Project.Types가 애드온마다 보이는 설명. 키는 애드온의 Id(addons.json의 키)다.
    AddonSummaries: {
        supabase: 'Platform-specific base scaffold and manual to prepare a Supabase Database/Auth integration',
        'cloudflare-workers': 'vinext code and commands to check and deploy the local project straight to Cloudflare Workers, without a Git connection',
    } as Record<string, string>,
};
