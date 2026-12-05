# AI Error Triage Summary for Outlook

A Celigo integrator.io integration that finds recent flow errors across
your account, has an AI agent explain each problem and recommend a fix,
and sends one digest email through Microsoft Outlook.

It is advisory only. It never retries, resolves or edits errors.

![The Build flow step inventory for error triage flow after a successful run in integrator.io](assets/build-flow-step-inventory-flow.webp)

AI agents working in this repo: start with [AGENTS.md](../AGENTS.md).

## How it works

Three flows run in order. Each one starts the next, and they pass data
to each other through Celigo file storage.

1. **Build flow step inventory for error triage**
   Lists every integration the integrator.io token can read, skips
   sandbox integrations, and skips flows that have no open errors. For
   the remaining enabled flows it lists every export and import step,
   including steps inside router branches.
2. **Collect recent errors for each flow step**
   Reads each step's open errors from the lookback window. The time
   filter runs in integrator.io, so older errors are never downloaded.
   Each error is trimmed to the fields the grouping needs.
3. **Triage errors and send Outlook digest**
   Groups errors that fail the same way (same step, same error code,
   same message with ids and values masked). The largest groups go to
   the AI agent, which returns one verdict per group. Two guardrails
   check each verdict for personal data, and one email lists every group
   that passed.

The AI agent only analyzes and recommends. Code does the fetching,
filtering, grouping, ranking and email building.

## What the digest contains

For each problem group:

- Error count and error code
- Where it happened: integration, flow and step
- Type (for example data error, mapping or lookup, configuration,
  transient), confidence, whether a retry is safe, whether a human is
  needed
- First and last time the error was seen
- Cause, how to fix it, and the evidence for the verdict

At the end, the email notes any groups that were withheld by the
privacy checks, left out by the Max groups limit, or counted from only
the newest 1000 errors of a step.

An example digest for one expired access token:

![Example error triage digest email in Outlook](assets/outlook-digest-example.webp)

## Requirements

- An integrator.io account
- A Microsoft Outlook mailbox (Outlook.com or Microsoft 365) to send the
  digest from
- An integrator.io API token with read access to every integration the
  digest should cover

## Install

1. Get the zip. A ready-built one is in this repo at
   `outlook/dist/ai-error-triage-summary-for-outlook.zip`. To build it yourself,
   see [Build the zip](#build-the-zip).
2. In integrator.io, click **Upload** and select the zip.
3. Follow the install steps. There are three connections to set up:

| Connection | What to do |
| --- | --- |
| Celigo API Connection | Authorize it. It uses Celigo's own OAuth app, so there is no client ID or secret to enter. It is used for file storage. |
| Celigo integrator.io | Paste an integrator.io API token. Give it read access to every integration you want scanned. The token decides what the digest covers. |
| Outlook Connection | Authorize it with the Microsoft account the digest is sent from. Select only the `openid`, `offline_access` and `Mail.Send` scopes. |

The connection files in this repo use placeholder ids. If a connection
asks for a client ID or secret after uploading, open it and select the
matching pre-built connector again (Celigo APIs, or Microsoft Outlook
Mail).

## After uploading

Do these before the first run.

1. **Set the recipient.** It is not filled in for you. Open the
   integration's own **Settings** tab (not a flow's settings) and, under
   **Custom**, set **Digest recipient** to the address that should
   receive the digest. It ships as `YOUR-EMAIL@outlook.com`, and the flow
   refuses to send until you change it. You do not need to edit any
   script; `scripts/outlook-error-triage-digest-builder.js` reads the
   address from this setting.

2. **Check the lookback.** The default is the last 24 hours. For a first
   test, raise it (for example to 30 days) so there are errors to find.
3. **Check Max groups.** The default is 20. The AI agent runs once per
   group, so this also limits AI cost per run. The maximum is 25.
4. **Run it.** Run **Build flow step inventory for error triage**. It
   starts the other two flows. Do not run flows 2 or 3 on their own.
5. **Schedule it.** Add a schedule to **Build flow step inventory for
   error triage** only, for example once a day. Match the schedule to
   the lookback so errors are not missed or repeated.

## Settings

