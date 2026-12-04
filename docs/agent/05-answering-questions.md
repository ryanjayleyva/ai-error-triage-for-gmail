# 05 — Answering questions

Use this when the user asks how something in Celigo works, or when you are
unsure about a structure, folder, field, or command. Look it up first. Do not
answer from memory.

## 1. Where to look

In this order:

1. `celigo --help` and `celigo <command> --help`
2. The Celigo CLI docs: https://developer.celigo.com/cli
3. The installed skills (see [02-skills.md](02-skills.md))

If you cannot open the docs page, say so and use the other sources.

Do not run commands that read account data (`celigo pull`,
`celigo integrations download`, and similar) just to answer a question. Ask
the user first.

## 2. How to answer

Use this format:

```text
Answer: <the answer>
Confidence: High | Medium | Low
Source: <the command you ran, or the doc URL>
```

Set the confidence from the evidence, not from how sure you feel:

- **High:** a source states it directly. Quote the line.
- **Medium:** a source implies it, or two sources agree but none says it
  outright. Say which part is inferred.
- **Low:** no source found, or the sources disagree. Say you could not verify
  it, list what you checked, and suggest a small test the user can run.

A claim with no source is always Low.

## 3. Example

```text
Answer: An AI agent step is stored as an import, so it goes in <project>/imports/.
Confidence: Medium
Source: `celigo ai-agents --help` calls them "LLM-powered import steps".
It does not say where the ZIP stores them. That part is inferred.
```
