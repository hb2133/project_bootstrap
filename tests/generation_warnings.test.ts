// 생성기가 끝내지 못한 일(경고). 프레임워크 파일의 모양이 달라 고치지 못하면 생성을 멈추지 않고,
// 하려던 일과 까닭을 경고로 남긴 뒤 다음 일을 한다. 경고는 끝에 만든 프로젝트의 경고 문서로 모인다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { SayMessage } from '@/core/localization/MessageTable';
import { Strings } from '@/core/localization/Strings';
import type { GenerationWarning } from '@/define/MessageTypes';
import { AddonManager } from '@/managers/addon_manager/AddonManager';
import { FrameworkFileChangedError, MissingFileError } from '@/managers/generation_manager/GenerationErrors';
import { BuildWarningsDocument } from '@/managers/generation_manager/GenerationManager';
import type { GenerationContext } from '@/managers/generation_manager/GenerationManagerTypes';
import { ProjectFileManager } from '@/managers/project_file_manager/ProjectFileManager';
import { CreateRequest, EngineRoot, WithTempDirectory } from './EngineTestSupport';

function CreateContext(ProjectRoot: string, Warnings: GenerationWarning[], Commands: string[][] = [], Addons: string[] = []): GenerationContext
{
    return {
        EngineRoot,
        Request: CreateRequest({ ProjectType: 'nodejs-front', ProjectName: path.basename(ProjectRoot), TargetPath: path.dirname(ProjectRoot), InitFramework: true, Addons }),
        ProjectRoot,
        Runner: { Run: (Command: string[]) => { Commands.push(Command); return Promise.resolve(); }, ThrowIfCancelled: () => undefined },
        Log: () => undefined,
        Emit: () => undefined,
        Warn: (Warning) => { Warnings.push(Warning); },
    };
}

test('파일의 모양이 달라 고치지 못한 일은 하려던 일과 까닭을 경고로 남기고 넘어간다', async () =>
{
    const Warnings: GenerationWarning[] = [];
    const Context = CreateContext('C:/unused/probe', Warnings);
    const Files = ProjectFileManager.GetInstance();
    let After = false;

    await Files.EditFrameworkFile(Context, { Key: 'ElectronTsconfig' }, () =>
    {
        throw new FrameworkFileChangedError({ Key: 'ProjectFileProblem', Detail: 'The include list was not found' });
    });
    // 기다려야 하는 일도 같다.
    await Files.EditFrameworkFile(Context, { Key: 'WxtSrcDir' }, async () =>
    {
        await Promise.resolve();
        throw new FrameworkFileChangedError({ Key: 'TemplateChanged', Framework: 'WXT', Detail: 'anchor not found' });
    });
    await Files.EditFrameworkFile(Context, { Key: 'WxtBackground' }, () => { After = true; });

    assert.equal(After, true);
    assert.deepEqual(Warnings, [
        { Key: 'EditSkipped', Intent: { Key: 'ElectronTsconfig' }, Reason: { Key: 'ProjectFileProblem', Detail: 'The include list was not found' } },
        { Key: 'EditSkipped', Intent: { Key: 'WxtSrcDir' }, Reason: { Key: 'TemplateChanged', Framework: 'WXT', Detail: 'anchor not found' } },
    ]);
    // 화면과 명령의 글에 하려던 일과 까닭이 함께 들어간다.
    assert.match(SayMessage(Strings.GenerationMessages, Warnings[0]), /하려던 일: tsconfig\.json의 compilerOptions에 jsx/);
    assert.match(SayMessage(Strings.GenerationMessages, Warnings[0]), /까닭: .*The include list was not found/);
});

test('모양이 달라서가 아닌 실패는 경고로 바꾸지 않고 그대로 올린다', async () =>
{
    const Warnings: GenerationWarning[] = [];
    const Context = CreateContext('C:/unused/probe', Warnings);

    await assert.rejects(
        ProjectFileManager.GetInstance().EditFrameworkFile(Context, { Key: 'WxtSrcDir' }, () => { throw new MissingFileError('Missing template directory'); }),
        MissingFileError,
    );
    assert.deepEqual(Warnings, []);
});

test('경고 문서는 처리 방법과 규칙 문서를 알리고, 경고를 차례로 적는다', () =>
{
    const Document = BuildWarningsDocument(['첫째 경고\n- 까닭: a', '둘째 경고']);

    assert.ok(Document.startsWith('# 생성 경고\n'));
    assert.ok(Document.includes('`AgentWorks/docs/project-rules/ARCHITECTURE_RULES_PANEL_SECTION_CORE_V1.md`) 21절'));
    assert.ok(Document.includes('그 항목(`## 번호` 줄부터 다음 `## 번호` 줄 앞까지, 마지막 항목은 파일 끝까지)을 이 목록에서 지운다. 목록이 다 처리되었으면 이 파일을 지운다.'));
    assert.ok(Document.includes('\n## 1\n\n첫째 경고\n- 까닭: a\n\n## 2\n\n둘째 경고\n'));
    assert.ok(Document.endsWith('둘째 경고\n'));
});

test('애드온이 고칠 프레임워크 파일의 모양이 다르면 그 일만 건너뛰고, 나머지 일은 한다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Root = path.join(Directory, 'my-app');
        const Warnings: GenerationWarning[] = [];
        const Commands: string[][] = [];
        const Write = (Name: string, Content: string) => fs.writeFileSync(path.join(Root, Name), Content);

        fs.mkdirSync(Root, { recursive: true });
        Write('package.json', `${JSON.stringify({
            scripts: { dev: 'next dev' },
            dependencies: { next: '16.0.0', react: '19.2.0' },
            devDependencies: { '@tailwindcss/turbopack': '^4.1.0', tailwindcss: '^4.1.0' },
        }, null, 2)}\n`);
        // 넷 모두 생성기가 아는 모양이 아니다: 옵션이 객체 꼴, plugins 목록 없음, include 없음, globalIgnores 없음.
        Write('next.config.ts', 'const nextConfig = {\n  cacheComponents: { enabled: true },\n};\n\nexport default nextConfig;\n');
        Write('vite.config.ts', "import { defineConfig } from 'vite';\n\nexport default defineConfig({});\n");
        Write('tsconfig.json', '{\n  "compilerOptions": {}\n}\n');
        Write('eslint.config.mjs', 'export default [];\n');
        Write('.gitignore', 'node_modules/\n');

        await AddonManager.GetInstance().ApplyScaffolds(CreateContext(Root, Warnings, Commands, ['cloudflare-workers']));

        const Intents = Warnings.map((Warning) => (Warning.Key === 'EditSkipped' ? Warning.Intent.Key : Warning.Key));

        assert.deepEqual(Intents, ['AddonVitePlugin', 'AddonOptionsToDisable', 'TsconfigIncludes', 'EslintIgnores']);
        // 고치지 못한 파일은 그대로 둔다. 넣을 자리가 없는 플러그인은 깔지도 않는다.
        assert.equal(fs.readFileSync(path.join(Root, 'tsconfig.json'), 'utf8'), '{\n  "compilerOptions": {}\n}\n');
        assert.equal(Commands.some((Command) => Command.some((Part) => Part.startsWith('@tailwindcss/vite'))), false);
        // 맞는 모양인 package.json에는 스크립트를 넣는다.
        const Scripts = (JSON.parse(fs.readFileSync(path.join(Root, 'package.json'), 'utf8')) as { scripts: Record<string, string> }).scripts;

        assert.equal(Scripts.dev, 'next dev');
        assert.ok('cloudflare:check' in Scripts);
    });
});
