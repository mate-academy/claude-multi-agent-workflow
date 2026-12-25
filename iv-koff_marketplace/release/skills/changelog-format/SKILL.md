---
name: changelog-format
description: Rules for writing changelog entries and choosing a semantic version number. Use when editing CHANGELOG.md, writing release notes, or deciding between a major, minor or patch release.
---

# Changelog and versioning rules

## Layout (Keep a Changelog)
- Newest version first: `## [1.2.0] - 2026-01-31`.
- Categories: Added, Changed, Deprecated, Removed, Fixed, Security. Omit empty ones.
- One line per change, describing the effect on the user.

## Version bump (Semantic Versioning)
- **major**: existing behavior removed or changed incompatibly.
- **minor**: new backwards-compatible behavior.
- **patch**: backwards-compatible fixes only.
- Below 1.0.0, a breaking change raises the minor number.
