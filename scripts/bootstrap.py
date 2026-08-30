#!/usr/bin/env python3

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any, Callable

ELECTRON_MAIN_TS = """import { app, BrowserWindow } from 'electron';
import { CreateMainWindow } from './app/desktop/createMainWindow';

declare const MAIN_WINDOW_WEBPACK_ENTRY: string;
declare const MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY: string;

if (require('electron-squirrel-startup'))
{
    app.quit();
}

app.on('ready', () =>
{
    CreateMainWindow({
        MainWindowEntry: MAIN_WINDOW_WEBPACK_ENTRY,
        PreloadEntry: MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY,
    });
});

app.on('window-all-closed', () =>
{
    if (process.platform !== 'darwin')
    {
        app.quit();
    }
});

app.on('activate', () =>
{
    if (BrowserWindow.getAllWindows().length === 0)
    {
        CreateMainWindow({
            MainWindowEntry: MAIN_WINDOW_WEBPACK_ENTRY,
            PreloadEntry: MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY,
        });
    }
});
"""

ELECTRON_PRELOAD_TS = """import { contextBridge } from 'electron';

contextBridge.exposeInMainWorld('WorkbenchBridge', {
});
"""

ELECTRON_CREATE_MAIN_WINDOW_TS = """import { BrowserWindow } from 'electron';

export type CreateMainWindowOptions = {
    MainWindowEntry: string;
    PreloadEntry: string;
};

export function CreateMainWindow(options: CreateMainWindowOptions): BrowserWindow
{
    const MainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        minWidth: 1180,
        minHeight: 720,
        show: false,
        webPreferences: {
            preload: options.PreloadEntry,
        },
    });

    MainWindow.loadURL(options.MainWindowEntry);
    MainWindow.once('ready-to-show', () =>
    {
        MainWindow.show();
    });

    return MainWindow;
}
"""

ELECTRON_FRONTEND_MAIN_TSX = """import { createRoot } from 'react-dom/client';
import { App } from './App';

const RootContainer = document.getElementById('root');

if (RootContainer == null)
{
    throw new Error('Missing #root container for the Electron frontend.');
}

const Root = createRoot(RootContainer);

Root.render(
    <App />,
);
"""

ELECTRON_FRONTEND_APP_TSX = """import { AppShell } from './shell/AppShell';

export function App()
{
    return <AppShell />;
}
"""

ELECTRON_APP_NAVIGATOR_TS = """export type AppRouteIntent = {
    PanelId: string;
    Payload?: unknown;
};

export class AppNavigator
{
    public Navigate(intent: AppRouteIntent): void
    {
        void intent;
    }
}
"""

ELECTRON_PANEL_LAYER_HOST_TSX = """import type { PropsWithChildren } from 'react';

export function PanelLayerHost(props: PropsWithChildren)
{
    return <>{props.children}</>;
}
"""

ELECTRON_APP_SHELL_TSX = """export function AppShell()
{
    return (
        <main>
            <h1>AppShell</h1>
            <p>Panel-Section bootstrap shell.</p>
        </main>
    );
}
"""

ELECTRON_INDEX_HTML = """<!doctype html>
<html>
  <head>
    <meta charset="UTF-8" />
    <title>Electron App</title>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
"""

ELECTRON_GLOBAL_DESIGN_TSX = """export const tokens = {
    ColorBackground: '#f7f9fc',
    ColorPanel: '#ffffff',
    ColorText: '#111827',
    ColorTextMuted: '#475569',
    RadiusPanel: '20px',
};

export function GlobalStyles(): null
{
    return null;
}
"""

NODEJS_APP_PAGE_TSX = """import { AppShell } from './shell/AppShell';

export default function Home()
{
    return <AppShell />;
}
"""

NODEJS_APP_SHELL_TSX = """export function AppShell()
{
    return (
        <main>
            <h1>AppShell</h1>
            <p>Panel-Section bootstrap shell.</p>
        </main>
    );
}
"""

FLUTTER_MAIN_DART = """import 'package:flutter/widgets.dart';

import 'app/shell/app_shell.dart';

void main() {
  runApp(const AppShell());
}
"""

FLUTTER_APP_SHELL_DART = """import 'package:flutter/material.dart';

class AppShell extends StatelessWidget {
  const AppShell({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      home: Scaffold(
        body: Center(
          child: Text('Panel-Section bootstrap shell.'),
        ),
      ),
    );
  }
}
"""

WXT_UI_ENTRY_CHOICES = ("popup", "sidepanel", "options", "newtab")

FLUTTER_WIDGET_TEST_DART = """import 'package:flutter_test/flutter_test.dart';

import 'package:APP_PACKAGE_NAME/app/shell/app_shell.dart';

void main() {
  testWidgets('AppShell smoke test', (WidgetTester tester) async {
    await tester.pumpWidget(const AppShell());

    expect(find.text('Panel-Section bootstrap shell.'), findsOneWidget);
  });
}
"""


def configure_stdio() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")


class BootstrapLogger:
    def __init__(self) -> None:
        self.lines: list[str] = []

    def log(self, message: str) -> None:
        line = f"[bootstrap] {message}"
        self.lines.append(line)
        print(line)

    def write_to_file(self, project_root: Path) -> None:
        log_path = project_root / "log" / "bootstrap.log"
        content = "\n".join(self.lines).rstrip() + "\n"
        log_path.write_text(content, encoding="utf-8")


