import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config()

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  CLIENT_ORIGIN: z.string().url().default('http://localhost:5173'),
  INVOICE_PREFIX: z.string().regex(/^[A-Z0-9-]+$/).default('MD'),
  INVOICE_START_NUMBER: z.coerce.number().int().positive().default(85),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development')
})

export const config = envSchema.parse(process.env)
