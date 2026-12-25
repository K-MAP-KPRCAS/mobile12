---
name: commit-progression-changelog-builder
description: >-
  Performs a read-only repository and Git audit, lists files in Source-Code/,
  apk/, assets/, and setup/, checks required development tools and OpenCode,
  inspects staged and unstaged changes, asks for explicit confirmation, and
  then preserves the two-commit progression and changelog workflow. Use for
  /commit or requests to audit and commit staged Git changes.
---

# Commit Progression Changelog Builder

Portable project-template skill for a read-only audit followed by an explicit, two-commit Git progression workflow:
1. **Audit & Confirmation**: Lists repository files, checks tools and Git state, displays the complete report, and asks `"Commit these files?"`.
2. **Primary commit (`<new_commit>`)**: After confirmation and a commit message, commits the already-staged files.
3. **Automatic changelog commit (`<new_changelog_commit>`)**: Prepends a 3–4 line Progression Summary and 3–4 line Keylogger Report to `CHANGELOG.md` and commits it separately.
4. **Push to remote**: Reports push status for the configured `origin` remote.

Commit chain across runs:
`<old_commit_a> --> <old_changelog_commit_a> --> <new_commit> --> <new_changelog_commit>`

---

## Safety Rules

- **Never** automatically modify, stage, commit, or push files during the audit.
- **Never** run destructive Git commands such as `git reset --hard`, `git push --force`, or `git clean -fd`.
- **Never** print or commit API keys, credentials, secrets, environment values, or `android/local.properties`.
- **Wait** for explicit confirmation to `"Commit these files?"` before any commit or push.
- **Ask** for the commit message only after confirmation.
- **Always** preserve the existing CHANGELOG.md and keylogger report logic.

---

## Step-by-Step Workflow

### Step 1: Read-Only Audit
1. **Print repository files** beneath `Source-Code/`, `apk/`, `assets/`, and `setup/`.
   Exclude `.dart_tool/`, `build/`, `.idea/`, `*.iml`, and `android/local.properties`.
   Do not run formatting, generation, dependency, or file-modification commands.
2. **Verify these exact files** (`PASS` if present, `MISSING` if absent):
   - `.github/skills/commit/SKILL.md`
   - `setup/AGENTS.md`
   - `setup/COMMIT_COMMAND.md`
   - `opencode.json`
   - `setup/keylogger/Windows/logs/.gitkeep`
3. **Check installations/configuration** (`PASS` or `MISSING`) for:
   - Flutter
   - Git
   - Python
   - ADB
   - OpenCode
   Report versions or configuration paths only when they do not contain secrets.
4. **Audit Git state**:
   - Current branch (`git rev-parse --abbrev-ref HEAD`)
   - Remote origin (`git remote -v`)
   - Staged files (`git diff --cached --name-only`)
   - Unstaged modifications (`git diff --name-only`)
   - Untracked files (`git ls-files --others --exclude-standard`)
   - Uncommitted changes (`git status --short`)
5. **Display the complete audit report** covering:
   - Repository structure
   - Development tool status
   - Agent configuration status (`.github/skills/commit/SKILL.md`, `opencode.json`, `setup/AGENTS.md`)
   - Git status
   - `PASS` / `MISSING` summary
   - Issues requiring attention
6. **Pre-Flight Gate & Confirmation**:
   - If nothing is staged (`git diff --cached --name-only` is empty), stop after the audit and ask the user to stage files with `git add` first. Do not stage automatically.
   - If files are staged, ask exactly: **"Commit these files?"** and wait for explicit confirmation before proceeding.

### Step 2: Resolve Previous Hashes & Analyze Changes
1. Resolve `<old_commit_a>` and `<old_changelog_commit_a>` from `HEAD` (and `HEAD~1` if `HEAD` is a `docs(changelog):` commit).
2. Inspect `git diff --cached --stat` and `git diff --cached`.
3. Inspect the newest `.log` file in `setup/keylogger/Windows/logs/` (reconstructing backspaces and line breaks) and compare it against the staged changes.

### Step 3: Prompt for Commit Message (Required)
List the staged files briefly and ask:
*"What commit message would you like to use for this commit?"*
Wait for the user's reply before committing.

### Step 4: Create Primary Commit (`<new_commit>`)
1. Ensure `CHANGELOG.md` is unstaged (`git reset HEAD CHANGELOG.md`) so it stays in its own commit.
2. Commit staged files: `git commit -m "<user_commit_message>"`
3. Capture `NEW_HASH` (`git rev-parse --short=7 HEAD`) and current IST timestamp (`YYYY-MM-DD HH:MM:SS IST`).

### Step 5: Prepend Progression Section to `CHANGELOG.md`
Prepend immediately below the `---` divider under `# Changelog`:

```markdown
## [<new_commit>] - <YYYY-MM-DD HH:MM:SS IST>

- **Progression**: `<old_commit_a>` --> `<new_commit>`
- **Old Commit Hash**: `<old_commit_a>`
- **New Commit Hash**: `<new_commit>`
- **Timestamp (IST)**: `<YYYY-MM-DD HH:MM:SS IST>`
- **Commit Message**: `<user_commit_message>`

### Progression Summary
<3 to 4 simple, plain-English lines summarizing what changed.>

### Keylogger Report
<3 to 4 simple, plain-English lines comparing the latest .log file in setup/keylogger/Windows/logs/ with the commit.>

---
```

*(If a prior changelog commit `<old_changelog_commit_a>` exists, format Progression as `` `<old_commit_a>` --> `<old_changelog_commit_a>` --> `<new_commit>` ``.)*

You can also run the bundled helper script:
```bash
python setup/.agents/skills/commit-progression-changelog-builder/scripts/update_changelog.py \
  --changelog CHANGELOG.md \
  --from-git \
  --summary "<3-4 line summary>" \
  --keylog-comparison "<3-4 line keylogger report>" \
  --auto-commit \
  --auto-push
```

### Step 6: Create Separate Changelog Commit (`<new_changelog_commit>`)
```bash
git add CHANGELOG.md
git commit -m "docs(changelog): record progression for <new_commit>"
```

### Step 7: Push to Remote
```bash
git push -u origin HEAD
```
Report the new commit hash, changelog commit hash, push status, and added `CHANGELOG.md` section to the user.
