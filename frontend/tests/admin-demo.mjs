// frontend에서 node --test tests/admin-demo.mjs 실행. 모든 HTTP 요청은 메모리에서 처리한다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('관리자 체험 만료, 인증 경로, 로그아웃과 세션 교체', async (t) => {
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    define: { 'import.meta.env.VITE_API_URL': JSON.stringify('http://localhost/api') },
  });
  t.after(() => server.close());
  globalThis.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  const { useAuthStore: store, isLoggedIn } = await server.ssrLoadModule('/src/store/authStore.js');
  const { default: client } = await server.ssrLoadModule('/src/services/client.js');
  const auth = await server.ssrLoadModule('/src/services/authService.js');
  const start = (token, expiresIn = 900) => store.getState().login({
    tokenType: 'Demo', accessToken: token, expiresIn, employee: { id: -1, role: 'ADMIN' },
  });
  const calls = [];
  client.defaults.adapter = async (config) => {
    calls.push([config.url, config.headers.Authorization, config.skipRefresh]);
    return { data: { success: true }, status: 200, config };
  };
  start('expired', -1);
  assert.equal(isLoggedIn(store.getState()), false);
  await auth.login({});
  await auth.sendSignupCode({});
  await auth.signup({});
  assert.deepEqual(calls, [
    ['/auth/login', undefined, true],
    ['/auth/signup/verification-code', undefined, true],
    ['/auth/signup', undefined, true],
  ]);

  start('first');
  await client.get('/admin/leaves');
  assert.deepEqual(calls.at(-1), ['/admin-demo/admin/leaves', 'Demo first', undefined]);
  client.defaults.adapter = async () => { throw new Error('offline'); };
  assert.equal(await auth.logout(), false);
  assert.equal(store.getState().token, 'first');
  client.defaults.adapter = async (config) => {
    calls.push([config.url, config.headers.Authorization]);
    throw Object.assign(new Error('expired'), { config, response: { status: 401 } });
  };
  assert.equal(await auth.logout(), true);
  assert.deepEqual(calls.at(-1), ['/admin-demo/logout', 'Demo first']);
  assert.equal(store.getState().token, null);

  start('second');
  client.defaults.adapter = async (config) => {
    start('third');
    return { config, status: 200, data: { success: true } };
  };
  assert.equal(await auth.logout(), false);
  assert.equal(store.getState().token, 'third');
  client.defaults.adapter = async (config) => ({ config, status: 200, data: { success: true } });
  assert.equal(await auth.logout(), true);
  assert.equal(store.getState().token, null);
});
