# 02 — Skills

Skills teach agents how to build each Celigo resource type. The CLI must be
installed first ([01-setup.md](01-setup.md) section 1).

## Install and update

```bash
celigo skills list            # installed
celigo skills install --list  # available
celigo skills install         # install (interactive)
```

- If skills are missing, offer to run `celigo skills install`.
- Let the user pick scope. Do not pass `-y` or `--all` unless asked.
- Options: `-g` (user scope), `-a <agent>`, `-s <skill>`, `--copy`.
- Update with `celigo skills update`.

## Which skill to load

Always load `getting-started` and `find-skills` first. Then load only the
skills the task needs. For command syntax, use `celigo <command> --help`.

## Core build order

- `configuring-connections`: connections and iClients
- `configuring-exports`: data sources
- `configuring-imports`: data destinations
- `building-flows`: flows and scheduling
- `managing-integrations`: integrations, cloning, ILM

## Data logic

- `writing-scripts`: hook scripts
- `writing-mappings`: mappings and transforms
- `writing-handlebars`: template expressions
- `writing-sql`: RDBMS queries
- `writing-settings-forms`: settings forms
- `configuring-filters`: filters and branch rules
- `configuring-lookup-caches`: lookup caches

## Building blocks

- `building-apis`: custom HTTP APIs
- `building-tools`: reusable tools
- `building-mcp-servers`: MCP servers
- `building-b2b`: EDI and trading partners
- `building-syncs`: warehouse replication
- `configuring-topics`: Event Streams topics

## AI

- `configuring-ai-agents`: LLM agent imports
- `configuring-guardrails`: PII, moderation, policy checks

## Access and admin

- `managing-users`: workspace users
- `managing-end-users`: MCP end users
- `managing-api-tokens`: API tokens and PATs
- `managing-network-policies`: IP allow/deny lists
- `managing-on-premise-agents`: private-network connectivity
- `managing-stacks`: own compute for hooks
- `managing-file-storage`: Celigo Storage and SFTP

## Operate and reuse

- `troubleshooting-flows`: failing or slow flows
- `using-marketplace-templates`: templates and Integration Apps
- `find-skills`: discover other skills
