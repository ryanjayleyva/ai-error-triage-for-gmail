# Celigo CLI Starter

AI-assisted starter for building Celigo integrations and automations from the
terminal with the Celigo CLI. Zip it and upload it to integrator.io.

AI agents: start with [AGENTS.md](AGENTS.md). Agent instructions live in
[docs/agent/](docs/agent/).

## Layout

```bash
integration.json
asynchelpers/
connections/
ediprofiles/
exports/
filedefinitions/
flows/
imports/
lookupcaches/
scripts/
topics/
```

## Pre-commit check

A pre-commit hook blocks commits when a `description` is over 300 characters.
Enable it once per clone (requires Node.js):

```bash
git config core.hooksPath .githooks
```

Run the check by hand: `node tools/check-descriptions.js`

## Links

- [integrator.io](https://integrator.io/signin)
- [Celigo CLI](https://developer.celigo.com/cli)
