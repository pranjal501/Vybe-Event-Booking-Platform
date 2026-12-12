import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';

const TEST_PORT = 5434;
const TEST_USER = 'vybe';
const TEST_PASSWORD = 'vybe_dev_password';
const TEST_DB = 'vybe_test_db';

let managedPgDir: string | null = null;

function isPortOpen(port: number, host = '127.0.0.1'): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(500);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => {
      resolve(false);
    });
    socket.connect(port, host);
  });
}

function getPgCtlPath(): string | null {
  const candidates = [
    path.resolve(
      process.cwd(),
      'node_modules/@embedded-postgres/windows-x64/native/bin/pg_ctl.exe',
    ),
    path.resolve(
      process.cwd(),
      'node_modules/@embedded-postgres/linux-x64/native/bin/pg_ctl',
    ),
    path.resolve(
      process.cwd(),
      'node_modules/@embedded-postgres/darwin-arm64/native/bin/pg_ctl',
    ),
  ];
  return candidates.find((p) => fs.existsSync(p)) ?? null;
}

export async function setup() {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET =
    process.env.JWT_SECRET || 'vybe-test-jwt-secret-key-minimum-32-chars';
  process.env.JWT_EXPIRES_IN = '1d';
  process.env.CORS_ORIGIN = 'http://localhost:5173';

  const testUrl =
    process.env.TEST_DATABASE_URL ||
    `postgresql://${TEST_USER}:${TEST_PASSWORD}@127.0.0.1:${TEST_PORT}/${TEST_DB}?schema=public`;

  process.env.DATABASE_URL = testUrl;

  const alreadyRunning = await isPortOpen(TEST_PORT);
  if (!alreadyRunning && !process.env.TEST_DATABASE_URL_EXTERNAL) {
    const pgDir = path.resolve(process.cwd(), '.pgdata-test');
    const pgCtl = getPgCtlPath();

    if (fs.existsSync(path.join(pgDir, 'postmaster.pid')) && pgCtl) {
      try {
        execFileSync(pgCtl, ['-D', pgDir, '-m', 'immediate', 'stop'], { stdio: 'ignore' });
      } catch {
        // Ignore stale pid cleanup errors
      }
    }

    fs.rmSync(pgDir, { recursive: true, force: true });

    const pgInstance = new EmbeddedPostgres({
      databaseDir: pgDir,
      user: TEST_USER,
      password: TEST_PASSWORD,
      port: TEST_PORT,
      persistent: true,
      initdbFlags: ['--encoding=UTF8', '--locale=C'],
      onLog: () => {},
    });

    await pgInstance.initialise();
    await pgInstance.start();
    await pgInstance.createDatabase(TEST_DB);
    managedPgDir = pgDir;
  }

  execSync('npx prisma migrate deploy', {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: testUrl },
    stdio: 'pipe',
  });
}

export async function teardown() {
  if (managedPgDir) {
    const pgCtl = getPgCtlPath();
    if (pgCtl && fs.existsSync(managedPgDir)) {
      try {
        execFileSync(pgCtl, ['-D', managedPgDir, '-m', 'immediate', 'stop'], {
          stdio: 'ignore',
          timeout: 5000,
        });
      } catch {
        // Ignore stop errors during teardown
      }
    }
    try {
      fs.rmSync(managedPgDir, { recursive: true, force: true });
    } catch {
      // Ignore Windows file lock cleanup if any
    }
    managedPgDir = null;
  }
}
