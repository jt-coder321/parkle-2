'use strict';
// Verify committed index.html/version.json/murals.js/tests/game.js exactly match a fresh build from src/ + vendor/.
// The build happens in a temp directory, so this check never rewrites the working tree.
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {spawnSync} = require('child_process');

const root = path.resolve(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'parkle2-build-drift-'));
let failed = false;

function hash(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function firstDiff(a, b) {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return i;
  return a.length === b.length ? -1 : n;
}

try {
  for (const name of ['src', 'vendor']) {
    fs.cpSync(path.join(root, name), path.join(tmp, name), {recursive: true});
  }
  fs.mkdirSync(path.join(tmp, 'tests'));
  fs.copyFileSync(path.join(root, 'build.py'), path.join(tmp, 'build.py'));

  const build = spawnSync(process.env.PYTHON || 'python3', ['build.py'], {
    cwd: tmp,
    encoding: 'utf8',
    timeout: 120000,
  });
  if (build.error) throw build.error;
  if (build.status !== 0) {
    throw new Error('temp build failed\n' + (build.stdout || '') + (build.stderr || ''));
  }

  for (const name of ['index.html', 'version.json', 'murals.js', 'tests/game.js']) {
    const committed = fs.readFileSync(path.join(root, name));
    const fresh = fs.readFileSync(path.join(tmp, name));
    if (committed.equals(fresh)) {
      console.log(`ok   ${name} matches fresh build (${committed.length} bytes, sha256 ${hash(committed).slice(0, 12)})`);
    } else {
      failed = true;
      console.error(
        `FAIL ${name} is stale: committed ${committed.length} bytes sha256 ${hash(committed).slice(0, 12)}, ` +
        `fresh ${fresh.length} bytes sha256 ${hash(fresh).slice(0, 12)}, first diff at byte ${firstDiff(committed, fresh)}`
      );
    }
  }
} catch (err) {
  failed = true;
  console.error('FAIL build drift check:', err && err.stack || err);
} finally {
  fs.rmSync(tmp, {recursive: true, force: true});
}

if (failed) {
  console.error('Run python3 build.py and commit index.html, version.json, murals.js and tests/game.js with the src/ change.');
  process.exit(1);
}
console.log('build drift all passed');
