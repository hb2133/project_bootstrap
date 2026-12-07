// Flutter 프로젝트(데스크톱, 모바일)를 만든 뒤의 정리: 시작 파일, 분석 설정의 이름 린트, 만든 뒤 검증, 이름 규칙.
// 프레임워크 초기화는 Flutter SDK가 필요하므로, flutter create가 만든 것과 같은 모양의 폴더를 놓고 정리 단계만 돌린다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { FlutterProjectTypes } from '@/define/GenerationTypes';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import { SayMessage } from '@/core/localization/MessageTable';
import { Strings } from '@/core/localization/Strings';
import type { GenerationWarning } from '@/define/MessageTypes';
import type { GenerationContext } from '@/managers/generation_manager/GenerationManagerTypes';
import { ProjectBuilderManager } from '@/managers/project_builder_manager/ProjectBuilderManager';
import {
    AddDataAssetFolders,
    DisableNamingLints,
    FlutterDataAssetFolders,
    FlutterNamingLints,
} from '@/managers/project_builder_manager/builders/FlutterSupport';
import { ProjectNameRuleManager } from '@/managers/project_name_rule_manager/ProjectNameRuleManager';
import {
    CreateRequest,
    EngineRoot,
    ListScaffoldPaths,
    RunGeneration,
    RunScaffoldStep,
    WithTempDirectory,
} from './EngineTestSupport';

const TypeData = ProjectTypeDataManager.GetInstance();
// 요청의 타입을 만드는 클래스의 정리 단계(3번).
const PostProcess = (Context: GenerationContext) => ProjectBuilderManager.GetInstance().FindBuilder(Context.Request.ProjectType).PostProcess(Context);
// flutter create가 만드는 analysis_options.yaml에서 정리 단계가 보는 부분.
const StarterAnalysisOptions = [
    'include: package:flutter_lints/flutter.yaml',
    '',
    'analyzer:',
    '  exclude:',
    '    - build/**',
    '',
    'linter:',
    '  # The lint rules applied to this project can be customized in the',
    '  # section below.',
    '  rules:',
    '    # avoid_print: false  # Uncomment to disable the `avoid_print` rule',
    '',
    '# Additional information about this file can be found at',
    '# https://dart.dev/guides/language/analysis-options',
    '',
].join('\n');

function CreateContext(ProjectType: string, ProjectRoot: string, Warnings: GenerationWarning[] = []): GenerationContext
{
    return {
        EngineRoot,
        Request: CreateRequest({ ProjectType, ProjectName: path.basename(ProjectRoot), TargetPath: path.dirname(ProjectRoot), InitFramework: true }),
        ProjectRoot,
        Runner: { Run: () => Promise.resolve(), ThrowIfCancelled: () => undefined },
        Log: () => undefined,
        Emit: () => undefined,
        Warn: (Warning) => { Warnings.push(Warning); },
    };
}

// flutter create가 만드는 pubspec.yaml에서 정리 단계가 보는 부분.
const StarterPubspec = [
    'name: my_app',
    '',
    'flutter:',
    '',
    '  # The following line ensures that the Material Icons font is',
    '  # included with your application.',
    '  uses-material-design: true',
    '',
    '  # To add assets to your application, add an assets section, like this:',
    '  # assets:',
    '  #   - images/a_dot_burr.jpeg',
    '',
].join('\n');

// flutter create가 만드는 것 가운데 정리 단계가 바꾸는 파일.
function WriteStarter(Root: string, AnalysisOptions: string | null = StarterAnalysisOptions, Pubspec: string | null = StarterPubspec): void
{
    fs.mkdirSync(Root, { recursive: true });

    if (Pubspec != null)
    {
        fs.writeFileSync(path.join(Root, 'pubspec.yaml'), Pubspec);
    }

    fs.mkdirSync(path.join(Root, 'lib'), { recursive: true });
    fs.mkdirSync(path.join(Root, 'test'), { recursive: true });
    fs.writeFileSync(path.join(Root, 'lib', 'main.dart'), "import 'package:flutter/material.dart';\n\nvoid main() { runApp(const MyApp()); }\n");
    fs.writeFileSync(path.join(Root, 'test', 'widget_test.dart'), "import 'package:my_app/main.dart';\n");

    if (AnalysisOptions != null)
    {
        fs.writeFileSync(path.join(Root, 'analysis_options.yaml'), AnalysisOptions);
    }
}

