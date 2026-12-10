import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import { z } from 'zod'
import { AuditLog, CompanySettings, Customer, Invoice, User } from './models.js'
import { config } from './config.js'
import { authenticate, requireRole } from './auth.js'
import { getCompanySettings } from './company.js'
import { allocateInvoiceNumber } from './invoice-number.js'
import { calculateInvoice, financialYear } from './invoice-math.js'
import { companySchema, customerSchema, invoiceSchema } from './validation.js'
import { renderInvoicePdf } from './pdf.js'

export const app = express()
app.disable('x-powered-by')
app.use(helmet())
app.use(cors({ origin: config.CLIENT_ORIGIN, credentials: false }))
app.use(express.json({ limit: '1mb' }))
app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false }))

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const parsed = z.object({ email: z.string().email(), password: z.string().min(1).max(200) }).safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Enter a valid email and password' })
    const user = await User.findOne({ email: parsed.data.email.toLowerCase(), active: true }).select('+passwordHash')
    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) return res.status(401).json({ message: 'Email or password is incorrect' })
    const token = jwt.sign({ sub: user.id, ver: user.tokenVersion }, config.JWT_SECRET, { expiresIn: '8h', issuer: 'mansi-diam' })
    return res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } })
  } catch (error) { return next(error) }
})

app.use('/api', authenticate)
app.get('/api/auth/me', (req, res) => res.json({ user: req.user }))
app.post('/api/auth/logout', async (req, res, next) => {
  try {
    await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } })
    return res.status(204).end()
  } catch (error) { return next(error) }
})

app.get('/api/dashboard', async (_req, res, next) => {
  try {
    const [totalInvoices, totals, monthly] = await Promise.all([
      Invoice.countDocuments({ status: 'finalized' }),
      Invoice.aggregate([{ $match: { status: 'finalized' } }, { $group: { _id: null, amount: { $sum: '$totals.total' } } }]),
      Invoice.aggregate([
        { $match: { status: 'finalized', invoiceDate: { $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) } } },
        { $group: { _id: null, amount: { $sum: '$totals.total' } } }
      ])
    ])
    return res.json({ totalInvoices, totalAmount: totals[0]?.amount || 0, monthlySales: monthly[0]?.amount || 0 })
  } catch (error) { return next(error) }
})

app.get('/api/company', async (_req, res, next) => {
  try { return res.json({ company: await getCompanySettings() }) } catch (error) { return next(error) }
})
app.put('/api/company', requireRole('admin'), async (req, res, next) => {
  try {
    const parsed = companySchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message, issues: parsed.error.issues })
    let company = await CompanySettings.findOne()
    if (!company) company = await CompanySettings.create(parsed.data)
    else { Object.assign(company, parsed.data); await company.save() }
    await AuditLog.create({ entityType: 'company', entityId: company._id, action: 'company.settings_updated', actorId: req.user._id })
    return res.json({ company })
  } catch (error) { return next(error) }
})

app.get('/api/customers', async (req, res, next) => {
  try {
    const filter = req.query.q ? { $or: [
      { name: { $regex: escapeRegex(String(req.query.q)), $options: 'i' } },
      { gstin: { $regex: escapeRegex(String(req.query.q)), $options: 'i' } }
    ] } : {}
    const customers = await Customer.find(filter).sort({ name: 1 }).limit(200)
    return res.json({ customers })
  } catch (error) { return next(error) }
})
app.post('/api/customers', async (req, res, next) => {
  try {
    const parsed = customerSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message, issues: parsed.error.issues })
    const customer = await Customer.create({ ...parsed.data, createdBy: req.user._id })
    await AuditLog.create({ entityType: 'customer', entityId: customer._id, action: 'customer.created', actorId: req.user._id })
    return res.status(201).json({ customer })
  } catch (error) { return next(error) }
})
app.put('/api/customers/:id', async (req, res, next) => {
  try {
    const parsed = customerSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message, issues: parsed.error.issues })
    const customer = await Customer.findByIdAndUpdate(req.params.id, parsed.data, { new: true, runValidators: true })
    if (!customer) return res.status(404).json({ message: 'Customer not found' })
    await AuditLog.create({ entityType: 'customer', entityId: customer._id, action: 'customer.updated', actorId: req.user._id })
    return res.json({ customer })
  } catch (error) { return next(error) }
})

