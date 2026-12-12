import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { Client } from 'pg';

const DEV_PORT = 5432;
const DEV_USER = 'vybe';
const DEV_PASSWORD = 'vybe_dev_password';
const DEV_DB = 'vybe_db';

function resolvePgBinaries() {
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
  throw new Error('PostgreSQL binaries not found in node_modules');
}

function isPortOpen(port: number): Promise<boolean> {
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
    socket.once('error', () => resolve(false));
    socket.connect(port, '127.0.0.1');
  });
}

async function main() {
  const action = process.argv[2] || 'start';
  const pgDir = path.resolve(process.cwd(), '.pgdata-dev');
  const bins = resolvePgBinaries();

  if (action === 'stop') {
    if (fs.existsSync(path.join(pgDir, 'postmaster.pid'))) {
      execFileSync(bins.pgCtl, ['-D', pgDir, '-m', 'fast', 'stop'], { stdio: 'inherit' });
    } else {
      console.info('Local PostgreSQL dev server is not running.');
    }
    return;
  }

  if (await isPortOpen(DEV_PORT)) {
    console.info(`PostgreSQL already listening on 127.0.0.1:${DEV_PORT}`);
    return;
  }

  const isInitialized = fs.existsSync(path.join(pgDir, 'PG_VERSION'));
  if (!isInitialized) {
    const pwFile = path.join(os.tmpdir(), `vybe-dev-pw-${Date.now()}.txt`);
    fs.writeFileSync(pwFile, `${DEV_PASSWORD}\n`, 'utf8');
    try {
      execFileSync(
        bins.initdb,
        [
          `--pgdata=${pgDir}`,
          '--auth=password',
          `--username=${DEV_USER}`,
          `--pwfile=${pwFile}`,
          '--encoding=UTF8',
          '--locale=C',
        ],
        { stdio: 'inherit' },
      );
    } finally {
      fs.rmSync(pwFile, { force: true });
    }
  }

  const logFile = path.join(pgDir, 'postgres.log');
  execFileSync(
    bins.pgCtl,
    ['-D', pgDir, '-l', logFile, '-o', `-p ${DEV_PORT}`, 'start'],
    { stdio: 'inherit' },
  );

  const client = new Client({
    host: '127.0.0.1',
    port: DEV_PORT,
    user: DEV_USER,
    password: DEV_PASSWORD,
    database: 'postgres',
  });
  await client.connect();
  const dbCheck = await client.query(`SELECT 1 FROM pg_database WHERE datname = $1`, [DEV_DB]);
  if (dbCheck.rowCount === 0) {
    await client.query(`CREATE DATABASE ${DEV_DB}`);
  }
  await client.end();

  const dbUrl = `postgresql://${DEV_USER}:${DEV_PASSWORD}@127.0.0.1:${DEV_PORT}/${DEV_DB}?schema=public`;
  execSync('npx prisma migrate deploy', {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: dbUrl },
    stdio: 'inherit',
  });
  console.info(`PostgreSQL dev ready at ${dbUrl}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
