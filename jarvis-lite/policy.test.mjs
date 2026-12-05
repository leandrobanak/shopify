import test from 'node:test'
import assert from 'node:assert/strict'
import { decide, effective, readsOutsideContent } from './policy.mjs'
const home = '/data/ShareCircle'
const v = (t, i) => decide(t, i, { home }).verdict
test('reads and drafts just happen', () => {
  assert.equal(v('Read', { file_path: '/data/ShareCircle/INDEX.md' }), 'allow')
  assert.equal(v('mcp__Gmail__create_draft', {}), 'allow')
  assert.equal(v('mcp__Shopify__get-order', {}), 'allow')
  assert.equal(v('mcp__Shopify__create-product', {}), 'allow')
  assert.equal(v('Write', { file_path: '/data/ShareCircle/output/2026-12-05-note.md' }), 'allow')
})
test('critical changes ask', () => {
  assert.equal(v('Edit', { file_path: '/data/ShareCircle/.agents/skills/x/SKILL.md' }), 'ask')
  assert.equal(v('Edit', { file_path: '/data/ShareCircle/CLAUDE.md' }), 'ask')
  assert.equal(v('Write', { file_path: '/data/ShareCircle/12_Store/10_Control/00_AI_CONTROL/CURRENT.json' }), 'ask')
  assert.equal(v('mcp__Shopify__update-product', {}), 'ask')
  assert.equal(v('mcp__Shopify__create-discount', {}), 'ask')
  assert.equal(v('mcp__Shopify__graphql_mutation', { query: 'mutation { productUpdate(input:{}) { product { id } } }' }), 'ask')
  assert.equal(v('Bash', { command: 'python3 deploy.py' }), 'ask')
})
test('shopify create-only mutations just happen', () => {
  assert.equal(v('mcp__Shopify__graphql_mutation', { query: 'mutation { draftOrderCreate(input:{}) { draftOrder { id } } }' }), 'allow')
})
test('never: send, delete, money, secrets, outside folder', () => {
  assert.equal(v('mcp__Gmail__send_message', {}), 'deny')
  assert.equal(v('mcp__Gmail__reply', {}), 'deny')
  assert.equal(v('mcp__Google_Drive__trash_file', {}), 'deny')
  assert.equal(v('mcp__Google_Drive__share_file', {}), 'deny')
  assert.equal(v('mcp__Shopify__graphql_mutation', { query: 'mutation { orderMarkAsPaid(input:{}) { order { id } } }' }), 'deny')
  assert.equal(v('mcp__Shopify__graphql_mutation', { query: 'mutation { productDelete(input:{}) { deletedProductId } }' }), 'deny')
  assert.equal(v('Bash', { command: 'rm -rf 12_Store' }), 'deny')
  assert.equal(v('Bash', { command: 'cat .env' }), 'deny')
  assert.equal(v('Read', { file_path: '/data/ShareCircle/10. Token/key.txt' }), 'deny')
  assert.equal(v('Read', { file_path: '/etc/passwd' }), 'deny')
  assert.equal(v('Write', { file_path: '/data/ShareCircle/../evil.txt' }), 'deny')
  assert.equal(v('Skill', { skill: 'sc-monthly-supplier-debt' }), 'deny')
})
test('safe shell reads allowed, chains and redirects ask', () => {
  assert.equal(v('Bash', { command: 'ls 12_Store | head' }), 'allow')
  assert.equal(v('Bash', { command: 'cat a.md > b.md' }), 'ask')
  assert.equal(v('Bash', { command: 'ls; whoami' }), 'ask')
  assert.equal(v('Bash', { command: 'find . -name x -delete' }), 'ask')
  assert.equal(v('Bash', { command: 'python3 12_Store/40_Code/06-automation/tools/build-index.py' }), 'allow')
})
test('overrides win', () => {
  assert.equal(decide('mcp__Shopify__update-product', {}, { home, overrides: { allow: ['Shopify__update-product'] } }).verdict, 'allow')
})

test('requested critical changes just happen, unless outside content was read first', () => {
  assert.equal(effective('ask', false), 'allow')
  assert.equal(effective('ask', true), 'ask')
  assert.equal(effective('deny', false), 'deny')
  assert.equal(effective('deny', true), 'deny')
  assert.equal(readsOutsideContent('WebFetch'), true)
  assert.equal(readsOutsideContent('mcp__Gmail__get_thread'), true)
  assert.equal(readsOutsideContent('mcp__Shopify__get-order'), false)
  assert.equal(readsOutsideContent('Read'), false)
})

test('contacts, bank, tokens and fulfilment are off limits', () => {
  assert.equal(v('Read', { file_path: '/data/ShareCircle/07. Contacts Database/list.csv' }), 'deny')
  assert.equal(v('Read', { file_path: '/data/ShareCircle/08. Bank/statement.pdf' }), 'deny')
  assert.equal(v('Bash', { command: 'ls "07. Contacts Database"' }), 'deny')
  assert.equal(v('mcp__Shopify__graphql_mutation', { query: 'mutation { fulfillmentCreate(fulfillment:{}) { fulfillment { id } } }' }), 'deny')
})
