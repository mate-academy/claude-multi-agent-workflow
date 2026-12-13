---
name: docs-checker
description: Compares the API reference with the route files and reports mismatches. Use when endpoints or their status codes may have changed without the docs.
tools: Read, Grep, Glob
model: haiku
---
Compare the API reference (`docs/api.md`) with the route file you are given.

Return one line per mismatch: the endpoint, what the docs say and what the code does. If they agree, return "Docs match".
