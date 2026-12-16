Run the API Quality workflow against `course-api/` (or the API files named by
the user).

1. Start `api-quality:api-reviewer` and `api-quality:test-engineer` in parallel.
   The reviewer must inspect the implementation and tests without editing. The
   test engineer must run the existing test suite and identify test gaps; it
   should not make speculative changes while the review is still running.
2. Wait for both agents to finish. Compare their results and discard
   unsupported or duplicate concerns.
3. If the review identifies a clear, actionable bug, pass that finding and its
   evidence to `api-quality:test-engineer` as a dependent step. Ask it to add a
   regression test, make the smallest justified fix, and rerun the tests. Do
   not request changes for findings that depend on unspecified behavior.
4. Report the confirmed findings, test results, and any files changed. If no
   code change is justified, explain why and still report the review and test
   results.
