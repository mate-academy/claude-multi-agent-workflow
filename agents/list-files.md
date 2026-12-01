---
name: list-files
description: Use when a developer needs to find which files still contain console.log statements — for example before a commit, a release, or a code-quality cleanup of course-api/.
tools: Read, Grep, Glob
model: haiku
---
Search the project (default: `course-api/`) for `console.log` statements. Ignore `node_modules/`.

Do not modify any file.

Return only a list of the matching file paths, each with the line numbers and the matching line, in this format:

```
course-api/server.js
  17: console.log(`API listening on http://localhost:${PORT}`);
```

If no file contains `console.log`, return exactly: `No console.log found.`
