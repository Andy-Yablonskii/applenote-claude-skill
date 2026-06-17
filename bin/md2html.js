#!/usr/bin/env node
// Markdown to Apple Notes HTML converter
// Reads a .md file and outputs HTML suitable for Apple Notes

const fs = require('fs');
const path = process.argv[2];

if (!path) {
  console.error('Usage: node md2html.js <file.md>');
  process.exit(1);
}

let md;
try {
  md = fs.readFileSync(path, 'utf8');
} catch (e) {
  console.error(`Cannot read file: ${path}`);
  process.exit(1);
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function convertInline(text) {
  // Code spans (backticks) - must be done before other inline formatting
  text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
  // Bold+italic ***text*** or ___text___
  text = text.replace(/\*\*\*(.+?)\*\*\*/g, '<b><i>$1</i></b>');
  text = text.replace(/___(.+?)___/g, '<b><i>$1</i></b>');
  // Bold **text** or __text__
  text = text.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  text = text.replace(/__(.+?)__/g, '<b>$1</b>');
  // Italic *text* or _text_ (but not inside words with underscores)
  text = text.replace(/\*(.+?)\*/g, '<i>$1</i>');
  text = text.replace(/(?<!\w)_(.+?)_(?!\w)/g, '<i>$1</i>');
  // Links [text](url)
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  // Strikethrough ~~text~~
  text = text.replace(/~~(.+?)~~/g, '<s>$1</s>');
  return text;
}

const lines = md.split('\n');
let html = '';
let inCodeBlock = false;
let codeBlockContent = '';
let codeBlockLang = '';
let inTable = false;
let tableRows = [];
let inList = false;
let listType = ''; // 'ul' or 'ol'
let listItems = [];

function flushList() {
  if (inList && listItems.length > 0) {
    html += `<${listType}>\n`;
    for (const item of listItems) {
      html += `  <li>${convertInline(item)}</li>\n`;
    }
    html += `</${listType}>\n`;
    listItems = [];
    inList = false;
    listType = '';
  }
}

function flushTable() {
  if (inTable && tableRows.length > 0) {
    html += '<table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;">\n';
    for (let i = 0; i < tableRows.length; i++) {
      // Skip separator rows (|---|---|)
      if (/^\|[\s\-:]+\|$/.test(tableRows[i].trim())) continue;
      const cells = tableRows[i].split('|').filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
      const tag = i === 0 ? 'th' : 'td';
      html += '  <tr>';
      for (const cell of cells) {
        html += `<${tag}>${convertInline(cell.trim())}</${tag}>`;
      }
      html += '</tr>\n';
    }
    html += '</table>\n';
    tableRows = [];
    inTable = false;
  }
}

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];

  // Code blocks
  if (line.trim().startsWith('```')) {
    if (!inCodeBlock) {
      flushList();
      flushTable();
      inCodeBlock = true;
      codeBlockLang = line.trim().slice(3).trim();
      codeBlockContent = '';
    } else {
      html += `<pre><code>${escapeHtml(codeBlockContent.trimEnd())}</code></pre>\n`;
      inCodeBlock = false;
    }
    continue;
  }

  if (inCodeBlock) {
    codeBlockContent += line + '\n';
    continue;
  }

  // Table rows
  if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
    flushList();
    inTable = true;
    tableRows.push(line.trim());
    continue;
  } else if (inTable) {
    flushTable();
  }

  // Headings
  const headingMatch = line.match(/^(#{1,6})\s+(.+)/);
  if (headingMatch) {
    flushList();
    const level = headingMatch[1].length;
    const text = convertInline(headingMatch[2]);
    html += `<h${level}>${text}</h${level}>\n`;
    continue;
  }

  // Horizontal rules
  if (/^(\*{3,}|-{3,}|_{3,})\s*$/.test(line.trim())) {
    flushList();
    html += '<hr>\n';
    continue;
  }

  // Blockquotes
  if (line.trim().startsWith('> ')) {
    flushList();
    const quoteText = convertInline(line.trim().slice(2));
    html += `<blockquote>${quoteText}</blockquote>\n`;
    continue;
  }

  // Unordered list items
  const ulMatch = line.match(/^(\s*)[*\-+]\s+(.*)/);
  if (ulMatch) {
    if (!inList || listType !== 'ul') {
      flushList();
      inList = true;
      listType = 'ul';
    }
    listItems.push(ulMatch[2]);
    continue;
  }

  // Ordered list items
  const olMatch = line.match(/^(\s*)\d+\.\s+(.*)/);
  if (olMatch) {
    if (!inList || listType !== 'ol') {
      flushList();
      inList = true;
      listType = 'ol';
    }
    listItems.push(olMatch[2]);
    continue;
  }

  // Checkbox items
  const checkMatch = line.match(/^(\s*)-\s+\[([ xX])\]\s+(.*)/);
  if (checkMatch) {
    if (!inList || listType !== 'ul') {
      flushList();
      inList = true;
      listType = 'ul';
    }
    const checked = checkMatch[2] !== ' ';
    const icon = checked ? '☑' : '☐';
    listItems.push(`${icon} ${checkMatch[3]}`);
    continue;
  }

  // Empty line
  if (line.trim() === '') {
    flushList();
    html += '<br>\n';
    continue;
  }

  // Regular paragraph
  flushList();
  html += `<p>${convertInline(line)}</p>\n`;
}

// Flush remaining
flushList();
flushTable();
if (inCodeBlock) {
  html += `<pre><code>${escapeHtml(codeBlockContent.trimEnd())}</code></pre>\n`;
}

process.stdout.write(html);
