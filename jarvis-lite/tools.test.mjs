import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const ws = await mkdtemp(join(tmpdir(), 'jl-'))
process.env.JARVIS_WORKSPACE = ws
const { runTool } = await import('./tools.mjs')
test('reads inside workspace', async () => {
  await writeFile(join(ws, 'a.txt'), 'hello')
  assert.equal(await runTool('read_file', { path: 'a.txt' }), 'hello')
})
test('blocks traversal and symlink escape', async () => {
  assert.match(await runTool('read_file', { path: '../../etc/passwd' }), /outside/)
  await symlink('/etc/passwd', join(ws, 'link'))
  assert.match(await runTool('read_file', { path: 'link' }), /outside/)
})
test('unknown tool', async () => assert.match(await runTool('bash', {}), /Unknown/))
