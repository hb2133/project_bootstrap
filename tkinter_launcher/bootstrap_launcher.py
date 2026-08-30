#!/usr/bin/env python3

from __future__ import annotations

import json
import re
import subprocess
import sys
import threading
import tkinter as tk
from pathlib import Path
from tkinter import filedialog, messagebox, ttk


PACKAGE_ROOT = Path(__file__).resolve().parents[1]
BOOTSTRAP_SCRIPT = PACKAGE_ROOT / "scripts" / "bootstrap.py"
BOOTSTRAP_CONFIG_PATH = PACKAGE_ROOT / "config" / "bootstrap_config.json"
PROCESS_TEXT_ENCODING = "utf-8"
PROJECT_TYPES = [
    "nodejs-front",
    "wxt-browser-extension",
    "electron-desktop",
    "flutter-desktop",
    "flutter-mobile",
]
WXT_UI_ENTRY_OPTIONS = [
    "popup",
    "sidepanel",
    "options",
    "newtab",
]
PROJECT_TYPE_DESCRIPTIONS = {
    "nodejs-front": (
        "Next.js App Router 웹 프로젝트.\n"
        "초기화: npx --yes create-next-app@latest <name> --ts --app --src-dir --eslint --use-npm --yes --disable-git\n"
        "후처리: AgentWorks 문서 세트와 src/app, src/core, src/design, src/managers, src/panels scaffold 추가."
    ),
    "wxt-browser-extension": (
        "WXT + React 브라우저 확장 프로젝트.\n"
        "초기화: npx --yes wxt@latest init <name> --template react --pm npm\n"
        "후처리: entrypoints/assets를 src 아래로 이동, wxt.config.ts에 srcDir 추가, "
        "선택한 UI 엔트리(popup/sidepanel/options/newtab) 기준으로 엔트리 폴더를 정리하고, npm install을 실행한다."
    ),
    "electron-desktop": (
        "Electron Forge + webpack-typescript 데스크톱 프로젝트.\n"
        "초기화: npx --yes create-electron-app@latest <name> --template=webpack-typescript\n"
        "후처리: Forge 기본 starter를 app/desktop + app/frontend 구조와 panel-section shell 구조로 교체한다."
    ),
    "flutter-desktop": (
        "Flutter Windows/Linux 데스크톱 프로젝트.\n"
        "초기화: flutter create <name> --platforms=linux,windows\n"
        "후처리: lib/app, lib/core, lib/design, lib/managers, lib/panels scaffold와 AgentWorks 문서 세트 추가."
    ),
    "flutter-mobile": (
        "Flutter Android/iOS 모바일 프로젝트.\n"
        "초기화: flutter create <name> --platforms=android,ios\n"
        "후처리: lib/app, lib/core, lib/design, lib/managers, lib/panels scaffold와 AgentWorks 문서 세트 추가."
    ),
}
ANSI_ESCAPE_RE = re.compile(r"\x1B\[[0-?]*[ -/]*[@-~]")


def load_addon_catalog() -> dict[str, dict[str, object]]:
    with BOOTSTRAP_CONFIG_PATH.open("r", encoding="utf-8") as fp:
        config = json.load(fp)
    return config.get("addons", {})


ADDON_CATALOG = load_addon_catalog()


