import { z } from 'zod'

const optionalText = (max = 500) => z.string().trim().max(max).optional().default('')
const gstin = z.string().trim().toUpperCase().refine((value) => !value || /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value), 'Enter a valid 15-character GSTIN')
const pan = z.string().trim().toUpperCase().refine((value) => !value || /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(value), 'Enter a valid PAN')

export const customerSchema = z.object({
  name: z.string().trim().min(1).max(160),
  address: optionalText(),
  city: optionalText(100),
  state: optionalText(100),
  country: optionalText(100),
  gstin: gstin.optional().default(''),
  pan: pan.optional().default(''),
  broker: optionalText(160)
})

const productSchema = z.object({
  name: z.string().trim().min(1).max(200),
  hsnCode: z.string().trim().regex(/^(?:\d{4}|\d{6}|\d{8})?$/, 'HSN code must contain 4, 6, or 8 digits').optional().default(''),
  carat: z.coerce.number().finite().min(0),
  ratePerCarat: z.coerce.number().finite().min(0)
})

export const invoiceSchema = z.object({
  customerId: z.string().optional().nullable(),
  customer: z.object({
    name: z.string().trim().min(1).max(160),
    address: optionalText(),
    city: optionalText(100),
    state: optionalText(100),
    country: optionalText(100),
    gstin: gstin.optional().default(''),
    pan: pan.optional().default(''),
    broker: optionalText(160)
  }),
  invoiceDate: z.coerce.date(),
  dueDate: z.union([z.coerce.date(), z.literal(''), z.null()]).optional().transform((value) => value || null),
  paymentTerms: optionalText(300),
  placeOfSupply: optionalText(160),
  taxType: z.enum(['intra', 'inter']),
  taxRates: z.object({
    cgst: z.coerce.number().finite().min(0).max(100).default(0.75),
    sgst: z.coerce.number().finite().min(0).max(100).default(0.75),
    igst: z.coerce.number().finite().min(0).max(100).default(1.5)
  }),
  products: z.array(productSchema).min(1).max(100)
})

export const companySchema = z.object({
  name: z.string().trim().min(1).max(160),
  businessType: optionalText(160),
  address: optionalText(),
  email: z.string().email().or(z.literal('')),
  website: optionalText(200),
  gstin,
  pan,
  bank: z.object({
    accountNumber: optionalText(80),
    ifsc: z.string().trim().toUpperCase().regex(/^[A-Z]{4}0[A-Z0-9]{6}$|^$/, 'Enter a valid IFSC code'),
    bankName: optionalText(120),
    branch: optionalText(160)
  }),
  defaultTaxRates: z.object({
    cgst: z.coerce.number().min(0).max(100),
    sgst: z.coerce.number().min(0).max(100),
    igst: z.coerce.number().min(0).max(100)
  })
})
