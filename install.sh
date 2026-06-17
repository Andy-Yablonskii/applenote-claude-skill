#!/usr/bin/env bash
# Installs the applenote Claude Code skill and its Markdown->Apple Notes converter.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CLAUDE_DIR="$HOME/.claude"
SKILL_DEST="$CLAUDE_DIR/skills/applenote"

echo "==> Installing applenote skill..."
mkdir -p "$SKILL_DEST"
cp "$SCRIPT_DIR/skills/applenote/SKILL.md" "$SKILL_DEST/SKILL.md"
echo "    skill   -> $SKILL_DEST/SKILL.md"

echo "==> Installing Markdown -> Apple Notes converter..."
cp "$SCRIPT_DIR/bin/md2html.js" "$CLAUDE_DIR/md2html.js"
echo "    convert -> $CLAUDE_DIR/md2html.js"

echo "==> Checking prerequisites..."
if command -v node >/dev/null 2>&1; then
  echo "    node    -> $(node --version)"
else
  echo "    ⚠️  Node.js not found. Install it (e.g. 'brew install node') before using the skill."
fi

if osascript -e 'tell application "Notes" to exists folder "Code"' 2>/dev/null | grep -q true; then
  echo "    notes   -> 'Code' folder found ✅"
else
  echo "    ⚠️  Apple Notes 'Code' folder not found. Create it with:"
  echo "        osascript -e 'tell application \"Notes\" to make new folder with properties {name:\"Code\"}'"
fi

echo
echo "✅ Done. Open a Claude Code session and run:  /applenote"
