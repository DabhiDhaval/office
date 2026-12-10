import test from 'node:test'
import assert from 'node:assert/strict'
import { getMongoConnectionErrorMessage } from '../src/database.js'

test('reports MongoDB authentication failures without exposing the connection string', () => {
  const secretUri = 'mongodb+srv://db-user:secret-password@cluster.example.mongodb.net/app'
  const message = getMongoConnectionErrorMessage(new Error(`bad auth: ${secretUri}`))

  assert.match(message, /authentication failed/i)
  assert.doesNotMatch(message, /secret-password|cluster\.example/)
})

test('guides Atlas network access failures without exposing error details', () => {
  const message = getMongoConnectionErrorMessage(
    new Error('IP address is not allowed to access this cluster')
  )

  assert.match(message, /Atlas blocked this network connection/i)
})

test('reports unreachable MongoDB hosts without exposing connection details', () => {
  const message = getMongoConnectionErrorMessage(
    Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:27017'), { code: 'ECONNREFUSED' })
  )

  assert.match(message, /Could not reach MongoDB/i)
  assert.doesNotMatch(message, /127\.0\.0\.1/)
})