app.get('/api/invoices', async (req, res, next) => {
  try {
    const filter = {}
    if (req.query.q) {
      const q = escapeRegex(String(req.query.q))
      filter.$or = [{ invoiceNumber: { $regex: q, $options: 'i' } }, { 'customer.name': { $regex: q, $options: 'i' } }]
    }
    if (req.query.from || req.query.to) {
      filter.invoiceDate = {}
      if (req.query.from) filter.invoiceDate.$gte = new Date(String(req.query.from))
      if (req.query.to) {
        const end = new Date(String(req.query.to)); end.setHours(23, 59, 59, 999)
        filter.invoiceDate.$lte = end
      }
    }
    if (req.query.financialYear) filter.financialYear = String(req.query.financialYear)
    if (req.query.customer) filter['customer.name'] = { $regex: escapeRegex(String(req.query.customer)), $options: 'i' }
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200)
    const invoices = await Invoice.find(filter).sort({ createdAt: -1 }).limit(limit).select('-__v')
    return res.json({ invoices })
  } catch (error) { return next(error) }
})

async function invoicePayload(body) {
  const parsed = invoiceSchema.safeParse(body)
  if (!parsed.success) {
    const error = new Error(parsed.error.issues[0].message)
    error.status = 400
    throw error
  }
  let customerId = null
  if (parsed.data.customerId) {
    if (!mongoose.isValidObjectId(parsed.data.customerId)) {
      const error = new Error('Invalid saved customer')
      error.status = 400
      throw error
    }
    const savedCustomer = await Customer.findById(parsed.data.customerId)
    if (!savedCustomer) {
      const error = new Error('Saved customer not found')
      error.status = 400
      throw error
    }
    customerId = savedCustomer._id
  }
  const company = await getCompanySettings()
  const calculated = calculateInvoice(parsed.data)
  return {
    customerId,
    customer: parsed.data.customer,
    company: company.toObject(),
    invoiceDate: parsed.data.invoiceDate,
    dueDate: parsed.data.dueDate,
    paymentTerms: parsed.data.paymentTerms,
    placeOfSupply: parsed.data.placeOfSupply,
    taxType: parsed.data.taxType,
    taxRates: calculated.taxRates,
    products: calculated.products,
    totals: calculated.totals
  }
}

app.post('/api/invoices', async (req, res, next) => {
  try {
    const payload = await invoicePayload(req.body)
    const number = await allocateInvoiceNumber(payload.invoiceDate)
    const invoice = await Invoice.create({ ...payload, ...number, status: 'draft', createdBy: req.user._id })
    await AuditLog.create({ entityType: 'invoice', entityId: invoice._id, action: 'invoice.created', actorId: req.user._id })
    return res.status(201).json({ invoice })
  } catch (error) { return next(error) }
})

