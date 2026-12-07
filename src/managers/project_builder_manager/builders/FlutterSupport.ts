import { EditText, JoinPath, PathExists, ReadTextNormalized } from '@/core/infra/FileSystemAdapter';
import { FrameworkFileChangedError } from '@/managers/generation_manager/GenerationErrors';
import { ProjectNamePlaceholder } from '@/managers/scaffold_manager/ScaffoldManager';

// Flutter 데스크톱과 모바일(FlutterDesktop, FlutterMobile)이 starter를 정리할 때 함께 쓰는 내용. 정리의 흐름은 두 클래스에 있다.

// flutter create는 설치된 SDK의 템플릿을 쓴다. 여기서는 템플릿에서 꼭 필요한 곳만 건드린다.
// 템플릿이 바뀌어 그 자리를 찾지 못하면 조용히 넘기지 않고 멈춘다.

export const PubspecName = 'pubspec.yaml';
const PubspecAssetsAnchor = /^ {2}uses-material-design:[ \t]*true[ \t]*\n/m;
// 데이터 Manager가 읽는 파일을 두는 폴더. 타입 데이터의 scaffold_files가 같은 폴더를 만든다.
// asset으로 등록해 두어야 표와 JSON을 넣었을 때 설정을 건드리지 않고 읽힌다.
export const FlutterDataAssetFolders = ['assets/text_data/table/', 'assets/text_data/json_data/'];
const AnalysisOptionsName = 'analysis_options.yaml';

// 규칙 문서는 식별자를 PascalCase로 쓰라고 한다. Dart 기본 린트의 이름 규칙 두 가지가 이것을 문제로 알려서
// 규칙 문서대로 쓴 코드가 완료 기준(dart analyze --fatal-infos)을 통과하지 못한다. 그래서 이 둘만 끈다.
export const FlutterNamingLints = ['non_constant_identifier_names', 'constant_identifier_names'];
const NamingLintComment = '    # The project rules use PascalCase identifiers, so the two naming lints are turned off.';
// "linter:" 아래의 "rules:" 줄. 그 사이에는 들여쓴 줄(주석)과 빈 줄만 올 수 있다.
const LinterRulesAnchor = /^linter:[ \t]*\n(?:[ \t]+.*\n|[ \t]*\n)*?[ \t]+rules:[ \t]*\n/m;

// 테스트는 패키지 이름으로 AppShell을 가져온다. 프레임워크가 있을 때만 뜻이 있는 파일이라 타입 데이터가 아니라 여기에 둔다.
// 화면의 글자는 문자열 파일에서 읽는다. AppShell의 글을 바꿔도 이 테스트는 따라온다.
const WidgetTestDart = `import 'package:flutter_test/flutter_test.dart';

import 'package:{project_name}/app/shell/app_shell.dart';
import 'package:{project_name}/core/localization/strings.dart';

void main()
{
  testWidgets('AppShell smoke test', (WidgetTester Tester) async
  {
    await Tester.pumpWidget(const AppShell());

    expect(find.text(Strings.ShellDescription), findsOneWidget);
  });
}
`;

// 프로젝트 이름을 넣은 widget_test.dart의 내용.
export function BuildWidgetTest(ProjectName: string): string
{
    return WidgetTestDart.split(ProjectNamePlaceholder).join(ProjectName);
}

function DescribeTemplateChange(Detail: string): FrameworkFileChangedError
{
    return new FrameworkFileChangedError({ Key: 'TemplateChanged', Framework: 'Flutter', Detail });
}

function IsLintDisabled(Content: string, Rule: string): boolean
{
    return new RegExp(`^[ \\t]+${Rule}:[ \\t]*false[ \\t]*(#.*)?$`, 'm').test(Content);
}

// 분석 설정에서 이름 린트 두 가지를 끈다. 이미 꺼져 있으면 그대로 둔다.
export function DisableNamingLints(Content: string, OptionsPath: string): string
{
    const Missing = FlutterNamingLints.filter((Rule) => IsLintDisabled(Content, Rule) === false);

    if (Missing.length === 0)
    {
        return Content;
    }

    const Block = [NamingLintComment, ...Missing.map((Rule) => `    ${Rule}: false`)].join('\n');

    // linter 항목이 아예 없으면 끝에 새로 적는다.
    if (/^linter:/m.test(Content) === false)
    {
        return `${Content.trimEnd()}\n\nlinter:\n  rules:\n${Block}\n`;
    }

    const Anchor = LinterRulesAnchor.exec(Content);

    if (Anchor == null)
    {
        throw DescribeTemplateChange(`The 'rules:' line under 'linter:' not found in ${OptionsPath}.`);
    }

    const InsertAt = Anchor.index + Anchor[0].length;
    const FirstRule = Content.slice(InsertAt).split('\n').find((Line) => Line.trim() !== '' && Line.trim().startsWith('#') === false);

    // 규칙이 목록(- 이름) 꼴로 적혀 있으면 "이름: false" 꼴을 섞어 넣을 수 없다.
    if (FirstRule != null && /^[ \t]+- /.test(FirstRule))
    {
        throw DescribeTemplateChange(`The lint rules in ${OptionsPath} are written as a list.`);
    }

    return `${Content.slice(0, InsertAt)}${Block}\n${Content.slice(InsertAt)}`;
}

// pubspec.yaml의 flutter 항목에 데이터 폴더를 asset으로 넣는다. 이미 들어 있으면 그대로 둔다.
export function AddDataAssetFolders(Content: string, PubspecPath: string): string
{
    if (FlutterDataAssetFolders.every((Folder) => Content.includes(`- ${Folder}`)))
    {
        return Content;
    }

    // 주석이 아닌 assets 항목이 이미 있으면 어디에 어떻게 넣어야 할지 알 수 없다.
    if (/^ {2}assets:/m.test(Content))
    {
        throw DescribeTemplateChange(`The flutter section of ${PubspecPath} already has assets.`);
    }

    const Anchor = PubspecAssetsAnchor.exec(Content);

    if (Anchor == null)
    {
        throw DescribeTemplateChange(`The 'uses-material-design: true' line not found in ${PubspecPath}.`);
    }

    const InsertAt = Anchor.index + Anchor[0].length;
    const Block = ['', '  # Data files read by the data managers.', '  assets:', ...FlutterDataAssetFolders.map((Folder) => `    - ${Folder}`), ''].join('\n');

    return `${Content.slice(0, InsertAt)}${Block}${Content.slice(InsertAt)}`;
}

// 고친 pubspec.yaml의 내용. 쓰지는 않는다. dry-run에서 파일이 없으면 null.
export function PreparePubspec(Root: string, DryRun: boolean): string | null
{
    const PubspecPath = JoinPath(Root, PubspecName);

    if (PathExists(PubspecPath) === false)
    {
        if (DryRun)
        {
            return null;
        }

        throw DescribeTemplateChange(`No ${PubspecName}.`);
    }

    return AddDataAssetFolders(ReadTextNormalized(PubspecPath), PubspecPath);
}

export function UpdateAnalysisOptions(Root: string, DryRun: boolean): void
{
    const OptionsPath = JoinPath(Root, AnalysisOptionsName);

    if (PathExists(OptionsPath) === false)
    {
        if (DryRun)
        {
            return;
        }

        throw DescribeTemplateChange(`No ${AnalysisOptionsName}.`);
    }

    const Updated = DisableNamingLints(ReadTextNormalized(OptionsPath), OptionsPath);

    if (DryRun === false)
    {
        EditText(OptionsPath, () => Updated);
    }
}
