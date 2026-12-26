---
name: api-conventions
description: Conventions for Express API endpoints, error responses, and scoped multi-agent reviews.
---

# API Conventions

- Keep route handlers focused and validate request payloads early.
- Return consistent JSON error objects with appropriate HTTP status codes.
- Prefer read-only subagents (`Read`, `Grep`, `Glob`) for discovery and reserve `Edit`/`Write` for scoped remediation.