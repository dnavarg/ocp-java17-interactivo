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
  /(\/\/.*$|"""|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|@[A-Za-z_]\w*|\b\d+(?:_\d+)*(?:\.\d+)?[lLfFdD]?\b|\b[A-Za-z_][\w-]*\b)/;

/**
 * Tokenize a single line of Java code into safe React span elements.
 */
export function highlightJavaLine(line) {
  if (!line) return '\u00A0';

  const parts = line.split(TOKEN_RE);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('//')) {
      return (
        <span key={idx} className="tok-comment">
          {part}
        </span>
      );
    }
    if (part === '"""' || part.startsWith('"') || part.startsWith("'")) {
      return (
        <span key={idx} className="tok-string">
          {part}
        </span>
      );
    }
    if (part.startsWith('@')) {
      return (
        <span key={idx} className="tok-annotation">
          {part}
        </span>
      );
    }
    if (/^\d/.test(part)) {
      return (
        <span key={idx} className="tok-number">
          {part}
        </span>
      );
    }
    if (JAVA_KEYWORDS.has(part)) {
      return (
        <span key={idx} className="tok-keyword">
          {part}
        </span>
      );
    }
    if (/^[A-Z][A-Za-z0-9_]*$/.test(part)) {
      return (
        <span key={idx} className="tok-type">
          {part}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}
