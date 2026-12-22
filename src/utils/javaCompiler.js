const GODBOLT_URL = 'https://godbolt.org/api/compiler/java2100/compile';
const WANDBOX_URL = 'https://wandbox.org/api/compile.json';
const LOCAL_RUNNER_URL = 'http://127.0.0.1:3001/compile';

const MAX_CACHE_ENTRIES = 50;
const RESULT_CACHE = new Map();

const BASE_DEFAULT_IMPORTS = [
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
];

const JDBC_SYMBOL_RE =
  /\b(?:Connection|DriverManager|Statement|PreparedStatement|CallableStatement|ResultSet|SQLException|Savepoint|Types|TYPE_SCROLL_|CONCUR_)\b/;

const TYPE_DECL_RE =
  /^(?:@[A-Za-z_]\w*(?:\s*\([^)]*\))?\s+)*(?:(?:public|private|protected|abstract|final|static|sealed|non-sealed)\s+)*(?:class|interface|record|enum)\s+([A-Za-z_]\w*)/;

const MAIN_SIG_RE =
  /\b(?:public\s+static|static\s+public)\s+void\s+main\s*\(\s*String(?:\s*\[\s*\]|\s*\.\.\.)?\s+\w+(?:\s*\[\s*\]\s*)?\)/;

const METHOD_DECL_RE =
  /^(?:@[A-Za-z_]\w*(?:\s*\([^)]*\))?\s+)*(?:(?:public|private|protected|static|final|abstract|synchronized|native|strictfp)\s+)*(?:<[^>{};]+>\s+)?[A-Za-z_][\w.<>\[\]?,\s]*\s+[A-Za-z_]\w*\s*\([^;{}]*\)\s*(?:throws\s+[^{};]+)?\{/;

/**
 * Splits raw user Java source into leading package/import declarations and body entries
 * while tracking comments, string literals, and text blocks so embedded `import`/`package`
 * text is never misparsed, and out-of-order `package` after `import`/code is preserved for javac.
 */
function splitHeaderAndBody(rawCode) {
  const lines = rawCode.replace(/\r\n/g, '\n').split('\n');
  const userImports = [];
  const bodyEntries = [];

  let state = 'code'; // 'code' | 'block_comment' | 'textblock' | 'string' | 'char'
  let seenImportOrCode = false;

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    const trimmed = line.trim();
    const startsInCode = state === 'code';

    // Scan line to compute state at end of line
    let i = 0;
    const n = line.length;
    while (i < n) {
      const ch = line[i];
      const next = line[i + 1];

      if (state === 'block_comment') {
        if (ch === '*' && next === '/') {
          state = 'code';
          i += 2;
        } else {
          i++;
        }
        continue;
      }

      if (state === 'textblock') {
        if (ch === '\\') {
          i += 2;
        } else if (line.startsWith('"""', i)) {
          state = 'code';
          i += 3;
        } else {
          i++;
        }
        continue;
      }

      if (state === 'string' || state === 'char') {
        const quote = state === 'string' ? '"' : "'";
        if (ch === '\\') {
          i += 2;
        } else if (ch === quote) {
          state = 'code';
          i++;
        } else {
          i++;
        }
        continue;
      }

      // state === 'code'
      if (ch === '/' && next === '/') {
        break;
      }
      if (ch === '/' && next === '*') {
        state = 'block_comment';
        i += 2;
        continue;
      }
      if (ch === '"' && line.startsWith('"""', i)) {
        state = 'textblock';
        i += 3;
        continue;
      }
      if (ch === '"' || ch === "'") {
        state = ch === '"' ? 'string' : 'char';
        i++;
        continue;
      }
      i++;
    }

    if (state === 'string' || state === 'char') {
      state = 'code';
    }

    if (startsInCode && !seenImportOrCode && /^package\s+[A-Za-z_][\w.]*\s*;$/.test(trimmed)) {
      continue;
    }

    if (
      startsInCode &&
      /^import\s+(?:static\s+)?[A-Za-z_][\w.*]*\s*;$/.test(trimmed)
    ) {
      userImports.push(trimmed);
      seenImportOrCode = true;
      continue;
    }

    if (startsInCode && trimmed.length > 0 && !trimmed.startsWith('//') && !trimmed.startsWith('/*')) {
      seenImportOrCode = true;
    }

    bodyEntries.push({ text: line, origLine: idx + 1 });
  }

  while (bodyEntries.length > 0 && bodyEntries[0].text.trim() === '') {
    bodyEntries.shift();
  }
  while (bodyEntries.length > 0 && bodyEntries[bodyEntries.length - 1].text.trim() === '') {
    bodyEntries.pop();
  }

  return { userImports, bodyEntries };
}