app.get('/api/invoices/:id', async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' })
    return res.json({ invoice })
  } catch (error) { return next(error) }
})
app.put('/api/invoices/:id', async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' })
    if (invoice.status !== 'draft') return res.status(409).json({ message: 'Only draft invoices can be edited' })
    const payload = await invoicePayload(req.body)
    const nextFinancialYear = financialYear(payload.invoiceDate)
    if (nextFinancialYear !== invoice.financialYear) {
      const replacement = await allocateInvoiceNumber(payload.invoiceDate)
      payload.financialYear = replacement.financialYear
      payload.invoiceNumber = replacement.invoiceNumber
    }
    Object.assign(invoice, payload)
    await invoice.save()
    await AuditLog.create({ entityType: 'invoice', entityId: invoice._id, action: 'invoice.draft_updated', actorId: req.user._id })
    return res.json({ invoice })
  } catch (error) { return next(error) }
})
app.post('/api/invoices/:id/finalize', async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' })
    if (invoice.status !== 'draft') return res.status(409).json({ message: 'Only draft invoices can be finalized' })
    invoice.status = 'finalized'; invoice.finalizedAt = new Date()
    await invoice.save()
    await AuditLog.create({ entityType: 'invoice', entityId: invoice._id, action: 'invoice.finalized', actorId: req.user._id })
    return res.json({ invoice })
  } catch (error) { return next(error) }
})
app.post('/api/invoices/:id/cancel', requireRole('admin'), async (req, res, next) => {
  try {
    const parsed = z.object({ reason: z.string().trim().max(500).optional().default('') }).safeParse(req.body || {})
    if (!parsed.success) return res.status(400).json({ message: 'Cancellation reason must be 500 characters or fewer' })
    const invoice = await Invoice.findById(req.params.id)
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' })
    if (invoice.status === 'cancelled') return res.status(409).json({ message: 'Invoice is already cancelled' })
    const previousStatus = invoice.status
    invoice.status = 'cancelled'; invoice.cancelledAt = new Date(); invoice.cancellationReason = parsed.data.reason
    await invoice.save()
    await AuditLog.create({ entityType: 'invoice', entityId: invoice._id, action: 'invoice.cancelled', actorId: req.user._id, details: { previousStatus, reason: invoice.cancellationReason } })
    return res.json({ invoice })
  } catch (error) { return next(error) }
})
app.post('/api/invoices/:id/duplicate', async (req, res, next) => {
  try {
    const source = await Invoice.findById(req.params.id)
    if (!source) return res.status(404).json({ message: 'Invoice not found' })
    const number = await allocateInvoiceNumber(new Date())
    const duplicate = await Invoice.create({
      invoiceNumber: number.invoiceNumber, financialYear: number.financialYear,
      customerId: source.customerId, customer: source.customer, company: (await getCompanySettings()).toObject(),
      invoiceDate: new Date(), dueDate: null, paymentTerms: source.paymentTerms,
      placeOfSupply: source.placeOfSupply, taxType: source.taxType, taxRates: source.taxRates,
      products: source.products, totals: source.totals, status: 'draft', createdBy: req.user._id
    })
    await AuditLog.create({ entityType: 'invoice', entityId: duplicate._id, action: 'invoice.duplicated', actorId: req.user._id, details: { sourceId: source._id } })
    return res.status(201).json({ invoice: duplicate })
  } catch (error) { return next(error) }
})
app.patch('/api/invoices/:id/number', requireRole('admin'), async (req, res, next) => {
  try {
    const parsed = z.object({ invoiceNumber: z.string().trim().min(3).max(40).regex(/^[A-Za-z0-9-]+\/\d{4}-\d{2}$/) }).safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Invoice number must use a format like MD-85/2026-27' })
    const invoice = await Invoice.findById(req.params.id)
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' })
    const oldNumber = invoice.invoiceNumber
    invoice.invoiceNumber = parsed.data.invoiceNumber
    invoice.financialYear = parsed.data.invoiceNumber.split('/')[1]
    invoice.numberChanges += 1
    await invoice.save()
    await AuditLog.create({ entityType: 'invoice', entityId: invoice._id, action: 'invoice.number_changed', actorId: req.user._id, details: { oldNumber, newNumber: invoice.invoiceNumber } })
    return res.json({ invoice })
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'That invoice number is already in use' })
    return next(error)
  }
})
app.get('/api/invoices/:id/pdf', async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' })
    const pdf = await renderInvoicePdf(invoice.toObject())
    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${invoice.invoiceNumber.replace(/[^\w.-]/g, '-')}.pdf"` })
    return res.send(pdf)
  } catch (error) { return next(error) }
})
app.get('/api/audit', requireRole('admin'), async (req, res, next) => {
  try {
    const filter = req.query.entityId ? { entityId: req.query.entityId } : {}
    return res.json({ logs: await AuditLog.find(filter).sort({ createdAt: -1 }).limit(200).populate('actorId', 'name email') })
  } catch (error) { return next(error) }
})

app.use((req, res) => res.status(404).json({ message: 'Endpoint not found' }))
app.use((error, _req, res, _next) => {
  if (error.name === 'ValidationError') return res.status(400).json({ message: error.message })
  if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid identifier' })
  if (error.code === 11000) return res.status(409).json({ message: 'A record with that value already exists' })
  const status = error.status || 500
  if (status >= 500) console.error(error)
  return res.status(status).json({ message: status >= 500 ? 'Unexpected server error' : error.message })
})

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
