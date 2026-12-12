import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const PORT = 3001;

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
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
  for await (const chunk of req) {
    body += chunk;
  }

  let tempDir = null;
  try {
    const { code } = JSON.parse(body);
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ocp-java-'));
    const sourcePath = path.join(tempDir, 'prog.java');
    await fs.writeFile(sourcePath, code, 'utf8');

    try {
      await execFileAsync('javac', ['--release', '17', 'prog.java'], {
        cwd: tempDir,
        timeout: 5000,
      });
    } catch (err) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: false,
          compiled: false,
          exitCode: 1,
          compilerError: (err.stderr || err.message || '').trim(),
          stdout: '',
          stderr: '',
        }),
      );
      return;
    }

    try {
      const { stdout, stderr } = await execFileAsync('java', ['prog'], {
        cwd: tempDir,
        timeout: 5000,
      });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: !stderr,
          compiled: true,
          exitCode: 0,
          compilerError: '',
          stdout: stdout.trimEnd(),
          stderr: stderr.trimEnd(),
        }),
      );
    } catch (err) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: false,
          compiled: true,
          exitCode: err.code || 1,
          compilerError: '',
          stdout: (err.stdout || '').trimEnd(),
          stderr: (err.stderr || err.message || '').trimEnd(),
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
