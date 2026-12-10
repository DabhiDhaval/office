import test from 'node:test'
import assert from 'node:assert/strict'
import { initialCompany } from '../src/company.js'

test('new company profiles use Rudra Gems without inheriting MANSI DIAM legal details', () => {
  assert.equal(initialCompany.name, 'Rudra Gems')
  assert.equal(initialCompany.address, '')
  assert.equal(initialCompany.gstin, '')
  assert.equal(initialCompany.pan, '')
  assert.equal(initialCompany.bank.accountNumber, '')
})
