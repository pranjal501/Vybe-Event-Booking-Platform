import { execSync, spawn } from 'node:child_process';
import path from 'node:path';

const ROOT = process.cwd();
const BACKEND_DIR = path.join(ROOT, 'backend');
const FRONTEND_DIR = path.join(ROOT, 'frontend');

const mode = process.argv[2] || 'e2e';

async function waitForHttp(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Retry until ready
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function runSync(cmd, cwd) {
  execSync(cmd, { cwd, stdio: 'inherit', shell: true });
}

function killTree(proc) {
  if (!proc || !proc.pid) return;
  try {
    if (process.platform === 'win32') {
      execSync(`taskkill /pid ${proc.pid} /f /t`, { stdio: 'ignore' });
    } else {
      proc.kill('SIGTERM');
    }
  } catch {
    // Ignore cleanup errors
  }
}

async function main() {
  let backendProc = null;
  let frontendProc = null;

  try {
    console.info('1) Starting PostgreSQL dev database and applying migrations...');
    runSync('npm.cmd run pg:start', BACKEND_DIR);

    console.info('2) Seeding realistic VYBE database...');
    runSync('npm.cmd run prisma:seed', BACKEND_DIR);

    console.info('3) Starting VYBE backend API server...');
    backendProc = spawn('node', ['dist/server.js'], {
      cwd: BACKEND_DIR,
      stdio: 'ignore',
      env: { ...process.env, PORT: '4000', NODE_ENV: 'development' },
    });
    await waitForHttp('http://127.0.0.1:4000/api/health');

    console.info('4) Starting VYBE frontend preview server...');
    frontendProc = spawn(
      'npx.cmd',
      ['vite', 'preview', '--host', '127.0.0.1', '--port', '5173', '--strictPort'],
      {
        cwd: FRONTEND_DIR,
        stdio: 'ignore',
        shell: true,
      },
    );
    await waitForHttp('http://127.0.0.1:5173');

    if (mode === 'screenshots') {
      console.info('5) Capturing real application screenshots...');
      runSync('node e2e/capture-screenshots.mjs', FRONTEND_DIR);
    } else {
      console.info('5) Running Playwright E2E test suite...');
      runSync('npx.cmd playwright test', FRONTEND_DIR);
    }
  } finally {
    killTree(frontendProc);
    killTree(backendProc);
    await new Promise((r) => setTimeout(r, 400));
    try {
      runSync('npm.cmd run pg:stop', BACKEND_DIR);
    } catch {
      // Ignore stop errors
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
