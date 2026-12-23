# qa-kit

A Claude Code plugin that checks code quality: it reviews code,
finds missing tests, and then writes them.

## Status
In development (version 0.1.0).

## Contents
- Two scoped subagents: `code-reviewer` (read-only) and `test-writer` (edits test files only)
- The `/qa-kit:qa` workflow command: two reviews in parallel, then test writing and a test run
- The `qa-checklist` skill: a checklist for reviewing code and judging test coverage
- A PostToolUse hook: runs `npm run lint` in `course-api/` after Claude edits or writes a file

## Try it locally
From the repository root:

    claude --plugin-dir .

## Test project
The plugin is tried against the small Express API in `course-api/`.

## Course instructions
See [docs/course-brief.md](docs/course-brief.md).
