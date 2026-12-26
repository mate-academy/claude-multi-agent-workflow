# Notes

## What This Plugin Does & How to Install

api-qa-kit combines api-reviewer, api-fixer, /audit command, api-conventions skill, and a PostToolUse hook.
Local test: claude --plugin-dir .
Marketplace: /plugin marketplace add <repo-url> then /plugin install api-qa-kit@api-qa-kit-marketplace.

## Scoping Decision

api-reviewer is restricted to Read, Grep, Glob on haiku (read-only, cheap). api-fixer gets Edit and Write on sonnet for targeted fixes.

## Orchestration Decision

Inspection runs in parallel before api-fixer to save time, while api-fixer depends on audit output to avoid blind edits.
