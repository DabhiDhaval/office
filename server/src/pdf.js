import puppeteer from 'puppeteer'

const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char])
const currency = (amount) => `₹ ${Number(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const dateText = (value) => value ? new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }) : '—'
const addressText = (party) => [party.address, party.city, party.state, party.country].filter(Boolean).map(escapeHtml).join('<br>')

export function invoiceHtml(invoice) {
  const company = invoice.company || {}
  const customer = invoice.customer || {}
  const rows = invoice.products.map((product, index) => `<tr>
    <td class="center">${index + 1}</td><td>${escapeHtml(product.name)}</td><td class="center">${escapeHtml(product.hsnCode || '—')}</td>
    <td class="num">${Number(product.carat).toFixed(3)}</td><td class="num">${currency(product.ratePerCarat)}</td><td class="num">${currency(product.amount)}</td>
  </tr>`).join('')
  const intra = invoice.taxType === 'intra'
  const taxes = [
    ...(intra ? [['CGST', invoice.taxRates?.cgst, invoice.totals?.cgst], ['SGST', invoice.taxRates?.sgst, invoice.totals?.sgst]] : [['IGST', invoice.taxRates?.igst, invoice.totals?.igst]])
  ].map(([label, rate, amount]) => `<div class="total-row"><span>${label} @ ${Number(rate || 0).toFixed(2)}%</span><strong>${currency(amount)}</strong></div>`).join('')
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @page { size: A4; margin: 12mm 13mm 13mm; }
    * { box-sizing: border-box; } body { margin: 0; color: #111; font: 10px Arial, Helvetica, sans-serif; }
    .header { color: #fff; background: #111; padding: 14px 18px; display:flex; align-items:center; justify-content:space-between; }
    .logo { font-size: 20px; font-weight: 800; letter-spacing: 3px; } .business { font-size: 8px; margin-top: 3px; letter-spacing: 1px; }
    .company-contact { text-align:right; line-height:1.55; font-size:8px; max-width: 265px; }
    .title { text-align:center; font-size:14px; letter-spacing:2px; margin: 17px 0 12px; font-weight:700; }
    .party-grid { display:grid; grid-template-columns: 1.2fr 0.8fr; border:1px solid #222; margin-bottom:12px; }
    .party,.metadata { padding:9px 10px; min-height:102px; } .party { border-right:1px solid #222; }
    .label { font-size:8px; font-weight:700; color:#555; letter-spacing:.6px; margin-bottom:5px; }
    .party-name { font-size:12px; font-weight:700; margin-bottom:5px; } .address { line-height:1.45; }
    .party-detail { margin-top:6px; } .metadata-row { display:flex; justify-content:space-between; gap:8px; border-bottom:1px solid #ddd; padding:5px 0; }
    .metadata-row:last-child { border:0; } .metadata-row span { color:#555; } .metadata-row strong { text-align:right; }
    table { width:100%; border-collapse:collapse; margin-bottom:10px; } th,td { border:1px solid #222; padding:7px 6px; }
    th { background:#eee; font-size:8px; text-align:left; } td { height:26px; } .center { text-align:center; } .num { text-align:right; white-space:nowrap; }
    .place { border:1px solid #222; border-top:0; margin-top:-10px; padding:7px 8px; margin-bottom:10px; }
    .amount-grid { display:grid; grid-template-columns:1fr 250px; gap:14px; } .words-box { border:1px solid #222; padding:9px; min-height:65px; line-height:1.5; }
    .totals { border:1px solid #222; padding:5px 9px; } .total-row { display:flex; justify-content:space-between; gap:12px; padding:5px 0; border-bottom:1px solid #ddd; }
    .total-row:last-child { border:0; } .grand-total { border-top:1px solid #111; font-weight:700; font-size:12px; padding-top:7px; margin-top:3px; }
    .declaration { border:1px solid #222; padding:8px 9px; margin-top:12px; line-height:1.5; }
    .payment-sign { display:grid; grid-template-columns:1fr 1fr; margin-top:12px; border:1px solid #222; min-height:96px; }
    .payment { padding:9px; border-right:1px solid #222; line-height:1.6; } .sign { display:flex; flex-direction:column; justify-content:space-between; padding:9px; text-align:right; }
    .sign-line { border-top:1px solid #777; padding-top:5px; text-align:center; } .footer { margin-top:12px; text-align:center; border-top:1px solid #222; padding-top:7px; font-size:8px; color:#444; }
    .bank-title { font-weight:700; margin-bottom:4px; } .word-amount { text-transform:uppercase; font-weight:700; }
    @media print { tr { break-inside:avoid; } .payment-sign,.declaration { break-inside:avoid; } }
  </style></head><body>
    <header class="header"><div><div class="logo">${escapeHtml(company.name || 'Rudra Gems')}</div><div class="business">${escapeHtml(company.businessType || '')}</div></div>
      <div class="company-contact">${escapeHtml(company.address || '')}<br>${escapeHtml(company.email || '')} &nbsp; ${escapeHtml(company.website || '')}<br>GSTIN: ${escapeHtml(company.gstin || '')} &nbsp; PAN: ${escapeHtml(company.pan || '')}</div></header>
    <div class="title">TAX INVOICE</div>
    <section class="party-grid"><div class="party"><div class="label">BILL TO</div><div class="party-name">${escapeHtml(customer.name || '')}</div><div class="address">${addressText(customer)}</div>
      ${customer.gstin ? `<div class="party-detail"><b>GSTIN:</b> ${escapeHtml(customer.gstin)}</div>` : ''}${customer.pan ? `<div><b>PAN:</b> ${escapeHtml(customer.pan)}</div>` : ''}${customer.broker ? `<div><b>Broker:</b> ${escapeHtml(customer.broker)}</div>` : ''}</div>
      <div class="metadata"><div class="metadata-row"><span>Invoice no.</span><strong>${escapeHtml(invoice.invoiceNumber || '')}</strong></div><div class="metadata-row"><span>Invoice date</span><strong>${dateText(invoice.invoiceDate)}</strong></div><div class="metadata-row"><span>Due date</span><strong>${dateText(invoice.dueDate)}</strong></div><div class="metadata-row"><span>Payment terms</span><strong>${escapeHtml(invoice.paymentTerms || '—')}</strong></div></div></section>
    <table><thead><tr><th style="width:7%">SR.</th><th>PRODUCT / SERVICE</th><th style="width:11%">HSN</th><th style="width:12%">CARAT</th><th style="width:16%">RATE / CARAT</th><th style="width:18%">AMOUNT</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="place"><b>Place of supply:</b> ${escapeHtml(invoice.placeOfSupply || customer.state || '—')}</div>
    <section class="amount-grid"><div class="words-box"><div class="label">TOTAL AMOUNT IN WORDS</div><div class="word-amount">${escapeHtml(invoice.totals?.amountInWords || '')}</div></div>
      <div class="totals"><div class="total-row"><span>Total before tax</span><strong>${currency(invoice.totals?.subtotal)}</strong></div>${taxes}<div class="total-row"><span>Round off</span><strong>${currency(invoice.totals?.roundOff)}</strong></div><div class="total-row grand-total"><span>Invoice total</span><strong>${currency(invoice.totals?.total)}</strong></div></div></section>
    <div class="declaration"><b>DECLARATION</b><br>We hereby declare that the goods covered by this invoice are of conflict-free origin and that all particulars are true and correct.</div>
    <section class="payment-sign"><div class="payment"><div class="bank-title">${escapeHtml(company.name || 'Rudra Gems')} — PAYMENT DETAILS</div>Bank: ${escapeHtml(company.bank?.bankName || '')}<br>Account no.: ${escapeHtml(company.bank?.accountNumber || '')}<br>IFSC: ${escapeHtml(company.bank?.ifsc || '')}<br>Branch: ${escapeHtml(company.bank?.branch || '')}</div>
      <div class="sign"><div>For <b>${escapeHtml(company.name || 'Rudra Gems')}</b></div><div class="sign-line">Authorized signatory</div></div></section>
    <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:8px"><span>Received the goods in good order and condition</span><span>Buyer's signature: _______________________</span></div>
    <footer class="footer">${escapeHtml(company.name || 'Rudra Gems')} &nbsp; | &nbsp; ${escapeHtml(company.address || '')} &nbsp; | &nbsp; ${escapeHtml(company.email || '')} &nbsp; | &nbsp; ${escapeHtml(company.website || '')}</footer>
    </body></html>`
}

export async function renderInvoicePdf(invoice) {
  const browser = process.env.VERCEL
    ? await launchServerlessBrowser()
    : await launchLocalBrowser()
  try {
    const page = await browser.newPage()
    await page.setContent(invoiceHtml(invoice), { waitUntil: 'networkidle0' })
    return Buffer.from(await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true, displayHeaderFooter: false }))
  } finally { await browser.close() }
}

async function launchLocalBrowser() {
  const { default: puppeteer } = await import('puppeteer')
  return puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] })
}

async function launchServerlessBrowser() {
  const [{ default: chromium }, { default: puppeteer }] = await Promise.all([
    import('@sparticuz/chromium'),
    import('puppeteer-core')
  ])
  return puppeteer.launch({
    args: chromium.args,
    executablePath: await chromium.executablePath(),
    headless: true
  })
}
