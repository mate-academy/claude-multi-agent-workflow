# NOTES

## What the plugin does
`code-quality` is a multi-agent workflow for Express APIs. `/code-quality:quality-check [folder]` has a reviewer and a coverage scout inspect the code at the same time, then hands both reports to a test writer that adds the missing tests and runs `npm test`. It also ships an `express-tests` skill describing the test style, and a hook that syntax-checks every `.js` file Claude writes or edits.

## Install
```
/plugin marketplace add rkarchagin/claude-multi-agent-workflow
/plugin install code-quality@rkarchagin-marketplace
```

## Scoping decision
`code-reviewer` and `coverage-scout` are read-only (Read, Grep, Glob) because their job is to report, not to change anything: with no Write/Edit/Bash they cannot alter code by accident, and only `test-writer` is allowed to modify files. The scout uses haiku because its task is mechanical (list endpoints, list asserted cases, diff the two) and needs no deep reasoning, so the cheaper, faster model is enough; the reviewer needs judgment about bugs, so it uses sonnet.

## Orchestration decision
The reviewer and scout run in parallel because they read the same code but neither needs the other's output, so running them together is faster. `test-writer` waits for both because it needs the findings and the untested cases as input; started early it would write tests from an incomplete picture or duplicate work.