def load_config(package_root: Path) -> dict[str, Any]:
    config_path = package_root / "config" / "bootstrap_config.json"
    with config_path.open("r", encoding="utf-8") as fp:
        return json.load(fp)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Bootstrap a project root with AgentWorks documentation folders."
    )
    parser.add_argument(
        "project_type",
        help="Supported: nodejs-front, wxt-browser-extension, electron-desktop, flutter-desktop, flutter-mobile",
    )
    parser.add_argument("project_name", help="Project folder name and framework project name")
    parser.add_argument("target_path", help="Parent path where the project root will be created")
    parser.add_argument(
        "--use-existing-root",
        action="store_true",
        help="Use an existing <target_path>/<project_name> folder instead of requiring a new root",
    )
    parser.add_argument(
        "--init-framework",
        action="store_true",
        help="Run the framework initialization command for the selected project type",
    )
    parser.add_argument(
        "--git",
        action="store_true",
        help="Initialize a local git repository and create the first commit",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Print the planned actions without changing the filesystem",
    )
    parser.add_argument(
        "--wxt-ui-entry",
        choices=WXT_UI_ENTRY_CHOICES,
        default="popup",
        help="Choose the default WXT UI entrypoint to bootstrap: popup, sidepanel, options, or newtab",
    )
    parser.add_argument(
        "--addon",
        action="append",
        default=[],
        help="Install a compatible optional add-on. Repeat this option to select multiple add-ons.",
    )
    return parser.parse_args()


def project_root_from_args(args: argparse.Namespace) -> Path:
    return Path(args.target_path).expanduser().resolve() / args.project_name


def validate_project_name(project_type: str, project_name: str) -> None:
    if project_type not in {"nodejs-front", "wxt-browser-extension"}:
        return

    if project_name.lower() != project_name:
        raise ValueError(
            f"{project_type} 프로젝트 이름은 npm 패키지 규칙상 대문자를 사용할 수 없습니다. "
            f"현재 입력값: '{project_name}'. "
            "소문자, 숫자, 하이픈(-) 위주 이름으로 바꿔서 다시 실행하세요. "
            "예: reverse-workbench"
        )

    if re.fullmatch(r"[a-z0-9._-]+", project_name) is None:
        raise ValueError(
            f"{project_type} 프로젝트 이름은 소문자, 숫자, 점(.), 밑줄(_), 하이픈(-)만 사용하는 것이 안전합니다. "
            f"현재 입력값: '{project_name}'. "
            "예: reverse-workbench"
        )


def validate_platform_specific_options(args: argparse.Namespace) -> None:
    if args.project_type != "wxt-browser-extension" and args.wxt_ui_entry != "popup":
        raise ValueError(
            "--wxt-ui-entry 옵션은 wxt-browser-extension 타입에서만 사용할 수 있습니다. "
            f"현재 타입: '{args.project_type}'."
        )


def normalize_addons(addons: list[str]) -> list[str]:
    return list(dict.fromkeys(addon.strip() for addon in addons if addon.strip()))


def validate_addons(
    config: dict[str, Any],
    project_type: str,
    addons: list[str],
) -> None:
    addon_config = config.get("addons", {})

    for addon in addons:
        if addon not in addon_config:
            supported = ", ".join(sorted(addon_config)) or "없음"
            raise ValueError(
                f"지원하지 않는 add-on 입니다: '{addon}'. 지원 목록: {supported}"
            )

        profiles = addon_config[addon].get("profiles", {})
        if project_type not in profiles:
            compatible_types = ", ".join(sorted(profiles)) or "없음"
            raise ValueError(
                f"add-on '{addon}'은(는) '{project_type}' 타입과 호환되지 않습니다. "
                f"호환 타입: {compatible_types}"
            )


def ensure_project_root(
    project_root: Path,
    use_existing_root: bool,
    init_framework: bool,
    dry_run: bool,
) -> None:
    if project_root.exists():
        if use_existing_root is False:
            raise FileExistsError(
                f"Project root already exists: {project_root}. Use --use-existing-root to reuse it."
            )
        if project_root.is_dir() is False:
            raise NotADirectoryError(f"Existing path is not a directory: {project_root}")
        return

    if dry_run:
        return

    if init_framework:
        project_root.parent.mkdir(parents=True, exist_ok=True)
        return

    project_root.mkdir(parents=True, exist_ok=True)


def create_standard_dirs(project_root: Path, dry_run: bool) -> list[Path]:
    agentworks_dir = project_root / "AgentWorks"
    docs_dir = agentworks_dir / "docs"
    created = [
        agentworks_dir,
        docs_dir,
        docs_dir / "project-rules",
        docs_dir / "project-rules" / "architecture",
        docs_dir / "project-rules" / "review",
        docs_dir / "reports",
        docs_dir / "architecture",
        agentworks_dir / "WorkDocs",
        agentworks_dir / "planning",
        project_root / "log",
    ]
    if dry_run is False:
        for path in created:
            path.mkdir(parents=True, exist_ok=True)
    return created


