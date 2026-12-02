# Plugin Notes — api-guard

## 1. Overview & Installation

`api-guard` bundles two scoped subagents, a two-phase workflow command, a testing skill, and a post-edit syntax hook to audit Express API routes and generate tests in `course-api/`.

### Local Development
bash
cd course-api && npm install && cd ..
claude --plugin-dir .