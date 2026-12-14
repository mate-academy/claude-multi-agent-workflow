---
name: contract
description: Compare documented Express responses with route behavior and test assertions when reviewing API coverage or reconciling reviewer reports.
---
Use the supplied contract and test reports, or read the API reference, route and tests for the requested endpoint. Review only.

Match cases by HTTP method, mounted path and input condition. Normalize concrete IDs to route parameters but keep found and missing records separate. Compare status, JSON shape and stable field values. Check for an error string on failures. Do not assert variable values such as exact uptime.

Return a table with scenario, documented result, handler evidence, asserted result and action. Mark matching, asserted cases covered. Propose an assertion only when docs and code agree. Flag disagreement or missing evidence for review.

Example for the course API: a successful POST /users does not cover a missing email. For a request containing only a name, check for 400 and a JSON error string.
