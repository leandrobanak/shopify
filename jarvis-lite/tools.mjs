// Read-only tools. No shell, no writes, no network. File access is confined
// to one workspace folder (default ~/jarvis-workspace).
import { readdir, readFile, stat, realpath, mkdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join, resolve, sep } from 'node:path'

export const WORKSPACE = resolve(process.env.JARVIS_WORKSPACE ?? join(homedir(), 'jarvis-workspace'))
const MAX_BYTES = 20_000

export async function safePath(rel = '.') {
  await mkdir(WORKSPACE, { recursive: true })
  const root = await realpath(WORKSPACE)
  const target = resolve(root, String(rel))
  if (target !== root && !target.startsWith(root + sep)) throw new Error('Path is outside the workspace')
  const real = await realpath(target) // resolves symlinks, so links cannot escape
  if (real !== root && !real.startsWith(root + sep)) throw new Error('Path is outside the workspace')
  return real
}

export const TOOL_DEFS = [
  { name: 'get_time', description: 'Current date and time on the user machine.', input_schema: { type: 'object', properties: {} } },
  { name: 'list_files', description: 'List files in the workspace folder (or a subfolder).', input_schema: { type: 'object', properties: { path: { type: 'string' } } } },
  { name: 'read_file', description: 'Read a text file from the workspace folder.', input_schema: { type: 'object', properties: { path: { type: 'string' } }, required: ['path'] } },
]

export async function runTool(name, input = {}) {
  try {
    if (name === 'get_time') return new Date().toString()
    if (name === 'list_files') {
      const dir = await safePath(input.path ?? '.')
      const items = await readdir(dir, { withFileTypes: true })
      return items.map((d) => d.name + (d.isDirectory() ? '/' : '')).join('\n') || '(empty)'
    }
    if (name === 'read_file') {
      const file = await safePath(input.path)
      if (!(await stat(file)).isFile()) throw new Error('Not a file')
      const buf = await readFile(file)
      return buf.subarray(0, MAX_BYTES).toString('utf8') + (buf.length > MAX_BYTES ? '\n…(truncated)' : '')
    }
    return `Unknown tool: ${name}`
  } catch (e) {
    return `Error: ${e.message}`
  }
}
