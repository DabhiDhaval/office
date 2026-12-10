import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) })

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  CLIENT_ORIGIN: z.string().url().default('http://localhost:5173'),
  INVOICE_PREFIX: z.string().regex(/^[A-Z0-9-]+$/).default('MD'),
  INVOICE_START_NUMBER: z.coerce.number().int().positive().default(85),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development')
})

const mongodbUri = process.env.MONGODB_URI?.trim()
if (!mongodbUri) {
  throw new Error('Missing required environment variable MONGODB_URI. Set it in server/.env or in the deployment environment.')
}

const parsedConfig = envSchema.safeParse({ ...process.env, MONGODB_URI: mongodbUri })
if (!parsedConfig.success) {
  const details = parsedConfig.error.issues
    .map((issue) => `${issue.path.join('.') || 'environment'}: ${issue.message}`)
    .join('; ')
  throw new Error(`Invalid server configuration: ${details}`)
}

export const config = parsedConfig.data
