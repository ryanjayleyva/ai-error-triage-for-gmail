# 03 - Package as a ZIP

The ZIP must contain only the integration package: `integration.json` and the
resource folders. Extra files can make the upload fail.

For this project the ZIP is always:

```text
dist/ai-error-triage-summary-for-gmail.zip
```

It lives in the repo, in `dist/`, so it can be committed and downloaded. Do
not write it anywhere else, so there is only ever one copy.

## 1. Contents

Include only these folders and `integration.json`. Folders are flat (no
subfolders). Zip every file inside each folder, all types (`*.json`, `*.js`,
and any others), except the excluded files below:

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

Exclude: `docs/`, `dist/`, `assets/`, `README.md`, `AGENTS.md`, `CLAUDE.md`, `PLAN.md`,
`.claude/`, `.vscode/`, `tools/`, `.githooks/`, `.git`, `.gitignore`,
`.gitkeep`, `.DS_Store`, `*.zip`.

## 2. Check before zipping

**Every time the user asks to zip, run this first.** Run it yourself, even if
you ran it earlier in the session, because files may have changed since. Do
not create the ZIP until it passes.

It makes sure no `description` is over the limit (over 500 characters breaks
the upload), that every `.json` file is valid, and that `integration.json`
exists.

Run from the repo root. It works the same on macOS, Linux, and Windows,
because the Celigo CLI already requires Node.js:

```bash
node tools/check-descriptions.js
```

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

Run from the repo root. Detect the OS and follow the matching steps: `uname`
works on macOS and Linux; on Windows it is "not recognized" and `ver` works
instead.

- WSL: treat as Linux.
- Git Bash: it has no `zip`. Use the Windows steps.

**Always delete the old ZIP first.** `zip` and `7z` add to an existing
archive instead of replacing it, so a file that was deleted from the repo
would stay in the ZIP. Each command below deletes it before building.

### macOS / Linux

```bash
mkdir -p dist && rm -f dist/ai-error-triage-summary-for-gmail.zip
zip -r -X dist/ai-error-triage-summary-for-gmail.zip . \
  -x "docs/*" "README.md" "AGENTS.md" "CLAUDE.md" ".claude/*" ".vscode/*" "tools/*" ".githooks/*" \
     ".git/*" ".gitignore" ".DS_Store" "*/.DS_Store" "*/.gitkeep" "*.zip" "PLAN.md" "dist/*" "assets/*"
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
if not exist dist mkdir dist
if exist dist\ai-error-triage-summary-for-gmail.zip del /q dist\ai-error-triage-summary-for-gmail.zip
7z a -tzip -r -xr!docs -xr!dist -xr!assets -xr!.git -xr!README.md -xr!AGENTS.md -xr!CLAUDE.md -xr!PLAN.md -xr!.claude -xr!.vscode -xr!tools -xr!.githooks -xr!.gitignore -xr!.DS_Store -xr!.gitkeep -xr!*.zip dist\ai-error-triage-summary-for-gmail.zip *
```

### Windows: PowerShell (fallback, no install)

Use only if the user cannot install 7-Zip (for example, winget or installs
are blocked by company policy). `Compress-Archive` is a weaker
fit: it cannot exclude files inside folders (such as `.gitkeep`), and Windows
PowerShell 5.1 can write backslash paths into the ZIP. Check the result
carefully in section 4.

```powershell
New-Item -ItemType Directory -Force dist | Out-Null
Remove-Item dist\ai-error-triage-summary-for-gmail.zip -ErrorAction SilentlyContinue

$exclude = @("docs", "dist", "assets", "README.md", "AGENTS.md", "CLAUDE.md", "PLAN.md",
             ".claude", ".vscode", "tools", ".githooks", ".git", ".gitignore", ".DS_Store", ".gitkeep", "*.zip")

Get-ChildItem -Force | Where-Object {
    $name = $_.Name
    -not ($exclude | Where-Object { $name -like $_ })
} | Compress-Archive -DestinationPath "dist\ai-error-triage-summary-for-gmail.zip" -Force
```

Do not use File Explorer's "Compress to ZIP file". It adds a wrapping
folder.

## 4. Verify

macOS / Linux:

```bash
unzip -l dist/ai-error-triage-summary-for-gmail.zip
```

Windows (7-Zip, or `tar` if 7-Zip is not installed):

```bat
7z l dist\ai-error-triage-summary-for-gmail.zip
tar -tf dist\ai-error-triage-summary-for-gmail.zip
```

Confirm all of these before telling the user it is ready:

- `integration.json` and the resource folders are at the top level.
- Every folder contains its files (`*.json`, `*.js`, etc.), not just the
  folder entry. Every resource file in the repo is in the ZIP.
- No wrapping folder.
- No excluded files, including no `dist/` or `assets/` entry.
- There is only one copy: `dist/ai-error-triage-summary-for-gmail.zip`.

The ZIP is committed with the repo, so tell the user to commit it again after
rebuilding, or the published copy goes out of date.

## 5. Upload

Ask the user to:

1. Log in to integrator.io.
2. Click Upload and select `dist/ai-error-triage-summary-for-gmail.zip`.

Then point them to the "After uploading" section of the
[README](../../README.md) for the connections and settings to set up.

## 6. Troubleshooting

If the upload fails:

1. Ask the user to paste the error message (**NEVER A TOKEN**).
2. Re-run the verify command for the OS and compare against the contents list above.
3. Run the check in section 2 again, then rebuild the ZIP and ask the user to
   retry.
