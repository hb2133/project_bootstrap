// 프레임워크가 만든 설정 파일에서, 애드온의 구성과 함께 쓸 수 없는 옵션을 끄는 동작.
// Next.js의 생성 도구가 캐시 기능을 기본으로 켜기 시작하면서, 캐시 저장소 없이 올리는 Cloudflare 구성의 사전 점검이 실패했다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { AddonManager } from '@/managers/addon_manager/AddonManager';
import { AddonDataManager } from '@/managers/data/addon/AddonDataManager';
import { SayMessage } from '@/core/localization/MessageTable';
import { Strings } from '@/core/localization/Strings';
import { GenerationValidationError } from '@/managers/generation_manager/GenerationErrors';
import { EngineRoot } from './EngineTestSupport';

const CloudflareProfile = AddonDataManager.GetInstance().FindInfo('cloudflare-workers')?.FindProfile('nodejs-front');
const CloudflareRoot = path.join(EngineRoot, 'templates', 'addons', 'cloudflare-workers', 'profiles', 'nodejs-front');

// 생성 도구가 지금 만드는 모양.
const GeneratedNextConfig = [
    'import type { NextConfig } from "next";',
    '',
    'const nextConfig: NextConfig = {',
    '  /* config options here */',
    '  cacheComponents: true,',
    '  partialPrefetching: true,',
    '  turbopack: {',
    '    rules: {',
    '      "*.css": {',
    '        loaders: ["@tailwindcss/turbopack"],',
    '        as: "*.css",',
    '      },',
    '    },',
    '  },',
    '};',
    '',
    'export default nextConfig;',
    '',
].join('\n');

// 그 기능이 기본이 되기 전의 모양.
const OlderNextConfig = [
    'import type { NextConfig } from "next";',
    '',
    'const nextConfig: NextConfig = {',
    '  /* config options here */',
    '};',
    '',
    'export default nextConfig;',
    '',
].join('\n');

