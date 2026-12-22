import { tokenizeJavaLines } from './javaTokenizer';

function renderTokens(tokens) {
  if (!tokens || tokens.length === 0) return '\u00A0';
  return tokens.map((tok, idx) => {
    if (tok.type === 'plain') {
      return <span key={idx}>{tok.text}</span>;
    }
    return (
      <span key={idx} className={`tok-${tok.type}`}>
        {tok.text}
      </span>
    );
  });
}

/**
 * Tokenize a single line of Java code into safe React span elements.
 */
export function highlightJavaLine(line) {
  const [tokens] = tokenizeJavaLines([line]);
  return renderTokens(tokens);
}

/**
 * Tokenize an array of Java lines while tracking multiline block comments and text blocks.
 */
export function highlightJavaLines(lines) {
  return tokenizeJavaLines(lines).map(renderTokens);
}
