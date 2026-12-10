import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { connectToDatabase, getMongoConnectionErrorMessage, MongoConnectionError } from '../src/database.js'
import { User } from '../src/models.js'

const role = process.argv[2]
const [email, password, ...nameParts] = process.argv.slice(3)
if (!['admin', 'staff'].includes(role) || !email || !password || password.length < 10) {
  console.error('Usage: npm run create-admin -w server -- admin@company.com "unique-password-10+" "Full Name"')
  process.exit(1)
}

try {
  await connectToDatabase()
  const user = await User.create({
    email: email.toLowerCase(),
    passwordHash: await bcrypt.hash(password, 12),
    name: nameParts.join(' ').trim(),
    role
  })
  console.log(`Created ${role} account ${user.email} (id: ${user.id})`)
} catch (error) {
  if (error instanceof MongoConnectionError) {
    console.error(`Unable to create user: ${error.message}`)
  } else if (error.code === 11000) {
    console.error('Unable to create user: an account with this email already exists.')
  } else if (error.name === 'ValidationError') {
    console.error('Unable to create user: account details failed validation.')
  } else if (error.name === 'MongoServerError' || error.name === 'MongoNetworkError' || error.name === 'MongoServerSelectionError') {
    console.error(`Unable to create user: ${getMongoConnectionErrorMessage(error)}`)
  } else {
    console.error('Unable to create user: the database operation failed. Check the account details and database permissions.')
  }
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
