import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { config } from '../src/config.js'
import { User } from '../src/models.js'

const role = process.argv[2]
const [email, password, ...nameParts] = process.argv.slice(3)
if (!['admin', 'staff'].includes(role) || !email || !password || password.length < 12) {
  console.error('Usage: npm run create-admin -w server -- admin@company.com "long-password-12+" "Full Name"')
  process.exit(1)
}

try {
  await mongoose.connect(config.MONGODB_URI)
  const user = await User.create({
    email: email.toLowerCase(),
    passwordHash: await bcrypt.hash(password, 12),
    name: nameParts.join(' ').trim(),
    role
  })
  console.log(`Created ${role} account ${user.email} (id: ${user.id})`)
} catch (error) {
  console.error(`Unable to create user: ${error.message}`)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