| Setting | Default | Description |
| --- | --- | --- |
| Lookback value | 24 | How many intervals back to look for errors |
| Lookback interval | Hours | Minutes, Hours or Days |
| Max groups | 20 | Largest problem groups to triage and email per run, from 1 to 25 |
| Digest recipient | `YOUR-EMAIL@outlook.com` | Address that receives the digest |

## Privacy

- Before the AI sees an error, the grouping script masks email
  addresses, bearer tokens, long ids and long numbers.
- The AI agent is told never to include customer names, addresses,
  order or transaction numbers, record ids, secrets or URLs.
- Two guardrails check each group's error code and AI verdict before it
  goes into the email: a PII check and an AI privacy policy check. A
  group that is flagged, or whose check does not finish, is left out
  and listed by location instead. One flagged group does not block the
  rest of the email.
- Integration, flow and step names are added after the checks, because
  they are the account's own labels.

These checks reduce the risk of personal data reaching the email. They
do not guarantee it.

## Limits

- No email is sent when there are no recent errors.
- Standalone flows (flows outside any integration) are not scanned.
- integrator.io returns at most the newest 1000 errors per step. Counts
  for those steps are shown with a `+`.
- A run with very many errors can be split into more than one email,
  marked "part 2" and so on.
- The AI models are `gpt-5.4` for triage and `gpt-6.1-terra` for the
  privacy guardrail. Change them in the AI agent and privacy guardrail
  imports if needed.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| No email | The lookback may have no errors in it. Raise it, then run flow 1 again. Also check that the integrator.io token can read the integrations you expect. |
| Flow 2 fails with a lookback error | Set Lookback value and Lookback interval in the integration settings. |
| Privacy guardrail step fails with `missing_recipient` | Set Digest recipient in the integration settings to a real address. The `YOUR-EMAIL@outlook.com` placeholder is refused. |
| Outlook step fails with a recipient or empty request error | The send request reached Microsoft Graph without a valid recipient or body. Make sure you are on the current zip, where the request is built on the privacy guardrail step, and that Digest recipient is set, then run flow 1 again. |
| Groups are listed as withheld | A guardrail flagged them or did not finish. Review those errors in integrator.io. |
| Cause or How to fix lines are empty | The AI agent step failed or returned nothing. Check the triage flow's run errors. |

## Build the zip

Run the description check first, from the repo root. It must print
`All descriptions OK.`

```bash
node tools/check-descriptions.js outlook
```

Then build the zip from inside `outlook/` (macOS and Linux). It replaces
the zip in `outlook/dist/`:

```bash
cd outlook
mkdir -p dist && rm -f dist/ai-error-triage-summary-for-outlook.zip
zip -r -X dist/ai-error-triage-summary-for-outlook.zip . \
  -x "dist/*" "assets/*" "README.md" ".DS_Store" "*/.DS_Store" "*/.gitkeep" "*.zip"
```

Check the contents before uploading:

```bash
unzip -l dist/ai-error-triage-summary-for-outlook.zip
```

`integration.json` and the resource folders must be at the top level,
with no `dist/`, `assets/`, `README.md` or `.gitkeep` entries. Rebuild the
zip after any change to the resource files.

Windows steps and the full checklist are in
[docs/agent/03-package.md](../docs/agent/03-package.md).

## Layout

```text
integration.json   integration name, settings and install steps
connections/       Celigo API, integrator.io and Outlook connections
exports/           integrator.io API reads and file storage reads
imports/           file storage writes, AI agent, guardrails, Outlook send
flows/             the three flows
scripts/           hook scripts (.js) and their metadata (.json)
dist/              the built zip, ready to upload (not part of the package)
assets/            README screenshots (not part of the package)
asynchelpers/ ediprofiles/ filedefinitions/ lookupcaches/ topics/
                   unused, kept from the starter template
```

## Pre-commit check

A pre-commit hook blocks a commit when any `description` is over 499
characters, because longer descriptions leave the user stuck in the
installation wizard. Enable it once per clone (requires Node.js):

```bash
git config core.hooksPath .githooks
```

## Links

- [integrator.io](https://integrator.io/signin)
- [Celigo CLI](https://developer.celigo.com/cli)
