import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const PORT = 3001;
const MAX_BODY_BYTES = 128 * 1024;

const ALLOWED_ORIGINS = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'https://dnavarg.github.io',
]);

const FIRST_CLASS_PROG_RE =
  /^(?:\s*(?:import\s+[^;]+;|\/\/[^\n]*|\/\*[\s\S]*?\*\/)\s*)*(?:public\s+)?class\s+prog\b/;

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (origin) {
    if (!ALLOWED_ORIGINS.has(origin)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Origin not allowed' }));
      return;
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }

  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method !== 'POST' || req.url !== '/compile') {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
    return;
  }

  let body = '';
  let byteLength = 0;
  try {
    for await (const chunk of req) {
      byteLength += chunk.length;
      if (byteLength > MAX_BODY_BYTES) {
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Payload too large (max 128 KB)' }));
        return;
      }
      body += chunk;
    }
  } catch (err) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: err.message }));
    return;
  }

  let tempDir = null;
  try {
    const parsed = JSON.parse(body);
    const code = parsed?.code;
    if (typeof code !== 'string' || code.trim().length === 0) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid or empty "code" string' }));
      return;
    }

    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ocp-java-'));
    const sourcePath = path.join(tempDir, 'prog.java');
    await fs.writeFile(sourcePath, code, 'utf8');

    // Fast path: single-JVM JEP 330 execution when `class prog` is the first class
    if (FIRST_CLASS_PROG_RE.test(code)) {
      try {
        const { stdout, stderr } = await execFileAsync(
          'java',
          ['-Dfile.encoding=UTF-8', '--source', '17', 'prog.java'],
          { cwd: tempDir, timeout: 5000 },
        );
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            ok: true,
            compiled: true,
            exitCode: 0,
            compilerError: '',
            compilerWarning: '',
            stdout: stdout.trimEnd(),
            stderr: stderr.trimEnd(),
          }),
        );
        return;
      } catch (err) {
        const timedOut = Boolean(err.killed || err.signal === 'SIGTERM' || err.code === 'ETIMEDOUT');
        const stderrText = (err.stderr || err.message || '').trim();
        const isCompileError =
          !timedOut && /prog\.java:\d+:\s*error:|error: compilation failed/i.test(stderrText);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            ok: false,
            compiled: !isCompileError,
            exitCode: typeof err.code === 'number' ? err.code : 1,
            compilerError: isCompileError ? stderrText : '',
            compilerWarning: '',
            stdout: (err.stdout || '').trimEnd(),
            stderr: timedOut
              ? 'Tiempo límite excedido (5s). Posible bucle infinito.'
              : isCompileError
                ? ''
                : stderrText,
          }),
        );
        return;
      }
    }

    // Standard 2-step fallback when another class precedes `prog`
    let compilerWarning = '';
    try {
      const { stderr: javacWarn } = await execFileAsync(
        'javac',
        ['-encoding', 'UTF-8', '--release', '17', 'prog.java'],
        { cwd: tempDir, timeout: 5000 },
      );
      compilerWarning = (javacWarn || '').trim();
    } catch (err) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: false,
          compiled: false,
          exitCode: 1,
          compilerError: (err.stderr || err.message || '').trim(),
          compilerWarning: '',
          stdout: '',
          stderr: '',
        }),
      );
      return;
    }

    try {
      const { stdout, stderr } = await execFileAsync(
        'java',
        ['-Dfile.encoding=UTF-8', 'prog'],
        { cwd: tempDir, timeout: 5000 },
      );
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: true,
          compiled: true,
          exitCode: 0,
          compilerError: '',
          compilerWarning,
          stdout: stdout.trimEnd(),
          stderr: stderr.trimEnd(),
        }),
      );
    } catch (err) {
      const timedOut = Boolean(err.killed || err.signal === 'SIGTERM' || err.code === 'ETIMEDOUT');
      const errMsg = timedOut
        ? 'Tiempo límite excedido (5s). Posible bucle infinito.'
        : (err.stderr || err.message || '').trimEnd();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: false,
          compiled: true,
          exitCode: typeof err.code === 'number' ? err.code : 1,
          compilerError: '',
          compilerWarning,
          stdout: (err.stdout || '').trimEnd(),
          stderr: errMsg,
        }),
      );
    }
  } catch (err) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: err.message }));
  } finally {
    if (tempDir) {
      await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    }
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Local Java 17 runner listening on http://127.0.0.1:${PORT}/compile`);
});