for (const FlutterType of FlutterProjectTypes)
{
    test(`${FlutterType}: 시작 파일이 규칙 문서의 모양을 따르고, 프레임워크를 껐을 때와 같다`, async () =>
    {
        await WithTempDirectory(async (Directory) =>
        {
            const WithFramework = path.join(Directory, 'on', 'my_app');
            const WithoutFramework = path.join(Directory, 'off', 'my_app');
            const OnContext = CreateContext(FlutterType, WithFramework);
            const OffContext = CreateContext(FlutterType, WithoutFramework);
            const Read = (File: string) => fs.readFileSync(path.join(WithFramework, File), 'utf8');

            WriteStarter(WithFramework);
            RunScaffoldStep(OnContext);
            await PostProcess(OnContext);
            RunScaffoldStep(OffContext);

            // 규칙 문서: lib 아래는 package: 경로로 가져오고, 상대 경로는 같은 폴더의 파일에만 쓴다.
            assert.match(Read('lib/main.dart'), /import 'package:my_app\/app\/shell\/app_shell\.dart';/);
            assert.match(Read('lib/main.dart'), /runApp\(const AppShell\(\)\);/);
            assert.equal(Read('lib/main.dart').includes('MyApp'), false);
            assert.match(Read('test/widget_test.dart'), /import 'package:my_app\/app\/shell\/app_shell\.dart';/);

            // AppShell은 첫 BasePanel을 받을 수 있고, 없으면 안내 문구를 보여준다.
            assert.match(Read('lib/app/shell/app_shell.dart'), /final Widget\? Child;/);
            assert.match(Read('lib/app/shell/app_shell.dart'), /Child \?\? const Center\(/);

            // 규칙 문서의 코드 모양: 여는 중괄호는 다음 줄에 두고(Allman), 우리가 짓는 이름은 PascalCase다.
            const DartFiles = [...ListScaffoldPaths(OnContext).filter((File) => File.endsWith('.dart')), 'test/widget_test.dart'];

            DartFiles.forEach((File) =>
            {
                assert.equal(/\)[ \t]*(async[ \t]*)?\{[ \t]*$/m.test(Read(File)), false, `${File}에 줄 끝 중괄호가 있다`);
                assert.equal(/^class \w+.*\{[ \t]*$/m.test(Read(File)), false, `${File}의 class가 줄 끝 중괄호를 쓴다`);
                assert.equal(/from '\.\.\/|import '\.\.\/|import '[a-z_]+\//.test(Read(File).replace(/import 'package:[^']+';/g, '')), false,
                    `${File}이 하위나 상위 폴더를 상대 경로로 가져온다`);
            });
            assert.match(Read('lib/app/navigation/app_navigator.dart'), /void Navigate\(String PanelId, \{Object\? Payload\}\)/);
            assert.match(Read('lib/app/panel_layer/panel_layer_host.dart'), /required this\.Child,/);

            // 시작 파일의 내용은 타입 데이터 한 곳에만 있다.
            const Different = ListScaffoldPaths(OnContext).filter((File) =>
                Read(File) !== fs.readFileSync(path.join(WithoutFramework, File), 'utf8'));

            assert.deepEqual(Different, []);

            // 데이터 파일을 두는 폴더가 있고, asset으로 등록되어 있다. 표와 JSON을 넣으면 설정을 건드리지 않고 읽힌다.
            FlutterDataAssetFolders.forEach((Folder) =>
            {
                assert.ok(fs.existsSync(path.join(WithFramework, Folder, '.gitkeep')), Folder);
                assert.match(Read('pubspec.yaml'), new RegExp(`^    - ${Folder}$`, 'm'));
            });

            // 분석 설정: 규칙 문서의 이름 규칙과 맞지 않는 린트 두 가지를 끈다.
            FlutterNamingLints.forEach((Rule) => assert.match(Read('analysis_options.yaml'), new RegExp(`^    ${Rule}: false$`, 'm')));
        });
    });

    test(`${FlutterType}: 만든 뒤 검증은 분석과 테스트를 차례로 돌린다`, async () =>
    {
        // 정적 검사는 flutter analyze가 아니라 dart analyze --fatal-infos로 한다. flutter analyze는 Windows에서 경로에 한글이 있으면 검사하기 전에 실패로 끝난다.
        assert.deepEqual(ProjectBuilderManager.GetInstance().FindBuilder(FlutterType).VerifyCommands, [['dart', 'analyze', '--fatal-infos'], ['flutter', 'test']]);

        await WithTempDirectory(async (Directory) =>
        {
            const Outcome = await RunGeneration(CreateRequest({
                ProjectType: FlutterType, ProjectName: 'my_app', TargetPath: Directory, DryRun: true, InitFramework: true, Git: true,
            }));
            const Output = Outcome.Lines.join('\n');

            assert.equal(Outcome.Result.ExitCode, 0, Output);
            assert.deepEqual(Outcome.Steps.slice(-2), ['Verify:started', 'Verify:finished']);
            assert.match(Output, /프로젝트 검증 실행: dart analyze --fatal-infos\n[\s\S]*프로젝트 검증 실행: flutter test/);
        });
    });

    test(`${FlutterType}: Dart 패키지 이름이 될 수 없는 이름은 만들기 전에 막는다`, async () =>
    {
        // flutter create가 영어 오류로 실패하기 전에 알린다. 프레임워크 초기화를 꺼도 이름은 import 경로에 쓰인다.
        for (const [Name, InitFramework] of [['my-app', true], ['MyApp', true], ['1app', true], ['my-app', false]] as Array<[string, boolean]>)
        {
            await WithTempDirectory(async (Directory) =>
            {
                const Outcome = await RunGeneration(CreateRequest({ ProjectType: FlutterType, ProjectName: Name, TargetPath: Directory, InitFramework }));
                const Output = Outcome.Lines.join('\n');

                assert.equal(Outcome.Result.ExitCode, 1, Output);
                assert.match(Output, /Dart 패키지 규칙상 소문자, 숫자, 밑줄\(_\)만 쓸 수 있고 숫자로 시작할 수 없습니다/);
                assert.match(Output, new RegExp(`현재 입력값: '${Name}'. 예: my_app`));
                assert.equal(fs.existsSync(path.join(Directory, Name)), false);
            });
        }
    });
}

test('모바일 앱만 다 만든 뒤에 기기 실행 환경을 확인하라고 알린다', async () =>
{
    // 만드는 데는 Flutter SDK만 있으면 되지만, 기기에서 실행하려면 Android SDK와 Java나 Xcode가 있어야 한다.
    // 도구는 설치해 주지 않는다. 결과 요약에서 알리고, 프로젝트의 문서가 에이전트에게 알려 준다:
    // 플랫폼 프로필은 언제 확인하고 무엇을 지키는지, 안내서는 준비하는 순서와 확인 방법.
    const RulesRoot = path.join(EngineRoot, 'templates', 'types', 'flutter-mobile', 'AgentWorks', 'docs', 'project-rules');
    const Profile = fs.readFileSync(path.join(RulesRoot, 'FLUTTER_PLATFORM_PROFILE_MOBILE_V2.md'), 'utf8');
    const GuideName = 'MOBILE_DEVICE_SETUP_GUIDE_V1.md';
    const Guide = fs.readFileSync(path.join(RulesRoot, GuideName), 'utf8');

    assert.match(Profile, /^## 11\) 기기 실행 환경$/m);
    ['flutter doctor', 'flutter devices', 'flutter emulators', 'Android SDK', 'Xcode', GuideName]
        .forEach((Word) => assert.ok(Profile.includes(Word), `플랫폼 프로필에 ${Word}가 없다`));
    // 동의 없이 설치하지 않는다. 약관과 라이선스에 동의하는 것은 사용자이고, 답을 받은 뒤에만 에이전트가 실행한다. 두 문서가 같은 말을 한다.
    assert.match(Profile, /사용자의 동의 없이 진행하지 않는다/);
    assert.match(Profile, /동의하는 것은 사용자다/);
    assert.match(Profile, /답 없이 동의하지 않는다/);
    assert.match(Guide, /사용자의 동의 없이 아무것도 설치하지 않는다/);
    assert.match(Guide, /동의하는 것은 사용자다/);
    assert.match(Guide, /답 없이 동의하지 않는다/);
    assert.match(Guide, /답을 받기 전에 주소로 바로 받아서 동의 창을 건너뛰지 않는다/);

    // 안내서는 확인, 설치, 에뮬레이터, 실제 폰, 준비됐는지 확인을 모두 다룬다.
    ['flutter doctor -v', 'sdkmanager', 'flutter config --android-sdk', 'flutter doctor --android-licenses',
        'sdkmanager.bat" --licenses', 'avdmanager.bat" create avd', 'flutter emulators --launch', 'USB 디버깅', 'flutter run',
        'flutter build apk', 'kotlin.incremental=false']
        .forEach((Word) => assert.ok(Guide.includes(Word), `안내서에 ${Word}가 없다`));
    // 문서에는 구체적인 버전을 적지 않는다. 그때 받을 수 있는 것을 명령으로 확인하게 한다.
    assert.doesNotMatch(Guide, /android-\d|build-tools;\d|OpenJDK\.\d|JDK \d/);
    // 안내서가 프로필을, 색인이 안내서를 가리킨다.
    assert.ok(Guide.includes('FLUTTER_PLATFORM_PROFILE_MOBILE_V2.md'));
    assert.ok(fs.readFileSync(path.join(RulesRoot, '..', 'INDEX.md'), 'utf8').includes('MOBILE_DEVICE_SETUP_GUIDE_*'));

    assert.deepEqual(TypeData.GetInfo('flutter-desktop').PostCreateNotes, []);
    // 데이터는 안내의 이름만 적는다. 글은 화면과 명령의 표에 있다.
    assert.deepEqual(TypeData.GetInfo('flutter-mobile').PostCreateNotes, ['FlutterMobileDevice', 'FlutterMobileDeviceGuide']);

    await WithTempDirectory(async (Directory) =>
    {
        const Run = async (ProjectType: string) => (await RunGeneration(CreateRequest({
            ProjectType, ProjectName: 'my_app', TargetPath: Directory, DryRun: true, InitFramework: true, Git: true,
        }))).Lines.join('\n');
        const MobileOutput = await Run('flutter-mobile');

        assert.match(MobileOutput, /- 다음에 확인할 것:\n {2}- 기기나 에뮬레이터에서 실행하려면 Android SDK와 Java\(Android\)나 Xcode\(iOS, macOS에서만\)가 필요합니다\./);
        // 요약이 가리키는 문서는 위에서 읽은 안내서다.
        assert.ok(MobileOutput.includes(`AgentWorks/docs/project-rules/${GuideName}에 있습니다.`));
        assert.match(MobileOutput, /flutter doctor로 준비 상태를 확인하세요\./);
        assert.equal((await Run('flutter-desktop')).includes('다음에 확인할 것'), false);
    });
});

test('이름 규칙은 타입에 따라 다르다', () =>
{
    assert.equal(ProjectNameRuleManager.GetInstance().FindProjectNameIssue('flutter-desktop', 'my_app'), null);
    assert.equal(ProjectNameRuleManager.GetInstance().FindProjectNameIssue('flutter-desktop', '_app2'), null);
    assert.equal(ProjectNameRuleManager.GetInstance().FindProjectNameIssue('flutter-mobile', 'my.app'), 'DartPackageName');
    assert.equal(ProjectNameRuleManager.GetInstance().FindProjectNameIssue('flutter-mobile', 'my app'), 'DartPackageName');
    // 밑줄은 npm 이름으로도 쓸 수 있고, 하이픈은 Dart에서만 안 된다.
    assert.equal(ProjectNameRuleManager.GetInstance().FindProjectNameIssue('nodejs-front', 'my_app'), null);
    assert.equal(ProjectNameRuleManager.GetInstance().FindProjectNameIssue('nodejs-front', 'my-app'), null);
    assert.equal(ProjectNameRuleManager.GetInstance().FindProjectNameIssue('nodejs-front', 'MyApp'), 'NpmUppercase');
    assert.equal(ProjectNameRuleManager.GetInstance().FindProjectNameIssue('wxt-browser-extension', 'my app'), 'NpmCharset');
    // 데스크톱 앱(Electron)은 이름을 가리지 않는다. 패키지 이름은 Forge가 소문자로 바꿔 적는다.
    assert.equal(ProjectNameRuleManager.GetInstance().FindProjectNameIssue('electron-desktop', 'MyApp'), null);
});

test('분석 설정에 이름 린트 두 가지를 끄는 줄을 넣는다', () =>
{
    const Updated = DisableNamingLints(StarterAnalysisOptions, 'analysis_options.yaml');

    // rules: 바로 아래에 넣고, 템플릿의 다른 줄은 그대로 둔다.
    assert.ok(Updated.includes([
        '  rules:',
        '    # The project rules use PascalCase identifiers, so the two naming lints are turned off.',
        '    non_constant_identifier_names: false',
        '    constant_identifier_names: false',
        '    # avoid_print: false  # Uncomment to disable the `avoid_print` rule',
    ].join('\n')));
    assert.equal(Updated.split('\n').length, StarterAnalysisOptions.split('\n').length + 3);
    assert.ok(Updated.startsWith('include: package:flutter_lints/flutter.yaml\n\nanalyzer:\n  exclude:\n    - build/**\n'));
    // 이미 꺼져 있으면 그대로 둔다. 하나만 꺼져 있으면 나머지만 넣는다.
    assert.equal(DisableNamingLints(Updated, 'x'), Updated);
    assert.equal(
        DisableNamingLints('linter:\n  rules:\n    constant_identifier_names: false\n', 'x'),
        'linter:\n  rules:\n    # The project rules use PascalCase identifiers, so the two naming lints are turned off.\n'
        + '    non_constant_identifier_names: false\n    constant_identifier_names: false\n',
    );
    // linter 항목이 없으면 끝에 새로 적는다.
    assert.ok(DisableNamingLints('include: package:flutter_lints/flutter.yaml\n', 'x').endsWith(
        '\n\nlinter:\n  rules:\n    # The project rules use PascalCase identifiers, so the two naming lints are turned off.\n'
        + '    non_constant_identifier_names: false\n    constant_identifier_names: false\n'));
});

test('분석 설정의 모양이 달라지면 그 파일은 바꾸지 않고 경고로 남긴 뒤 나머지를 한다', async () =>
{
    const Cases: Array<[string, string | null, RegExp]> = [
        ['설정 파일이 없음', null, /No analysis_options\.yaml/],
        ['linter 아래에 rules가 없음', 'linter:\n  other: true\n', /'rules:' line under 'linter:'/],
        ['rules가 다른 항목 아래에 있음', 'linter:\nanalyzer:\n  rules:\n', /'rules:' line under 'linter:'/],
        ['규칙이 목록 꼴', 'linter:\n  rules:\n    # note\n    - avoid_print\n', /written as a list/],
    ];

    for (const [Label, AnalysisOptions, Pattern] of Cases)
    {
        await WithTempDirectory(async (Directory) =>
        {
            const Root = path.join(Directory, 'my_app');
            const Warnings: GenerationWarning[] = [];
            const Context = CreateContext('flutter-desktop', Root, Warnings);

            WriteStarter(Root, AnalysisOptions);
            RunScaffoldStep(Context);
            await PostProcess(Context);

            const Skipped = Warnings.find((Warning) => Warning.Key === 'EditSkipped');

            assert.ok(Skipped != null && Skipped.Key === 'EditSkipped', Label);
            assert.equal(Warnings.length, 1, Label);
            assert.equal(Skipped.Intent.Key, 'FlutterLints', Label);
            // 까닭은 값이다. 화면의 글로 바꿔 본다. 무엇을 찾지 못했는지(Detail)는 영어 기술 문장이다.
            assert.equal(Skipped.Reason.Key, 'TemplateChanged', Label);
            assert.match(SayMessage(Strings.GenerationMessages, Skipped.Reason), /Flutter 템플릿의 모양이 달라져/, Label);
            assert.match(SayMessage(Strings.GenerationMessages, Skipped.Reason), Pattern, Label);

            // 맞지 않는 분석 설정은 그대로 두고, 나머지 일(pubspec, main)은 한다.
            if (AnalysisOptions != null)
            {
                assert.equal(fs.readFileSync(path.join(Root, 'analysis_options.yaml'), 'utf8'), AnalysisOptions, Label);
            }

            assert.ok(fs.readFileSync(path.join(Root, 'pubspec.yaml'), 'utf8').includes('  assets:\n'), Label);
            assert.doesNotMatch(fs.readFileSync(path.join(Root, 'lib', 'main.dart'), 'utf8'), /MyApp/, Label);
        });
    }
});

test('pubspec.yaml에 데이터 폴더를 asset으로 등록한다', async () =>
{
    const Result = AddDataAssetFolders(StarterPubspec, 'pubspec.yaml');

    assert.ok(Result.includes([
        '  uses-material-design: true',
        '',
        '  # Data files read by the data managers.',
        '  assets:',
        '    - assets/text_data/table/',
        '    - assets/text_data/json_data/',
        '',
        '  # To add assets to your application, add an assets section, like this:',
    ].join('\n')));
    // 이미 들어 있으면 그대로 둔다.
    assert.equal(AddDataAssetFolders(Result, 'pubspec.yaml'), Result);

    const Cases: Array<[string, string | null, RegExp]> = [
        ['pubspec이 없음', null, /No pubspec\.yaml/],
        ['flutter 항목의 모양이 다름', 'name: my_app\n\nflutter:\n  generate: true\n', /uses-material-design: true/],
        ['assets 항목이 이미 있음', 'name: my_app\n\nflutter:\n  uses-material-design: true\n  assets:\n    - images/\n', /already has assets/],
    ];

    for (const [Label, Pubspec, Pattern] of Cases)
    {
        await WithTempDirectory(async (Directory) =>
        {
            const Root = path.join(Directory, 'my_app');
            const Warnings: GenerationWarning[] = [];
            const Context = CreateContext('flutter-desktop', Root, Warnings);

            WriteStarter(Root, StarterAnalysisOptions, Pubspec);
            RunScaffoldStep(Context);
            await PostProcess(Context);

            const Skipped = Warnings.find((Warning) => Warning.Key === 'EditSkipped');

            assert.ok(Skipped != null && Skipped.Key === 'EditSkipped', Label);
            assert.equal(Warnings.length, 1, Label);
            assert.equal(Skipped.Intent.Key, 'FlutterPubspec', Label);
            // 까닭은 값이다. 화면의 글로 바꿔 본다. 무엇을 찾지 못했는지(Detail)는 영어 기술 문장이다.
            assert.equal(Skipped.Reason.Key, 'TemplateChanged', Label);
            assert.match(SayMessage(Strings.GenerationMessages, Skipped.Reason), /Flutter 템플릿의 모양이 달라져/, Label);
            assert.match(SayMessage(Strings.GenerationMessages, Skipped.Reason), Pattern, Label);

            // 맞지 않는 pubspec은 그대로 두고, 나머지 일(분석 설정, main)은 한다.
            if (Pubspec != null)
            {
                assert.equal(fs.readFileSync(path.join(Root, 'pubspec.yaml'), 'utf8'), Pubspec, Label);
            }

            assert.notEqual(fs.readFileSync(path.join(Root, 'analysis_options.yaml'), 'utf8'), StarterAnalysisOptions, Label);
            assert.doesNotMatch(fs.readFileSync(path.join(Root, 'lib', 'main.dart'), 'utf8'), /MyApp/, Label);
        });
    }
});