def create_type_scaffold(
    config: dict[str, Any],
    project_type: str,
    project_root: Path,
    dry_run: bool,
) -> list[Path]:
    type_config = config["project_types"][project_type]
    scaffold_dirs = [
        project_root / relative_path for relative_path in type_config.get("scaffold_dirs", [])
    ]
    scaffold_files = type_config.get("scaffold_files", [])

    if dry_run is False:
        for path in scaffold_dirs:
            path.mkdir(parents=True, exist_ok=True)

        for file_spec in scaffold_files:
            file_path = project_root / file_spec["path"]
            if file_path.exists():
                continue
            file_path.parent.mkdir(parents=True, exist_ok=True)
            file_path.write_text(file_spec.get("content", ""), encoding="utf-8")

    return scaffold_dirs


def create_addon_scaffolds(
    package_root: Path,
    config: dict[str, Any],
    project_type: str,
    addons: list[str],
    project_root: Path,
    dry_run: bool,
) -> list[Path]:
    created_roots: list[Path] = []

    for addon in addons:
        profile = config["addons"][addon]["profiles"][project_type]
        template_dir = package_root / profile["template_path"]
        copy_tree_contents(template_dir, project_root, dry_run)
        created_roots.append(project_root / profile["output_path"])

    return created_roots


def install_addon_dependencies(
    config: dict[str, Any],
    project_type: str,
    addons: list[str],
    project_root: Path,
    dry_run: bool,
    logger: BootstrapLogger,
) -> None:
    packages: list[str] = []

    for addon in addons:
        profile = config["addons"][addon]["profiles"][project_type]
        packages.extend(profile.get("package_dependencies", []))

    unique_packages = list(dict.fromkeys(packages))
    install_npm_packages(
        project_root=project_root,
        packages=unique_packages,
        dev=False,
        dry_run=dry_run,
        logger=logger,
    )


def write_file(path: Path, content: str, dry_run: bool) -> None:
    if dry_run:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")


def delete_file_if_exists(path: Path, dry_run: bool) -> None:
    if dry_run:
        return
    if path.exists():
        path.unlink()


def replace_text_in_file(path: Path, old_text: str, new_text: str, dry_run: bool) -> None:
    if dry_run and path.exists() is False:
        return

    if path.exists() is False:
        raise FileNotFoundError(f"Missing file to update: {path}")

    content = path.read_text(encoding="utf-8")
    if old_text not in content:
        raise ValueError(f"Expected text was not found in {path}")

    if dry_run:
        return

    path.write_text(content.replace(old_text, new_text), encoding="utf-8")


def update_json_file(
    path: Path,
    update_fn: Callable[[dict[str, Any]], dict[str, Any]],
    dry_run: bool,
) -> None:
    if dry_run and path.exists() is False:
        return

    if path.exists() is False:
        raise FileNotFoundError(f"Missing JSON file to update: {path}")

    with path.open("r", encoding="utf-8") as fp:
        data = json.load(fp)

    updated = update_fn(data)

    if dry_run:
        return

    path.write_text(json.dumps(updated, indent=2) + "\n", encoding="utf-8")


def move_path_if_exists(src: Path, dst: Path, dry_run: bool) -> None:
    if src.exists() is False:
        return

    if dry_run:
        return

    if dst.exists():
        raise FileExistsError(f"Target path already exists while moving scaffold: {dst}")

    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.move(str(src), str(dst))


def install_npm_packages(
    project_root: Path,
    packages: list[str],
    dev: bool,
    dry_run: bool,
    logger: BootstrapLogger,
) -> None:
    if not packages:
        return

    command = ["npm", "install"]
    if dev:
        command.append("-D")
    command.extend(packages)
    logger.log(f"의존성 설치: {' '.join(command)}")
    run_command(command, cwd=project_root, dry_run=dry_run)


