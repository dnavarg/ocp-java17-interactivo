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

const PLAIN_TOKEN_RE =
  /(@[A-Za-z_]\w*|\bnon-sealed\b|\b0[xX][0-9a-fA-F_]+[lL]?\b|\b0[bB][01_]+[lL]?\b|\b\d+(?:_\d+)*(?:\.\d+(?:_\d+)*)?(?:[eE][+-]?\d+)?[lLfFdD]?\b|\.\d+(?:_\d+)*[fFdD]?\b|\b[A-Za-z_]\w*\b)/;

function tokenizePlainSegment(segment) {
  if (!segment) return [];
  const parts = segment.split(PLAIN_TOKEN_RE);
  const tokens = [];
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('@')) {
      tokens.push({ type: 'annotation', text: part });
    } else if (/^(?:\d|\.\d)/.test(part)) {
      tokens.push({ type: 'number', text: part });
    } else if (JAVA_KEYWORDS.has(part)) {
      tokens.push({ type: 'keyword', text: part });
    } else if (/^[A-Z][A-Za-z0-9_]*$/.test(part)) {
      tokens.push({ type: 'type', text: part });
    } else {
      tokens.push({ type: 'plain', text: part });
    }
  }
  return tokens;
}

function pushToken(tokens, type, text) {
  if (!text) return;
  const last = tokens[tokens.length - 1];
  if (last && last.type === type) {
    last.text += text;
  } else {
    tokens.push({ type, text });
  }
}

/**
 * Stateful line-by-line Java lexer preserving multiline block comments and text blocks ("""...""").
 * Prevents `/*` inside string literals or `//` comments from starting block comments.
 */
export function tokenizeJavaLines(lines) {
  let state = 'code'; // 'code' | 'block_comment' | 'textblock'

  return lines.map((line) => {
    if (!line) return [];

    const tokens = [];
    let i = 0;
    let plainStart = 0;
    const n = line.length;

    const flushPlain = (endIdx) => {
      if (endIdx > plainStart) {
        tokens.push(...tokenizePlainSegment(line.slice(plainStart, endIdx)));
      }
    };

    while (i < n) {
      if (state === 'block_comment') {
        const end = line.indexOf('*/', i);
        if (end === -1) {
          pushToken(tokens, 'comment', line.slice(i));
          i = n;
        } else {
          pushToken(tokens, 'comment', line.slice(i, end + 2));
          i = end + 2;
          plainStart = i;
          state = 'code';
        }
        continue;
      }

      if (state === 'textblock') {
        const ch = line[i];
        if (ch === '\\') {
          const step = i + 1 < n ? 2 : 1;
          pushToken(tokens, 'string', line.slice(i, i + step));
          i += step;
          continue;
        }
        if (line.startsWith('"""', i)) {
          pushToken(tokens, 'string', '"""');
          i += 3;
          plainStart = i;
          state = 'code';
          continue;
        }
        pushToken(tokens, 'string', ch);
        i++;
        continue;
      }

      // state === 'code'
      const ch = line[i];
      const next = line[i + 1];

      if (ch === '/' && next === '/') {
        flushPlain(i);
        pushToken(tokens, 'comment', line.slice(i));
        i = n;
        plainStart = n;
        break;
      }

      if (ch === '/' && next === '*') {
        flushPlain(i);
        const end = line.indexOf('*/', i + 2);
        if (end === -1) {
          pushToken(tokens, 'comment', line.slice(i));
          i = n;
          plainStart = n;
          state = 'block_comment';
        } else {
          pushToken(tokens, 'comment', line.slice(i, end + 2));
          i = end + 2;
          plainStart = i;
        }
        continue;
      }

      if (ch === '"' && line.startsWith('"""', i)) {
        flushPlain(i);
        pushToken(tokens, 'string', '"""');
        i += 3;
        plainStart = i;
        state = 'textblock';
        continue;
      }

      if (ch === '"' || ch === "'") {
        flushPlain(i);
        const quote = ch;
        let j = i + 1;
        while (j < n) {
          if (line[j] === '\\') {
            j += 2;
          } else if (line[j] === quote) {
            j++;
            break;
          } else {
            j++;
          }
        }
        pushToken(tokens, 'string', line.slice(i, j));
        i = j;
        plainStart = i;
        continue;
      }

      i++;
    }

    if (state === 'code') {
      flushPlain(n);
    }

    return tokens;
  });
}
