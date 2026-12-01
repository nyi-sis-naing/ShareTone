import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { delimiter, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const isWindows = process.platform === 'win32';

const nodeDir = dirname(process.execPath);
const pathKey = Object.keys(process.env).find((k) => k.toLowerCase() === 'path') || 'PATH';
const childEnv = {
  ...process.env,
  [pathKey]: process.env[pathKey] ? `${nodeDir}${delimiter}${process.env[pathKey]}` : nodeDir,
};

const npmExecPath = process.env.npm_execpath;
const hasNpmCli = Boolean(npmExecPath && /\.(c|m)?js$/i.test(npmExecPath) && existsSync(npmExecPath));

const services = [
  {
    name: 'server',
    color: '\x1b[36m',
    cwd: resolve(rootDir, 'server'),
    fallbackEntry: resolve(rootDir, 'server/node_modules/nodemon/bin/nodemon.js'),
    fallbackArgs: ['server.js'],
  },
  {
    name: 'client',
    color: '\x1b[35m',
    cwd: resolve(rootDir, 'client'),
    fallbackEntry: resolve(rootDir, 'client/node_modules/vite/bin/vite.js'),
    fallbackArgs: [],
  },
];

const reset = '\x1b[0m';
const useColor = process.stdout.isTTY;
const children = [];
let shuttingDown = false;

function pipeWithPrefix(stream, target, label) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      target.write(`${label} ${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      target.write(`${label} ${buffer}\n`);
    }
  });
}

function killChild(child) {
  if (!child.pid || child.killed) return;
  if (isWindows) {
    spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], {
      stdio: 'ignore',
      windowsHide: true,
    });
  } else {
    child.kill('SIGTERM');
  }
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    killChild(child);
  }
  setTimeout(() => process.exit(exitCode), 200);
}

for (const service of services) {
  const label = useColor
    ? `${service.color}[${service.name}]${reset}`
    : `[${service.name}]`;

  const commandArgs = hasNpmCli
    ? [npmExecPath, 'run', 'dev']
    : [service.fallbackEntry, ...service.fallbackArgs];

  const child = spawn(process.execPath, commandArgs, {
    cwd: service.cwd,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: childEnv,
  });

  children.push(child);
  pipeWithPrefix(child.stdout, process.stdout, label);
  pipeWithPrefix(child.stderr, process.stderr, label);

  child.on('exit', (code, signal) => {
    if (!shuttingDown) {
      const reason = signal ? `signal ${signal}` : `code ${code ?? 0}`;
      process.stderr.write(`${label} exited with ${reason}\n`);
      shutdown(code ?? 1);
    }
  });
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
