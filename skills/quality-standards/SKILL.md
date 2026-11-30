---
name: quality-standards
description: Quality checklist for JavaScript changes. Use when writing or modifying JavaScript code, before calling the work done.
---

# Quality standards

Check every change against this list before calling it done

1. The change follows the conventions in the project's `CLAUDE.md` or README
2. External input is validated where it enters, including type, presence and empty values
3. Errors are handled and reported in the project's usual shape, with correct status codes
4. Each changed behaviour has a test, including the failure cases
5. The project's test and lint scripts have been run and pass
6. Lint errors reported after an edit are fixed, not silenced

If an item does not apply or cannot be checked, say so instead of skipping it silently
