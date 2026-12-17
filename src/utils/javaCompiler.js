const WANDBOX_URL = 'https://wandbox.org/api/compile.json';
const LOCAL_RUNNER_URL = 'http://127.0.0.1:3001/compile';

const DEFAULT_IMPORTS = [
  'import java.util.*;',
  'import java.util.function.*;',
  'import java.util.stream.*;',
  'import java.util.concurrent.*;',
  'import java.util.concurrent.atomic.*;',
  'import java.util.concurrent.locks.*;',
  'import java.nio.file.*;',
  'import java.nio.charset.*;',
  'import java.io.*;',
  'import java.time.*;',
  'import java.time.format.*;',
  'import java.time.temporal.*;',
  'import java.text.*;',
  'import java.sql.*;',
];

const TYPE_DECL_RE =
  /^(?:(?:public|private|protected|abstract|final|static|sealed|non-sealed)\s+)*(?:class|interface|record|enum)\s+([A-Za-z_]\w*)/;

const MAIN_SIG_RE =
  /\b(?:(?:public|private|protected)\s+)?static\s+(?:(?:public|private|protected)\s+)?void\s+main\s*\(\s*String(?:\s*\[\s*\]|\s*\.\.\.)?\s+\w+(?:\s*\[\s*\])?\s*\)/;

const METHOD_DECL_RE =
  /^(?:(?:public|private|protected|static|final|abstract|synchronized|native|strictfp)\s+)*(?:<[^>{};]+>\s+)?[A-Za-z_][\w.<>\[\]?,\s]*\s+[A-Za-z_]\w*\s*\([^;{}]*\)\s*(?:throws\s+[^{};]+)?\{/;

/**
 * Strips comments/strings/text-blocks for structural analysis while tracking brace depth.
 * Returns depth-0 type declarations and any trailing loose code after the last depth-0 type.
 */
function analyzeJavaStructure(source) {
  const n = source.length;
  let i = 0;
  let depth = 0;
  let lineStart = 0;
  let activeType = null;
  const topTypes = [];
  const lineDepthAtStart = [];
  const maskedChars = new Array(n).fill(' ');

  let state = 'code'; // 'code' | 'line_comment' | 'block_comment' | 'string' | 'char' | 'textblock'

  while (i < n) {
    const ch = source[i];
    const next = source[i + 1];

    if (i === lineStart) {
      lineDepthAtStart.push({ pos: i, depth });
    }

    if (state === 'line_comment') {
      if (ch === '\n') {
        maskedChars[i] = '\n';
        state = 'code';
        lineStart = i + 1;
      }
      i++;
      continue;
    }

    if (state === 'block_comment') {
      if (ch === '*' && next === '/') {
        i += 2;
        state = 'code';
        continue;
      }
      if (ch === '\n') {
        maskedChars[i] = '\n';
        lineStart = i + 1;
      }
      i++;
      continue;
    }

    if (state === 'textblock') {
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === '"' && source.slice(i, i + 3) === '"""') {
        i += 3;
        state = 'code';
        continue;
      }
      if (ch === '\n') {
        maskedChars[i] = '\n';
        lineStart = i + 1;
      }
      i++;
      continue;
    }

    if (state === 'string' || state === 'char') {
      const quote = state === 'string' ? '"' : "'";
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === quote) {
        state = 'code';
      } else if (ch === '\n') {
        maskedChars[i] = '\n';
        state = 'code';
        lineStart = i + 1;
      }
      i++;
      continue;
    }

    // Normal code state
    if (ch === '/' && next === '/') {
      state = 'line_comment';
      i += 2;
      continue;
    }
    if (ch === '/' && next === '*') {
      state = 'block_comment';
      i += 2;
      continue;
    }
    if (ch === '"' && source.slice(i, i + 3) === '"""') {
      state = 'textblock';
      i += 3;
      continue;
    }
    if (ch === '"') {
      state = 'string';
      i++;
      continue;
    }
    if (ch === "'") {
      state = 'char';
      i++;
      continue;
    }

    maskedChars[i] = ch;
    if (ch === '{') {
      if (depth === 0 && activeType && activeType.openBrace === -1) {
        activeType.openBrace = i;
      }
      depth++;
    } else if (ch === '}') {
      depth = Math.max(0, depth - 1);
      if (depth === 0 && activeType && activeType.openBrace !== -1) {
        activeType.end = i + 1;
        topTypes.push(activeType);
        activeType = null;
      }
    } else if (ch === '\n') {
      lineStart = i + 1;
    }

    // Detect depth-0 type declaration at the start of a statement/line
    if (depth === 0 && !activeType) {
      const atLineBoundary = i === 0 || source[i - 1] === '\n' || source[i - 1] === ';';
      if (atLineBoundary) {
        const rest = source.slice(i).replace(/^\s+/, '');
        const wsOffset = source.slice(i).length - rest.length;
        const m = rest.match(TYPE_DECL_RE);
        if (m) {
          activeType = {
            name: m[1],
            start: i + wsOffset,
            openBrace: -1,
            end: -1,
          };
        }
      }
    }

    i++;
  }

  return {
    topTypes,
    masked: maskedChars.join(''),
  };
}

