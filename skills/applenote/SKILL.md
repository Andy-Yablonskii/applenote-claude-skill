---
name: applenote
description: Summarize the entire current conversation and save it as a Markdown note in the "Code" folder of Apple Notes (cross-device second brain). Use when the user runs /applenote or asks to save/archive this conversation to Apple Notes.
allowed-tools: Bash, Write, Read
---

# Apple Note — Conversation Archiver

Summarize the **whole current conversation** and store it as a Markdown-sourced note in the
Apple Notes **"Code"** folder, so Andy can read it on any Apple device. This implements the
"Apple Notes Sync (Code Folder)" workflow from the global CLAUDE.md.

## Argument

`$ARGUMENTS` (optional) = the target subfolder under "Code" (e.g. `eteglens-v2`, `melari`)
or a custom note title. If empty, decide the folder automatically (see step 3).

## Steps

### 1. Build the summary
Write a thorough, faithful Markdown summary of the **entire conversation so far** — not just the
last message. Be honest: report what was actually done, what failed, and what's still open.
Include, in this order (omit a section only if truly empty):

- `# <Short descriptive title>` — what this session was about
- **Date:** today's date (absolute, e.g. 2026-06-17) and the working directory
- `## Summary` — 2–4 sentence overview of what the conversation accomplished
- `## Key decisions` — choices made and the reasoning behind them
- `## What was done` — concrete actions: files created/edited (with absolute paths),
  commands run, results/measurements
- `## Code & snippets` — any important commands or code worth keeping, in fenced blocks
- `## Open items / next steps` — unfinished work, caveats, things to verify
- `## References` — links, file paths, tickets mentioned

Match the level of detail to the conversation. Do not invent content; if something is uncertain,
say so. Keep it skimmable on a phone (headings, short bullets).

### 2. Save the Markdown file locally
Save the summary to a permanent local file (create the directory if needed):

```bash
mkdir -p ~/.claude/applenote-summaries
```

Write to `~/.claude/applenote-summaries/<slug>-<YYYY-MM-DD>.md`, where `<slug>` is a short
kebab-case version of the title. Use the Write tool. This `.md` file is the source of truth.

### 3. Choose the target folder
- If `$ARGUMENTS` names an existing subfolder, use it.
- Else list the existing subfolders and pick the one the conversation is clearly about:

```bash
osascript -e 'tell application "Notes" to get name of folders of folder "Code"'
```

- If no subfolder clearly matches, store the note in the **"Code"** root folder.
- Never create a new subfolder unless the user explicitly asks for one. To create one:
  `osascript -e 'tell application "Notes" to make new folder at folder "Code" with properties {name:"NEW_NAME"}'`

### 4. Convert Markdown → HTML
Apple Notes bodies are HTML. Use the permanent converter:

```bash
node ~/.claude/md2html.js "$HOME/.claude/applenote-summaries/<slug>-<YYYY-MM-DD>.md" > /tmp/applenote.html
```

### 5. Create the note in Apple Notes
Name the note `<Title> (<YYYY-MM-DD>)`. Each /applenote run creates a **new** note (a session
log) — do not overwrite previous ones.

**Into a project subfolder:**
```bash
osascript << 'EOF'
set htmlContent to read POSIX file "/tmp/applenote.html" as «class utf8»
tell application "Notes"
    set targetFolder to folder "SUBFOLDER_NAME" of folder "Code"
    make new note at targetFolder with properties {name:"NOTE_NAME", body:htmlContent}
end tell
EOF
```

**Into the Code root:**
```bash
osascript << 'EOF'
set htmlContent to read POSIX file "/tmp/applenote.html" as «class utf8»
tell application "Notes"
    set targetFolder to folder "Code"
    make new note at targetFolder with properties {name:"NOTE_NAME", body:htmlContent}
end tell
EOF
```

Substitute `SUBFOLDER_NAME`, `NOTE_NAME`, and the real file path before running (heredocs don't
expand `~` or AppleScript variables inside the quoted string — use literal values).

### 6. Confirm
Tell the user: the note title, which Code folder it landed in, and the local `.md` path.
If any step failed (e.g. Notes not running, folder missing), report it plainly — don't claim success.

## Notes
- Requires the macOS Notes app and a pre-existing "Code" folder (both already set up).
- The local `.md` in `~/.claude/applenote-summaries/` persists even if the note is later edited/deleted.
