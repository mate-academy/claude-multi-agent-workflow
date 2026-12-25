# release

Prepares a release of an npm project: checks, version bump and changelog.

## Install

```
/plugin marketplace add IvanKovalyoff/claude-multi-agent-workflow
/plugin install release@IvKoff-workflow
```

## Use

`/release:prepare course-api`

1. Runs tests and lint, and collects commits since the last tag.
2. In parallel: `release-auditor` looks for blockers and `change-analyst` sorts the commits and picks the bump.
3. If nothing blocks: bumps the version, then `changelog-writer` writes `CHANGELOG.md`.

It never commits, tags, pushes or publishes.

## What else is included

- Skill `release:changelog-format`: changelog layout and version rules.
- Hook: blocks `git tag <version>` and `npm publish` when `CHANGELOG.md` has no entry for that version.

Requires Node.js on the PATH.
