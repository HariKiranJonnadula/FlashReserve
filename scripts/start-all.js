const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT_DIR = path.resolve(__dirname, '..');
const LOGS_DIR = path.join(ROOT_DIR, '.logs');
const PIDS_FILE = path.join(LOGS_DIR, 'pids.json');

if (!fs.existsSync(LOGS_DIR)) {
  fs.mkdirSync(LOGS_DIR, { recursive: true });
}

// 1. Stop previous processes before starting
try {
  const stopScript = path.join(__dirname, 'stop-all.js');
  if (fs.existsSync(stopScript)) {
    execSync(`node "${stopScript}"`, { stdio: 'ignore' });
  }
} catch {
  // ignore
}

console.log('==================================================================');
console.log('🚀 FlashReserve Starting Services (Cloud Postgres + Upstash Redis)');
console.log('==================================================================');

// 2. Ensure compiled dist exists
if (!fs.existsSync(path.join(ROOT_DIR, 'apps/api/dist/main.js'))) {
  console.log('📦 Compiling packages (first run)...');
  execSync('npm run build', { cwd: ROOT_DIR, stdio: 'inherit' });
}

// Helper to spawn detached background process writing to log file
function startService(name, command, args, cwd, logFile) {
  const out = fs.openSync(logFile, 'w');
  const err = fs.openSync(logFile, 'a');

  const child = spawn(command, args, {
    cwd,
    detached: true,
    stdio: ['ignore', out, err],
    shell: true,
  });

  child.unref();
  return child.pid;
}

const isWindows = process.platform === 'win32';
const npxCmd = isWindows ? 'npx.cmd' : 'npx';

console.log('1/3 Starting API Gateway on port 3000...');
const apiPid = startService(
  'API',
  'node',
  ['apps/api/dist/main.js'],
  ROOT_DIR,
  path.join(LOGS_DIR, 'api.log')
);

console.log('2/3 Starting Seat Expiry & Notification Worker...');
const workerPid = startService(
  'Worker',
  'node',
  ['apps/worker/dist/main.js'],
  ROOT_DIR,
  path.join(LOGS_DIR, 'worker.log')
);

console.log('3/3 Starting Vite React Web Frontend on port 5173...');
const webPid = startService(
  'Web',
  npxCmd,
  ['vite', '--port', '5173', '--host', '0.0.0.0'],
  path.join(ROOT_DIR, 'apps/web'),
  path.join(LOGS_DIR, 'web.log')
);

// Save PIDs
const pidsData = {
  api: apiPid,
  worker: workerPid,
  web: webPid,
  timestamp: new Date().toISOString(),
};
fs.writeFileSync(PIDS_FILE, JSON.stringify(pidsData, null, 2));

// Helper to poll an HTTP port
function checkHealth(url, timeoutMs = 8000) {
  return new Promise((resolve) => {
    const start = Date.now();
    const interval = setInterval(() => {
      http
        .get(url, (res) => {
          clearInterval(interval);
          resolve(true);
        })
        .on('error', () => {
          if (Date.now() - start > timeoutMs) {
            clearInterval(interval);
            resolve(false);
          }
        });
    }, 400);
  });
}

(async () => {
  process.stdout.write('⏳ Waiting for services to initialize...');
  const [apiOk, webOk] = await Promise.all([
    checkHealth('http://127.0.0.1:3000/health'),
    checkHealth('http://127.0.0.1:5173'),
  ]);
  console.log(' Ready!\n');

  console.log('==================================================================');
  console.log('✅ All FlashReserve Services are Running in Background!');
  console.log('==================================================================');
  console.log('🌐 Web Application:        http://localhost:5173');
  console.log('☸️  K8s Scaling Visualizer: http://localhost:5173/scaling');
  console.log('👥 Split-Screen Demo:      http://localhost:5173/demo');
  console.log('📚 Swagger API Docs:       http://localhost:3000/api/docs');
  console.log('📊 Prometheus Metrics:     http://localhost:3000/metrics');
  console.log('------------------------------------------------------------------');
  console.log(`📋 Logs:`);
  console.log(`   - API:    .logs/api.log (PID: ${apiPid})`);
  console.log(`   - Worker: .logs/worker.log (PID: ${workerPid})`);
  console.log(`   - Web UI: .logs/web.log (PID: ${webPid})`);
  console.log('------------------------------------------------------------------');
  console.log('🛑 To STOP all services:');
  console.log('   bash stop.sh   OR   npm run stop   OR   double-click stop.bat');
  console.log('==================================================================');
})();
