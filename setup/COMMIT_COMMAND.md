Use the `commit-progression-changelog-builder` skill (`.github/skills/commit/SKILL.md`) for this commit.

Follow it exactly:

1. Perform a read-only audit.
   Print files inside `Source-Code/`, `apk/`, `assets/`, and `setup/`, excluding `.dart_tool/`,
   `build/`, `.idea/`, `*.iml`, and `android/local.properties`.
2. Check Flutter, Git, Python, ADB, and OpenCode and show `PASS` or `MISSING`.
3. Verify the required repository files and configuration.
4. Check the Git branch, `origin`, staged, unstaged, and untracked files.
5. Display a complete audit report.
6. Ask exactly: "Commit these files?"
7. Wait for explicit confirmation and then ask for the commit message.
8. Commit only files already staged; never stage files automatically.
9. Prepend the progression entry, including a 3-4 line Progression Summary and a 3-4 line
   Keylogger Report, to `CHANGELOG.md`.
10. Commit `CHANGELOG.md` separately as `docs(changelog): record progression for <hash>`.
11. Push both commits to `origin` after explicit confirmation.

Never expose credentials or secrets. Never modify or run the audit in a way that stages or commits files.
