#!/usr/bin/env python3

from __future__ import annotations

import argparse
import platform
import shutil
import subprocess
import sys
from dataclasses import dataclass


@dataclass(frozen=True)
class RequirementSet:
    required_commands: tuple[str, ...]
    linux_apt_packages: tuple[str, ...] = ()
    notes: tuple[str, ...] = ()


REQUIREMENTS: dict[str, RequirementSet] = {
    "nodejs-front": RequirementSet(
        required_commands=("git", "node", "npm", "npx"),
        notes=(
            "Node.js가 설치되어 있으면 보통 npm/npx도 함께 들어온다.",
        ),
    ),
    "wxt-browser-extension": RequirementSet(
        required_commands=("git", "node", "npm", "npx"),
        notes=(
            "WXT 초기화와 의존성 설치는 Node.js와 npm/npx가 필요하다.",
            "브라우저 확장 디버깅을 위해 Chrome 또는 Firefox 개발용 브라우저가 추가로 필요할 수 있다.",
        ),
    ),
    "electron-desktop": RequirementSet(
        required_commands=("git", "node", "npm", "npx"),
        notes=(
            "Electron Forge 기반 초기화는 Node.js와 npm/npx가 필요하다.",
            "앱 패키징/배포 단계에서는 OS별 추가 도구가 더 필요할 수 있다.",
        ),
    ),
    "flutter-desktop": RequirementSet(
        required_commands=("git", "flutter"),
        linux_apt_packages=("clang", "cmake", "ninja-build", "pkg-config", "libgtk-3-dev"),
        notes=(
            "Windows에서는 Flutter SDK 외에 Visual Studio의 'Desktop development with C++' 구성이 필요하다.",
            "Linux에서는 GTK/CMake/Ninja 계열 패키지가 필요하다.",
        ),
    ),
    "flutter-mobile": RequirementSet(
        required_commands=("git", "flutter"),
        notes=(
            "Android 빌드는 Android Studio 또는 Android SDK/Java 설정이 필요하다.",
            "iOS 빌드는 macOS + Xcode 환경이 필요하다.",
        ),
    ),
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Check or install bootstrap prerequisites for a project type."
    )
    parser.add_argument(
        "project_type",
        choices=sorted(REQUIREMENTS.keys()),
        help="Target bootstrap project type.",
    )
    parser.add_argument(
        "--install-linux-apt",
        action="store_true",
        help="On Linux, install known apt packages for the selected project type.",
    )
    return parser.parse_args()


def find_missing_commands(commands: tuple[str, ...]) -> list[str]:
    return [command for command in commands if shutil.which(command) is None]


def run_command(command: list[str]) -> int:
    return subprocess.run(command, check=False).returncode


def print_status(project_type: str, requirement_set: RequirementSet, missing_commands: list[str]) -> None:
    print(f"Project type: {project_type}")
    print(f"Platform: {platform.system()} / {platform.machine()}")
    print("Required commands:")
    for command in requirement_set.required_commands:
        status = "OK" if command not in missing_commands else "MISSING"
        print(f"- {command}: {status}")

    if requirement_set.notes:
        print("Notes:")
        for note in requirement_set.notes:
            print(f"- {note}")


def maybe_install_linux_apt(requirement_set: RequirementSet) -> int:
    if platform.system().lower() != "linux":
        print("`--install-linux-apt` is only supported on Linux.")
        return 2

    if not requirement_set.linux_apt_packages:
        print("No Linux apt package list is defined for this project type.")
        return 0

    update_command = ["sudo", "apt-get", "update"]
    install_command = ["sudo", "apt-get", "install", "-y", *requirement_set.linux_apt_packages]

    print("$ " + " ".join(update_command))
    update_rc = run_command(update_command)
    if update_rc != 0:
        return update_rc

    print("$ " + " ".join(install_command))
    return run_command(install_command)


def main() -> int:
    args = parse_args()
    requirement_set = REQUIREMENTS[args.project_type]
    missing_commands = find_missing_commands(requirement_set.required_commands)

    print_status(args.project_type, requirement_set, missing_commands)

    if args.install_linux_apt:
        return maybe_install_linux_apt(requirement_set)

    if missing_commands:
        print("Missing commands detected.")
        return 1

    print("All required commands are available.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
