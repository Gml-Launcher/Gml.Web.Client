import { strict as assert } from 'node:assert';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { createServer as createVite } from 'vite';

let installed = false;
const backend = createServer((request, response) => {
  if (request.url === '/api/v1/settings/checkInstalled') {
    response.statusCode = installed ? 403 : 200;
  }
  response.end(request.url);
});
backend.listen(0, '127.0.0.1');
await once(backend, 'listening');
process.env.DEV_BACKEND_URL = process.env.DEV_SKINS_URL =
  'http://127.0.0.1:' + backend.address().port;
const vite = await createVite({ server: { host: '127.0.0.1', port: 0, hmr: false } });
try {
  await vite.listen();
  const url = 'http://127.0.0.1:' + vite.httpServer.address().port;
  const get = (path) => fetch(url + path, { redirect: 'manual' });
  assert.equal((await get('/')).headers.get('location'), '/mnt');
  assert.equal((await get('/mnt/setup')).status, 200);
  installed = true;
  assert.equal((await get('/mnt')).headers.get('location'), '/');
  assert.equal((await get('/mnt/restore')).headers.get('location'), '/');
  assert.equal((await get('/')).status, 200);
  for (const path of [
    '/api/v1/profiles',
    '/swagger/index.html',
    '/health',
    '/ws/notifications/negotiate',
  ]) {
    assert.equal(await (await get(path)).text(), path);
  }
  assert.equal(await (await get('/skins')).text(), '/');
  assert.equal(await (await get('/skins/skin/user?q=1')).text(), '/skin/user?q=1');
  backend.close();
  assert.equal((await get('/')).status, 200);
  assert.equal((await get('/mnt')).headers.get('location'), '/');
} finally {
  backend.close();
  await vite.close();
}
