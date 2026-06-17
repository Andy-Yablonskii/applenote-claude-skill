# 🗒️ applenote — Archive Claude Code conversations to Apple Notes

> A [Claude Code](https://claude.com/claude-code) skill that summarizes your **entire current conversation** and saves it as a clean, Markdown-sourced note in the **Code** folder of Apple Notes — so your work is searchable on every Apple device, the moment you walk away from the keyboard.

<p align="left">
  <img alt="Platform" src="https://img.shields.io/badge/platform-macOS-black?logo=apple">
  <img alt="Claude Code" src="https://img.shields.io/badge/Claude%20Code-skill-7C3AED">
  <img alt="License" src="https://img.shields.io/badge/license-MIT-green">
  <img alt="Dependencies" src="https://img.shields.io/badge/runtime-Node.js%20%2B%20AppleScript-informational">
</p>

---

## Why this exists

Claude Code conversations are where a lot of real thinking happens — decisions get made, files get changed, dead ends get ruled out. But all of that lives in a terminal scrollback that vanishes the moment the session ends. You remember *that you solved it*; you forget *how*.

`applenote` turns each session into a **durable, phone-readable record**. Run one command and the whole conversation becomes a structured note in Apple Notes — synced through iCloud to your Mac, iPhone, and iPad. It's a deliberately low-friction way to build a **second brain** out of the work you're already doing.

The design goal is honesty over polish: the summary reports what was *actually* done — including what failed and what's still open — not a tidy success story.

---

## What it does, in one picture

```
  /applenote
      │
      ▼
┌──────────────────────────────────────────────┐
│ 1. Summarize the ENTIRE conversation          │
│    (decisions · files · commands · results)   │
└──────────────────────────────────────────────┘
      │
      ▼
┌──────────────────────────────────────────────┐
│ 2. Write a permanent Markdown file            │
│    ~/.claude/applenote-summaries/<slug>.md    │
└──────────────────────────────────────────────┘
      │
      ▼
┌──────────────────────────────────────────────┐
│ 3. Convert Markdown → Apple Notes HTML        │
│    via bin/md2html.js                          │
└──────────────────────────────────────────────┘
      │
      ▼
┌──────────────────────────────────────────────┐
│ 4. Create a new dated note in Apple Notes     │
│    "Code" ▸ <project subfolder | root>        │
└──────────────────────────────────────────────┘
      │
      ▼
   ✅ Confirms note title, folder, and local path
```

---

## Features

- **One command.** Type `/applenote` and you're done.
- **Whole-conversation summaries.** Not just the last message — the full session: a title, the date and working directory, key decisions *with reasoning*, concrete actions (files touched with absolute paths, commands run, measured results), reusable snippets, open items, and references.
- **Smart folder routing.** If the conversation is clearly about an existing project, the note lands in that project's subfolder under **Code**. Otherwise it goes to the **Code** root. You can override with an argument.
- **Append-only by design.** Every run creates a **new dated note** — a session log. It never silently overwrites your history.
- **A real Markdown file, too.** The note's source is saved to `~/.claude/applenote-summaries/` and survives even if you later edit or delete the note in Apple Notes.
- **Faithful, not flattering.** Failures, skipped steps, and unresolved questions are recorded as such.
- **Self-contained.** Ships with the Markdown→Notes converter; no npm install, no external services, nothing leaves your machine.

---

## How it works

The skill is a single [`SKILL.md`](skills/applenote/SKILL.md) file — a set of instructions Claude Code loads when you invoke `/applenote`. There's no compiled binary and no background process. When triggered, Claude:

1. **Reads the live conversation context** it already has and writes a structured Markdown summary.
2. **Persists** that Markdown to `~/.claude/applenote-summaries/<slug>-<YYYY-MM-DD>.md` using its file tools.
3. **Converts** the Markdown to Apple-Notes-flavored HTML with [`md2html.js`](bin/md2html.js) (headings, lists, tables, code blocks, checkboxes, links, blockquotes — all mapped to the HTML subset Notes accepts).
4. **Pipes the HTML into Apple Notes** through `osascript` (AppleScript), creating a new note in the right folder.
5. **Reports back** the note title, the folder it used, and the local file path — and tells you plainly if anything went wrong (Notes not running, folder missing, etc.).

Everything runs locally on your Mac. No data is sent anywhere.

---

## Requirements

| Requirement | Why | Notes |
|---|---|---|
| **macOS** | Apple Notes + AppleScript are macOS-only | Tested on macOS 14/15 |
| **Apple Notes app** | The destination | Must be launchable by `osascript` |
| **A folder named `Code` in Apple Notes** | Where notes are stored | Create it once (see below) |
| **Node.js** | Runs the Markdown→HTML converter | `node --version` ≥ 14 |
| **Claude Code** | Hosts the skill | The `/applenote` command lives here |

> ℹ️ **iCloud tip:** make sure the **Code** folder lives under your **iCloud** Notes account (not "On My Mac") if you want it to sync to your iPhone and iPad.

---

## Installation

### Option A — one-line installer (recommended)

```bash
git clone https://github.com/Andy-Yablonskii/applenote-claude-skill.git
cd applenote-claude-skill
./install.sh
```

The installer copies the skill to `~/.claude/skills/applenote/` and the converter to `~/.claude/md2html.js`, then verifies Node is available.

### Option B — manual

```bash
# 1. The skill
mkdir -p ~/.claude/skills/applenote
cp skills/applenote/SKILL.md ~/.claude/skills/applenote/SKILL.md

# 2. The converter
cp bin/md2html.js ~/.claude/md2html.js
```

### Create the `Code` folder in Apple Notes (one time)

Open Notes and add a folder named `Code`, **or** run:

```bash
osascript -e 'tell application "Notes" to make new folder with properties {name:"Code"}'
```

To organize by project, create subfolders inside it (also one time):

```bash
osascript -e 'tell application "Notes" to make new folder at folder "Code" with properties {name:"my-project"}'
```

---

## Usage

Inside any Claude Code session, run:

```
/applenote
```

That's it — it summarizes everything so far and files the note automatically.

### Targeting a specific folder or title

```
/applenote my-project        # force the note into the "Code ▸ my-project" subfolder
/applenote "Auth refactor"   # use a custom note title
```

If the argument matches an existing subfolder name, it's used as the destination. Otherwise it's treated as a title and the note goes to the best-matching folder (or the `Code` root).

---

## What a saved note looks like

The generated note follows a consistent, skimmable structure:

```markdown
# Wiring up Stripe webhooks

**Date:** 2026-06-17 · **Dir:** ~/dev/payments-service

## Summary
Added and verified a Stripe webhook endpoint; debugged a signature-
verification failure caused by body parsing. Endpoint now live in staging.

## Key decisions
- Verify signatures with the raw request body (not the parsed JSON) — the
  parsed body changed the bytes and broke the HMAC check.
- Used a single endpoint with an event-type switch rather than one route
  per event, to keep routing simple.

## What was done
- Edited `src/routes/webhooks.ts` — added `/stripe` POST handler
- Added `express.raw({type: 'application/json'})` for that route only
- Ran `stripe listen --forward-to localhost:3000/stripe` — events received
- Verified `checkout.session.completed` updates the order to `paid`

## Open items / next steps
- Add retry/idempotency handling for duplicate event deliveries
- Webhook secret still hardcoded — move to env before production

## References
- Stripe CLI dashboard, `STRIPE_WEBHOOK_SECRET` in `.env.example`
```

---

## Configuration & customization

Everything is plain text — tweak [`skills/applenote/SKILL.md`](skills/applenote/SKILL.md) and reinstall to change behavior:

- **Different destination folder name** — swap `"Code"` for your preferred top-level folder throughout the skill.
- **Different summary sections** — edit the section list in *Step 1* to add/remove headings (e.g. add a "Lessons learned" section).
- **Overwrite instead of append** — change *Step 5* to find an existing note by name and set its `body` rather than `make new note`.
- **Different local archive path** — change `~/.claude/applenote-summaries/` in *Steps 2 & 4*.

The converter ([`bin/md2html.js`](bin/md2html.js)) supports headings, **bold**/*italic*, `inline code`, fenced code blocks, ordered/unordered lists, `- [ ]` checkboxes, tables, blockquotes, horizontal rules, links, and strikethrough.

---

## Repository layout

```
applenote-claude-skill/
├── README.md                 ← you are here
├── LICENSE                   ← MIT
├── install.sh                ← copies skill + converter into ~/.claude
├── skills/
│   └── applenote/
│       └── SKILL.md          ← the skill itself
└── bin/
    └── md2html.js            ← Markdown → Apple Notes HTML converter
```

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `/applenote` isn't recognized | Skill not installed where Claude Code looks | Confirm `~/.claude/skills/applenote/SKILL.md` exists; restart the session |
| Error mentioning folder `Code` | The `Code` folder doesn't exist | Create it (see Installation) |
| Note created but formatting looks off | Markdown feature not supported by converter | Stick to the supported subset, or extend `md2html.js` |
| `node: command not found` | Node.js not installed / not on PATH | Install Node (e.g. via `brew install node`) |
| Nothing happens / Notes didn't open | `osascript` couldn't control Notes | Grant Terminal/Claude Code automation access in System Settings ▸ Privacy & Security ▸ Automation |

---

## Privacy

`applenote` is fully local. Your conversation summary is written to a file on your Mac and inserted into Apple Notes via AppleScript. Nothing is uploaded to any third-party server by this skill. Whatever you put in Apple Notes then syncs through **your own iCloud account**, subject to Apple's terms.

---

## Contributing

Issues and PRs welcome — especially converter improvements (nested lists, images), additional summary templates, and a Linux/Logseq/Obsidian port of the same idea.

## License

[MIT](LICENSE) © Andy Yablonskii
