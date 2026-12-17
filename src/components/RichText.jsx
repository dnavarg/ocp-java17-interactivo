import { highlightJavaLines } from '../utils/javaHighlight';

const INLINE_RE = /(`[^`]+`|\*\*[^*]+\*\*)/g;

function renderInline(text) {
  if (!text) return null;
  const parts = text.split(INLINE_RE);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code key={idx} className="inline-code">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}

function parseTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.replace(/\\\|/g, '|').trim());
}

function isSeparatorRow(line) {
  const cells = parseTableRow(line);
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

const UL_RE = /^[-*•]\s+(.*)$/;
const OL_RE = /^\d+[.)]\s+(.*)$/;

/**
 * Safe React-only formatter for inline `code`, **bold**, line breaks,
 * fenced code blocks, lists, paragraphs, and Markdown tables.
 */
export default function RichText({ text, className = '', inline = false }) {
  if (!text) return null;
  const rawLines = String(text).split('\n');

  if (inline) {
    return (
      <span className={className ? `rich-text ${className}` : 'rich-text'}>
        {rawLines.map((ln, lIdx) => (
          <span key={lIdx}>
            {lIdx > 0 && <br />}
            {renderInline(ln)}
          </span>
        ))}
      </span>
    );
  }

  const blocks = [];
  let i = 0;

  while (i < rawLines.length) {
    const trimmed = rawLines[i].trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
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

    // Markdown table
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

    // Unordered list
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

    // Ordered list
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

    // Paragraph (stop at blank line, fence, table, or list)
    const paraLines = [];
    while (i < rawLines.length) {
      const cur = rawLines[i].trim();
      const nxt = i + 1 < rawLines.length ? rawLines[i + 1].trim() : '';
      if (
        !cur ||
        cur.startsWith('```') ||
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

  return (
    <div className={className ? `rich-content ${className}` : 'rich-content'}>
      {blocks.map((block, bIdx) => {
        if (block.type === 'code') {
          const highlighted = highlightJavaLines(block.lines);
          return (
            <div key={bIdx} className="code-frame rich-code-block">
              {highlighted.map((tokens, idx) => (
                <div key={idx} className="code-line">
                  <code className="line-text">{tokens}</code>
                </div>
              ))}
            </div>
          );
        }

        if (block.type === 'table') {
          return (
            <div key={bIdx} className="rich-table-wrap">
              <table className="rich-table">
                <thead>
                  <tr>
                    {block.headers.map((h, hIdx) => (
                      <th key={hIdx} scope="col">
                        {renderInline(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx}>{renderInline(cell)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.type === 'ul') {
          return (
            <ul key={bIdx} className="rich-list">
              {block.items.map((item, idx) => (
                <li key={idx}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol key={bIdx} className="rich-list rich-olist">
              {block.items.map((item, idx) => (
                <li key={idx}>{renderInline(item)}</li>
              ))}
            </ol>
          );
        }

        return (
          <p key={bIdx} className="rich-p">
            {block.lines.map((ln, lIdx) => (
              <span key={lIdx}>
                {lIdx > 0 && <br />}
                {renderInline(ln)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
