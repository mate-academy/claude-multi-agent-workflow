# api-qa-kit

Multi-agent workflow plugin and marketplace entry for auditing and patching Express API code.

## Structure

- .claude-plugin/plugin.json - plugin manifest (api-qa-kit, 0.1.0)
- .claude-plugin/marketplace.json - marketplace catalog entry
- agents/api-reviewer.md - read-only auditor (haiku)
- agents/api-fixer.md - scoped editor (sonnet)
- commands/audit.md - workflow command (/audit)
- skills/api-conventions/SKILL.md - API conventions skill
- hooks/hooks.json - hook referencing 

## Local Usage

claude --plugin-dir .
/reload-plugins

## Marketplace Install

/plugin marketplace add <your-repo-url>
/plugin install api-qa-kit@api-qa-kit-marketplace
