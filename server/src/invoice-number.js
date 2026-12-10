import { InvoiceCounter } from './models.js'
import { config } from './config.js'
import { financialYear } from './invoice-math.js'

export async function allocateInvoiceNumber(date) {
  const year = financialYear(date)
  let counter
  try {
    counter = await InvoiceCounter.findOneAndUpdate(
      { financialYear: year },
      { $inc: { sequence: 1 } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    )
  } catch (error) {
    if (error.code !== 11000) throw error
    counter = await InvoiceCounter.findOneAndUpdate(
      { financialYear: year }, { $inc: { sequence: 1 } }, { returnDocument: 'after' }
    )
  }
  const sequence = config.INVOICE_START_NUMBER + counter.sequence - 1
  return { financialYear: year, invoiceNumber: `${config.INVOICE_PREFIX}-${sequence}/${year}` }
}