def post_process_electron_framework_project(
    project_root: Path,
    dry_run: bool,
    logger: BootstrapLogger,
) -> None:
    logger.log("Electron starter 후처리: Forge 기본 starter 교체")

    delete_file_if_exists(project_root / "src" / "index.ts", dry_run=dry_run)
    delete_file_if_exists(project_root / "src" / "renderer.ts", dry_run=dry_run)
    delete_file_if_exists(project_root / "src" / "index.css", dry_run=dry_run)

    write_file(project_root / "src" / "main.ts", ELECTRON_MAIN_TS, dry_run=dry_run)
    write_file(project_root / "src" / "preload.ts", ELECTRON_PRELOAD_TS, dry_run=dry_run)
    write_file(
        project_root / "src" / "app" / "desktop" / "createMainWindow.ts",
        ELECTRON_CREATE_MAIN_WINDOW_TS,
        dry_run=dry_run,
    )
    write_file(
        project_root / "src" / "app" / "frontend" / "main.tsx",
        ELECTRON_FRONTEND_MAIN_TSX,
        dry_run=dry_run,
    )
    write_file(
        project_root / "src" / "app" / "frontend" / "App.tsx",
        ELECTRON_FRONTEND_APP_TSX,
        dry_run=dry_run,
    )
    write_file(
        project_root / "src" / "app" / "frontend" / "navigation" / "AppNavigator.ts",
        ELECTRON_APP_NAVIGATOR_TS,
        dry_run=dry_run,
    )
    write_file(
        project_root / "src" / "app" / "frontend" / "panel_layer" / "PanelLayerHost.tsx",
        ELECTRON_PANEL_LAYER_HOST_TSX,
        dry_run=dry_run,
    )
    write_file(
        project_root / "src" / "app" / "frontend" / "shell" / "AppShell.tsx",
        ELECTRON_APP_SHELL_TSX,
        dry_run=dry_run,
    )
    write_file(project_root / "src" / "index.html", ELECTRON_INDEX_HTML, dry_run=dry_run)
    write_file(
        project_root / "src" / "design" / "GlobalDesign.global.tsx",
        ELECTRON_GLOBAL_DESIGN_TSX,
        dry_run=dry_run,
    )

    replace_text_in_file(
        project_root / "forge.config.ts",
        "js: './src/renderer.ts',",
        "js: './src/app/frontend/main.tsx',",
        dry_run=dry_run,
    )
    replace_text_in_file(
        project_root / "webpack.main.config.ts",
        "  entry: './src/index.ts',",
        "  entry: './src/main.ts',",
        dry_run=dry_run,
    )

    def update_tsconfig(data: dict[str, Any]) -> dict[str, Any]:
        compiler_options = data.setdefault("compilerOptions", {})
        compiler_options["jsx"] = "react-jsx"
        paths = compiler_options.setdefault("paths", {})
        paths["@/*"] = ["src/*"]
        if "*" not in paths:
            paths["*"] = ["node_modules/*"]
        return data

    update_json_file(project_root / "tsconfig.json", update_tsconfig, dry_run=dry_run)

    install_npm_packages(
        project_root=project_root,
        packages=["react@18", "react-dom@18"],
        dev=False,
        dry_run=dry_run,
        logger=logger,
    )
    install_npm_packages(
        project_root=project_root,
        packages=[
            "typescript@5.8.2",
            "@types/react@18",
            "@types/react-dom@18",
            "@types/node@18.17.19",
        ],
        dev=True,
        dry_run=dry_run,
        logger=logger,
    )


def ensure_wxt_src_dir(path: Path, dry_run: bool) -> None:
    if dry_run and path.exists() is False:
        return

    if path.exists() is False:
        raise FileNotFoundError(f"Missing WXT config file: {path}")

    content = path.read_text(encoding="utf-8")
    if "srcDir:" in content:
        return

    anchor = "export default defineConfig({"
    if anchor not in content:
        raise ValueError(f"Expected WXT config anchor was not found in {path}")

    updated = content.replace(anchor, anchor + "\n  srcDir: 'src',", 1)

    if dry_run:
        return

    path.write_text(updated, encoding="utf-8")


def post_process_wxt_framework_project(
    project_root: Path,
    project_name: str,
    ui_entry: str,
    dry_run: bool,
    logger: BootstrapLogger,
) -> None:
    logger.log("WXT starter 후처리: srcDir 기반 구조와 package 설정 정리")

    move_path_if_exists(
        project_root / "entrypoints",
        project_root / "src" / "entrypoints",
        dry_run=dry_run,
    )
    move_path_if_exists(
        project_root / "assets",
        project_root / "src" / "assets",
        dry_run=dry_run,
    )

    ensure_wxt_src_dir(project_root / "wxt.config.ts", dry_run=dry_run)

    if ui_entry != "popup":
        logger.log(f"WXT 기본 UI 엔트리 전환: popup -> {ui_entry}")
        move_path_if_exists(
            project_root / "src" / "entrypoints" / "popup",
            project_root / "src" / "entrypoints" / ui_entry,
            dry_run=dry_run,
        )

    def update_package_json(data: dict[str, Any]) -> dict[str, Any]:
        data["name"] = project_name
        return data

    update_json_file(project_root / "package.json", update_package_json, dry_run=dry_run)

    logger.log("WXT 의존성 설치: npm install")
    run_command(["npm", "install"], cwd=project_root, dry_run=dry_run)


def post_process_nodejs_framework_project(
    project_root: Path,
    dry_run: bool,
    logger: BootstrapLogger,
) -> None:
    logger.log("Next.js starter 후처리: App Router 기본 page를 AppShell 기준으로 교체")

    write_file(
        project_root / "src" / "app" / "page.tsx",
        NODEJS_APP_PAGE_TSX,
        dry_run=dry_run,
    )
    write_file(
        project_root / "src" / "app" / "shell" / "AppShell.tsx",
        NODEJS_APP_SHELL_TSX,
        dry_run=dry_run,
    )


def post_process_flutter_framework_project(
    project_root: Path,
    project_name: str,
    dry_run: bool,
    logger: BootstrapLogger,
) -> None:
    logger.log("Flutter starter 후처리: 기본 main과 widget_test를 AppShell 기준으로 교체")

    write_file(
        project_root / "lib" / "main.dart",
        FLUTTER_MAIN_DART,
        dry_run=dry_run,
    )
    write_file(
        project_root / "lib" / "app" / "shell" / "app_shell.dart",
        FLUTTER_APP_SHELL_DART,
        dry_run=dry_run,
    )
    write_file(
        project_root / "test" / "widget_test.dart",
        FLUTTER_WIDGET_TEST_DART.replace("APP_PACKAGE_NAME", project_name),
        dry_run=dry_run,
    )


