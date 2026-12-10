import test from 'node:test'
import assert from 'node:assert/strict'
import { amountInWords, calculateInvoice, financialYear } from '../src/invoice-math.js'
import { invoiceSchema } from '../src/validation.js'

test('calculates intra-state GST, paise and whole-rupee rounding', () => {
  const result = calculateInvoice({
    taxType: 'intra',
    taxRates: { cgst: 0.75, sgst: 0.75, igst: 4 },
    products: [{ name: 'Diamond', carat: 1, ratePerCarat: 189470 }]
  })
  assert.deepEqual(result.totals, {
    subtotal: 189470, cgst: 1421.03, sgst: 1421.03, igst: 0,
    roundOff: -0.06, total: 192312, amountInWords: 'ONE LAKH NINETY TWO THOUSAND THREE HUNDRED TWELVE RUPEES ONLY'
  })
})

test('uses only IGST for an inter-state invoice', () => {
  const result = calculateInvoice({
    taxType: 'inter', taxRates: { cgst: 9, sgst: 9, igst: 2.5 },
    products: [{ name: 'Goods', carat: 2, ratePerCarat: 10.01 }]
  })
  assert.deepEqual([result.totals.cgst, result.totals.sgst, result.totals.igst], [0, 0, 0.5])
  assert.equal(result.totals.total, 21)
  assert.equal(result.totals.roundOff, 0.48)
})

test('converts Indian number groups and paise to words', () => {
  assert.equal(amountInWords(189470), 'ONE LAKH EIGHTY NINE THOUSAND FOUR HUNDRED SEVENTY RUPEES ONLY')
  assert.equal(amountInWords(1234.56), 'ONE THOUSAND TWO HUNDRED THIRTY FOUR RUPEES AND FIFTY SIX PAISE ONLY')
  assert.equal(amountInWords(0), 'ZERO RUPEES ONLY')
  assert.equal(amountInWords(1234567890), 'ONE ARAB TWENTY THREE CRORE FORTY FIVE LAKH SIXTY SEVEN THOUSAND EIGHT HUNDRED NINETY RUPEES ONLY')
})

test('chooses financial year from April through March', () => {
  assert.equal(financialYear(new Date('2026-04-01T12:00:00Z')), '2026-27')
  assert.equal(financialYear(new Date('2027-03-31T12:00:00Z')), '2026-27')
  assert.equal(financialYear(new Date('2027-04-01T12:00:00Z')), '2027-28')
})

test('rejects invalid tax rates and product amounts', () => {
  assert.throws(() => calculateInvoice({ taxType: 'inter', taxRates: { igst: 100.1 }, products: [{ name: 'Goods', carat: 1, ratePerCarat: 1 }] }))
  assert.throws(() => calculateInvoice({ taxType: 'intra', taxRates: {}, products: [{ name: 'Goods', carat: -1, ratePerCarat: 1 }] }))
})

test('validates customer GSTIN and numeric HSN codes', () => {
  const invoice = {
    customer: { name: 'Customer', gstin: '24AIJPD7633B1ZP' },
    invoiceDate: '2026-12-10', taxType: 'intra', taxRates: { cgst: 0.75, sgst: 0.75, igst: 1.5 },
    products: [{ name: 'Diamonds', hsnCode: '71023900', carat: 1, ratePerCarat: 10 }]
  }
  assert.equal(invoiceSchema.safeParse(invoice).success, true)
  assert.equal(invoiceSchema.safeParse({ ...invoice, customer: { ...invoice.customer, gstin: 'NOT-A-GSTIN' } }).success, false)
  assert.equal(invoiceSchema.safeParse({ ...invoice, products: [{ ...invoice.products[0], hsnCode: 'A123' }] }).success, false)
})
