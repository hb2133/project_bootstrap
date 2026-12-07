import { DefaultWxtUiEntry } from '@/core/config/RuntimeProfile';
import { EditText, JoinPath, PathExists, ReadTextNormalized } from '@/core/infra/FileSystemAdapter';
import { WxtConfigAnchor } from '@/define/GenerationTypes';
import { FrameworkFileChangedError } from '@/managers/generation_manager/GenerationErrors';

// 브라우저 확장(WxtBrowserExtension)이 starter를 정리할 때 쓰는 내용.

// 팝업에서만 뜻이 있는 manifest 메타. 다른 화면(사이드 패널, 옵션 페이지, 새 탭)에는 넣지 않는다.
const PopupManifestMeta = '    <meta name="manifest.type" content="browser_action" />\n';

// UI 엔트리의 HTML. 제목은 프로젝트 이름으로 둔다 (팝업은 이 제목이 툴바 버튼의 이름이 된다).
export function BuildUiEntryHtml(ProjectName: string, UiEntry: string): string
{
    return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${ProjectName}</title>
${UiEntry === DefaultWxtUiEntry ? PopupManifestMeta : ''}  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="./main.tsx"></script>
  </body>
</html>
`;
}

// UI 엔트리의 시작점. 규칙 문서대로 AppShell만 연결한다. 첫 BasePanel을 만들면 AppShell 안에 넣는다.
// 전역 스타일(style.css)은 예제에 들어 있을 때만 연결한다.
export function BuildUiEntryMainTsx(HasGlobalStyle: boolean): string
{
    return `import React from 'react';
import ReactDOM from 'react-dom/client';
import { AppShell } from '@/app/shell/AppShell';
${HasGlobalStyle ? "import './style.css';\n" : ''}
ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <React.StrictMode>
        <AppShell />
    </React.StrictMode>,
);
`;
}

// background의 시작점. 화면이 background의 Manager를 부르는 길(process bridge)을 잇는 일만 한다.
// 예제의 background.ts는 콘솔에 한 줄을 찍는 것뿐이라 통째로 바꾼다.
export const WxtBackgroundTs = `import { RegisterProcessBridge } from '@/managers/process_bridge/RegisterProcessBridge';

export default defineBackground(() =>
{
    // process bridge를 잇는다. 화면에서 온 호출이 managers/process_bridge에 등록된 Manager로 간다.
    RegisterProcessBridge();
});
`;

export const WxtLintScript = 'eslint .';

// .output과 .wxt는 WXT가 만드는 폴더(빌드 결과물, 자동 생성 타입)라서 검사하지 않는다.
export const WxtEslintConfig = `import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  // WXT가 만드는 폴더. 빌드 결과물과 자동 생성 타입이다.
  globalIgnores(['.output/**', '.wxt/**']),
  js.configs.recommended,
  tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.webextensions,
      },
    },
  },
]);
`;

export function AsRecord(Value: unknown): Record<string, unknown>
{
    return typeof Value === 'object' && Value !== null ? Value as Record<string, unknown> : {};
}

// "이름@판"으로 적은 패키지가 모두 그 판 그대로 깔려 있는지.
export function HasInstalledVersions(Root: string, Specs: string[]): boolean
{
    return Specs.every((Spec) =>
    {
        const Separator = Spec.lastIndexOf('@');
        const ManifestPath = JoinPath(Root, 'node_modules', ...Spec.slice(0, Separator).split('/'), 'package.json');

        return PathExists(ManifestPath)
            && (JSON.parse(ReadTextNormalized(ManifestPath)) as { version?: unknown }).version === Spec.slice(Separator + 1);
    });
}

// WXT 예제에만 쓰이는 파일. 카운터 화면과 그 그림, 그리고 google.com에 주입되는 예제 content script다.
export function ListStarterOnlyFiles(Root: string, UiEntry: string): string[]
{
    return [
        JoinPath(Root, 'src', 'entrypoints', UiEntry, 'App.tsx'),
        JoinPath(Root, 'src', 'entrypoints', UiEntry, 'App.css'),
        JoinPath(Root, 'src', 'entrypoints', 'content.ts'),
        JoinPath(Root, 'src', 'assets', 'react.svg'),
        JoinPath(Root, 'public', 'wxt.svg'),
    ];
}

// wxt.config.ts에 srcDir 설정이 없으면 넣는다.
export function EnsureSrcDir(ConfigPath: string, DryRun: boolean): void
{
    if (PathExists(ConfigPath) === false)
    {
        if (DryRun)
        {
            return;
        }

        throw new FrameworkFileChangedError({ Key: 'ProjectFileProblem', Detail: `Missing WXT config file: ${ConfigPath}` });
    }

    const Content = ReadTextNormalized(ConfigPath);

    if (Content.includes('srcDir:'))
    {
        return;
    }

    if (Content.includes(WxtConfigAnchor) === false)
    {
        throw new FrameworkFileChangedError({ Key: 'ProjectFileProblem', Detail: `Expected WXT config anchor was not found in ${ConfigPath}` });
    }

    if (DryRun)
    {
        return;
    }

    EditText(ConfigPath, (Content) => Content.replace(WxtConfigAnchor, `${WxtConfigAnchor}\n  srcDir: 'src',`));
}
