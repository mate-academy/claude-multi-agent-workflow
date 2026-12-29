# NOTES

## What the plugin does

`code-quality` runs a multi-agent code quality workflow with one command, `/code-quality:check [path]`. A reviewer and a style checker inspect the code, then a test writer adds tests for what the reviewer found. The command ends with one combined report. The plugin also bundles a skill (`code-quality-standards`) with the team's coding rules, and a hook that syntax-checks JavaScript files after every edit or write.

## Install

1. Add the marketplace: `/plugin marketplace add tsillan/claude-multi-agent-workflow`
2. Install the plugin: `/plugin install code-quality@code-quality-marketplace`
3. Run `/reload-plugins`, then try `/code-quality:check <path>`.

To try it without installing, run `claude --plugin-dir .` in a clone of this repo.

## Scoping decision: who gets which tools

Only `test-writer` can change files (`Write`, `Edit`, `Bash`). It needs them to create test files and run them. `code-reviewer` and `style-checker` get `Read`, `Grep` and `Glob` only, so a review can never alter the code it judges. This keeps the risky capability in one agent, which makes the workflow easy to trust and audit. The models follow the same logic: `style-checker` applies mechanical rules, so it uses the cheap, fast `haiku`. `code-reviewer` and `test-writer` need judgment, so they use `sonnet`.

## Parallel vs. sequential

Step 1 runs `code-reviewer` and `style-checker` in parallel. Neither needs the other's output, so running them together saves time. Step 2 runs `test-writer` only after both finish, because it writes tests for the issues the reviewer found, and it can't start without those findings. Step 3 merges all results into the final report.

The validator command is `node .github/scripts/validate-plugin.js`.
