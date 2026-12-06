// Which version of the code is running: the git commit it was deployed from, shown in Settings so an update can be confirmed.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
function read() {
  try {
    // safe.directory: the checkout belongs to root while the app runs as its own user.
    const out = execFileSync('git', ['-c', 'safe.directory=*', '-C', root, 'log', '-1', '--format=%h|%cI|%s'], { encoding: 'utf8', timeout: 3000, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const [commit, date, subject] = out.split('|');
    return commit ? { commit, date, subject } : null;
  } catch { return null; }
}
export const VERSION = { ...(read() || { commit: null, date: null, subject: null }), started_at: new Date().toISOString() };
