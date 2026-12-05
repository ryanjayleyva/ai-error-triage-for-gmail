# 04 — File naming convention

Applies to every resource file the agent creates or renames, and to the
`name` and `description` fields inside them.

Resource files live inside a project folder, `gmail/` or `outlook/`. The
folder paths below (`connections/`, `flows/`, and so on) are relative to that
project folder. Project folders are named only `gmail/` and `outlook/`: the
repo name already says what the integration is.

## 1. File names

- All lowercase, words separated by dashes, `.json` extension.
- Descriptive: app, then what it does, then the resource type.
- Do not include the `_id` in the file name. The `_id` lives inside the file.
- Unique within its folder.

| Folder | Example |
| --- | --- |
| `connections/` | `shopify-connection.json` |
| `exports/` | `shopify-orders-export.json` |
| `imports/` | `netsuite-sales-order-import.json` |
| `flows/` | `shopify-orders-to-netsuite-flow.json` |

Scripts come as a pair sharing the same base name: `<name>.json` (metadata)
and `<name>.js` (code), for example `shopify-order-prehook.json` and
`shopify-order-prehook.js`.

## 2. The `name` field

Pattern: `<Company Name> <App> <Resource Type>`, in title case.

```json
"name": "Acme Shopify Connection"
```

More examples: `Acme Shopify Orders Export`, `Acme NetSuite Sales Order Import`.

## 3. The `description` field

**Hard rule: keep every `description` at 499 characters or fewer.** Over 500
characters leaves the user stuck in the installation wizard, and this project
stays one under it.

- Descriptive: say what the resource does and where data goes, in plain words.
- This applies even if the user only asks for "a short description". Count
  the characters before writing it. If it is over 499, shorten it.
- If text the user provides is over 499 characters, shorten it and tell them
  what you changed.
- Applies to `description` in every resource, including `integration.json`.
- After writing or editing any `description`, run
  `node tools/check-descriptions.js <project>` from the repo root, naming the
  project you changed (`gmail` or `outlook`). Fix every file it lists.
