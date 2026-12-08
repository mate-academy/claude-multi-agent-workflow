# Course API Quality

A local Kodree capstone plugin. It coordinates a read-only Express contract review with a scoped regression test writer, then checks both results before running the API suite and lint. The course's original brief is in [ASSIGNMENT.md](ASSIGNMENT.md).

## Verify locally

From this folder, run:

```powershell
node .github/scripts/validate-plugin.js
claude plugin validate .
node scripts/hook-smoke.cjs
npm --prefix course-api test
npm --prefix course-api run lint
```

The API test and lint commands expect its Node dependencies; install only inside the exercise if needed. The first three commands don't call a model.

## Optional interactive demo

From this folder, run `claude --plugin-dir .` to load it for a session only. In that session, try `/course-api-quality:review-and-test GET /users/:id should return 404 and a JSON error for a missing user`. Expect `course-api-quality:contract-reviewer` and `course-api-quality:contract-test-writer` to run in parallel; the coordinator waits for both, reviews the diff, then runs test and lint. The writer may edit only tests. The `course-api-quality:api-contract-check` skill provides the check rubric, and edits to test files trigger the nonblocking syntax advisory.

No repository was published and no marketplace was registered in your Claude installation. The local catalog could be added by path and the install name is `course-api-quality@kodree-local-practice` if you later choose to install it.
