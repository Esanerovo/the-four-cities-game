import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, openSync, closeSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { networkInterfaces } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout } from 'node:timers/promises';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'),
  url = 'http://127.0.0.1:4174';
async function status() {
  return new Promise((resolve) => {
    const req = request(url, { timeout: 1500 }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (data) => {
        if (body.length < 20000) body += data;
      });
      res.on('end', () =>
        resolve(res.statusCode === 200 && body.includes('The Four Cities') ? 'game' : 'other'),
      );
    });
    req.on('error', () => resolve('down'));
    req.on('timeout', () => req.destroy());
    req.end();
  });
}
try {
  const current = await status();
  if (current === 'other')
    throw Error('Port 4174 belongs to another application. No process was stopped.');
  if (current !== 'game') {
    const vite = resolve(root, 'node_modules/vite/bin/vite.js');
    if (!existsSync(vite) || !existsSync(resolve(root, 'dist/index.html')))
      throw Error(
        'The game build is missing. From this folder run npm.cmd run build, then open Start Game.cmd again.',
      );
    mkdirSync(resolve(root, 'artifacts'), { recursive: true });
    const log = openSync(resolve(root, 'artifacts/game-server.log'), 'a');
    const child = spawn(
      process.execPath,
      [vite, 'preview', '--host', '0.0.0.0', '--port', '4174', '--strictPort'],
      { cwd: root, detached: true, windowsHide: true, stdio: ['ignore', log, log] },
    );
    await new Promise((resolve, reject) => {
      child.once('spawn', resolve);
      child.once('error', reject);
    });
    child.unref();
    closeSync(log);
    writeFileSync(resolve(root, 'artifacts/game-server.pid'), String(child.pid));
    let ready = false;
    for (let attempt = 0; attempt < 30; attempt++) {
      if ((await status()) === 'game') {
        ready = true;
        break;
      }
      await setTimeout(300);
    }
    if (!ready) throw Error('The game did not finish starting. See artifacts/game-server.log.');
  }
  console.log('The Four Cities is ready. The server runs in the background.');
  console.log('This computer: ' + url);
  console.log('Tega walking reference: ' + url + '/tega-walk-360.html');
  for (const [name, addresses] of Object.entries(networkInterfaces()))
    for (const address of addresses ?? [])
      if (address.family === 'IPv4' && !address.internal && !address.address.startsWith('169.254.'))
        console.log('Same-Wi-Fi phone (' + name + '): http://' + address.address + ':4174');
  console.log(
    'Keep this computer on. If a link stops after a restart, double-click Start Game.cmd again.',
  );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
