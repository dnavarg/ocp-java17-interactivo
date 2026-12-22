import { highlightJavaLines } from '../utils/javaHighlight';
import { parseInlineTokens, parseRichBlocks } from '../utils/richTextParser';

function renderTokens(tokens, keyPrefix = '') {
  return tokens.map((tok, idx) => {
    const key = `${keyPrefix}${idx}`;
    if (tok.type === 'code') {
      return (
        <code key={key} className="inline-code">
          {tok.text}
        </code>
      );
    }
    if (tok.type === 'bold') {
      return <strong key={key}>{renderTokens(tok.children, `${key}-b-`)}</strong>;
    }
    if (tok.type === 'italic') {
      return <em key={key}>{renderTokens(tok.children, `${key}-i-`)}</em>;
    }
    return tok.text;
  });
}

function renderInline(text) {
  if (!text) return null;
  return renderTokens(parseInlineTokens(text));
}

/**
 * Safe React-only formatter for inline `code`, **bold**, *italic*, line breaks,
 * headings, horizontal rules, fenced code blocks, lists, paragraphs, and Markdown tables.
 */
export default function RichText({ text, className = '', inline = false }) {
  if (!text) return null;

  if (inline) {
    const rawLines = String(text).split('\n');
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

  const blocks = parseRichBlocks(text);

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

        if (block.type === 'heading') {
          return (
            <h4 key={bIdx} className="rich-heading">
              {renderInline(block.text)}
            </h4>
          );
        }

        if (block.type === 'hr') {
          return <hr key={bIdx} className="rich-hr" />;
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
