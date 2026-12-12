import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { Client } from 'pg';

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

function resolvePgBinaries(): { initdb: string; pgCtl: string } | null {
  const pkgDirs = [
    path.resolve(process.cwd(), 'node_modules/@embedded-postgres/windows-x64/native/bin'),
    path.resolve(process.cwd(), 'node_modules/@embedded-postgres/linux-x64/native/bin'),
    path.resolve(process.cwd(), 'node_modules/@embedded-postgres/darwin-arm64/native/bin'),
  ];
  for (const binDir of pkgDirs) {
    const ext = process.platform === 'win32' ? '.exe' : '';
    const initdb = path.join(binDir, `initdb${ext}`);
    const pgCtl = path.join(binDir, `pg_ctl${ext}`);
    if (fs.existsSync(initdb) && fs.existsSync(pgCtl)) {
      return { initdb, pgCtl };
    }
  }
  return null;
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
    const bins = resolvePgBinaries();
    if (!bins) {
      throw new Error('PostgreSQL binaries not found and TEST_DATABASE_URL is not running.');
    }

    const pgDir = path.resolve(process.cwd(), '.pgdata-test');
    if (fs.existsSync(path.join(pgDir, 'postmaster.pid'))) {
      try {
        execFileSync(bins.pgCtl, ['-D', pgDir, '-m', 'immediate', 'stop'], { stdio: 'ignore' });
      } catch {
        // Ignore stale pid stop error
      }
    }
    fs.rmSync(pgDir, { recursive: true, force: true });

    const pwFile = path.join(os.tmpdir(), `vybe-pg-pw-${Date.now()}.txt`);
    fs.writeFileSync(pwFile, `${TEST_PASSWORD}\n`, 'utf8');

    try {
      execFileSync(
        bins.initdb,
        [
          `--pgdata=${pgDir}`,
          '--auth=password',
          `--username=${TEST_USER}`,
          `--pwfile=${pwFile}`,
          '--encoding=UTF8',
          '--locale=C',
        ],
        { stdio: 'pipe' },
      );
    } finally {
      fs.rmSync(pwFile, { force: true });
    }

    const logFile = path.join(pgDir, 'postgres.log');
    execFileSync(
      bins.pgCtl,
      ['-D', pgDir, '-l', logFile, '-o', `-p ${TEST_PORT}`, 'start'],
      { stdio: 'ignore' },
    );

    const client = new Client({
      host: '127.0.0.1',
      port: TEST_PORT,
      user: TEST_USER,
      password: TEST_PASSWORD,
      database: 'postgres',
    });
    await client.connect();
    await client.query(`CREATE DATABASE ${TEST_DB}`);
    await client.end();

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
    const bins = resolvePgBinaries();
    if (bins && fs.existsSync(managedPgDir)) {
      try {
        execFileSync(bins.pgCtl, ['-D', managedPgDir, '-m', 'immediate', 'stop'], {
          stdio: 'ignore',
          timeout: 5000,
        });
      } catch {
        // Ignore stop errors
      }
    }
    try {
      fs.rmSync(managedPgDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
    managedPgDir = null;
  }
}
