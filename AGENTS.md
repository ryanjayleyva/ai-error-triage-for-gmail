# Celigo AI Error Triage (AI Instructions)

One repo, two self-contained Celigo integrations that triage flow errors with
an AI agent and email a digest. They differ only in the mail provider:

- `gmail/` sends the digest through Gmail.
- `outlook/` sends the digest through Microsoft Outlook.

Each project folder holds its own package (`integration.json` and the
resource folders), `dist/`, `assets/` and `README.md`. The agent tooling
(`AGENTS.md`, `CLAUDE.md`, `docs/agent/`, `tools/`, `.githooks/`) exists once
at the repo root and is shared by both projects.

## 1. Rules (always apply)

- **Know the project first.** Before any work, you must know whether the task
  is for `gmail` or `outlook`. If the user has not said, ask. Do not guess.
- **Stay inside that project.** Never read for edit, change, zip or run
  `celigo` commands against the other project's folder.
- **Run `celigo` commands and zip builds from inside the project folder**
  (`cd gmail` or `cd outlook`), never from the repo root. The only exception
  is `node tools/check-descriptions.js <project>`, which runs from the repo
  root and always takes the project name.
- Do not move or rename `gmail/` or `outlook/`. Inside each project folder,
  do not rename, remove, or reorganize the top-level folders.
- **Parity.** These are identical in both projects: the exports, the Celigo
  Storage imports, the AI triage agent import, both guardrails, the
  fingerprint grouping and the two collector scripts. If you change one of
  them in one project, apply the same change to the other, or tell the user
  clearly that you did not. Only provider-specific files (the mail
  connection, the send import, the digest builder script, the flow's send
  step, `integration.json` text, `README.md`, `assets/`) may differ.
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
