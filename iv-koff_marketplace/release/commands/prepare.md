---
description: Run release checks and analyze commits in parallel, then bump the version and write the changelog.
argument-hint: "[directory, default: the project with package.json]"
---

Prepare a release for: $ARGUMENTS
If no directory was given, use the directory that holds the project's package.json.
Do not commit, tag, push or publish.

**Step 0.** Run these, each as its own command (no chaining):
1. `node "${CLAUDE_PLUGIN_ROOT}/scripts/release-checks.js" <directory>` (tests, lint, version format, uncommitted files).
2. `git log --name-status --no-merges <last tag>..HEAD -- <directory>`, where the last tag comes from `git describe --tags --abbrev=0`. With no tag, leave out the range.

If there are no commits since the last tag, say there is nothing to release and stop.

**Step 1 (parallel).** Start both subagents in a single message so they run at the same time:
- `release:release-auditor`: audit the directory.
- `release:change-analyst`: classify the commit log from step 0. Paste the log into its prompt.

Wait until both have returned.

**Gate.** If the checks script failed or the auditor says blocked, report the blockers and stop. Change nothing.

**Step 2 (depends on step 1).**
1. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/bump-version.js" <directory> <bump from the analyst>`.
2. Then start `release:changelog-writer` with the path `<directory>/CHANGELOG.md`, the new version the script printed, today's date and the analyst's grouped changes.

**Step 3.** Report the old and new version, the changelog entry, the warnings, and the git commands the user can run to commit and tag the release.
