import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import http from 'node:http'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const home = mkdtempSync(join(tmpdir(), 'jl-home-'))
const start = (port, env = {}) => spawn('node', ['server.mjs'], { env: { ...process.env, JARVIS_PORT: String(port), JARVIS_HOME: home, ...env } })
const a = start(8791), b = start(8793, { JARVIS_ALLOWED_HOSTS: 'mac.tail1234.ts.net', JARVIS_TOKEN: 'a'.repeat(20) })
await new Promise((r) => setTimeout(r, 1200))
const post = (port, path, headers = {}, body = '{}') => fetch(`http://localhost:${port}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body })
test('rejects foreign origin', async () => assert.equal((await post(8791, '/ask', { origin: 'http://evil.com' }, '{"text":"hi"}')).status, 403))
test('rejects empty text', async () => assert.equal((await post(8791, '/ask', { origin: 'http://localhost:8791' })).status, 400))
test('approving nothing is a 404', async () => assert.equal((await post(8791, '/approve', { origin: 'http://localhost:8791' }, '{"id":"x","yes":true}')).status, 404))
test('bad host refused', async () => {
  const code = await new Promise((r) => http.get({ port: 8791, host: '127.0.0.1', path: '/', headers: { host: 'evil.com' } }, (res) => { res.resume(); r(res.statusCode) }))
  assert.equal(code, 403)
})
test('token required for ask, approve and pending when remote hosts allowed', async () => {
  const o = { origin: 'http://localhost:8793' }
  assert.equal((await post(8793, '/ask', o, '{"text":"hi"}')).status, 401)
  assert.equal((await post(8793, '/approve', o)).status, 401)
  assert.equal((await fetch('http://localhost:8793/pending')).status, 401)
  assert.equal((await fetch('http://localhost:8793/pending', { headers: { 'x-jarvis-token': 'a'.repeat(20) } })).status, 200)
})
test('refuses to start without token', async () => {
  const p = start(8794, { JARVIS_ALLOWED_HOSTS: 'x.ts.net' })
  assert.equal(await new Promise((r) => p.on('close', r)), 1)
})
test.after(() => { a.kill(); b.kill() })
