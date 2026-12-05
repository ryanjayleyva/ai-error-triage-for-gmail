# Celigo AI error triage

A Celigo integrator.io integration that finds recent flow errors across
your account, has an AI agent explain each problem and recommend a fix,
and sends one digest email through Gmail or Outlook.

This repo holds one self-contained version per mail provider. Pick the one
that matches the mailbox the digest is sent from:

| Version | Sends the digest with | Start here |
| --- | --- | --- |
| Gmail | Gmail | [gmail/](gmail/README.md) |
| Outlook | Microsoft Outlook | [outlook/](outlook/README.md) |

Each folder has its own README, integration package, and ready-to-upload ZIP
in its `dist/` folder. The versions share the same triage logic and differ
only in how the digest is sent.

AI agents working in this repo: start with [AGENTS.md](AGENTS.md).
