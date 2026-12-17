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

/**
 * Safe React-only formatter for inline `code`, **bold**, line breaks, and Markdown tables.
 */
export default function RichText({ text, className = '' }) {
  if (!text) return null;
  const lines = String(text).split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const cur = lines[i].trim();
    const next = i + 1 < lines.length ? lines[i + 1].trim() : '';

    if (cur.startsWith('|') && next.startsWith('|') && isSeparatorRow(next)) {
      const headers = parseTableRow(cur);
      const rows = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseTableRow(lines[i]));
        i++;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    const textLines = [];
    while (
      i < lines.length &&
      !(
        lines[i].trim().startsWith('|') &&
        i + 1 < lines.length &&
        lines[i + 1].trim().startsWith('|') &&
        isSeparatorRow(lines[i + 1].trim())
      )
    ) {
      textLines.push(lines[i]);
      i++;
    }
    blocks.push({ type: 'text', lines: textLines });
  }

  return (
    <span className={className ? `rich-text ${className}` : 'rich-text'}>
      {blocks.map((block, bIdx) => {
        if (block.type === 'table') {
          return (
            <span key={bIdx} className="rich-table-wrap">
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
            </span>
          );
        }

        return (
          <span key={bIdx} className="rich-text-block">
            {block.lines.map((ln, lIdx) => (
              <span key={lIdx}>
                {lIdx > 0 && <br />}
                {renderInline(ln)}
              </span>
            ))}
          </span>
        );
      })}
    </span>
  );
}