def copy_file(src: Path, dst: Path, dry_run: bool) -> None:
    if src.exists() is False:
        raise FileNotFoundError(f"Missing source document: {src}")
    if dry_run:
        return
    shutil.copy2(src, dst)


def copy_tree_contents(src_dir: Path, dst_dir: Path, dry_run: bool) -> None:
    if src_dir.exists() is False:
        raise FileNotFoundError(f"Missing template directory: {src_dir}")

    if dry_run:
        return

    dst_dir.mkdir(parents=True, exist_ok=True)

    for item in src_dir.iterdir():
        target = dst_dir / item.name
        if item.is_dir():
            shutil.copytree(item, target, dirs_exist_ok=True)
        else:
            shutil.copy2(item, target)


def copy_tree_files_only(src_dir: Path, dst_dir: Path, dry_run: bool) -> None:
    if src_dir.exists() is False:
        raise FileNotFoundError(f"Missing template directory: {src_dir}")

    if dry_run:
        return

    dst_dir.mkdir(parents=True, exist_ok=True)

    for item in src_dir.iterdir():
        if item.is_file():
            shutil.copy2(item, dst_dir / item.name)


def copy_document_specs(
    package_root: Path,
    docs_dir: Path,
    docs_specs: list[dict[str, Any]],
    dry_run: bool,
) -> None:
    for docs_copy in docs_specs:
        docs_template_path = package_root / docs_copy["path"]
        destination_dir = docs_dir / docs_copy.get("destination", "")

        if docs_copy["mode"] == "file":
            if dry_run is False:
                destination_dir.mkdir(parents=True, exist_ok=True)
            copy_file(docs_template_path, destination_dir / docs_template_path.name, dry_run)
        elif docs_copy["mode"] == "files":
            copy_tree_files_only(docs_template_path, destination_dir, dry_run)
        else:
            copy_tree_contents(docs_template_path, destination_dir, dry_run)


def copy_documents(
    package_root: Path,
    config: dict[str, Any],
    project_type: str,
    project_root: Path,
    dry_run: bool,
) -> None:
    type_config = config["project_types"][project_type]

    agentworks_dir = project_root / "AgentWorks"
    docs_dir = agentworks_dir / "docs"
    workdocs_dir = agentworks_dir / "WorkDocs"
    planning_dir = agentworks_dir / "planning"

    agentworks_template_dir = package_root / "AgentWorks"
    agent_template = package_root / config["agent_template"]

    copy_file(agentworks_template_dir / "INDEX.md", agentworks_dir / "INDEX.md", dry_run)
    copy_file(agentworks_template_dir / "docs" / "INDEX.md", docs_dir / "INDEX.md", dry_run)
    copy_tree_contents(agentworks_template_dir / "WorkDocs", workdocs_dir, dry_run)
    copy_tree_contents(agentworks_template_dir / "planning", planning_dir, dry_run)

    copy_document_specs(package_root, docs_dir, type_config["docs_copy"], dry_run)

    copy_file(agent_template, project_root / "AGENTS.md", dry_run)


def copy_addon_documents(
    package_root: Path,
    config: dict[str, Any],
    project_type: str,
    addons: list[str],
    project_root: Path,
    dry_run: bool,
) -> None:
    docs_dir = project_root / "AgentWorks" / "docs"

    for addon in addons:
        profile = config["addons"][addon]["profiles"][project_type]
        copy_document_specs(package_root, docs_dir, profile.get("docs_copy", []), dry_run)

    write_addon_document_index(
        config=config,
        project_type=project_type,
        addons=addons,
        docs_dir=docs_dir,
        dry_run=dry_run,
    )


def refresh_docs_index_structure(docs_dir: Path, dry_run: bool) -> None:
    if dry_run:
        return

    docs_index_path = docs_dir / "INDEX.md"
    if docs_index_path.exists() is False:
        raise FileNotFoundError(f"Missing docs index: {docs_index_path}")

    has_addons = (docs_dir / "addons" / "ADDON_INDEX.md").exists()
    platform_dir = docs_dir / "project-rules" / "platform"
    has_platform_rules = platform_dir.exists() and any(platform_dir.glob("*.md"))

    project_rule_lines = [
        "├─ project-rules/",
        "│  ├─ architecture/",
    ]
    if has_platform_rules:
        project_rule_lines.extend(
            [
                "│  ├─ review/",
                "│  └─ platform/",
            ]
        )
    else:
        project_rule_lines.append("│  └─ review/")

    structure_lines = [
        "docs/",
        "├─ INDEX.md",
    ]
    if has_addons:
        structure_lines.append("├─ addons/")
    structure_lines.extend(
        [
            *project_rule_lines,
            "├─ reports/",
            "└─ architecture/",
        ]
    )

    index_content = docs_index_path.read_text(encoding="utf-8")
    structure_start_marker = "## 2) 기본 구조\n\n```text\n"
    structure_end_marker = "\n```\n\n## 3) 폴더 역할"
    structure_start = index_content.find(structure_start_marker)
    if structure_start < 0:
        raise ValueError(f"Missing docs structure start marker: {docs_index_path}")

    content_start = structure_start + len(structure_start_marker)
    structure_end = index_content.find(structure_end_marker, content_start)
    if structure_end < 0:
        raise ValueError(f"Missing docs structure end marker: {docs_index_path}")

    rendered_structure = "\n".join(structure_lines)
    docs_index_path.write_text(
        index_content[:content_start] + rendered_structure + index_content[structure_end:],
        encoding="utf-8",
    )


