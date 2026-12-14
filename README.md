# API Check

Find gaps between an Express API's documentation, its route handlers and its Supertest assertions. The workflow can add missing tests to existing test files. It leaves application code alone.

## Install from GitHub

Use Claude Code with Git, Node.js and npm available. Run these commands in Claude Code.

```text
/plugin marketplace add Lianahryb/claude-multi-agent-workflow
/plugin install api-check@liana-tools
/reload-plugins
```

## Try the included API

Clone this repository and run the following from its root in a terminal.

```sh
npm --prefix course-api install --no-package-lock
claude --plugin-dir .
```

Use the local flag for development or start plain `claude` if you already installed the marketplace copy. In Claude Code, run the workflow.

```text
/api-check:check course-api
```

1. The route reviewer compares the documentation and handlers while the test writer inventories assertions without editing.
2. The contract skill compares the two reports. For example, a successful request to create a user leaves the missing-email case untested.
3. The test writer adds only confirmed gaps to existing tests. A hook checks JavaScript syntax after edits. The coordinator runs tests and lint, then reports changes and unresolved questions.

To inspect a single case without edits, run `/api-check:contract POST /users without email`. You can also ask Claude to use `api-check:route-reviewer` for a read-only review or `api-check:test-writer` in inventory mode.

## Verify changes

```sh
node .github/scripts/validate-plugin.js
claude plugin validate .claude-plugin/plugin.json
claude plugin validate .claude-plugin/marketplace.json
npm --prefix course-api test
npm --prefix course-api run lint
```

Review the diff before committing. The hook checks saved files matching `tests/**/*.test.js` inside the working directory. It reports syntax errors to Claude without running the test code or undoing the edit.
