# Changelog

All notable commit-by-commit progressions for this project are documented in this file (most recent first).

---

## [ec5b49f] - 2026-12-25 16:19:21 IST

- **Progression**: `cb70fe5` --> `1a36807` --> `ec5b49f`
- **Old Commit Hash**: `cb70fe5`
- **New Commit Hash**: `ec5b49f`
- **Timestamp (IST)**: `2026-12-25 16:19:21 IST`
- **Commit Message**: `chore: update mobile app configuration`

### Progression Summary
Updated the Expo mobile app configuration with an EAS project identifier.
Added the project identifier under the app's extra configuration section.
The change enables EAS commands to associate the app with its configured project.
No source code or dependency files were changed in this commit.

### Keylogger Report
The newest keylogger log predates this Expo configuration update.
No matching keylogger activity was recorded for editing app.json or EAS configuration.
The staged change is limited to one mobile app configuration file.
The keylogger report therefore records no direct comparison to this commit.

---

## [cb70fe5] - 2026-12-25 15:38:20 IST

- **Progression**: `54865fd` --> `68ff519` --> `cb70fe5`
- **Old Commit Hash**: `54865fd` (changelog commit: `68ff519`)
- **New Commit Hash**: `cb70fe5`
- **Timestamp (IST)**: `2026-12-25 15:38:20 IST`
- **Commit Message**: `test: capture live mobile UI screenshots and update testing report`

### Progression Summary
Verified live mobile-viewport UI across all 8 screens against the running FastAPI backend with zero console errors. Captured 8 screenshots into assets/screenshots/ and updated TESTING_REPORT.md.

### Keylogger Report
Keylogger logs in setup/keylogger/Windows/logs predate this automated Playwright verification and screenshot capture run.

---

## [54865fd] - 2026-12-25 15:05:18 IST

- **Progression**: `8186caf` --> `562c6df` --> `54865fd`
- **Old Commit Hash**: `8186caf` (changelog commit: `562c6df`)
- **New Commit Hash**: `54865fd`
- **Timestamp (IST)**: `2026-12-25 15:05:18 IST`
- **Commit Message**: `feat: implement Workshop Maintenance Tracker mobile app, FastAPI backend, and Supabase schema`

### Progression Summary
Implemented complete Workshop Maintenance Tracker React Native Expo TypeScript mobile app, FastAPI backend, and Supabase PostgreSQL schema with RLS. Added offline SQLite storage, automatic sync queue, local service reminders, role-based access control, and EAS build configuration. Verified backend pytest suite, TypeScript type-check, and Android Metro bundle export.

### Keylogger Report
Keylogger logs in setup/keylogger/Windows/logs reflect earlier VS Code template setup prior to this automated build session. All changes in this commit were generated and verified directly in Source-Code/mobile, Source-Code/backend, and Source-Code/supabase.

---

## [8186caf] - 2026-12-25 14:57:56 IST

- **Progression**: `f61fde7` --> `7722eba` --> `8186caf`
- **Old Commit Hash**: `f61fde7`
- **New Commit Hash**: `8186caf`
- **Timestamp (IST)**: `2026-12-25 14:57:56 IST`
- **Commit Message**: `feat: add maintenance mobile application`

### Progression Summary
Added a FastAPI backend for authentication, machines, breakdowns, services, reports, and synchronization.
Added a maintenance mobile application with Expo, SQLite storage, authentication, and API integrations.
Included database migrations, architecture documentation, tests, assets, configuration examples, and theme utilities.
The staged application implementation contains 61 files and 10,994 inserted lines.

### Keylogger Report
The newest log shows continued `/commit` and repository workflow activity in VS Code.
Recent entries include applying maintenance-app changes and reviewing or staging project files.
The keylogger activity is consistent with the backend, mobile, Supabase, and documentation additions.
It also records the confirmation and commit message sequence used for this progression.

---

## [f61fde7] - 2026-12-25 14:37:10 IST

- **Progression**: `ff3c74d` --> `f61fde7`
- **Old Commit Hash**: `ff3c74d`
- **New Commit Hash**: `f61fde7`
- **Timestamp (IST)**: `2026-12-25 14:37:10 IST`
- **Commit Message**: `first commit`

### Progression Summary
Registered the commit workflow skill under the repository's GitHub Copilot skill location.
Added a /commit prompt and root OpenCode configuration for the same workflow.
Moved the changelog helper and skill documentation out of the setup-specific duplicate location.
Updated the agent and commit command documentation to require the two-commit progression and push process.

### Keylogger Report
The newest log covers VS Code setup, skill migration, and `/commit` workflow activity.
It records editing and resolving the SKILL.md copy and copying or reviewing commit configuration files.
It also records staging and typing `first_commit` for this repository session.
The logged activity aligns with the staged skill, prompt, configuration, and documentation changes.

---

## [a2b4a70] - 2026-12-10 23:51:22 IST

- **Progression**: `a46535e` --> `57bde24` --> `a2b4a70`
- **Old Commit Hash**: `a46535e`
- **New Commit Hash**: `a2b4a70`
- **Timestamp (IST)**: `2026-12-10 23:51:22 IST`
- **Commit Message**: `chore(template): single-copy agent layout and 5-step build prompt`

### Progression Summary
Removed the duplicate root .agents/, keylogger/ and .opencode/commands copies so setup/ is the single home for the agent.
Added a root opencode.json that registers the nested skill, loads setup/AGENTS.md and defines /commit from setup/COMMIT_COMMAND.md.
Renamed the app folder SRC/ to Source-Code/ and rewrote PROMPT.md as a five-step build plan with commit checkpoints, screenshots, APK and AAB output.
Deleted the 53.63 MB apk/app-release.apk artifact and repointed setup docs, SKILL.md and update_changelog.py to setup/ paths.

### Keylogger Report
setup/keylogger/Windows/logs/2026-12-10__22-20-26.log (6.8 KB) covers this session in VS Code on application-02.
It records the OpenCode chat asking which files matter, the request to stop duplicating the agent, and the SRC to Source-Code rename.
It also shows edits to PROMPT.md, README.md and COMMIT_COMMAND.md, plus typing /commit.
A newer log, 2026-12-10__23-00-00.log, is empty, and no root keylogger/ logs exist because that folder was removed.

---

## [a46535e] - 2026-12-10 22:34:40 IST

- **Progression**: `None (Initial Commit)` --> `a46535e`
- **Old Commit Hash**: `None (Initial Commit)`
- **New Commit Hash**: `a46535e`
- **Timestamp (IST)**: `2026-12-10 22:34:40 IST`
- **Commit Message**: `first commit on the opencode`

### Progression Summary
Added the commit-progression-changelog-builder skill and the /commit slash command.
Documented the mandatory two-commit changelog workflow in AGENTS.md and PROMPT.md.
Promoted the keylogger to keylogger/ with logs/.gitkeep tracked and binaries/logs ignored.
Captured the initial project template (docs, assets, APK) in the repository's first commit.

### Keylogger Report
keylogger/Windows/logs/ contains only .gitkeep; no promoted-keylogger .log exists for this session.
The active keylogger is klog_main.exe (pid 11636) running from setup/keylogger/Windows/, writing to setup logs.
Its newest log, 2026-12-10__22-20-26.log, records the VS Code edits and git add/commit typing behind this commit.
No root-path keylog matched this commit; start the promoted keylogger/Windows copy to populate that folder.

---