def write_addon_document_index(
    config: dict[str, Any],
    project_type: str,
    addons: list[str],
    docs_dir: Path,
    dry_run: bool,
) -> None:
    if not addons or dry_run:
        return

    addons_dir = docs_dir / "addons"
    addon_index_path = addons_dir / "ADDON_INDEX.md"
    index_lines = [
        "# Add-on Index",
        "",
        "이 파일은 프로젝트 생성 시 선택된 애드온을 기준으로 동적으로 생성된다.",
        "각 항목의 문서 링크를 따라가 애드온별 준비 상태와 후속 작업을 확인한다.",
        "",
        "## 공통 구현 경계",
        "",
        "- 외부 API·DB·인증 애드온은 단일 Panel에서만 사용해도 도메인 Manager 경계를 둔다.",
        "- Section과 Controller는 애드온 Client를 직접 호출하지 않고, Action에서 도메인 Manager를 호출한다.",
        "- 실제 공급자 호출은 Manager가 소유한 Repository adapter에 격리하고, `core/addons`에는 공통 기반만 둔다.",
        "",
        "## 등록된 애드온",
    ]

    for addon in addons:
        addon_config = config["addons"][addon]
        profile = addon_config["profiles"][project_type]
        display_name = profile.get("display_name", addon_config.get("label", addon))
        summary = addon_config.get("summary", "설명이 등록되지 않았다.")
        index_lines.extend(
            [
                "",
                f"### {display_name}",
                f"- ID: `{addon}`",
                f"- 개요: {summary}",
                "- 문서:",
            ]
        )

        docs_specs = profile.get("docs_copy", [])
        if not docs_specs:
            index_lines.append("  - 등록된 문서 없음")
            continue

        for docs_spec in docs_specs:
            destination = Path(docs_spec.get("destination", ""))
            source_path = Path(docs_spec["path"])
            if docs_spec["mode"] == "file":
                generated_path = destination / source_path.name
            else:
                generated_path = destination

            relative_path = generated_path.relative_to("addons").as_posix()
            index_lines.append(f"  - [{source_path.name}](./{relative_path})")

    write_file(addon_index_path, "\n".join(index_lines).rstrip() + "\n", dry_run=False)

    docs_index_path = docs_dir / "INDEX.md"
    if docs_index_path.exists() is False:
        raise FileNotFoundError(f"Missing docs index: {docs_index_path}")

    docs_index_content = docs_index_path.read_text(encoding="utf-8").rstrip()
    addon_navigation = (
        "\n\n## 설치된 애드온\n\n"
        "- [ADDON_INDEX.md](addons/ADDON_INDEX.md)\n"
        "  - 현재 프로젝트에 추가된 애드온 목록과 실제 매뉴얼 경로를 확인한다.\n"
    )
    docs_index_path.write_text(
        docs_index_content + addon_navigation,
        encoding="utf-8",
    )


def ensure_gitignore_entries(project_root: Path, project_type: str, dry_run: bool) -> None:
    gitignore_path = project_root / ".gitignore"
    managed_entries = [
        "CLAUDE.md",
        "log/",
    ]
    if project_type == "wxt-browser-extension":
        managed_entries.append("web-ext.config.ts")

    if dry_run:
        return

    existing = ""
    if gitignore_path.exists():
        existing = gitignore_path.read_text(encoding="utf-8")

    missing_entries = [entry for entry in managed_entries if entry not in existing]
    if not missing_entries:
        return

    managed_block = ["# project_bootstrap managed", *missing_entries]
    prefix = "\n" if existing and not existing.endswith("\n") else ""
    gitignore_path.write_text(existing + prefix + "\n".join(managed_block) + "\n", encoding="utf-8")


def render_init_command(command_template: list[str], project_root: Path, project_name: str) -> list[str]:
    return [
        part.format(project_root=str(project_root), project_name=project_name)
        for part in command_template
    ]


def resolve_command_for_platform(command: list[str]) -> list[str]:
    if not command:
        return command

    executable = command[0]

    if os.name == "nt":
        windows_aliases = {
            "npx": "npx.cmd",
            "npm": "npm.cmd",
            "flutter": "flutter.bat",
        }
        executable = windows_aliases.get(executable, executable)

    resolved = shutil.which(executable)
    if resolved is None:
        raise FileNotFoundError(
            f"Could not find executable '{executable}' in PATH. "
            "Check that the required tool is installed and available in your terminal PATH."
        )

    return [resolved, *command[1:]]


def run_command(command: list[str], cwd: Path, dry_run: bool) -> None:
    if dry_run:
        return
    resolved_command = resolve_command_for_platform(command)
    env = os.environ.copy()
    env.setdefault("CI", "1")
    env.setdefault("NO_COLOR", "1")
    env.setdefault("FORCE_COLOR", "0")
    env.setdefault("npm_config_audit", "false")
    env.setdefault("npm_config_fund", "false")
    env.setdefault("npm_config_progress", "false")
    subprocess.run(resolved_command, cwd=str(cwd), check=True, env=env)


