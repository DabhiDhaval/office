import mongoose from 'mongoose'

const { Schema, model } = mongoose

const userSchema = new Schema({
  name: { type: String, trim: true, maxlength: 120, default: '' },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['admin', 'staff'], required: true, default: 'staff' },
  tokenVersion: { type: Number, default: 0 },
  active: { type: Boolean, default: true }
}, { timestamps: true })

const companySchema = new Schema({
  key: { type: String, unique: true, default: 'primary' },
  name: { type: String, required: true, trim: true },
  businessType: { type: String, default: '' },
  address: { type: String, default: '' },
  email: { type: String, default: '' },
  website: { type: String, default: '' },
  gstin: { type: String, default: '' },
  pan: { type: String, default: '' },
  bank: {
    accountNumber: { type: String, default: '' },
    ifsc: { type: String, default: '' },
    bankName: { type: String, default: '' },
    branch: { type: String, default: '' }
  },
  defaultTaxRates: {
    cgst: { type: Number, default: 0.75 },
    sgst: { type: Number, default: 0.75 },
    igst: { type: Number, default: 1.5 }
  }
}, { timestamps: true })

const customerSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 160 },
  address: { type: String, default: '', maxlength: 500 },
  city: { type: String, default: '', maxlength: 100 },
  state: { type: String, default: '', maxlength: 100 },
  country: { type: String, default: '', maxlength: 100 },
  gstin: { type: String, default: '', uppercase: true, trim: true },
  pan: { type: String, default: '', uppercase: true, trim: true },
  broker: { type: String, default: '', maxlength: 160 },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true })
customerSchema.index({ name: 1 })

const productSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 200 },
  hsnCode: { type: String, default: '', trim: true, match: /^(?:\d{4}|\d{6}|\d{8})?$/ },
  carat: { type: Number, required: true, min: 0 },
  ratePerCarat: { type: Number, required: true, min: 0 },
  amount: { type: Number, required: true, min: 0 }
}, { _id: false })

const invoiceSchema = new Schema({
  invoiceNumber: { type: String, required: true, unique: true, trim: true },
  financialYear: { type: String, required: true, index: true },
  customerId: { type: Schema.Types.ObjectId, ref: 'Customer', default: null },
  customer: {
    name: { type: String, required: true },
    address: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    country: { type: String, default: '' },
    gstin: { type: String, default: '' },
    pan: { type: String, default: '' },
    broker: { type: String, default: '' }
  },
  company: { type: Schema.Types.Mixed, required: true },
  invoiceDate: { type: Date, required: true },
  dueDate: { type: Date, default: null },
  paymentTerms: { type: String, default: '' },
  placeOfSupply: { type: String, default: '' },
  taxType: { type: String, enum: ['intra', 'inter'], required: true },
  taxRates: {
    cgst: { type: Number, default: 0 },
    sgst: { type: Number, default: 0 },
    igst: { type: Number, default: 0 }
  },
  products: { type: [productSchema], required: true, validate: [(rows) => rows.length > 0, 'At least one product is required'] },
  totals: {
    subtotal: { type: Number, required: true },
    cgst: { type: Number, default: 0 },
    sgst: { type: Number, default: 0 },
    igst: { type: Number, default: 0 },
    roundOff: { type: Number, required: true },
    total: { type: Number, required: true },
    amountInWords: { type: String, required: true }
  },
  status: { type: String, enum: ['draft', 'finalized', 'cancelled'], default: 'draft', index: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  finalizedAt: { type: Date, default: null },
  cancelledAt: { type: Date, default: null },
  cancellationReason: { type: String, default: '' },
  numberChanges: { type: Number, default: 0 }
}, { timestamps: true })
invoiceSchema.index({ invoiceDate: -1 })
invoiceSchema.index({ 'customer.name': 'text', invoiceNumber: 'text' })

const counterSchema = new Schema({
  financialYear: { type: String, unique: true, required: true },
  sequence: { type: Number, required: true, min: 0 }
}, { timestamps: true })

const auditSchema = new Schema({
  entityType: { type: String, enum: ['invoice', 'company', 'customer', 'user'], required: true },
  entityId: { type: Schema.Types.ObjectId, required: true },
  action: { type: String, required: true },
  actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  details: { type: Schema.Types.Mixed, default: {} }
}, { timestamps: true })
auditSchema.index({ entityType: 1, entityId: 1, createdAt: -1 })

export const User = model('User', userSchema)
export const CompanySettings = model('CompanySettings', companySchema)
export const Customer = model('Customer', customerSchema)
export const Invoice = model('Invoice', invoiceSchema)
export const InvoiceCounter = model('InvoiceCounter', counterSchema)
export const AuditLog = model('AuditLog', auditSchema)
