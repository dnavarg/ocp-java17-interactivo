const WANDBOX_URL = 'https://wandbox.org/api/compile.json';
const LOCAL_RUNNER_URL = 'http://127.0.0.1:3001/compile';

const DEFAULT_IMPORTS = [
  'import java.util.*;',
  'import java.util.function.*;',
  'import java.util.stream.*;',
  'import java.util.concurrent.*;',
  'import java.nio.file.*;',
  'import java.io.*;',
  'import java.time.*;',
];

const TOP_LEVEL_TYPE_RE =
  /^\s*(?:(?:public|abstract|final|sealed|non-sealed)\s+)*(?:class|interface|record|enum)\s+([A-Za-z_]\w*)/gm;

/**
 * Prepares free-form Java 17 code for compilation in prog.java.
 * Handles bare snippets, multi-type declarations, and classes with/without main().
 */
export function prepareJavaSource(rawCode) {
  const lines = rawCode.replace(/\r\n/g, '\n').split('\n');
  const userImports = [];
  const bodyLines = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('package ')) {
      // Single-file runner compiles in default package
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

  const matches = [...body.matchAll(TOP_LEVEL_TYPE_RE)];
  const hasTopLevelType = matches.length > 0;

  if (!hasTopLevelType) {
    const fullSource = [
      importHeader,
      'public class prog {',
      '    public static void main(String[] args) throws Exception {',
      body
        .split('\n')
        .map((l) => `        ${l}`)
        .join('\n'),
      '    }',
      '}',
    ].join('\n');

    return {
      fullSource,
      lineOffset: importSet.size + 2,
    };
  }

  // Strip top-level `public` so multiple types compile cleanly inside prog.java
  const sanitizedBody = body.replace(
    /^(\s*)public\s+((?:(?:abstract|final|sealed|non-sealed)\s+)*(?:class|interface|record|enum)\b)/gm,
    '$1$2',
  );

  const hasMain = /\bstatic\s+void\s+main\s*\(\s*String(?:\[\]|\.\.\.)\s+\w+\s*\)/.test(
    sanitizedBody,
  );
  const hasProgClass = matches.some((m) => m[1] === 'prog');

  if (hasProgClass && hasMain) {
    return {
      fullSource: `${importHeader}\n${sanitizedBody}`,
      lineOffset: importSet.size,
    };
  }

  // Find which class declares main(), if any
  let mainClassName = null;
  if (hasMain) {
    for (let i = 0; i < matches.length; i++) {
      const start = matches[i].index;
      const end = i + 1 < matches.length ? matches[i + 1].index : sanitizedBody.length;
      const slice = sanitizedBody.slice(start, end);
      if (/\bstatic\s+void\s+main\s*\(/.test(slice)) {
        mainClassName = matches[i][1];
        break;
      }
    }
  }

  const progEntry = mainClassName
    ? `public class prog {\n    public static void main(String[] args) throws Exception {\n        ${mainClassName}.main(args);\n    }\n}`
    : `public class prog {\n    public static void main(String[] args) {\n        System.out.println("Compiled successfully (Java 17)");\n    }\n}`;

  return {
    fullSource: `${importHeader}\n${sanitizedBody}\n\n${progEntry}`,
    lineOffset: importSet.size,
  };
}

/**
 * Compiles and executes Java 17 code via Wandbox (cloud) or local JDK runner.
 */
export async function compileAndRunJava(rawCode, { mode = 'cloud' } = {}) {
  const { fullSource } = prepareJavaSource(rawCode);
  const startedAt = performance.now();

  if (mode === 'local') {
    const res = await fetch(LOCAL_RUNNER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: fullSource }),
    });
    if (!res.ok) {
      throw new Error(`Local runner HTTP ${res.status}`);
    }
    const data = await res.json();
    return {
      ...data,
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
  });

  if (!res.ok) {
    throw new Error(`Wandbox API HTTP ${res.status}`);
  }

  const data = await res.json();
  const compilerError = (data.compiler_error || data.compiler_message || '').trim();
  const stdout = (data.program_output || '').trimEnd();
  const stderr = (data.program_error || '').trimEnd();
  const exitCode = Number(data.status ?? (compilerError ? 1 : 0));
  const compiled = compilerError.length === 0 && (exitCode === 0 || stdout.length > 0 || stderr.length > 0);

  return {
    ok: compiled && exitCode === 0 && stderr.length === 0,
    compiled,
    exitCode,
    compilerError,
    stdout,
    stderr,
    durationMs: Math.round(performance.now() - startedAt),
    engine: 'Nube (OpenJDK --release 17)',
  };
}
