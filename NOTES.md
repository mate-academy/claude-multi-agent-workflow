# Notes

## What the plugin does and how to install it

`code-quality` reviews a project, writes tests for what the review finds, and lints JavaScript files as Claude edits them

```
/plugin marketplace add gitStereophonic/claude-multi-agent-workflow
/plugin install code-quality@code-quality-marketplace
```

Then run `/code-quality:quality-check <path>`

## Scoping decision

`test-writer` gets `Read, Grep, Glob, Edit, Write` and no `Bash`. Its job is to write test files, and without `Bash` it cannot install packages, run scripts or change the repository through the shell. The cost is that it cannot run its own tests, so the command runs them afterwards in the main session and sends back a broken test once

Its model is `sonnet` because it works from a precise list of findings. `code-reviewer` is read-only (`Read, Grep, Glob`) and uses `opus`, because finding real problems in unfamiliar code takes more judgement

## Orchestration decision

The two reviews (bugs, test coverage), `npm test` and `npm run lint` run in parallel: none of them changes files and none needs another's result

Test writing runs after all four, because it needs the findings and the failure output as input. Subagents do not share context, so the command pastes both into the test writer's prompt. The final test and lint run depends on the new tests, so it comes last
