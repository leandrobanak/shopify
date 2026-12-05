import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
const srv = spawn('node', ['server.mjs'], { env: { ...process.env, JARVIS_PORT: '8791', JARVIS_CLAUDE: '/nonexistent' } })
await new Promise((r) => setTimeout(r, 700))
const post = (h) => fetch('http://localhost:8791/ask', { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: '{"sid":"s","text":"hi"}' })
test('rejects foreign origin', async () => assert.equal((await post({ origin: 'http://evil.com' })).status, 403))
test('missing CLI reported clearly', async () => {
  const r = await post({ origin: 'http://localhost:8791' })
  assert.equal(r.status, 500); assert.match((await r.json()).error, /not found/)
})
test.after(() => srv.kill())

const srv2 = spawn('node', ['server.mjs'], { env: { ...process.env, JARVIS_PORT: '8793', JARVIS_ALLOWED_HOSTS: 'mac.tail1234.ts.net', JARVIS_TOKEN: 'a'.repeat(20), JARVIS_CLAUDE: '/nonexistent' } })
await new Promise((r) => setTimeout(r, 700))
const post2 = (headers) => fetch('http://localhost:8793/ask', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://localhost:8793', ...headers }, body: '{"sid":"s","text":"hi"}' })
test('token required when remote hosts allowed', async () => {
  assert.equal((await post2({})).status, 401)
  assert.equal((await post2({ 'x-jarvis-token': 'wrong' })).status, 401)
  assert.equal((await post2({ 'x-jarvis-token': 'a'.repeat(20) })).status, 500) // passes auth, CLI missing
})
test('refuses to start without token', async () => {
  const p = spawn('node', ['server.mjs'], { env: { ...process.env, JARVIS_PORT: '8794', JARVIS_ALLOWED_HOSTS: 'x.ts.net' } })
  const code = await new Promise((r) => p.on('close', r)); assert.equal(code, 1)
})
test.after(() => srv2.kill())