function stripTopLevelPublicModifiers(code, topTypes) {
  let out = '';
  let cursor = 0;
  for (const t of topTypes) {
    out += code.slice(cursor, t.start);
    const headerEnd = t.openBrace >= 0 ? t.openBrace : t.end;
    const header = code.slice(t.start, headerEnd).replace(/\bpublic\s+/g, '');
    out += header + code.slice(headerEnd, t.end);
    cursor = t.end;
  }
  out += code.slice(cursor);
  return out;
}

/**
 * Prepares free-form Java 17 code for compilation in prog.java.
 * Handles bare snippets, bare methods, multi-type declarations, mixed types+statements, and main() variants.
 */
export function prepareJavaSource(rawCode) {
  const lines = rawCode.replace(/\r\n/g, '\n').split('\n');
  const userImports = [];
  const bodyLines = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('package ')) {
      continue;
    }
    if (trimmed.startsWith('import ')) {
      userImports.push(trimmed);
    } else {
      bodyLines.push(line);
    }
  }

  const importSet = new Set([...DEFAULT_IMPORTS, ...userImports]);
  const importHeader = Array.from(importSet).join('\n');
  const body = bodyLines.join('\n').trim();

  const { topTypes, masked } = analyzeJavaStructure(body);

  // Case 1: No top-level type declarations -> either bare methods or bare statements
  if (topTypes.length === 0) {
    const looksLikeMethod = body
      .split('\n')
      .some((ln) => METHOD_DECL_RE.test(ln.trim()));

    if (looksLikeMethod) {
      const hasMain = MAIN_SIG_RE.test(masked);
      const indented = body
        .split('\n')
        .map((l) => `    ${l}`)
        .join('\n');
      const mainStub = hasMain
        ? ''
        : '\n    public static void main(String[] args) {\n        System.out.println("Compiled successfully (Java 17)");\n    }';
      return {
        fullSource: `${importHeader}\npublic class prog {\n${indented}${mainStub}\n}`,
        lineOffset: importSet.size + 1,
      };
    }

    const indented = body
      .split('\n')
      .map((l) => `        ${l}`)
      .join('\n');
    return {
      fullSource: [
        importHeader,
        'public class prog {',
        '    public static void main(String[] args) throws Exception {',
        indented,
        '    }',
        '}',
      ].join('\n'),
      lineOffset: importSet.size + 2,
    };
  }

  // Case 2: Has top-level types. Check for trailing loose statements outside any type.
  const lastTypeEnd = topTypes[topTypes.length - 1].end;
  const trailing = body.slice(lastTypeEnd).trim();
  const typesCode = stripTopLevelPublicModifiers(body.slice(0, lastTypeEnd), topTypes);

  if (trailing.length > 0 && !MAIN_SIG_RE.test(masked.slice(0, lastTypeEnd))) {
    const indentedTrailing = trailing
      .split('\n')
      .map((l) => `        ${l}`)
      .join('\n');
    return {
      fullSource: `${importHeader}\n${typesCode}\n\npublic class prog {\n    public static void main(String[] args) throws Exception {\n${indentedTrailing}\n    }\n}`,
      lineOffset: importSet.size,
    };
  }

  const sanitizedBody = stripTopLevelPublicModifiers(body, topTypes);
  const progType = topTypes.find((t) => t.name === 'prog');
  const progHasMain = progType ? MAIN_SIG_RE.test(masked.slice(progType.start, progType.end)) : false;

  if (progType && progHasMain) {
    // Restore `public` on prog class so it's the public entry point
    const withPublicProg = sanitizedBody.replace(
      /\bclass\s+prog\b/,
      'public class prog',
    );
    return {
      fullSource: `${importHeader}\n${withPublicProg}`,
      lineOffset: importSet.size,
    };
  }

  // If user defined `class prog` without main, rename it to avoid duplicate class `prog`
  let finalBody = sanitizedBody;
  if (progType && !progHasMain) {
    finalBody = finalBody.replace(/\bclass\s+prog\b/, 'class UserProg');
  }

  let mainClassName = null;
  for (const t of topTypes) {
    const slice = masked.slice(t.start, t.end);
    if (MAIN_SIG_RE.test(slice)) {
      mainClassName = t.name === 'prog' ? 'UserProg' : t.name;
      break;
    }
  }

  const progEntry = mainClassName
    ? `public class prog {\n    public static void main(String[] args) throws Exception {\n        ${mainClassName}.main(args);\n    }\n}`
    : `public class prog {\n    public static void main(String[] args) {\n        System.out.println("Compiled successfully (Java 17)");\n    }\n}`;

  return {
    fullSource: `${importHeader}\n${finalBody}\n\n${progEntry}`,
    lineOffset: importSet.size,
  };
}

