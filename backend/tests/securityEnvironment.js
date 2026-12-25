const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { spawn, execFileSync } = require('node:child_process');
const { randomBytes } = require('node:crypto');

const BACKEND_DIR = path.resolve(__dirname, '..');
const PORT = 3002;
const BASE_URL = `http://127.0.0.1:${PORT}`;

let testDir;
let server;
let testJwtSecret;

async function start() {
  await new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(PORT, () => probe.close(resolve));
  });

  testDir = fs.mkdtempSync(
    path.join(os.tmpdir(), 'moviedex-security-')
  );

  testJwtSecret = randomBytes(32).toString('hex');

  const env = {
    ...process.env,
    PORT: String(PORT),
    DB_FILE: path.join(testDir, 'database.sqlite'),
    NODE_ENV: 'test',
    JWT_SECRET: testJwtSecret
  };

  execFileSync(
    process.execPath,
    [path.join(BACKEND_DIR, 'seed.js')],
    { cwd: testDir, env, stdio: 'inherit', timeout: 30000 }
  );

  server = spawn(
    process.execPath,
    [path.join(BACKEND_DIR, 'server.js')],
    { cwd: testDir, env, stdio: ['ignore', 'pipe', 'pipe'] }
  );

  await new Promise((resolve, reject) => {
    let output = '';
    const timer = setTimeout(
      () => reject(new Error('Security server startup timed out')),
      15000
    );

    function fail(err) {
      clearTimeout(timer);
      reject(err);
    }

    server.once('error', fail);
    server.once('exit', code => {
      fail(new Error(`Security server exited: ${code}`));
    });

    server.stderr.on('data', data => {
      console.error(data.toString());
    });

    server.stdout.on('data', data => {
      output += data.toString();

      if (
        output.includes(`Server is running on http://localhost:${PORT}`) &&
        output.includes('Movie deletion trigger is ready.')
      ) {
        clearTimeout(timer);
        resolve();
      }
    });
  });

  console.log('Isolated security server is ready.');
}

async function stop() {
  if (
    server && server.pid &&
    server.exitCode === null &&
    server.signalCode === null
  ) {
    await new Promise(resolve => {
      const timer = setTimeout(() => {
        server.kill('SIGKILL');
      }, 3000);

      server.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });

      server.kill('SIGTERM');
    });
  }

  if (testDir) {
    fs.rmSync(testDir, { recursive: true, force: true });
  }

  console.log('Security test environment cleaned up.');
}

module.exports = {
  BASE_URL,
  start,
  stop,
  getTestJwtSecret: () => testJwtSecret
};
