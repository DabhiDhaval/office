const roundCurrency = (amount) => Math.round((amount + Number.EPSILON) * 100) / 100

const smallWords = ['', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN']
const tensWords = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY']

function underThousand(value) {
  const parts = []
  if (value >= 100) {
    parts.push(`${smallWords[Math.floor(value / 100)]} HUNDRED`)
    value %= 100
  }
  if (value >= 20) {
    parts.push(tensWords[Math.floor(value / 10)])
    if (value % 10) parts.push(smallWords[value % 10])
  } else if (value > 0) parts.push(smallWords[value])
  return parts.join(' ')
}

export function amountInWords(amount) {
  const paise = Math.round((amount - Math.floor(amount)) * 100)
  let rupees = Math.floor(amount)
  if (rupees > 99999999999) throw new RangeError('Invoice amount is too large to convert into words')
  const groups = [
    [1000000000, 'ARAB'], [10000000, 'CRORE'], [100000, 'LAKH'], [1000, 'THOUSAND'], [1, '']
  ]
  const words = []
  for (const [divisor, label] of groups) {
    const count = Math.floor(rupees / divisor)
    if (count > 0) {
      words.push(`${underThousand(count)}${label ? ` ${label}` : ''}`)
      rupees %= divisor
    }
  }
  const rupeeWords = words.join(' ') || 'ZERO'
  if (!paise) return `${rupeeWords} RUPEES ONLY`
  return `${rupeeWords} RUPEES AND ${underThousand(paise)} PAISE ONLY`
}

export function calculateInvoice(input) {
  if (!Array.isArray(input.products) || input.products.length < 1) throw new Error('Add at least one product')
  const products = input.products.map((item) => {
    const carat = Number(item.carat)
    const ratePerCarat = Number(item.ratePerCarat)
    if (!item.name?.trim()) throw new Error('Every product needs a name')
    if (!Number.isFinite(carat) || carat < 0 || !Number.isFinite(ratePerCarat) || ratePerCarat < 0) {
      throw new Error('Product carat and rate must be valid non-negative numbers')
    }
    return { name: item.name.trim(), hsnCode: item.hsnCode || '', carat, ratePerCarat, amount: roundCurrency(carat * ratePerCarat) }
  })
  const subtotal = roundCurrency(products.reduce((sum, product) => sum + product.amount, 0))
  const rates = input.taxRates || {}
  const taxRates = input.taxType === 'inter'
    ? { cgst: 0, sgst: 0, igst: Number(rates.igst ?? 0) }
    : { cgst: Number(rates.cgst ?? 0), sgst: Number(rates.sgst ?? 0), igst: 0 }
  for (const rate of Object.values(taxRates)) {
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) throw new Error('Tax rates must be between 0 and 100')
  }
  const cgst = roundCurrency(subtotal * taxRates.cgst / 100)
  const sgst = roundCurrency(subtotal * taxRates.sgst / 100)
  const igst = roundCurrency(subtotal * taxRates.igst / 100)
  const unroundedTotal = subtotal + cgst + sgst + igst
  const total = Math.round(unroundedTotal)
  const roundOff = roundCurrency(total - unroundedTotal)
  return {
    products, taxRates,
    totals: { subtotal, cgst, sgst, igst, roundOff, total, amountInWords: amountInWords(total) }
  }
}

export function financialYear(date = new Date()) {
  const value = new Date(date)
  if (Number.isNaN(value.getTime())) throw new Error('Invalid invoice date')
  const start = value.getUTCMonth() >= 3 ? value.getUTCFullYear() : value.getUTCFullYear() - 1
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`
}

export function roundCurrencyForTest(amount) {
  return roundCurrency(amount)
}
