import type { DocumentCopySpec } from '@/managers/template_manager/TemplateManagerTypes';

// 애드온 데이터(addons.json)에서 애드온 하나의 값과 그 안의 타입별 구성. 키 이름은 JSON 파일과 같게 둔다.
export interface AddonConfig
{
    // 애드온의 이름 (제품 이름).
    label?: string;
    // 새 프로젝트의 애드온 문서(docs의 애드온 목록)에 들어가는 개요. 화면과 명령에 보이는 설명은 각자의 표에 있다.
    summary?: string;
    profiles?: Record<string, AddonProfileConfig>;
}

export interface AddonProfileConfig
{
    display_name?: string;
    template_path: string;
    output_path: string;
    package_dependencies?: string[];
    docs_copy?: DocumentCopySpec[];
    setup_commands?: string[][];
    package_scripts?: Record<string, string>;
    eslint_ignore_paths?: string[];
    // 프로젝트를 다 만든 뒤, 이 애드온이 제대로 들어갔는지 확인하려고 실행하는 명령.
    verify_commands?: string[][];
    // 새 프로젝트의 AGENTS.md에 그대로 넣을 규칙 파일. 에이전트가 이 애드온의 규칙을 반드시 읽게 하려는 것이다.
    agent_rules?: string;
    // 브라우저 확장의 manifest에 넣을 권한. 이 애드온의 코드가 쓰는 브라우저 API에 필요한 것만 적는다.
    manifest_permissions?: string[];
    // 이 애드온이 설치하는 주요 패키지 중 package_dependencies에 없는 것. 요구하는 Node.js 버전을 npm에 물을 때 함께 묻는다.
    node_requirement_packages?: string[];
    // 프레임워크가 만든 설정 파일에서 꺼야 하는 옵션. 프레임워크가 기본으로 켜 두지만 이 애드온의 구성과 함께 쓸 수 없는 것을 적는다.
    // 끈 이유와 다시 켜는 방법은 애드온의 문서에 적는다.
    disable_config_options?: ConfigOptionDisableSpec[];
    // 초기화 도구가 만든 Vite 설정에 넣어 줄 플러그인. 프레임워크가 자기 빌드에만 연결해 둔 것을 Vite 빌드에도 연결할 때 쓴다.
    // 넣은 이유와 지우면 생기는 일은 애드온의 문서에 적는다.
    vite_plugins?: VitePluginSpec[];
    // tsconfig.json의 include에 더할 경로. 초기화 도구가 만들어 두는 타입 파일(Cloudflare binding의 타입 등)을 타입 검사가 읽게 할 때 쓴다.
    // 더한 이유와 그 파일이 언제 생기는지는 애드온의 문서에 적는다.
    tsconfig_include?: string[];
}

export interface VitePluginSpec
{
    // 프로젝트 루트 기준의 Vite 설정 파일 경로.
    path: string;
    // 개발 의존성으로 까는 플러그인 패키지.
    package: string;
    // 설정 파일에서 그 플러그인을 가져올 때 쓰는 이름. plugins 목록에는 "이름()"으로 들어간다.
    import_name: string;
    // 이 패키지가 package.json에 적힌 범위 그대로 플러그인을 깐다. 버전을 여기에 적어 두지 않으려는 것이다.
    version_from: string;
    // 프로젝트에 이 패키지들이 모두 있을 때만 넣는다 (프레임워크가 자기 빌드에만 연결해 둔 상태).
    when_packages: string[];
    // 이 가운데 하나라도 있으면 넣지 않는다 (Vite가 스스로 처리하는 연결).
    unless_packages?: string[];
}

export interface ConfigOptionDisableSpec
{
    // 프로젝트 루트 기준의 설정 파일 경로.
    path: string;
    options: string[];
}