class BootstrapLauncher(tk.Tk):
    def __init__(self) -> None:
        super().__init__()
        self.title("프로젝트 부트스트랩 실행기")
        self.geometry("920x760")
        self.minsize(800, 640)

        self.project_type_var = tk.StringVar(value="")
        self.project_name_var = tk.StringVar(value="")
        self.target_path_var = tk.StringVar(value=str(PACKAGE_ROOT.parent))
        self.wxt_ui_entry_var = tk.StringVar(value=WXT_UI_ENTRY_OPTIONS[0])
        self.init_framework_var = tk.BooleanVar(value=True)
        self.git_var = tk.BooleanVar(value=True)
        self.use_existing_root_var = tk.BooleanVar(value=False)
        self.command_preview_var = tk.StringVar(value="")
        self.project_type_description_var = tk.StringVar(value="")
        self.addon_vars = {
            addon_id: tk.BooleanVar(value=False) for addon_id in ADDON_CATALOG
        }

        self.process: subprocess.Popen[str] | None = None

        self._build_ui()
        self._bind_updates()
        self._refresh_addon_options()
        self._update_command_preview()

    def _build_ui(self) -> None:
        root = ttk.Frame(self, padding=16)
        root.pack(fill="both", expand=True)

        form = ttk.Frame(root)
        form.pack(fill="x")

        ttk.Label(form, text="프로젝트 타입").grid(row=0, column=0, sticky="w", pady=(0, 8))
        project_type_combo = ttk.Combobox(
            form,
            textvariable=self.project_type_var,
            values=PROJECT_TYPES,
            state="readonly",
        )
        project_type_combo.grid(row=0, column=1, sticky="ew", pady=(0, 8))

        ttk.Label(form, text="프로젝트 이름").grid(row=1, column=0, sticky="w", pady=(0, 8))
        ttk.Entry(form, textvariable=self.project_name_var).grid(
            row=1, column=1, sticky="ew", pady=(0, 8)
        )

        ttk.Label(form, text="WXT 기본 UI 엔트리").grid(row=2, column=0, sticky="w", pady=(0, 8))
        self.wxt_ui_entry_combo = ttk.Combobox(
            form,
            textvariable=self.wxt_ui_entry_var,
            values=WXT_UI_ENTRY_OPTIONS,
            state="readonly",
        )
        self.wxt_ui_entry_combo.grid(row=2, column=1, sticky="ew", pady=(0, 8))

        ttk.Label(form, text="대상 경로").grid(row=3, column=0, sticky="w", pady=(0, 8))
        path_frame = ttk.Frame(form)
        path_frame.grid(row=3, column=1, sticky="ew", pady=(0, 8))
        path_frame.columnconfigure(0, weight=1)
        ttk.Entry(path_frame, textvariable=self.target_path_var).grid(row=0, column=0, sticky="ew")
        ttk.Button(path_frame, text="찾아보기", command=self._browse_target_path).grid(
            row=0, column=1, padx=(8, 0)
        )

        description = ttk.LabelFrame(root, text="프로젝트 타입 설명", padding=12)
        description.pack(fill="x", pady=(12, 12))
        ttk.Label(
            description,
            textvariable=self.project_type_description_var,
            wraplength=840,
            justify="left",
        ).pack(fill="x")

        addons = ttk.LabelFrame(root, text="추가 기능", padding=12)
        addons.pack(fill="x", pady=(0, 12))
        self.addon_options_frame = ttk.Frame(addons)
        self.addon_options_frame.pack(fill="x")

        options = ttk.LabelFrame(root, text="옵션", padding=12)
        options.pack(fill="x", pady=(0, 12))
        ttk.Checkbutton(
            options,
            text="프레임워크 초기화",
            variable=self.init_framework_var,
            command=self._update_command_preview,
        ).pack(anchor="w")
        ttk.Checkbutton(
            options,
            text="로컬 Git 초기화 및 첫 커밋",
            variable=self.git_var,
            command=self._update_command_preview,
        ).pack(anchor="w")
        ttk.Checkbutton(
            options,
            text="기존 프로젝트 루트 재사용",
            variable=self.use_existing_root_var,
            command=self._update_command_preview,
        ).pack(anchor="w")

        preview = ttk.LabelFrame(root, text="실행 명령 미리보기", padding=12)
        preview.pack(fill="x", pady=(0, 12))
        ttk.Label(preview, textvariable=self.command_preview_var, wraplength=840, justify="left").pack(
            fill="x"
        )

        actions = ttk.Frame(root)
        actions.pack(fill="x", pady=(0, 12))
        ttk.Button(actions, text="실행", command=self._run_bootstrap).pack(side="left")
        ttk.Button(actions, text="드라이런", command=lambda: self._run_bootstrap(dry_run=True)).pack(
            side="left", padx=(8, 0)
        )
        ttk.Button(actions, text="로그 지우기", command=self._clear_log).pack(side="right")

        log_frame = ttk.LabelFrame(root, text="실행 로그", padding=12)
        log_frame.pack(fill="both", expand=True)

        self.log_text = tk.Text(log_frame, wrap="word")
        self.log_text.pack(side="left", fill="both", expand=True)
        scrollbar = ttk.Scrollbar(log_frame, orient="vertical", command=self.log_text.yview)
        scrollbar.pack(side="right", fill="y")
        self.log_text.configure(yscrollcommand=scrollbar.set)

        form.columnconfigure(1, weight=1)

    def _bind_updates(self) -> None:
        self.project_type_var.trace_add("write", lambda *_: self._on_project_type_changed())
        self.project_name_var.trace_add("write", lambda *_: self._update_command_preview())
        self.target_path_var.trace_add("write", lambda *_: self._update_command_preview())
        self.wxt_ui_entry_var.trace_add("write", lambda *_: self._update_command_preview())

    def _on_project_type_changed(self) -> None:
        self._refresh_addon_options()
        self._update_command_preview()

    def _compatible_addon_ids(self, project_type: str) -> list[str]:
        compatible: list[str] = []
        for addon_id, addon_config in ADDON_CATALOG.items():
            profiles = addon_config.get("profiles", {})
            if isinstance(profiles, dict) and project_type in profiles:
                compatible.append(addon_id)
        return compatible

    def _refresh_addon_options(self) -> None:
        for child in self.addon_options_frame.winfo_children():
            child.destroy()

        project_type = self.project_type_var.get().strip()
        compatible_addons = self._compatible_addon_ids(project_type)

        for addon_id, variable in self.addon_vars.items():
            if addon_id not in compatible_addons:
                variable.set(False)

        if not project_type:
            ttk.Label(
                self.addon_options_frame,
                text="프로젝트 타입을 선택하면 호환되는 애드온이 표시됩니다.",
            ).pack(anchor="w")
            return

        if not compatible_addons:
            ttk.Label(
                self.addon_options_frame,
                text="현재 프로젝트 타입에 등록된 애드온이 없습니다.",
            ).pack(anchor="w")
            return

        for addon_id in compatible_addons:
            addon_config = ADDON_CATALOG[addon_id]
            profiles = addon_config.get("profiles", {})
            profile = profiles[project_type]
            display_name = profile.get("display_name", addon_config.get("label", addon_id))
            ttk.Checkbutton(
                self.addon_options_frame,
                text=str(display_name),
                variable=self.addon_vars[addon_id],
                command=self._update_command_preview,
            ).pack(anchor="w")

    def _browse_target_path(self) -> None:
        selected = filedialog.askdirectory(initialdir=self.target_path_var.get() or None)
        if selected:
            self.target_path_var.set(selected)

    def _build_command(self, dry_run: bool = False) -> list[str]:
        command = [
            sys.executable,
            str(BOOTSTRAP_SCRIPT),
            self.project_type_var.get().strip(),
            self.project_name_var.get().strip(),
            self.target_path_var.get().strip(),
        ]
        if self.init_framework_var.get():
            command.append("--init-framework")
        if self.git_var.get():
            command.append("--git")
        if self.use_existing_root_var.get():
            command.append("--use-existing-root")
        if self.project_type_var.get().strip() == "wxt-browser-extension":
            command.extend(["--wxt-ui-entry", self.wxt_ui_entry_var.get().strip()])
        compatible_addons = self._compatible_addon_ids(self.project_type_var.get().strip())
        for addon_id in compatible_addons:
            if self.addon_vars[addon_id].get():
                command.extend(["--addon", addon_id])
        if dry_run:
            command.append("--dry-run")
        return command

    def _update_command_preview(self) -> None:
        command = self._build_command()
        self.command_preview_var.set(" ".join(self._quote_if_needed(part) for part in command))
        project_type = self.project_type_var.get().strip()
        self.project_type_description_var.set(PROJECT_TYPE_DESCRIPTIONS.get(project_type, ""))
        self.wxt_ui_entry_combo.configure(
            state="readonly" if project_type == "wxt-browser-extension" else "disabled"
        )

    @staticmethod
    def _quote_if_needed(value: str) -> str:
        return f'"{value}"' if " " in value else value

    def _append_log(self, text: str) -> None:
        cleaned = ANSI_ESCAPE_RE.sub("", text)
        self.log_text.insert("end", cleaned)
        self.log_text.see("end")

    def _clear_log(self) -> None:
        self.log_text.delete("1.0", "end")

    def _validate_inputs(self) -> bool:
        if not BOOTSTRAP_SCRIPT.exists():
            messagebox.showerror("bootstrap.py 없음", f"다음 파일을 찾을 수 없습니다:\n{BOOTSTRAP_SCRIPT}")
            return False
        project_name = self.project_name_var.get().strip()
        project_type = self.project_type_var.get().strip()

        if not project_type:
            messagebox.showwarning("프로젝트 타입 필요", "프로젝트 타입을 선택해야 합니다.")
            return False
        if not project_name:
            messagebox.showwarning("프로젝트 이름 필요", "프로젝트 이름을 입력해야 합니다.")
            return False
        if not self.target_path_var.get().strip():
            messagebox.showwarning("대상 경로 필요", "대상 경로를 입력해야 합니다.")
            return False
        if project_type in {"nodejs-front", "wxt-browser-extension"} and project_name.lower() != project_name:
            messagebox.showwarning(
                "프로젝트 이름 규칙",
                f"{project_type}는 npm 패키지 이름 규칙을 따르므로 대문자를 사용할 수 없습니다.\n"
                "소문자, 숫자, 하이픈(-) 형식으로 바꿔 주세요.\n"
                "예: reverse-workbench",
            )
            return False
        return True

    def _run_bootstrap(self, dry_run: bool = False) -> None:
        if self.process is not None:
            messagebox.showinfo("이미 실행 중", "현재 bootstrap 프로세스가 이미 실행 중입니다.")
            return
        if not self._validate_inputs():
            return

        command = self._build_command(dry_run=dry_run)
        self._append_log("\n$ " + " ".join(self._quote_if_needed(part) for part in command) + "\n\n")

        def worker() -> None:
            try:
                self.process = subprocess.Popen(
                    command,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.STDOUT,
                    text=True,
                    encoding=PROCESS_TEXT_ENCODING,
                    errors="replace",
                    cwd=str(PACKAGE_ROOT),
                )
                assert self.process.stdout is not None
                for line in self.process.stdout:
                    self.after(0, self._append_log, line)
                return_code = self.process.wait()
                self.after(0, self._append_log, f"\n[launcher] 프로세스 종료 코드: {return_code}\n")
                if return_code != 0:
                    self.after(
                        0,
                        self._append_log,
                        "[launcher] 실행이 실패했습니다. 위의 [bootstrap] 한국어 안내와 첫 번째 오류 줄을 먼저 확인하세요.\n",
                    )
            except Exception as exc:
                self.after(0, self._append_log, f"\n[launcher] 실행 실패: {exc}\n")
            finally:
                self.process = None

        threading.Thread(target=worker, daemon=True).start()


def main() -> int:
    app = BootstrapLauncher()
    app.mainloop()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
