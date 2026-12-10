import test from 'node:test'
import assert from 'node:assert/strict'
import { toExpressRequestUrl } from '../src/vercel-routing.js'

test('restores the original API path and preserves query parameters after a Vercel rewrite', () => {
  assert.equal(
    toExpressRequestUrl('/api/index?__vercel_path=%2Fauth%2Flogin&continue=1', '/auth/login'),
    '/api/auth/login?continue=1'
  )
})

test('keeps direct API paths and normalizes paths without an API prefix', () => {
  assert.equal(toExpressRequestUrl('/api/health?detail=1'), '/api/health?detail=1')
  assert.equal(toExpressRequestUrl('/health'), '/api/health')
})
