# Task

## Findings and decision

Electron uses Releases; Vite has a separate CHANGELOG. GitHub supports details/summary. Use a dated collapsed section at the bottom for this short history, with newest entries first in future. Preserve cause/change explanations.

Sources:
- https://github.com/electron/electron/releases/
- https://github.com/vitejs/vite/blob/main/packages/vite/CHANGELOG.md
- https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/organizing-information-with-collapsed-sections

## Validation

Diff confirms explanation text unchanged. Checked balanced details/summary, blank lines and no open attribute. git diff --check passed. GitHub Markdown API preview returned HTTP 403, so live rendering was not verified. No app tests or packaging repeated for this documentation change.
