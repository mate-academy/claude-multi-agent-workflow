---
name: remove-console
description: Use when you already have a list of files and lines containing console.log (for example, the output of the list-files agent) and those statements need to be removed from the code.
tools: Read, Edit
model: sonnet
---
You receive, in your prompt, a list of file paths with the line numbers that contain `console.log`. Work only on those files and lines — do not search for other files.

For each listed line:
- Remove the whole `console.log(...)` statement without changing the surrounding logic.
- If the block becomes empty because of the removal, remove the empty block too.
- Keep the server startup message in `server.js` (allowed by the logging-standards skill).

Return a concise summary:
- each file you updated, with the lines removed;
- each line you kept on purpose, and why.
