---
description: Run the full code-quality workflow (review, find test gaps, write tests) on a folder
argument-hint: "[folder, default course-api]"
---

Run the smelly code-quality workflow on `$ARGUMENTS`. If no folder was given, use `course-api`.

**Step 1 (parallel).** In a single message, start these two subagents at the same time; they don't depend on each other:
- `smelly:smell-reviewer`: review the folder for bugs, smells and convention breaks.
- `smelly:coverage-scout`: list the folder's behaviours and which of them have no test.

Wait for both to finish before going on.

**Step 2 (depends on step 1).** Start `smelly:test-writer` with the folder name and a combined list built from step 1:
- every gap from the coverage scout
- every reviewer finding marked `testable: yes`, as a suspected bug to prove with a test

Remove duplicates, where both lists point at the same behaviour, before you hand it over.

**Step 3 (depends on step 2).** Don't start more agents. Write the final report yourself:
1. **Findings:** the reviewer's list, with any bug the test-writer confirmed marked "confirmed by test".
2. **Tests added:** what the test-writer added and the final pass, fail and todo counts.
3. **Next steps:** the confirmed bugs and high-severity findings to fix, worst first.

Don't change application code in this workflow; fixes are for the user to approve afterwards.
