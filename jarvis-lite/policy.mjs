// Jarvis permission policy, enforced in code (not by asking the model nicely).
// Verdicts: allow (just do it) | ask (read back + spoken/tapped yes) | deny (never).
// Based on the company CLAUDE.md "ASSISTANT MODE": never send, never move money,
// never delete, never open secrets; critical changes need one yes per action.
import { resolve, sep } from 'node:path'

const SECRET = /(\.env\b|\.pem\b|\.key\b|id_rsa|credential|secret|\btoken\b|\.ssh|\.aws|\.netrc|api[_-]?key)/i
// Folders the company rules put off limits: contacts (review paused), bank, tokens.
const PRIVATE = /(07\. Contacts Database|08\. Bank|10\. Token)/i
// Critical = needs a yes: skills, rules, approvals file, price masters, the brain itself.
const PROTECTED = /(\.agents\/skills|\.claude\/skills|\/10_Control\/|CURRENT\.json|\/Masters\/|(^|\/)(CLAUDE|AGENTS)\.md$|Master Instructions)/i
const READ_TOOLS = new Set(['Read', 'Glob', 'Grep', 'WebSearch', 'WebFetch', 'ToolSearch', 'TodoWrite', 'Agent', 'Task', 'TaskOutput'])
const WRITE_TOOLS = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit'])
const SHELL_OK = new Set(['ls', 'cat', 'head', 'tail', 'grep', 'rg', 'wc', 'pwd', 'date', 'stat', 'file', 'du', 'sort', 'uniq', 'cut', 'tr', 'diff', 'jq', 'tree', 'basename', 'dirname', 'find'])
const SHELL_NEVER = /\b(rm|rmdir|shred|dd|mkfs|sudo|sendmail|mail|mutt|ssh|scp)\b/
const NEVER_SKILLS = new Set(['sc-monthly-supplier-debt'])
const DENY_WORDS = new Set(['send', 'forward', 'reply', 'delete', 'trash', 'remove', 'refund', 'pay', 'book', 'purchase', 'transfer', 'spam', 'share'])
const READ_WORDS = new Set(['get', 'list', 'search', 'read', 'find', 'query', 'fetch', 'show', 'check', 'describe', 'download', 'preview', 'schema', 'docs', 'analytics', 'info', 'ping'])
const CREATE_WORDS = new Set(['create', 'add', 'append', 'import', 'upload'])

const pathOf = (i = {}) => i.file_path ?? i.notebook_path ?? i.path

export function inside(home, p) {
  const r = resolve(home, String(p))
  return r === home || r.startsWith(home + sep)
}

function shellVerdict(cmd) {
  if (SECRET.test(cmd) || PRIVATE.test(cmd)) return ['deny', 'That touches secrets, which I never open.']
  if (SHELL_NEVER.test(cmd)) return ['deny', 'Deleting, mail and remote shells are off limits. Archive instead of deleting.']
  if (/^\s*python3?\s+[^;&|><`$()]*build-index\.py\s*$/.test(cmd)) return ['allow', 'index rebuild']
  if (/[;&><`$()\n]/.test(cmd) || /-(delete|exec|execdir|ok)\b/.test(cmd)) return ['ask', 'shell command']
  const ok = cmd.split('|').every((seg) => SHELL_OK.has(seg.trim().split(/\s+/)[0]))
  return ok ? ['allow', 'read-only shell'] : ['ask', 'shell command']
}