/**
 * Strips comments/strings/text-blocks for structural analysis while tracking brace depth.
 * Returns depth-0 type declarations and a masked source string.
 */
function analyzeJavaStructure(source) {
  const n = source.length;
  let i = 0;
  let depth = 0;
  let activeType = null;
  const topTypes = [];
  const maskedChars = new Array(n).fill(' ');

  let state = 'code'; // 'code' | 'line_comment' | 'block_comment' | 'string' | 'char' | 'textblock'

  while (i < n) {
    const ch = source[i];
    const next = source[i + 1];

    if (state === 'line_comment') {
      if (ch === '\n') {
        maskedChars[i] = '\n';
        state = 'code';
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
      }
      i++;
      continue;
    }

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
    }

    if (depth === 0 && !activeType) {
      const prevCh = i > 0 ? source[i - 1] : '';
      const atLineBoundary = i === 0 || prevCh === '\n' || prevCh === ';' || prevCh === '}';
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

function hasTopLevelMethodDecl(masked) {
  let depth = 0;
  let buffer = '';

  for (const rawLn of masked.split('\n')) {
    const trimmed = rawLn.trim();
    if (depth === 0) {
      if (!trimmed) {
        buffer = '';
      } else {
        buffer = buffer ? `${buffer} ${trimmed}` : trimmed;
        if (METHOD_DECL_RE.test(buffer)) {
          return true;
        }
        if (buffer.includes(';') || buffer.includes('{')) {
          buffer = '';
        }
      }
    } else {
      buffer = '';
    }

    for (const ch of rawLn) {
      if (ch === '{') depth++;
      else if (ch === '}') depth = Math.max(0, depth - 1);
    }
  }
  return false;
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

function getLineNumberForIndex(str, idx) {
  let count = 0;
  for (let i = 0; i < idx && i < str.length; i++) {
    if (str[i] === '\n') count++;
  }
  return count;
}

function buildLineMap(importCount, prefixLines, bodyEntries, startEntryIdx = 0) {
  const lineMap = new Map();
  const baseLine = importCount + prefixLines;
  for (let k = startEntryIdx; k < bodyEntries.length; k++) {
    lineMap.set(baseLine + (k - startEntryIdx) + 1, bodyEntries[k].origLine);
  }
  return lineMap;
}

/**
 * Prepares free-form Java 17 code for single-file compilation.
 * Uses package-private `class prog` placed first so Godbolt (example.java),
 * Wandbox (prog.java), and single-JVM `java --source 17 prog.java` all execute cleanly.
 */
export function prepareJavaSource(rawCode) {
  const { userImports, bodyEntries } = splitHeaderAndBody(rawCode);
  const body = bodyEntries.map((e) => e.text).join('\n');

  const defaults = [...BASE_DEFAULT_IMPORTS];
  if (JDBC_SYMBOL_RE.test(body)) {
    defaults.push('import java.sql.*;');
  }

  const importSet = new Set([...defaults, ...userImports]);
  const importHeader = Array.from(importSet).join('\n');

  const { topTypes, masked } = analyzeJavaStructure(body);

  // Case 1: No top-level type declarations -> bare methods or bare statements
  if (topTypes.length === 0) {
    const looksLikeMethod = hasTopLevelMethodDecl(masked);

    if (looksLikeMethod) {
      const hasMain = MAIN_SIG_RE.test(masked);
      const indented = bodyEntries.map((e) => `    ${e.text}`).join('\n');
      const mainStub = hasMain
        ? ''
        : '\n    public static void main(String[] args) {\n        System.out.println("Compiled successfully (Java 17)");\n    }';
      return {
        fullSource: `${importHeader}\nclass prog {\n${indented}${mainStub}\n}`,
        lineOffset: importSet.size + 1,
        lineMap: buildLineMap(importSet.size, 1, bodyEntries, 0),
      };
    }

    const indented = bodyEntries.map((e) => `        ${e.text}`).join('\n');
    return {
      fullSource: [
        importHeader,
        'class prog {',
        '    public static void main(String[] args) throws Exception {',
        indented,
        '    }',
        '}',
      ].join('\n'),
      lineOffset: importSet.size + 2,
      lineMap: buildLineMap(importSet.size, 2, bodyEntries, 0),
    };
  }

  // Case 2: Has top-level types. Check for trailing loose statements/methods outside any type.
  const lastTypeEnd = topTypes[topTypes.length - 1].end;
  const trailingRaw = body.slice(lastTypeEnd).trim();
  const trailingMasked = masked.slice(lastTypeEnd).trim();
  const typesCode = stripTopLevelPublicModifiers(body.slice(0, lastTypeEnd), topTypes);

  if (trailingMasked.length > 0 && !MAIN_SIG_RE.test(masked.slice(0, lastTypeEnd))) {
    const trailingHasMain = MAIN_SIG_RE.test(trailingMasked);
    const trailingIsMethod = trailingHasMain || hasTopLevelMethodDecl(trailingMasked);
    const trailingStartChar = body.indexOf(trailingRaw, lastTypeEnd);
    const trailingStartEntryIdx = getLineNumberForIndex(body, trailingStartChar >= 0 ? trailingStartChar : lastTypeEnd);
    const typeEntries = bodyEntries.slice(0, trailingStartEntryIdx);
    const trailingEntries = bodyEntries.slice(trailingStartEntryIdx);

    let progWrapper;
    let trailingPrefixLines;
    if (trailingIsMethod) {
      const indentedTrailing = trailingRaw
        .split('\n')
        .map((l) => `    ${l}`)
        .join('\n');
      const mainStub = trailingHasMain
        ? ''
        : '\n    public static void main(String[] args) {\n        System.out.println("Compiled successfully (Java 17)");\n    }';
      progWrapper = `class prog {\n${indentedTrailing}${mainStub}\n}`;
      trailingPrefixLines = 1;
    } else {
      const indentedTrailing = trailingRaw
        .split('\n')
        .map((l) => `        ${l}`)
        .join('\n');
      progWrapper = [
        'class prog {',
        '    public static void main(String[] args) throws Exception {',
        indentedTrailing,
        '    }',
        '}',
      ].join('\n');
      trailingPrefixLines = 2;
    }

    const wrapperLineCount = progWrapper.split('\n').length;
    const lineMap = new Map();
    for (let k = 0; k < trailingEntries.length; k++) {
      lineMap.set(importSet.size + trailingPrefixLines + k + 1, trailingEntries[k].origLine);
    }
    for (let k = 0; k < typeEntries.length; k++) {
      lineMap.set(importSet.size + wrapperLineCount + 1 + k + 1, typeEntries[k].origLine);
    }

    return {
      fullSource: `${importHeader}\n${progWrapper}\n\n${typesCode}`,
      lineOffset: importSet.size + wrapperLineCount + 1,
      lineMap,
    };
  }

  const sanitizedBody = stripTopLevelPublicModifiers(body, topTypes);
  const progType = topTypes.find((t) => t.name === 'prog');
  const progHasMain = progType
    ? MAIN_SIG_RE.test(masked.slice(progType.start, progType.end))
    : false;

  if (progType && progHasMain && topTypes[0].name === 'prog') {
    return {
      fullSource: `${importHeader}\n${sanitizedBody}`,
      lineOffset: importSet.size,
      lineMap: buildLineMap(importSet.size, 0, bodyEntries, 0),
    };
  }

  // Avoid duplicate `prog` if user declared `class prog` without main or not first
  let finalBody = sanitizedBody;
  if (progType) {
    finalBody = finalBody.replace(/\bprog\b/g, 'UserProg');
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
    ? `class prog {\n    public static void main(String[] args) throws Exception {\n        ${mainClassName}.main(args);\n    }\n}`
    : `class prog {\n    public static void main(String[] args) {\n        System.out.println("Compiled successfully (Java 17)");\n    }\n}`;

  const entryLines = progEntry.split('\n').length;
  return {
    fullSource: `${importHeader}\n${progEntry}\n\n${finalBody}`,
    lineOffset: importSet.size + entryLines + 1,
    lineMap: buildLineMap(importSet.size, entryLines + 1, bodyEntries, 0),
  };
}

export function remapCompilerLines(text, lineOffsetOrMap, maybeLineMap) {
  if (!text) return text;
  const clean = text.replace(/\x1B\[[0-9;]*m/g, '');
  const lineMap =
    lineOffsetOrMap instanceof Map
      ? lineOffsetOrMap
      : maybeLineMap instanceof Map
        ? maybeLineMap
        : null;
  const lineOffset = typeof lineOffsetOrMap === 'number' ? lineOffsetOrMap : 0;

  if (!lineOffset && !lineMap) return clean;
  return clean.replace(/(?:(?:\/app\/)?example\.java|prog\.java|<source>):(\d+):/g, (_, ln) => {
    const num = Number(ln);
    const mapped = lineMap?.get(num);
    const adjusted = mapped ?? Math.max(1, num - lineOffset);
    return `line ${adjusted}:`;
  });
}

function setCachedResult(key, value) {
  if (RESULT_CACHE.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = RESULT_CACHE.keys().next().value;
    RESULT_CACHE.delete(oldestKey);
  }
  RESULT_CACHE.set(key, value);
}

async function runWithGodbolt(fullSource, lineOffset, lineMap, signal, startedAt) {
  const res = await fetch(GODBOLT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      source: fullSource,
      options: {
        userArguments: '--release 17',
        compilerOptions: { executorRequest: true },
        executeParameters: { args: [], stdin: '' },
      },
    }),
    signal,
  });

  if (!res.ok) {
    throw new Error(`Godbolt API HTTP ${res.status}`);
  }

  const data = await res.json();
  const buildCode = data.buildResult?.code ?? data.code ?? 1;
  const compiled = buildCode === 0;
  const buildStderr = (data.buildResult?.stderr || [])
    .map((l) => l.text)
    .join('\n')
    .trim();
  const stdout = (data.stdout || [])
    .map((l) => l.text)
    .join('\n')
    .trimEnd();
  const stderr = (data.stderr || [])
    .map((l) => l.text)
    .join('\n')
    .trimEnd();
  const exitCode = Number(data.code ?? (compiled ? 0 : 1));
  const remappedBuildMsg = remapCompilerLines(buildStderr, lineOffset, lineMap);

  return {
    ok: compiled && exitCode === 0,
    compiled,
    exitCode,
    compilerError: compiled ? '' : remappedBuildMsg,
    compilerWarning: compiled && remappedBuildMsg ? remappedBuildMsg : '',
    stdout,
    stderr: compiled ? stderr : '',
    durationMs: Math.round(performance.now() - startedAt),
    engine: 'Nube rápida (Godbolt Java 17)',
  };
}

async function runWithWandbox(fullSource, lineOffset, lineMap, signal, startedAt) {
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

  const compiled =
    rawCompilerMsg.length === 0 ||
    (hasExplicitStatus &&
      (exitCode === 0 || stdout.length > 0 || stderr.length > 0) &&
      !/\berror:/i.test(rawCompilerMsg));

  const remappedMsg = remapCompilerLines(rawCompilerMsg, lineOffset, lineMap);

  return {
    ok: compiled && exitCode === 0,
    compiled,
    exitCode,
    compilerError: compiled ? '' : remappedMsg,
    compilerWarning: compiled && remappedMsg ? remappedMsg : '',
    stdout,
    stderr,
    durationMs: Math.round(performance.now() - startedAt),
    engine: 'Nube fallback (Wandbox Java 17)',
  };
}

/**
 * Compiles and executes Java 17 code via Godbolt (primary, ~1.5s), Wandbox (fallback),
 * or local JDK runner, with bounded in-memory caching.
 */
export async function compileAndRunJava(rawCode, { mode = 'cloud', signal } = {}) {
  const { fullSource, lineOffset, lineMap } = prepareJavaSource(rawCode);
  const cacheKey = `${mode}:${fullSource}`;

  const cached = RESULT_CACHE.get(cacheKey);
  if (cached) {
    return {
      ...cached,
      durationMs: 0,
      engine: cached.engine.includes('(caché)') ? cached.engine : `${cached.engine} (caché)`,
    };
  }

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
    const result = {
      ...data,
      compilerError: remapCompilerLines(data.compilerError || '', lineOffset, lineMap),
      compilerWarning: remapCompilerLines(data.compilerWarning || '', lineOffset, lineMap),
      durationMs: Math.round(performance.now() - startedAt),
      engine: 'Local JDK (javac 17)',
    };
    setCachedResult(cacheKey, result);
    return result;
  }

  let result;
  try {
    result = await runWithGodbolt(fullSource, lineOffset, lineMap, signal, startedAt);
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    result = await runWithWandbox(fullSource, lineOffset, lineMap, signal, startedAt);
  }

  setCachedResult(cacheKey, result);
  return result;
}