function remapCompilerLines(text, lineOffset) {
  if (!text || !lineOffset) return text;
  return text.replace(/prog\.java:(\d+):/g, (_, ln) => {
    const adjusted = Math.max(1, Number(ln) - lineOffset);
    return `line ${adjusted}:`;
  });
}

/**
 * Compiles and executes Java 17 code via Wandbox (cloud) or local JDK runner.
 */
export async function compileAndRunJava(rawCode, { mode = 'cloud', signal } = {}) {
  const { fullSource, lineOffset } = prepareJavaSource(rawCode);
  const startedAt = performance.now();

  if (mode === 'local') {
    const res = await fetch(LOCAL_RUNNER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: fullSource }),
      signal,
    });
    if (!res.ok) {
      throw new Error(`Local runner HTTP ${res.status}`);
    }
    const data = await res.json();
    return {
      ...data,
      compilerError: remapCompilerLines(data.compilerError || '', lineOffset),
      compilerWarning: remapCompilerLines(data.compilerWarning || '', lineOffset),
      durationMs: Math.round(performance.now() - startedAt),
      engine: 'Local JDK (javac 17)',
    };
  }

  const res = await fetch(WANDBOX_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      compiler: 'openjdk-jdk-21+35',
      'compiler-option-raw': '--release\n17',
      code: fullSource,
    }),
    signal,
  });

  if (!res.ok) {
    throw new Error(`Wandbox API HTTP ${res.status}`);
  }

  const data = await res.json();
  const rawCompilerMsg = (data.compiler_error || data.compiler_message || '').trim();
  const stdout = (data.program_output || '').trimEnd();
  const stderr = (data.program_error || '').trimEnd();
  const hasExplicitStatus = data.status !== undefined && data.status !== null && data.status !== '';
  const exitCode = hasExplicitStatus ? Number(data.status) : (rawCompilerMsg ? 1 : 0);

  // Separate fatal compilation errors from non-fatal compiler warnings
  const compiled =
    rawCompilerMsg.length === 0 ||
    (hasExplicitStatus && (exitCode === 0 || stdout.length > 0 || stderr.length > 0) && !/\berror:/i.test(rawCompilerMsg));

  const remappedMsg = remapCompilerLines(rawCompilerMsg, lineOffset);

  return {
    ok: compiled && exitCode === 0,
    compiled,
    exitCode,
    compilerError: compiled ? '' : remappedMsg,
    compilerWarning: compiled && remappedMsg ? remappedMsg : '',
    stdout,
    stderr,
    durationMs: Math.round(performance.now() - startedAt),
    engine: 'Nube (OpenJDK --release 17)',
  };
}
