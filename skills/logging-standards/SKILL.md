---
name: logging-standards
description: Logging and debug-output rules for this codebase. Use when writing or reviewing JavaScript/Express code, when deciding whether a console.log is acceptable, or when cleaning up debug output before a commit or release.
---

# Logging standards

Apply these rules whenever you write, review, or clean up JavaScript in this project (for example `course-api/`).

## Rules

1. **No `console.log` in committed code.** It is debug output and must be removed before committing.
2. **Allowed exceptions:**
   - The single startup message in `server.js` (e.g. "listening on port ...").
   - `console.error` inside an error handler, when it reports a real failure.
3. **Tests (`tests/`)** must not print anything. Use assertions instead of logging values.
4. **When removing a `console.log`:**
   - Delete the whole statement, including a trailing semicolon and an empty line left behind.
   - If the log was the only statement in a block (e.g. `if (x) { console.log(x) }`), remove the empty block too.
   - Never change the surrounding logic.
5. **After any cleanup**, run `npm test` and `npm run lint` inside `course-api/` to confirm nothing broke.

## Quick check

```bash
grep -rn "console\.log" course-api --include="*.js" --exclude-dir=node_modules
```

Every hit must be either removed or match one of the exceptions above.
