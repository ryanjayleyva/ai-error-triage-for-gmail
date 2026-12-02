# Celigo CLI Starter Template (AI Instructions)

Starting structure for building a Celigo integration, zipping it, and
uploading it to integrator.io.

Do not rename, remove, or reorganize the top-level folders.

## 1. Rules (always apply)

- You may run read-only git commands (`git status`, `git log`, `git diff`).
  Do not run `git commit`. If a commit is needed, suggest a message and let
  the user run it.
- Do not invent `_id` values or other identifiers. Read them from the account.
- Never handle credentials (tokens, passwords, `.celigo/config.json`) or
  switch profiles yourself. The safety rules are in
  [docs/agent/01-setup.md](docs/agent/01-setup.md).

## 2. Docs (read on demand)

Read only the doc that matches the task. Read it in full before acting.

| When | Read |
| --- | --- |
| First, before any other work | [docs/agent/01-setup.md](docs/agent/01-setup.md) |
| Installing or updating skills, or before building or changing any Celigo resource | [docs/agent/02-skills.md](docs/agent/02-skills.md) |
| Asked to zip, package, or upload the integration | [docs/agent/03-package.md](docs/agent/03-package.md) |
| Creating or renaming resource files, or writing a `name` or `description` | [docs/agent/04-file-naming-convention.md](docs/agent/04-file-naming-convention.md) |
| The user asks how Celigo works, or you are unsure about structure, fields, or commands | [docs/agent/05-answering-questions.md](docs/agent/05-answering-questions.md) |

More docs will be added as they are verified.