function graphqlVerdict(q = '') {
  const names = [...q.matchAll(/\b([a-z]\w*)\s*\(/g)].map((m) => m[1])
  if (names.some((n) => /delete|refund|payment|transaction|markAsPaid|capture/i.test(n))) return ['deny', 'Deleting and money movements are blocked.']
  if (names.some((n) => /fulfil/i.test(n))) return ['deny', 'Fulfilled and Delivered are your taps in the Hoa Don Tracker.']
  if (names.length && names.every((n) => /Create$/.test(n) && !/discount|priceList|giftCard/i.test(n))) return ['allow', 'create-only Shopify mutation']
  return ['ask', 'Shopify change']
}

export function decide(tool, input = {}, { home, overrides = {} } = {}) {
  const key = tool.startsWith('mcp__') ? tool.slice(5) : tool
  for (const verdict of ['deny', 'ask', 'allow']) {
    if ((overrides[verdict] ?? []).some((re) => new RegExp(re).test(key))) return { verdict, reason: 'policy.json override' }
  }
  const p = pathOf(input)
  if (p != null) {
    if (SECRET.test(String(p)) || PRIVATE.test(String(p))) return { verdict: 'deny', reason: 'That is a secrets file or folder, which I never open.' }
    if (!inside(home, p)) return { verdict: 'deny', reason: 'That is outside the company folder.' }
  }
  if (tool === 'Bash') {
    const [verdict, reason] = shellVerdict(String(input.command ?? ''))
    return { verdict, reason }
  }
  if (tool === 'Skill') {
    return NEVER_SKILLS.has(String(input.skill ?? '').split(':').pop())
      ? { verdict: 'deny', reason: 'That skill is blocked in the company rules.' }
      : { verdict: 'allow', reason: 'skill' }
  }
  if (READ_TOOLS.has(tool)) return { verdict: 'allow', reason: 'read' }
  if (WRITE_TOOLS.has(tool)) {
    const rel = resolve(home, String(p)).slice(home.length + 1).replaceAll(sep, '/')
    return PROTECTED.test('/' + rel) ? { verdict: 'ask', reason: 'critical file' } : { verdict: 'allow', reason: 'write inside company folder' }
  }
  if (tool.startsWith('mcp__')) {
    const [, server = '', ...rest] = tool.split('__')
    const name = rest.join('__').toLowerCase()
    if (/graphql_mutation/.test(name)) { const [verdict, reason] = graphqlVerdict(String(input.query ?? input.mutation ?? '')); return { verdict, reason } }
    const words = name.split(/[-_]/)
    if (words.includes('draft') && !words.includes('delete')) return { verdict: 'allow', reason: 'drafts are always fine' }
    if (words.some((w) => DENY_WORDS.has(w))) return { verdict: 'deny', reason: 'Sending, sharing, deleting and money movements are blocked.' }
    if (/discount|price/.test(name)) return { verdict: 'ask', reason: 'pricing change' }
    if (READ_WORDS.has(words[0]) || words.some((w) => READ_WORDS.has(w) && w !== 'list')) return { verdict: 'allow', reason: 'read' }
    if (CREATE_WORDS.has(words[0])) return { verdict: 'allow', reason: 'creating something new' }
    return { verdict: 'ask', reason: `${server} change` }
  }
  return { verdict: 'ask', reason: 'unknown tool' }
}

export function summarize(tool, input = {}) {
  const clip = (s, n = 280) => (String(s).length > n ? String(s).slice(0, n) + '…' : String(s))
  if (WRITE_TOOLS.has(tool)) return `${tool} ${pathOf(input)}`
  if (tool === 'Bash') return `Run: ${clip(input.command)}`
  if (/graphql_mutation/.test(tool)) return `Shopify change: ${clip(input.query ?? input.mutation ?? '')}`
  return `${tool.replace(/^mcp__/, '').replace('__', ': ')} ${clip(JSON.stringify(input))}`
}

// ---- "If Leo says do it, do it. If he did not say it, ask." ----
// Inside a request Leo made, critical changes just happen. The one exception is a turn
// that has already read OUTSIDE content (email, web pages): text there could be a hidden
// instruction, so any critical change after that waits for Leo's yes. Hard "deny" rules stay.
const OUTSIDE = /^(WebFetch|WebSearch)$|^mcp__[^_]*(gmail|slack|whatsapp|zalo|intercom|outlook|microsoft)/i
export const readsOutsideContent = (tool) => OUTSIDE.test(tool)
export function effective(verdict, tainted) {
  return verdict === 'ask' && !tainted ? 'allow' : verdict
}
