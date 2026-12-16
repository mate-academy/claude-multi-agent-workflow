# API Quality plugin notes

API Quality coordinates a read-only review and a test-focused worker for the
Express API in `course-api/`. Install dependencies with `cd course-api && npm
install`, then load the local plugin from the repository root with
`claude --plugin-dir .`. Run `/api-quality:quality` to start the workflow. For
marketplace installation, add
`tetianamohorian23/claude-multi-agent-workflow` with `/plugin marketplace add`,
then run `/plugin install api-quality@api-quality-marketplace`.

The `api-reviewer` gets only `Read`, `Grep`, and `Glob`, plus the `sonnet` model:
its job is independent diagnosis, so write tools would create unnecessary risk
and make its findings less independent. The `test-engineer` additionally gets
`Edit`, `Write`, and `Bash` because it runs the suite and may implement a
confirmed, test-backed fix.

The reviewer and test engineer begin in parallel because inspecting the code
and running the existing tests are independent. Any code change is sequential:
the test engineer waits for a concrete review finding, verifies it, adds a
regression test, and reruns the suite. This avoids speculative fixes and
ensures changes are based on evidence.

The PostToolUse hook runs the API test suite after a `Write` or `Edit` event
touches `course-api/`; edits elsewhere do not start an unrelated test run. The
hook script is addressed through `${CLAUDE_PLUGIN_ROOT}` so it works from a
marketplace installation as well as a local checkout.
