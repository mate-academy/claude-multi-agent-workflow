---
name: express-api-testing
description: Conventions for testing Express REST endpoints, HTTP status assertions, and error payloads.
---

When writing tests for Express APIs:
- Assert both HTTP status codes and response JSON structure.
- Cover malformed inputs, missing required parameters, and 404/400/500 error branches.
- Keep tests deterministic and isolated from external network calls.
