const UL_RE = /^[-*•]\s+(.*)$/;
const OL_RE = /^\d+[.)]\s+(.*)$/;
const HEADING_RE = /^(#{3,4})\s+(.*)$/;
const HR_RE = /^-{3,}$/;

/**
 * Parses inline Markdown (`code`, **bold** with nested `code`, and *italic*).
 * Scans character-by-character so `*` inside backticks never breaks surrounding bold spans.
 */
export function parseInlineTokens(text) {
  if (!text) return [];
  const tokens = [];
  let i = 0;
  let plainStart = 0;
  const n = text.length;

  const flushPlain = (endIdx) => {
    if (endIdx > plainStart) {
      tokens.push({ type: 'text', text: text.slice(plainStart, endIdx) });
    }
  };

  const findClosingBold = (from) => {
    let idx = from;
    while (idx < n - 1) {
      if (text[idx] === '`') {
        const closeTick = text.indexOf('`', idx + 1);
        if (closeTick !== -1) {
          idx = closeTick + 1;
          continue;
        }
      }
      if (text[idx] === '*' && text[idx + 1] === '*') {
        return idx;
      }
      idx++;
    }
    return -1;
  };

  const findClosingItalic = (from) => {
    let idx = from;
    while (idx < n) {
      if (text[idx] === '`') {
        const closeTick = text.indexOf('`', idx + 1);
        if (closeTick !== -1) {
          idx = closeTick + 1;
          continue;
        }
      }
      if (text[idx] === '*' && text[idx + 1] !== '*') {
        return idx;
      }
      idx++;
    }
    return -1;
  };

  while (i < n) {
    if (text[i] === '`') {
      const closeIdx = text.indexOf('`', i + 1);
      if (closeIdx !== -1) {
        flushPlain(i);
        tokens.push({ type: 'code', text: text.slice(i + 1, closeIdx) });
        i = closeIdx + 1;
        plainStart = i;
        continue;
      }
    }

    if (text[i] === '*' && text[i + 1] === '*') {
      const closeIdx = findClosingBold(i + 2);
      if (closeIdx !== -1 && closeIdx > i + 2) {
        flushPlain(i);
        tokens.push({
          type: 'bold',
          children: parseInlineTokens(text.slice(i + 2, closeIdx)),
        });
        i = closeIdx + 2;
        plainStart = i;
        continue;
      }
    }

    if (
      text[i] === '*' &&
      text[i + 1] !== '*' &&
      text[i + 1] !== ' ' &&
      (i === 0 || !/\w/.test(text[i - 1]))
    ) {
      const closeIdx = findClosingItalic(i + 1);
      if (closeIdx !== -1 && closeIdx > i + 1 && text[closeIdx - 1] !== ' ') {
        flushPlain(i);
        tokens.push({
          type: 'italic',
          children: parseInlineTokens(text.slice(i + 1, closeIdx)),
        });
        i = closeIdx + 1;
        plainStart = i;
        continue;
      }
    }

    i++;
  }

  flushPlain(n);
  return tokens;
}

/**
 * Splits a Markdown table row into trimmed cells while respecting `|`,
 * `\|`, and pipes inside inline `` `...` `` spans.
 */
export function parseTableRow(line) {
  let trimmed = line.trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|') && !trimmed.endsWith('\\|')) {
    trimmed = trimmed.slice(0, -1);
  }

  const cells = [];
  let cur = '';
  let inBacktick = false;

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === '\\' && trimmed[i + 1] === '|' && !inBacktick) {
      cur += '|';
      i++;
      continue;
    }
    if (ch === '`') {
      inBacktick = !inBacktick;
      cur += ch;
      continue;
    }
    if (ch === '|' && !inBacktick) {
      cells.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

export function isSeparatorRow(line) {
  const cells = parseTableRow(line);
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

export function parseRichBlocks(text) {
  if (!text) return [];
  const rawLines = String(text).split('\n');
  const blocks = [];
  let i = 0;

  while (i < rawLines.length) {
    const trimmed = rawLines[i].trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const codeLines = [];
      i++;
      while (i < rawLines.length && !rawLines[i].trim().startsWith('```')) {
        codeLines.push(rawLines[i]);
        i++;
      }
      if (i < rawLines.length) i++;
      blocks.push({ type: 'code', lines: codeLines });
      continue;
    }

    const headingMatch = trimmed.match(HEADING_RE);
    if (headingMatch) {
      blocks.push({ type: 'heading', level: headingMatch[1].length, text: headingMatch[2].trim() });
      i++;
      continue;
    }

    if (HR_RE.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    const next = i + 1 < rawLines.length ? rawLines[i + 1].trim() : '';
    if (trimmed.startsWith('|') && next.startsWith('|') && isSeparatorRow(next)) {
      const headers = parseTableRow(trimmed);
      const rows = [];
      i += 2;
      while (i < rawLines.length && rawLines[i].trim().startsWith('|')) {
        rows.push(parseTableRow(rawLines[i]));
        i++;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    if (UL_RE.test(trimmed)) {
      const items = [];
      while (i < rawLines.length) {
        const m = rawLines[i].trim().match(UL_RE);
        if (!m) break;
        items.push(m[1]);
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    if (OL_RE.test(trimmed)) {
      const items = [];
      while (i < rawLines.length) {
        const m = rawLines[i].trim().match(OL_RE);
        if (!m) break;
        items.push(m[1]);
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    const paraLines = [];
    while (i < rawLines.length) {
      const cur = rawLines[i].trim();
      const nxt = i + 1 < rawLines.length ? rawLines[i + 1].trim() : '';
      if (
        !cur ||
        cur.startsWith('```') ||
        HEADING_RE.test(cur) ||
        HR_RE.test(cur) ||
        (cur.startsWith('|') && nxt.startsWith('|') && isSeparatorRow(nxt)) ||
        UL_RE.test(cur) ||
        OL_RE.test(cur)
      ) {
        break;
      }
      paraLines.push(rawLines[i]);
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'p', lines: paraLines });
    }
  }

  return blocks;
}
