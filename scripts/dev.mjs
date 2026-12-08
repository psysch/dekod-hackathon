// Pokreće API (:4510) i web (:5173) zajedno. Ctrl+C gasi oba.
import { spawn } from 'node:child_process';
const run = (cmd, args, cwd) => spawn(cmd, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' });
const api = run(process.execPath, ['--no-warnings', '--env-file-if-exists=.env', '--watch', 'server/index.js'], process.cwd());
const web = run('npm', ['run', 'dev'], 'web');
const stop = () => { api.kill(); web.kill(); process.exit(); };
process.on('SIGINT', stop); process.on('SIGTERM', stop);
