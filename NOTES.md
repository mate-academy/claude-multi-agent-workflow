# Notes

## What the plugin does and how to install it

`code-quality` reviews an Express API and analyzes its test coverage, then writes the missing tests and runs them. It also ships an `api-conventions` skill and a hook that lints edited JavaScript files.

```
/plugin marketplace add Sardor-Tozhiyev/claude-multi-agent-workflow
/plugin install code-quality@sardor-plugins
```

## One scoping decision

`code-reviewer` gets only `Read`, `Grep`, and `Glob`, with the `sonnet` model. A reviewer should report problems, not change them, and leaving out `Edit`, `Write`, and `Bash` enforces that through its tools rather than through an instruction. It uses `sonnet` because finding bugs means following a request through the code.

`test-writer` is different: it needs `Edit`, `Write`, and `Bash` to write and run tests. "Change only test files" is only an instruction for it, so its changes should be checked with `git diff`.

## One orchestration decision

`code-reviewer` and `coverage-analyzer` run in parallel because both only read the code and neither needs the other's result. `test-writer` waits for both because their reports tell it which tests to write. The command passes the full reports into its prompt, since a subagent cannot see them otherwise.

## What testing showed

On the sample API, `test-writer` added tests that expected email format checks and trimmed values. The project's conventions do not state either rule, so those four failing tests needed a human decision. We kept the behaviour and changed the route. A future version could tell `test-writer` to ask before testing rules the project does not state.
