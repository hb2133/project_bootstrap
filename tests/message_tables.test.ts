// 화면(Strings.ts)과 명령(BootstrapTaskStrings.ts)이 생성 쪽 알림(GenerationMessage)을 빠짐없이 제 말로 적는지 확인한다.
// 표의 Key가 빠지면 타입 검사가 먼저 알린다. 여기서는 글이 비어 있지 않은지, 명령의 글에 한글이 없는지, 데이터가 가리키는 이름이 표에 있는지를 본다.
// 도구 쪽 알림(ToolMessage)은 tests/tool_requirements.test.ts가 같은 것을 본다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SayMessage } from '@/core/localization/MessageTable';
import { Strings } from '@/core/localization/Strings';
import type { GenerationMessage, GenerationSummary } from '@/define/MessageTypes';
import { TaskStrings } from '@/managers/bootstrap_task_manager/BootstrapTaskStrings';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';

const Hangul = /[\uac00-\ud7a3]/;

// Key마다 글을 만들어 볼 값. 알림이 쓰는 칸을 모두 채워 둔다.
function SampleOf(Key: string): GenerationMessage
{
    const Summary: GenerationSummary = {
        ProjectType: 'nodejs-front',
        ProjectRoot: 'C:\\Projects\\my-app',
        UseExistingRoot: false,
        WxtUiEntry: 'popup',
        InitFramework: true,
        Git: true,
        DryRun: false,
        Addons: ['supabase'],
        StandardDirectories: ['AgentWorks'],
        ScaffoldDirectories: ['src/app'],
        AddonDirectories: ['src/core/addons/supabase'],
        InitCommand: 'npx create-next-app',
        AddonSetupCommands: ['npx wrangler'],
        VerifyCommands: ['npm run lint'],
        Notes: ['FlutterMobileDevice', 'FlutterMobileDeviceGuide'],
        HasAgentsGuide: true,
        WarningCount: 1,
        WarningsFile: 'AgentWorks/GENERATION_WARNINGS.md',
    };

    return {
        Key,
        Line: { Key: 'Finished' },
        Intent: { Key: 'ElectronTsconfig' },
        Text: 'out',
        ProjectType: 'nodejs-front',
        ProjectRoot: 'C:\\Projects\\my-app',
        Ranges: '>=20',
        Summary,
        Addon: 'supabase',
        Command: 'npm run lint',
        ExitCode: 1,
        Reason: { Key: 'NameUppercase', ProjectType: 'nodejs-front', Name: 'MyApp' },
        Items: [{ Tool: 'Git', Issue: { Key: 'NotFound' }, GuideUrl: 'https://git-scm.com/downloads' }],
        Detail: 'detail',
        IsFlutter: true,
        Name: 'MyApp',
        Supported: ['supabase'],
        Compatible: ['nodejs-front'],
        Framework: 'Flutter',
        Step: 'GitInit',
        Addons: ['supabase'],
        Email: 'local@bootstrap.invalid',
        UiEntry: 'popup',
        Folders: ['assets'],
        Lints: ['non_constant_identifier_names'],
        Count: 1,
        Permissions: ['storage'],
        Path: 'C:\\Projects\\my-app\\vite.config.ts',
        Options: ['cacheComponents'],
        Removed: ['cacheComponents'],
        Package: '@tailwindcss/vite',
        WhenPackages: ['tailwindcss'],
        Scripts: ['lint'],
        Paths: ['dist'],
        From: './src/renderer.ts',
        To: './src/app/frontend/main.tsx',
        File: 'webpack.main.config.ts',
        Rules: 'webpack.rules.ts',
        Declarations: 'src/declarations.d.ts',
    } as unknown as GenerationMessage;
}

test('화면과 명령의 글은 생성 쪽 알림의 모든 Key를 적고, 명령의 글은 영어다', () =>
{
    const KoreanKeys = Object.keys(Strings.GenerationMessages).sort();
    const EnglishKeys = Object.keys(TaskStrings.GenerationMessages).sort();

    assert.deepEqual(EnglishKeys, KoreanKeys);

    for (const Key of EnglishKeys)
    {
        const English = SayMessage(TaskStrings.GenerationMessages, SampleOf(Key));
        const Korean = SayMessage(Strings.GenerationMessages, SampleOf(Key));

        assert.notEqual(English.trim(), '', Key);
        assert.notEqual(Korean.trim(), '', Key);
        assert.equal(Hangul.test(English), false, `${Key}: ${English}`);
        // 값을 못 채운 칸이 글에 그대로 나오지 않는다.
        assert.equal(English.includes('undefined'), false, `${Key}: ${English}`);
        assert.equal(Korean.includes('undefined'), false, `${Key}: ${Korean}`);
    }
});

test('같은 이름의 폴더가 있을 때의 안내는 쪽마다 제 방법을 알린다', () =>
{
    const Message: GenerationMessage = { Key: 'FailedRootExists' };

    // 명령은 인자를, 화면은 설정 화면의 선택지를 알린다. 명령의 인자가 화면에 나오지 않는다.
    assert.ok(SayMessage(TaskStrings.GenerationMessages, Message).includes('--Reuse=true'));
    assert.equal(SayMessage(Strings.GenerationMessages, Message).includes('--Reuse'), false);
    assert.ok(SayMessage(Strings.GenerationMessages, Message).includes('기존 폴더에 추가'));
});

test('타입의 데이터가 가리키는 "다음에 확인할 것"은 두 표에 글이 있다', () =>
{
    const Types = ProjectTypeDataManager.GetInstance();

    for (const Info of Types.Infos)
    {
        for (const Note of Info.PostCreateNotes)
        {
            const Summary = { ...(SampleOf('Summary') as Extract<GenerationMessage, { Key: 'Summary' }>).Summary, Notes: [Note] };
            const Message: GenerationMessage = { Key: 'Summary', Summary };

            assert.equal(SayMessage(Strings.GenerationMessages, Message).includes('undefined'), false, `${Info.Key}: ${Note}`);
            assert.equal(SayMessage(TaskStrings.GenerationMessages, Message).includes('undefined'), false, `${Info.Key}: ${Note}`);
        }
    }
});
