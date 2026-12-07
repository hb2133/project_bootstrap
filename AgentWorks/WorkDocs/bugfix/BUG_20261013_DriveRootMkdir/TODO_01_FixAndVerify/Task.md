# Task

## Cause

GenerationManager prepares the parent directory before framework initialization. For D:\test the parent is D:\, where recursive mkdir raises EPERM on Windows.

## Fix

EnsureDirectory in core/infra/FileSystemAdapter.ts returns when IsDirectory is true. Its only caller is GenerationManager. Existing files still cause an error; mkdir failures still propagate. Missing directories retain recursive creation. No new manager or UI changes.

## Validation

- Before the fix, the drive root regression test reproduced EPERM.
- After the fix: node --import tsx --test tests/file_system_adapter.test.ts tests/generation_run.test.ts: 13 passed.
- npm run typecheck: passed.
- npm run lint: passed.
- git diff --check: passed.
- Checked root reuse, existing content preservation, nested directory creation and file collisions.
- Full Electron project initialization was not run.

## Packaging

- npm run package: passed (Windows x64).
- Output: out/project-bootstrap-win32-x64/.
- Packaged CLI call Project.Types: Ok=true, exit code 0.

## Release notes

- README.md now describes the causes and changes for GitHub CLI tool discovery and Windows drive root EPERM.
- User requested a local commit including the fix, regression tests and documentation.