test('켜져 있는 옵션을 줄째로 빼고, 다른 설정은 그대로 둔다', () =>
{
    const Result = AddonManager.GetInstance().DisableEnabledOptions(GeneratedNextConfig, ['cacheComponents', 'partialPrefetching'], 'next.config.ts');

    assert.deepEqual(Result.Removed, ['cacheComponents', 'partialPrefetching']);
    assert.equal(Result.Content.includes('cacheComponents'), false);
    assert.equal(Result.Content.includes('partialPrefetching'), false);
    assert.equal(
        Result.Content,
        GeneratedNextConfig.replace('  cacheComponents: true,\n', '').replace('  partialPrefetching: true,\n', ''),
    );
    assert.match(Result.Content, /turbopack: \{/);
});

test('원래 없는 옵션이면 아무것도 바꾸지 않는다', () =>
{
    const Result = AddonManager.GetInstance().DisableEnabledOptions(OlderNextConfig, ['cacheComponents', 'partialPrefetching'], 'next.config.ts');

    assert.deepEqual(Result.Removed, []);
    assert.equal(Result.Content, OlderNextConfig);
});

test('줄바꿈이 CRLF여도, 끝에 쉼표가 없어도 뺀다', () =>
{
    const Crlf = GeneratedNextConfig.split('\n').join('\r\n');
    const NoComma = 'const nextConfig = {\n  cacheComponents: true\n};\n';

    assert.equal(AddonManager.GetInstance().DisableEnabledOptions(Crlf, ['cacheComponents', 'partialPrefetching'], 'next.config.ts').Content.includes('cacheComponents'), false);
    assert.equal(AddonManager.GetInstance().DisableEnabledOptions(NoComma, ['cacheComponents'], 'next.config.ts').Content, 'const nextConfig = {\n};\n');
});

test('옵션이 다른 모양으로 남아 있으면 조용히 넘기지 않는다', () =>
{
    // 꺼진 줄 알고 넘어가면, 뒤의 검증이 "캐시 저장소가 없다"는 엉뚱한 오류로 실패한다.
    const ObjectForm = 'const nextConfig = {\n  cacheComponents: {\n    enabled: true,\n  },\n};\n';

    assert.throws(
        () => AddonManager.GetInstance().DisableEnabledOptions(ObjectForm, ['cacheComponents'], 'C:/probe/next.config.ts'),
        (Problem: unknown) => Problem instanceof GenerationValidationError
            && SayMessage(Strings.GenerationMessages, Problem.Reason).includes('cacheComponents')
            && SayMessage(Strings.GenerationMessages, Problem.Reason).includes('C:/probe/next.config.ts'),
    );
    // 이름이 다른 옵션의 일부로 들어 있는 것은 그 옵션이 아니다.
    assert.deepEqual(AddonManager.GetInstance().DisableEnabledOptions('const c = {\n  myCacheComponents: true,\n};\n', ['CacheComponents'], 'x').Removed, []);
});

test('Cloudflare 애드온은 Next.js의 캐시 옵션 두 가지를 함께 끈다', () =>
{
    // 하나만 끄면 next build가 "partialPrefetching requires cacheComponents"로 실패한다. 둘은 함께 끈다.
    assert.deepEqual(CloudflareProfile?.disable_config_options, [
        { path: 'next.config.ts', options: ['cacheComponents', 'partialPrefetching'] },
    ]);
});

test('끈 옵션마다 새 프로젝트의 문서와 규칙이 이유를 알려 준다', () =>
{
    const Guide = fs.readFileSync(path.join(CloudflareRoot, 'docs', 'CLOUDFLARE_WORKERS_NODEJS_GUIDE.md'), 'utf8');
    const Rules = fs.readFileSync(path.join(CloudflareRoot, 'AGENT_RULES.md'), 'utf8');

    for (const Spec of CloudflareProfile?.disable_config_options ?? [])
    {
        assert.ok(Guide.includes(Spec.path), `안내서에 ${Spec.path}가 없다`);

        for (const Option of Spec.options)
        {
            assert.ok(Guide.includes(Option), `안내서에 ${Option}이 없다`);
            assert.ok(Rules.includes(Option), `AGENTS.md에 들어가는 규칙에 ${Option}이 없다`);
        }
    }

    // 왜 껐는지, 다시 켜려면 무엇이 필요한지, 사용자의 요청 없이는 켜지 않는다는 것.
    assert.match(Guide, /캐시 저장소\(KV\) 설정을 요구하면서 사전 점검과 배포를 거절/);
    assert.match(Guide, /사용자의 요청이 있을 때만/);
    assert.match(Rules, /사용자의 요청 없이 켜지 않는다/);
});

// Vite 설정에 플러그인을 넣는 동작.
// Next.js의 생성 도구는 Tailwind를 자기 빌드의 로더로만 연결한다. Cloudflare용 빌드는 vinext(Vite)가 하는데 그 로더를 쓰지 않아서,
// 빌드와 사전 점검은 성공하는데 vinext 쪽 화면에서만 Tailwind 클래스의 스타일이 빠졌다.
const TailwindPlugin = CloudflareProfile?.vite_plugins?.[0] ?? { path: '', package: '', import_name: '', version_from: '', when_packages: [] };

// 초기화 도구(vinext)가 지금 만드는 모양.
const GeneratedViteConfig = [
    'import { defineConfig } from "vite";',
    'import vinext from "vinext";',
    'import { cloudflare } from "@cloudflare/vite-plugin";',
    '',
    'export default defineConfig({',
    '  plugins: [',
    '    vinext(),',
    '    cloudflare({',
    '      viteEnvironment: {',
    '        name: "rsc",',
    '        childEnvironments: ["ssr"],',
    '      },',
    '    }),',
    '  ],',
    '});',
    '',
].join('\n');

test('Cloudflare 애드온은 Tailwind의 Vite 플러그인을 연결한다 (판의 숫자를 적어 두지 않는다)', () =>
{
    assert.deepEqual(CloudflareProfile?.vite_plugins, [
        {
            path: 'vite.config.ts',
            package: '@tailwindcss/vite',
            import_name: 'tailwindcss',
            version_from: 'tailwindcss',
            when_packages: ['@tailwindcss/turbopack'],
            unless_packages: ['@tailwindcss/postcss'],
        },
    ]);
});

test('프레임워크가 자기 빌드에만 연결해 둔 때에만, 프로젝트에 적힌 범위 그대로 플러그인을 깐다', () =>
{
    const Resolve = (PackageJson: Record<string, unknown>) => AddonManager.GetInstance().ResolveVitePluginInstall(PackageJson, TailwindPlugin);

    // 생성 도구가 지금 만드는 모양: 전용 로더와 Tailwind가 개발 의존성에 범위로 적혀 있다.
    assert.equal(Resolve({ devDependencies: { '@tailwindcss/turbopack': '^4', tailwindcss: '^4' } }), '@tailwindcss/vite@^4');
    assert.equal(Resolve({ dependencies: { tailwindcss: '~9.1.0' }, devDependencies: { '@tailwindcss/turbopack': '^9' } }), '@tailwindcss/vite@~9.1.0');
    // Tailwind를 쓰지 않는 프로젝트.
    assert.equal(Resolve({ devDependencies: { typescript: '^6' } }), null);
    assert.equal(Resolve({}), null);
    // Vite가 스스로 읽는 방식(PostCSS)으로 연결돼 있으면 또 넣지 않는다.
    assert.equal(Resolve({ devDependencies: { '@tailwindcss/turbopack': '^4', '@tailwindcss/postcss': '^4', tailwindcss: '^4' } }), null);
    // 이미 깔려 있으면(초기화 도구가 스스로 하게 됐으면) 건드리지 않는다.
    assert.equal(Resolve({ devDependencies: { '@tailwindcss/turbopack': '^4', '@tailwindcss/vite': '^4', tailwindcss: '^4' } }), null);
    // 전용 로더는 있는데 Tailwind가 없으면 범위를 알 수 없다. 조용히 넘기지 않는다.
    assert.throws(
        () => Resolve({ devDependencies: { '@tailwindcss/turbopack': '^4' } }),
        (Problem: unknown) => Problem instanceof GenerationValidationError && SayMessage(Strings.GenerationMessages, Problem.Reason).includes('@tailwindcss/vite') && SayMessage(Strings.GenerationMessages, Problem.Reason).includes('tailwindcss'),
    );
});

test('Vite 설정의 맨 앞 import 앞과 plugins 목록의 맨 앞에 넣고, 다른 곳은 그대로 둔다', () =>
{
    const Result = AddonManager.GetInstance().AddVitePlugin(GeneratedViteConfig, TailwindPlugin, 'vite.config.ts');

    assert.equal(
        Result,
        GeneratedViteConfig
            .replace('import { defineConfig } from "vite";\n', 'import tailwindcss from "@tailwindcss/vite";\nimport { defineConfig } from "vite";\n')
            .replace('  plugins: [\n', '  plugins: [\n    tailwindcss(),\n'),
    );
    // 한 번 더 불러도 두 번 넣지 않는다.
    assert.equal(AddonManager.GetInstance().AddVitePlugin(Result, TailwindPlugin, 'vite.config.ts'), Result);
});

test('따옴표와 세미콜론은 그 파일이 쓰는 대로 따르고, 여러 줄에 걸친 import도 깨뜨리지 않는다', () =>
{
    const SingleQuoted = [
        '// 설정',
        'import {',
        '    defineConfig,',
        "} from 'vite'",
        "import vinext from 'vinext'",
        '',
        'export default defineConfig({',
        '\tplugins: [',
        '\t\tvinext(),',
        '\t],',
        '})',
        '',
    ].join('\n');

    assert.equal(
        AddonManager.GetInstance().AddVitePlugin(SingleQuoted, TailwindPlugin, 'vite.config.ts'),
        SingleQuoted
            .replace('import {\n', "import tailwindcss from '@tailwindcss/vite'\nimport {\n")
            .replace('\tplugins: [\n', '\tplugins: [\n\t\ttailwindcss(),\n'),
    );
});

test('넣을 자리를 찾지 못하면 조용히 넘기지 않는다', () =>
{
    // 넘어가면 빌드와 사전 점검은 성공하고, vinext 쪽 화면에서만 스타일이 빠진다.
    const Shapes = [
        // plugins 목록이 한 줄에 있다.
        'import { defineConfig } from "vite";\nimport vinext from "vinext";\n\nexport default defineConfig({ plugins: [vinext()] });\n',
        // plugins 목록이 없다.
        'import { defineConfig } from "vite";\n\nexport default defineConfig({});\n',
        // import가 없다.
        'module.exports = {\n  plugins: [\n    vinext(),\n  ],\n};\n',
        // plugins 목록이 둘이다.
        'import a from "a";\nconst One = {\n  plugins: [\n    a(),\n  ],\n};\nconst Two = {\n  plugins: [\n    a(),\n  ],\n};\n',
    ];

    for (const Shape of Shapes)
    {
        assert.throws(
            () => AddonManager.GetInstance().AddVitePlugin(Shape, TailwindPlugin, 'C:/probe/vite.config.ts'),
            (Problem: unknown) => Problem instanceof GenerationValidationError
                && SayMessage(Strings.GenerationMessages, Problem.Reason).includes('@tailwindcss/vite')
                && SayMessage(Strings.GenerationMessages, Problem.Reason).includes('C:/probe/vite.config.ts'),
            Shape,
        );
    }
});

test('넣은 플러그인마다 새 프로젝트의 문서가 이유를 알려 준다', () =>
{
    const Guide = fs.readFileSync(path.join(CloudflareRoot, 'docs', 'CLOUDFLARE_WORKERS_NODEJS_GUIDE.md'), 'utf8');

    for (const Spec of CloudflareProfile?.vite_plugins ?? [])
    {
        assert.ok(Guide.includes(Spec.path), `안내서에 ${Spec.path}가 없다`);
        assert.ok(Guide.includes(Spec.package), `안내서에 ${Spec.package}가 없다`);
    }

    // 빌드가 둘이라는 것, 한쪽을 지우면 그 빌드에서만 빠진다는 것, 빌드가 성공으로 끝나서 화면을 봐야 한다는 것.
    assert.match(Guide, /Tailwind는 빌드마다 따로 연결됩니다/);
    assert.match(Guide, /그 빌드에서만 Tailwind 클래스의 스타일이 빠집니다/);
    assert.match(Guide, /빌드와 사전 점검은 성공으로 끝나므로/);
});
