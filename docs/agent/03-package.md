# 03 - Package as a ZIP

The ZIP must contain only the integration package: `integration.json` and the
resource folders. Extra files can make the upload fail.

This repo holds one self-contained project per mail provider: `gmail/` and
`outlook/`. Each project is zipped on its own.

## 0. Pick the project

Every step below applies to **one project only**: the one the user named.

- "Zip gmail" means `gmail/` only. "Zip outlook" means `outlook/` only.
- If the user did not say which, ask. Do not guess and do not zip both.
- Never read, change, or zip the other project while doing this.
- In the steps below, `<project>` is `gmail` or `outlook`.

For this project the ZIP is always:

```text
<project>/dist/ai-error-triage-summary-for-<project>.zip
```

For example `gmail/dist/ai-error-triage-summary-for-gmail.zip`. It lives in
the repo, in the project's `dist/`, so it can be committed and downloaded. Do
not write it anywhere else, so there is only ever one copy per project.

## 1. Contents

Include only these folders and `integration.json`, all taken from inside
`<project>/`. Folders are flat (no subfolders). Zip every file inside each
folder, all types (`*.json`, `*.js`, and any others), except the excluded
files below:

```text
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
integration.json
```

Exclude: `dist/`, `assets/`, `README.md`, `.gitkeep`, `.DS_Store`, `*.zip`.

The repo-level files (`docs/`, `tools/`, `.githooks/`, `AGENTS.md`,
`CLAUDE.md`, `PLAN.md`, `.git`, and so on) live above the project folder, so
they are never inside the ZIP as long as you zip from inside `<project>/`.

## 2. Check before zipping

**Every time the user asks to zip, run this first.** Run it yourself, even if
you ran it earlier in the session, because files may have changed since. Do
not create the ZIP until it passes.

It makes sure no `description` is over the limit (over 500 characters leaves
the user stuck in the installation wizard), that every `.json` file is valid, and that `integration.json`
exists.

**Run this one from the repo root, and always pass the project name.** The
script reads paths from the folder you run it in, so it cannot run from inside
`<project>/`. It works the same on macOS, Linux, and Windows, because the
Celigo CLI already requires Node.js:

```bash
node tools/check-descriptions.js <project>
```

Always name the project. With no name the script checks every project and
skips one that has no `integration.json` yet, so an empty or broken project
could pass without a warning.

It prints the files it checked. If no resource files exist yet, only
`integration.json` is listed.

- Expected result: `All descriptions OK.` and exit code 0. Continue to
  section 3.
- Otherwise it lists each problem file: the description length, "not valid
  JSON", or "not found". Do not zip. Shorten the description or fix the file
  (see [04-file-naming-convention.md](04-file-naming-convention.md)), then run
  it again.
- If `node` is "command not found", Node.js is missing. Go back to
  [01-setup.md](01-setup.md) section 1.

## 3. Create the ZIP

**Run these from inside `<project>/`, not from the repo root.** Start with
`cd <project>`. Zipping from the repo root would pull in both projects and
the repo files.

Detect the OS and follow the matching steps: `uname` works on macOS and Linux;
on Windows it is "not recognized" and `ver` works instead.

- WSL: treat as Linux.
- Git Bash: it has no `zip`. Use the Windows steps.

**Always delete the old ZIP first.** `zip` and `7z` add to an existing
archive instead of replacing it, so a file that was deleted from the project
would stay in the ZIP. Each command below deletes it before building.

### macOS / Linux

```bash
cd <project>
mkdir -p dist && rm -f dist/ai-error-triage-summary-for-<project>.zip
zip -r -X dist/ai-error-triage-summary-for-<project>.zip . \
  -x "dist/*" "assets/*" "README.md" ".DS_Store" "*/.DS_Store" "*/.gitkeep" "*.zip"
```

Use `zip`, not Finder's "Compress". Finder adds a `__MACOSX` folder and an
extra top-level folder.

