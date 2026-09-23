const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const LOGS_DIR = path.join(ROOT_DIR, '.logs');
const PIDS_FILE = path.join(LOGS_DIR, 'pids.json');
const isWindows = process.platform === 'win32';

console.log('==================================================================');
console.log('🛑 Stopping All FlashReserve Services...');
console.log('==================================================================');

// 1. Kill tracked PIDs from pids.json
if (fs.existsSync(PIDS_FILE)) {
  try {
    const pids = JSON.parse(fs.readFileSync(PIDS_FILE, 'utf-8'));
    for (const [key, pid] of Object.entries(pids)) {
      if (typeof pid === 'number') {
        try {
          if (isWindows) {
            execSync(`taskkill /F /T /PID ${pid}`, { stdio: 'ignore' });
          } else {
            process.kill(pid, 'SIGKILL');
          }
        } catch {
          // Process might already be stopped
        }
      }
    }
    fs.unlinkSync(PIDS_FILE);
  } catch {
    // ignore
  }
}

// 2. Cross-platform fallback: Free Port 3000 and Port 5173
function freePort(port) {
  try {
    if (isWindows) {
      const output = execSync(`netstat -ano`, { encoding: 'utf-8' });
      const lines = output.split('\n');
      const pids = new Set();
      for (const line of lines) {
        if (line.includes(`:${port} `) && line.includes('LISTENING')) {
          const parts = line.trim().split(/\s+/);
          const pid = parts[parts.length - 1];
          if (pid && pid !== '0') {
            pids.add(pid);
          }
        }
      }
      for (const pid of pids) {
        try {
          execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore' });
        } catch {}
      }
    } else {
      execSync(`lsof -ti :${port} | xargs kill -9`, { stdio: 'ignore' });
    }
  } catch {
    // ignore
  }
}

freePort(3000);
freePort(5173);

// 3. Clean up any stale PID file
const oldPidFile = path.join(LOGS_DIR, 'services.pid');
if (fs.existsSync(oldPidFile)) {
  try {
    fs.unlinkSync(oldPidFile);
  } catch {}
}

console.log('✅ All FlashReserve services have been stopped:');
console.log('   - API Gateway (Port 3000): Stopped');
console.log('   - Web Frontend (Port 5173): Stopped');
console.log('   - Expiry Worker: Stopped');
console.log('------------------------------------------------------------------');
console.log('🚀 To START again:');
console.log('   bash start.sh   OR   npm run start:services   OR   double-click start.bat');
console.log('==================================================================');
