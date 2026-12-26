# Notes

## What the plugin does

`api-quality` checks an Express API and writes the tests it is missing. `/api-quality:harden-api` runs three agents, then the test suite and the linter, and reports the bugs it found, the tests it added and what it left on hold. It never fixes a bug by itself.

## How to install it

In a Claude Code session:

```
/plugin marketplace add thedripagency/claude-multi-agent-workflow
/plugin install api-quality@course-api-tools
```

Run `/reload-plugins` or open a new session. Then open Claude Code in the API folder and run `/api-quality:harden-api`.

## One scoping decision: the agent that writes has no shell

`test-writer` gets `Read, Grep, Glob, Edit, Write` and no shell. It is the only agent that can change files, so I did not also want it to run commands. A test it writes is code that runs on your machine; keeping the run in the main session means you see the command and its real output there. It also stops the agent from saying "all tests pass" about its own work: it cannot know, so its instructions tell it not to say it.

The cost is that it cannot fix a failing test in the same pass. The command shows the failure instead.

The model follows the same idea. `coverage-scout` matches routes with tests, which is a search job, so it runs on Haiku. `route-reviewer` and `test-writer` need judgement, so they run on Sonnet.

## One orchestration decision: two agents together, then one that waits

**In parallel: `route-reviewer` and `coverage-scout`.** Both only read, and neither needs the other's answer. Running them together saves time and cannot cause a conflict.

**In sequence: `test-writer`, after both.** It needs the two reports, not just one. The scout says which responses have no test. The reviewer says which of those are broken. Without the second report, the writer could lock a bug in with a test that passes. So the command sorts the gaps first: *write now* when the code matches the docs, *hold* when there is a bug on that response.

**Last: `npm test` and `npm run lint`.** They only mean something once the tests exist.

## What testing it changed

I ran the full command three times against a copy of `course-api`, with `--plugin-dir`:

1. **It could not run the tests.** On this Windows machine Claude Code offers PowerShell, not Bash, and I had only allowed `Bash(npm test)`. The command now allows both.
2. **It still could not.** The agents ran in the background, and the command's permissions end with the turn that started it. The command now asks for foreground agents.
3. **It worked.** Two agents in parallel, three tests added, 8 of 8 tests passing and lint clean.

I also wrote a file with an error on purpose to check that the hook fires. It did, with the ESLint message.

Then I installed it like any user would: a clean clone, `marketplace add` and `install` from GitHub, and a new session. The command ran the same five steps in the same order, and 8 of 8 tests passed.

The reviewer found real bugs in `course-api`. For example, `PUT /users/1` with `{"name": null}` answers `200` and overwrites the name. I left `course-api` as it was: this project is about the plugin.
