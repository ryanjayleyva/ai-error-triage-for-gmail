# 01 - Setup

Run the steps in order, skipping any that do not apply. Stop and ask the
user whenever a step says "ask".

## 1. CLI

Check:

```bash
celigo --version
```

If "command not found", do not install anything yourself. Ask the user to:

1. Install Node.js 22.12+ from https://nodejs.org/en
2. Run `npm install -g @celigo/celigo-cli`

Then re-run `celigo --version`.

Skills are installed separately. See [02-skills.md](02-skills.md).

## 2. Sign in

The user signs in, never the agent. Ask the user to run in their terminal:

```bash
celigo login    # browser sign-in (OAuth)
```

Then verify:

```bash
celigo profile whoami   # account and environment of the active profile
celigo profile list     # all profiles
```

## 3. API token (alternative to OAuth)

Skip this section if `celigo profile whoami` succeeds. Use it only when
`celigo login` is unavailable or sign-in fails.

Ask the user to get a token in integrator.io:

1. Log in, then open Resources > API Token.
2. New token: click Create a New API Token.
3. Existing token: click Reveal API Token.
4. Set it in their own shell (session only):
   - macOS / Linux: `export CELIGO_API_TOKEN="<token>"`
   - Windows PowerShell: `$env:CELIGO_API_TOKEN = "<token>"`

If the env var is unavailable, ask the user to put the token in the config
file. Detect the OS and follow the matching steps. The user does every step.
Do not read or edit the file yourself.

**macOS / Linux** (terminal):

1. `ls -a ~` to confirm `~/.celigo` exists. It lives in the home directory,
   never in the repo.
2. `cd ~/.celigo`
3. Open `config.json` in an editor, for example `nano config.json`.
4. Add the `api_token` field to the active profile (example below).

**Windows** (Command Prompt):

1. `cd %USERPROFILE%`, then `dir /a` to confirm `.celigo` exists. If it does
   not, run `celigo login` first, then check again.
2. `cd .celigo`
3. `notepad config.json`
4. Add the `api_token` field to the active profile (example below). Keep the
   commas valid JSON.
5. If the file did not exist, save it with "Save as type: All files" so
   Notepad does not name it `config.json.txt`.

For a persistent token on Windows, use the Environment Variables dialog.
Never use `setx` with the token on the command line.

```json
{
  "active_profile": "sandbox",
  "profiles": {
    "sandbox": {
      "api_token": "<api-token>",
      "base_url": "https://api.integrator.io",
      "default_format": "json",
      "mode": "full"
    }
  }
}
```

**Security:**
- Never ask for, print, or store a token or password.
- Never put a token on a command line you run.
- Never run `celigo config set api_token` to get past an error.
- If the user pastes a token in chat, tell them to revoke or replace it
  before continuing.

## 4. Multiple accounts

The user adds profiles in their own terminal. Tokens come from env vars:

```bash
celigo profile add prod --api-token "$PROD_TOKEN" --api-base-url https://api.integrator.io
celigo profile add eu --api-token "$EU_TOKEN" --api-base-url https://api.eu.integrator.io
celigo profile add au --api-token "$AU_TOKEN" --api-base-url https://api.au.integrator.io
celigo profile add ca --api-token "$CA_TOKEN" --api-base-url https://api.ca.integrator.io
```

- Switching (`celigo profile use <name>`) is the user's call. Never run it
  to get past an error.
- Do not pass `--profile` unless the user asked for it in this request.

## 5. Confirm the target account

Before the first write of a session:

1. Run `celigo profile whoami`.
2. Confirm the account and environment with the user.
3. Prefer a sandbox or dev account for building.

## 6. Verification

```bash
celigo integrations list                  # JSON
celigo integrations list --format table   # table
celigo flows list                         # same pattern for other resources
```
