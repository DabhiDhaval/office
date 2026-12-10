import { CompanySettings } from './models.js'

const initialCompany = {
  name: 'Rudra Gems',
  businessType: '',
  address: '',
  email: '',
  website: '',
  gstin: '',
  pan: '',
  bank: {
    accountNumber: '',
    ifsc: '',
    bankName: '',
    branch: ''
  },
  defaultTaxRates: { cgst: 0.75, sgst: 0.75, igst: 1.5 }
}

export async function getCompanySettings() {
  let company = await CompanySettings.findOne()
  if (!company) {
    try { company = await CompanySettings.create(initialCompany) }
    catch (error) {
      if (error.code !== 11000) throw error
      company = await CompanySettings.findOne()
    }
  }
  return company
}

export { initialCompany }