def maybe_init_framework(
    config: dict[str, Any],
    project_type: str,
    project_root: Path,
    project_name: str,
    dry_run: bool,
    logger: BootstrapLogger,
) -> list[str] | None:
    type_config = config["project_types"][project_type]
    command_template = type_config.get("framework_init")
    if command_template is None:
        return None

    command = render_init_command(command_template, project_root, project_name)
    logger.log(f"프레임워크 초기화 실행: {' '.join(command)}")
    run_command(command, cwd=project_root.parent, dry_run=dry_run)
    return command


def print_user_guidance_for_exception(exc: Exception) -> None:
    print("\n[bootstrap] 한국어 안내", file=sys.stderr)

    if isinstance(exc, FileExistsError):
        print(
            "- 같은 이름의 프로젝트 폴더가 이미 있습니다.",
            file=sys.stderr,
        )
        print(
            "- 새로 만들려면 기존 폴더를 삭제하세요.",
            file=sys.stderr,
        )
        print(
            "- 기존 폴더를 이어서 쓰려면 `--use-existing-root` 옵션을 사용하세요.",
            file=sys.stderr,
        )
        return

    if isinstance(exc, ValueError):
        print(f"- {exc}", file=sys.stderr)
        return

    if isinstance(exc, FileNotFoundError):
        print(
            "- 필요한 실행 파일을 찾지 못했습니다.",
            file=sys.stderr,
        )
        print(
            "- Node.js, npm/npx, Flutter, Git 중 현재 타입에 필요한 도구가 PATH에 잡혀 있는지 확인하세요.",
            file=sys.stderr,
        )
        print(f"- 상세 원인: {exc}", file=sys.stderr)
        return

    if isinstance(exc, subprocess.CalledProcessError):
        print(
            "- 프레임워크 초기화 또는 Git 명령 실행 중 오류가 발생했습니다.",
            file=sys.stderr,
        )
        print(
            "- 위에 나온 영문 오류 메시지에서 첫 번째 원인 줄을 확인하세요.",
            file=sys.stderr,
        )
        print(
            "- 자주 있는 원인: 프로젝트 이름 규칙 위반, 이미 존재하는 폴더, 누락된 실행 도구, 잠긴 파일.",
            file=sys.stderr,
        )
        print(
            "- nodejs-front, wxt-browser-extension 프로젝트는 npm 규칙상 대문자 프로젝트 이름을 사용할 수 없습니다.",
            file=sys.stderr,
        )
        print(
            f"- 실패 명령 종료 코드: {exc.returncode}",
            file=sys.stderr,
        )
        return

    print(
        f"- 예기치 않은 오류가 발생했습니다: {exc}",
        file=sys.stderr,
    )


def maybe_init_git(
    project_root: Path,
    config: dict[str, Any],
    dry_run: bool,
    logger: BootstrapLogger,
) -> None:
    git_dir = project_root / ".git"
    if git_dir.exists():
        return

    git_defaults = config.get("git_defaults", {})
    user_name = git_defaults.get("user_name")
    user_email = git_defaults.get("user_email")

    logger.log("Git 저장소 초기화")
    run_command(["git", "init"], cwd=project_root, dry_run=dry_run)
    if user_name:
        logger.log(f'Git 사용자 이름 설정: "{user_name}"')
        run_command(["git", "config", "user.name", user_name], cwd=project_root, dry_run=dry_run)
    if user_email:
        logger.log(f'Git 사용자 이메일 설정: "{user_email}"')
        run_command(["git", "config", "user.email", user_email], cwd=project_root, dry_run=dry_run)
    logger.log("Git 추적 파일 추가")
    run_command(["git", "add", "."], cwd=project_root, dry_run=dry_run)
    logger.log('Git 첫 커밋 생성: "Initialize project scaffold"')
    run_command(
        ["git", "commit", "-m", "Initialize project scaffold"],
        cwd=project_root,
        dry_run=dry_run,
    )


def print_summary(
    args: argparse.Namespace,
    project_root: Path,
    created_dirs: list[Path],
    scaffold_dirs: list[Path],
    addon_roots: list[Path],
    init_command: list[str] | None,
    logger: BootstrapLogger,
) -> None:
    summary_lines = [
        "부트스트랩 요약",
        f"- 프로젝트 타입: {args.project_type}",
        f"- 프로젝트 루트: {project_root}",
        f"- 기존 루트 재사용: {args.use_existing_root}",
        f"- 프레임워크 초기화: {args.init_framework}",
        f"- Git 초기화: {args.git}",
        f"- 드라이런: {args.dry_run}",
        f"- 선택한 add-on: {', '.join(args.addon) if args.addon else '없음'}",
        "- 생성한 표준 폴더:",
    ]
    if args.project_type == "wxt-browser-extension":
        summary_lines.insert(4, f"- WXT 기본 UI 엔트리: {args.wxt_ui_entry}")
    for path in created_dirs:
        summary_lines.append(f"  - {path}")
    if scaffold_dirs:
        summary_lines.append("- 생성한 타입별 스캐폴드 폴더:")
        for path in scaffold_dirs:
            summary_lines.append(f"  - {path}")
    if addon_roots:
        summary_lines.append("- 생성한 add-on 폴더:")
        for path in addon_roots:
            summary_lines.append(f"  - {path}")
    if init_command is not None:
        summary_lines.append("- 실행한 프레임워크 초기화 명령:")
        summary_lines.append(f"  - {' '.join(init_command)}")
    for line in summary_lines:
        logger.lines.append(line)
        print(line)


