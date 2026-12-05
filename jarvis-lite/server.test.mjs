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