On Linux, if `zip` or `unzip` is "command not found", do not install it
yourself. Ask the user to run `sudo apt install zip unzip` (Debian/Ubuntu) or
`sudo dnf install zip unzip` (Fedora/RHEL).

### Windows: 7-Zip (recommended)

7-Zip gives the most control over exclusions and matches the macOS command
closest. Check it first in Command Prompt:

```bat
7z
```

If "not recognized", do not install anything yourself. Ask the user to:

1. Check that winget exists: `winget --version`. winget ships with Windows 10
   (1709+) and Windows 11 as "App Installer". If missing, install or update
   "App Installer" from the Microsoft Store, then re-run the check.
2. Run `winget install 7zip.7zip`
3. Close and reopen Command Prompt so `7z` is on the PATH. If it is still not
   found, use the full path `"C:\Program Files\7-Zip\7z.exe"` in place of `7z`.

Then run:

```bat
cd <project>
if not exist dist mkdir dist
if exist dist\ai-error-triage-summary-for-<project>.zip del /q dist\ai-error-triage-summary-for-<project>.zip
7z a -tzip -r -xr!dist -xr!assets -xr!README.md -xr!.DS_Store -xr!.gitkeep -xr!*.zip dist\ai-error-triage-summary-for-<project>.zip *
```

### Windows: PowerShell (fallback, no install)

Use only if the user cannot install 7-Zip (for example, winget or installs
are blocked by company policy). `Compress-Archive` is a weaker
fit: it cannot exclude files inside folders (such as `.gitkeep`), and Windows
PowerShell 5.1 can write backslash paths into the ZIP. Check the result
carefully in section 4.

```powershell
cd <project>
New-Item -ItemType Directory -Force dist | Out-Null
Remove-Item dist\ai-error-triage-summary-for-<project>.zip -ErrorAction SilentlyContinue

$exclude = @("dist", "assets", "README.md", ".DS_Store", ".gitkeep", "*.zip")

Get-ChildItem -Force | Where-Object {
    $name = $_.Name
    -not ($exclude | Where-Object { $name -like $_ })
} | Compress-Archive -DestinationPath "dist\ai-error-triage-summary-for-<project>.zip" -Force
```

Do not use File Explorer's "Compress to ZIP file". It adds a wrapping
folder.

## 4. Verify

Run from inside `<project>/`.

macOS / Linux:

```bash
unzip -l dist/ai-error-triage-summary-for-<project>.zip
```

Windows (7-Zip, or `tar` if 7-Zip is not installed):

```bat
7z l dist\ai-error-triage-summary-for-<project>.zip
tar -tf dist\ai-error-triage-summary-for-<project>.zip
```

Confirm all of these before telling the user it is ready:

- `integration.json` and the resource folders are at the top level.
- Every folder contains its files (`*.json`, `*.js`, etc.), not just the
  folder entry. Every resource file in `<project>/` is in the ZIP.
- No wrapping folder. In particular, no `gmail/` or `outlook/` entry at the
  top level, which means the ZIP was built from the wrong folder.
- No excluded files, including no `dist/` or `assets/` entry.
- Nothing from the other project.
- There is only one copy: `<project>/dist/ai-error-triage-summary-for-<project>.zip`.

The ZIP is committed with the repo, so tell the user to commit it again after
rebuilding, or the published copy goes out of date.

## 5. Upload

Ask the user to:

1. Log in to integrator.io.
2. Click Upload and select
   `<project>/dist/ai-error-triage-summary-for-<project>.zip`.

Then point them to the "After uploading" section of that project's
[README](../../gmail/README.md) (`../../<project>/README.md`) for the
connections and settings to set up.

## 6. Troubleshooting

If the upload fails:

1. Ask the user to paste the error message (**NEVER A TOKEN**).
2. Re-run the verify command for the OS and compare against the contents list above.
3. Run the check in section 2 again, then rebuild the ZIP and ask the user to
   retry.
