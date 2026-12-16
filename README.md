# API Quality

API Quality is a Claude Code plugin for reviewing and improving the Express API in
`course-api/`. It combines a read-only reviewer, a test-focused worker, a
coordinating workflow, an API testing skill, and a hook that reruns tests after
the API or its tests are edited.

## Install and use locally

Install the API dependencies once:

```sh
cd course-api
npm install
cd ..
claude --plugin-dir .
```

In Claude Code, use `/api-quality:quality` to run the review-and-test workflow.
The agents are available as `api-quality:api-reviewer` and
`api-quality:test-engineer`; the skill is `api-quality:api-testing`. When a
file under `course-api/` is written or edited, the PostToolUse hook runs
`npm test` and reports the result.

## Install from the marketplace

From a fresh Claude Code session, add this repository as a marketplace and
install the plugin:

```text
/plugin marketplace add tetianamohorian23/claude-multi-agent-workflow
/plugin install api-quality@api-quality-marketplace
```

## Repository layout

Claude Code manifests live in `.claude-plugin/`; agents, commands, hooks, and
skills are kept in their component directories at the repository root.