def main() -> int:
    configure_stdio()
    args = parse_args()
    package_root = Path(__file__).resolve().parents[1]
    config = load_config(package_root)
    logger = BootstrapLogger()

    try:
        if args.project_type not in config["project_types"]:
            print(f"지원하지 않는 project_type 입니다: {args.project_type}", file=sys.stderr)
            return 2

        validate_project_name(args.project_type, args.project_name)
        validate_platform_specific_options(args)
        args.addon = normalize_addons(args.addon)
        validate_addons(config, args.project_type, args.addon)

        project_root = project_root_from_args(args)

        logger.log(f"프로젝트 타입: {args.project_type}")
        logger.log(f"프로젝트 루트: {project_root}")
        ensure_project_root(
            project_root=project_root,
            use_existing_root=args.use_existing_root,
            init_framework=args.init_framework,
            dry_run=args.dry_run,
        )

        init_command: list[str] | None = None
        if args.init_framework:
            init_command = maybe_init_framework(
                config=config,
                project_type=args.project_type,
                project_root=project_root,
                project_name=args.project_name,
                dry_run=args.dry_run,
                logger=logger,
            )

        logger.log("표준 폴더 생성")
        created_dirs = create_standard_dirs(project_root=project_root, dry_run=args.dry_run)

        logger.log("타입별 스캐폴드 생성")
        scaffold_dirs = create_type_scaffold(
            config=config,
            project_type=args.project_type,
            project_root=project_root,
            dry_run=args.dry_run,
        )

        if (
            args.project_type == "nodejs-front"
            and args.init_framework
            and args.use_existing_root is False
        ):
            post_process_nodejs_framework_project(
                project_root=project_root,
                dry_run=args.dry_run,
                logger=logger,
            )
        if (
            args.project_type == "electron-desktop"
            and args.init_framework
            and args.use_existing_root is False
        ):
            post_process_electron_framework_project(
                project_root=project_root,
                dry_run=args.dry_run,
                logger=logger,
            )
        if (
            args.project_type in {"flutter-desktop", "flutter-mobile"}
            and args.init_framework
            and args.use_existing_root is False
        ):
            post_process_flutter_framework_project(
                project_root=project_root,
                project_name=args.project_name,
                dry_run=args.dry_run,
                logger=logger,
            )
        if (
            args.project_type == "wxt-browser-extension"
            and args.init_framework
            and args.use_existing_root is False
        ):
            post_process_wxt_framework_project(
                project_root=project_root,
                project_name=args.project_name,
                ui_entry=args.wxt_ui_entry,
                dry_run=args.dry_run,
                logger=logger,
            )

        addon_roots: list[Path] = []
        if args.addon:
            logger.log(f"선택한 add-on 스캐폴드 생성: {', '.join(args.addon)}")
            addon_roots = create_addon_scaffolds(
                package_root=package_root,
                config=config,
                project_type=args.project_type,
                addons=args.addon,
                project_root=project_root,
                dry_run=args.dry_run,
            )
            if args.init_framework:
                install_addon_dependencies(
                    config=config,
                    project_type=args.project_type,
                    addons=args.addon,
                    project_root=project_root,
                    dry_run=args.dry_run,
                    logger=logger,
                )

        logger.log("AgentWorks/에이전트 템플릿 복사")
        copy_documents(
            package_root=package_root,
            config=config,
            project_type=args.project_type,
            project_root=project_root,
            dry_run=args.dry_run,
        )
        if args.addon:
            logger.log(f"선택한 add-on 매뉴얼 복사: {', '.join(args.addon)}")
            copy_addon_documents(
                package_root=package_root,
                config=config,
                project_type=args.project_type,
                addons=args.addon,
                project_root=project_root,
                dry_run=args.dry_run,
            )
        refresh_docs_index_structure(
            docs_dir=project_root / "AgentWorks" / "docs",
            dry_run=args.dry_run,
        )

        logger.log(".gitignore 갱신")
        ensure_gitignore_entries(
            project_root=project_root,
            project_type=args.project_type,
            dry_run=args.dry_run,
        )

        if args.git:
            maybe_init_git(
                project_root=project_root,
                config=config,
                dry_run=args.dry_run,
                logger=logger,
            )

        print_summary(
            args=args,
            project_root=project_root,
            created_dirs=created_dirs,
            scaffold_dirs=scaffold_dirs,
            addon_roots=addon_roots,
            init_command=init_command,
            logger=logger,
        )
        logger.log("프로젝트 부트스트랩 완료")
        if args.dry_run is False:
            logger.write_to_file(project_root=project_root)
        return 0
    except Exception as exc:
        print_user_guidance_for_exception(exc)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
