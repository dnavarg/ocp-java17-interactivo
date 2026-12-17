const JAVA_KEYWORDS = new Set([
  'abstract', 'assert', 'boolean', 'break', 'byte', 'case', 'catch', 'char',
  'class', 'const', 'continue', 'default', 'do', 'double', 'else', 'enum',
  'extends', 'final', 'finally', 'float', 'for', 'goto', 'if', 'implements',
  'import', 'instanceof', 'int', 'interface', 'long', 'module', 'native',
  'new', 'non-sealed', 'opens', 'package', 'permits', 'private', 'protected',
  'provides', 'public', 'record', 'requires', 'return', 'sealed', 'short',
  'static', 'strictfp', 'super', 'switch', 'synchronized', 'this', 'throw',
  'throws', 'transient', 'transitive', 'try', 'uses', 'var', 'void',
  'volatile', 'while', 'yield', 'true', 'false', 'null',
]);

const TOKEN_RE =
  /(\/\/.*$|\/\*[\s\S]*?\*\/|"""|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|@[A-Za-z_]\w*|\bnon-sealed\b|\b0[xX][0-9a-fA-F_]+[lL]?\b|\b0[bB][01_]+[lL]?\b|\b\d+(?:_\d+)*(?:\.\d+(?:_\d+)*)?(?:[eE][+-]?\d+)?[lLfFdD]?\b|\.\d+(?:_\d+)*[fFdD]?\b|\b[A-Za-z_]\w*\b)/;

function highlightCodeSegment(segment, keyPrefix = '') {
  if (!segment) return null;
  const parts = segment.split(TOKEN_RE);
  return parts.map((part, idx) => {
    if (!part) return null;
    const key = `${keyPrefix}${idx}`;
    if (part.startsWith('//') || part.startsWith('/*')) {
      return (
        <span key={key} className="tok-comment">
          {part}
        </span>
      );
    }
    if (part === '"""' || part.startsWith('"') || part.startsWith("'")) {
      return (
        <span key={key} className="tok-string">
          {part}
        </span>
      );
    }
    if (part.startsWith('@')) {
      return (
        <span key={key} className="tok-annotation">
          {part}
        </span>
      );
    }
    if (/^(?:\d|\.\d)/.test(part)) {
      return (
        <span key={key} className="tok-number">
          {part}
        </span>
      );
    }
    if (JAVA_KEYWORDS.has(part)) {
      return (
        <span key={key} className="tok-keyword">
          {part}
        </span>
      );
    }
    if (/^[A-Z][A-Za-z0-9_]*$/.test(part)) {
      return (
        <span key={key} className="tok-type">
          {part}
        </span>
      );
    }
    return <span key={key}>{part}</span>;
  });
}

/**
 * Tokenize a single line of Java code into safe React span elements.
 */
export function highlightJavaLine(line) {
  if (!line) return '\u00A0';
  return highlightCodeSegment(line);
}

/**
 * Tokenize an array of Java lines while tracking multiline block comments across lines.
 */
export function highlightJavaLines(lines) {
  let inBlockComment = false;

  return lines.map((line) => {
    if (!line) return '\u00A0';

    if (!inBlockComment && !line.includes('/*')) {
      return highlightCodeSegment(line);
    }

    const out = [];
    let pos = 0;
    let chunkIdx = 0;

    while (pos < line.length) {
      if (inBlockComment) {
        const end = line.indexOf('*/', pos);
        if (end === -1) {
          out.push(
            <span key={`bc-${chunkIdx++}`} className="tok-comment">
              {line.slice(pos)}
            </span>,
          );
          pos = line.length;
        } else {
          out.push(
            <span key={`bc-${chunkIdx++}`} className="tok-comment">
              {line.slice(pos, end + 2)}
            </span>,
          );
          pos = end + 2;
          inBlockComment = false;
        }
      } else {
        const start = line.indexOf('/*', pos);
        if (start === -1) {
          out.push(...highlightCodeSegment(line.slice(pos), `c-${chunkIdx++}-`));
          pos = line.length;
        } else {
          if (start > pos) {
            out.push(...highlightCodeSegment(line.slice(pos, start), `c-${chunkIdx++}-`));
          }
          const end = line.indexOf('*/', start + 2);
          if (end === -1) {
            out.push(
              <span key={`bc-${chunkIdx++}`} className="tok-comment">
                {line.slice(start)}
              </span>,
            );
            pos = line.length;
            inBlockComment = true;
          } else {
            out.push(
              <span key={`bc-${chunkIdx++}`} className="tok-comment">
                {line.slice(start, end + 2)}
              </span>,
            );
            pos = end + 2;
          }
        }
      }
    }

    return out;
  });
}
