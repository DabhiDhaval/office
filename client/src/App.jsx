import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity, ArrowDownToLine, ArrowLeft, ArrowRight, BadgeIndianRupee,
  Building2, CalendarDays, Check,
  FileText, LayoutDashboard, LogOut, Menu, Plus, Search, Settings,
  ShieldCheck, Trash2, Users, X
} from 'lucide-react'
import { api, errorMessage } from './api'

const money = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 2
}).format(Number(value || 0))
const today = () => new Date().toISOString().slice(0, 10)
const emptyProduct = () => ({ name: '', hsnCode: '', carat: '', ratePerCarat: '' })
const emptyInvoice = () => ({
  customerId: '', customer: { name: '', address: '', city: '', state: '', country: 'India', gstin: '', pan: '', broker: '' },
  invoiceDate: today(), dueDate: '', paymentTerms: '', placeOfSupply: '',
  taxType: 'intra', taxRates: { cgst: 0.75, sgst: 0.75, igst: 1.5 },
  products: [emptyProduct()], status: 'draft'
})

function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('mansi_user') || 'null'))
  const [page, setPage] = useState('dashboard')
  const [editingInvoiceId, setEditingInvoiceId] = useState(null)
  const [mobileNav, setMobileNav] = useState(false)
  const [toast, setToast] = useState('')
  const [refresh, setRefresh] = useState(0)
  const notify = (message) => { setToast(message); window.setTimeout(() => setToast(''), 3500) }
  useEffect(() => {
    const logout = () => { setUser(null); setPage('dashboard') }
    window.addEventListener('mansi:unauthorized', logout)
    return () => window.removeEventListener('mansi:unauthorized', logout)
  }, [])
  const signOut = () => {
    api.post('/auth/logout').catch((err) => notify(errorMessage(err))).finally(() => {
      localStorage.removeItem('mansi_token')
      localStorage.removeItem('mansi_user')
      setUser(null)
    })
  }
  if (!user) return <Login onLogin={(data) => {
    localStorage.setItem('mansi_token', data.token)
    localStorage.setItem('mansi_user', JSON.stringify(data.user))
    setUser(data.user)
  }} />

  const nav = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'invoices', label: 'Invoices', icon: FileText },
    { key: 'customers', label: 'Customers', icon: Users },
    { key: 'settings', label: 'Company settings', icon: Building2 }
  ]
  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark">R</div><div><strong>RUDRA GEMS</strong><small>INVOICE MANAGEMENT</small></div></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{nav.map(({ key, label, icon: Icon }) =>
        <button className={`nav-item ${page === key ? 'active' : ''}`} key={key} onClick={() => { setPage(key); setMobileNav(false) }}>
          <Icon size={18} strokeWidth={1.8} /> <span>{label}</span>
        </button>)}</nav>
      <div className="sidebar-bottom">
        <div className="secure-note"><ShieldCheck size={17} /><span>Secure workspace<br /><small>Your invoices stay protected</small></span></div>
        <div className="user-card"><div className="avatar">{(user.name || user.email || 'U').slice(0, 1).toUpperCase()}</div><div className="user-meta"><strong>{user.name || user.email}</strong><small>{user.role}</small></div><button className="icon-btn" title="Log out" onClick={signOut}><LogOut size={17} /></button></div>
      </div>
    </aside>
    <main className="main-panel">
      <header className="topbar"><button className="mobile-menu icon-btn" onClick={() => setMobileNav(!mobileNav)}><Menu size={20} /></button><div className="breadcrumb">RUDRA GEMS <span>/</span> {nav.find((item) => item.key === page)?.label || 'New invoice'}</div><div className="topbar-right"><span className="status-dot" /> GST workspace <div className="top-avatar">{(user.name || 'R').slice(0, 1).toUpperCase()}</div></div></header>
      <section className="content">
        {page === 'dashboard' && <Dashboard go={setPage} refresh={refresh} />}
        {page === 'invoices' && <Invoices notify={notify} refresh={refresh} onChanged={() => setRefresh(refresh + 1)} onNew={() => setPage('new-invoice')} onEdit={(id) => { setEditingInvoiceId(id); setPage('edit-invoice') }} />}
        {page === 'customers' && <Customers notify={notify} />}
        {page === 'settings' && <SettingsPage user={user} notify={notify} />}
        {(page === 'new-invoice' || page === 'edit-invoice') && <InvoiceEditor invoiceId={page === 'edit-invoice' ? editingInvoiceId : null} notify={notify} onBack={() => setPage('invoices')} onSaved={() => { setRefresh(refresh + 1); setPage('invoices') }} />}
      </section>
    </main>
    {mobileNav && <button className="nav-scrim" onClick={() => setMobileNav(false)} aria-label="Close navigation" />}
    {toast && <div className="toast"><Check size={17} />{toast}</div>}
  </div>
}

function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('')
    try { const { data } = await api.post('/auth/login', { email, password }); onLogin(data) }
    catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }
  return <main className="login-page"><div className="login-card">
    <div className="brand login-brand"><div className="brand-mark">R</div><div><strong>RUDRA GEMS</strong><small>INVOICE MANAGEMENT</small></div></div>
    <div className="login-intro"><span className="eyebrow">WELCOME BACK</span><h1>Your office,<br />in good order.</h1><p>Sign in to manage tax invoices and customer records.</p></div>
    <form onSubmit={submit} className="stack-form"><label>Email address<input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" /></label><label>Password<input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" /></label>{error && <div className="form-error">{error}</div>}<button className="primary-btn full-btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}<ArrowRight size={17} /></button></form>
    <p className="login-foot"><ShieldCheck size={15} /> Authorized Rudra Gems staff only</p>
  </div><div className="login-aside"><div className="aside-glow" /><div className="aside-copy"><span>MADE FOR THE DETAILS</span><h2>Every invoice,<br />precisely accounted for.</h2><p>A focused workspace for your GST billing, customer records and financial year.</p></div><div className="aside-bottom">RUDRA GEMS <span>•</span> INDIA</div></div></main>
}

function PageTitle({ eyebrow, title, description, action }) {
  return <div className="page-title"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>
}

function Dashboard({ go, refresh }) {
  const [data, setData] = useState(null)
  const [invoices, setInvoices] = useState([])
  const [error, setError] = useState('')
  useEffect(() => {
    Promise.all([api.get('/dashboard'), api.get('/invoices?limit=6')])
      .then(([summary, recent]) => { setData(summary.data); setInvoices(recent.data.invoices) })
      .catch((err) => setError(errorMessage(err)))
  }, [refresh])
  const stats = [
    { label: 'Invoices generated', value: data?.totalInvoices ?? '—', foot: 'All time', icon: FileText },
    { label: 'Total invoice value', value: data ? money(data.totalAmount) : '—', foot: 'Finalized invoices', icon: BadgeIndianRupee },
    { label: 'This month', value: data ? money(data.monthlySales) : '—', foot: 'Sales this month', icon: Activity }
  ]
  return <><PageTitle eyebrow="OVERVIEW" title="Good day." description="Here’s the latest from your invoice workspace." action={<button className="primary-btn" onClick={() => go('new-invoice')}><Plus size={18} /> Create new invoice</button>} />
    {error && <div className="banner-error">{error}</div>}
    <div className="stats-grid">{stats.map(({ label, value, foot, icon: Icon }) => <article className="stat-card" key={label}><div className="stat-top"><span>{label}</span><div className="stat-icon"><Icon size={19} /></div></div><strong>{value}</strong><small>{foot}</small></article>)}</div>
    <section className="section-card recent-card"><div className="section-heading"><div><span className="eyebrow">YOUR WORK</span><h2>Recent invoices</h2></div><button className="text-btn" onClick={() => go('invoices')}>View all <ArrowRight size={15} /></button></div>
      {invoices.length ? <InvoiceTable invoices={invoices} /> : <EmptyState title="No invoices yet" text="Create your first invoice and it will appear here." action={<button className="secondary-btn" onClick={() => go('new-invoice')}><Plus size={16} /> Create an invoice</button>} />}
    </section>
  </>
}

function InvoiceTable({ invoices, onDownload }) {
  return <div className="table-scroll"><table><thead><tr><th>INVOICE</th><th>CUSTOMER</th><th>DATE</th><th>STATUS</th><th className="align-right">TOTAL</th><th /></tr></thead><tbody>
    {invoices.map((item) => <tr key={item._id}><td><strong className="mono">{item.invoiceNumber}</strong></td><td>{item.customer?.name || '—'}</td><td>{new Date(item.invoiceDate).toLocaleDateString('en-IN')}</td><td><span className={`pill ${item.status}`}>{item.status}</span></td><td className="align-right amount">{money(item.totals?.total)}</td><td>{onDownload && <button className="icon-btn download-btn" title="Download PDF" onClick={() => onDownload(item)}><ArrowDownToLine size={17} /></button>}</td></tr>)}
  </tbody></table></div>
}

function EmptyState({ title, text, action }) {
  return <div className="empty-state"><div className="empty-icon"><FileText size={22} /></div><strong>{title}</strong><p>{text}</p>{action}</div>
}

function Invoices({ notify, refresh, onChanged, onNew, onEdit }) {
  const [invoices, setInvoices] = useState([])
  const [query, setQuery] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [financialYearFilter, setFinancialYearFilter] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const isAdmin = JSON.parse(localStorage.getItem('mansi_user') || '{}').role === 'admin'
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/invoices', { params: { q: query, from: from || undefined, to: to || undefined, financialYear: financialYearFilter || undefined, limit: 100 } })
      setInvoices(data.invoices); setError('')
    } catch (err) { setError(errorMessage(err)) } finally { setLoading(false) }
  }, [query, from, to, financialYearFilter])
  useEffect(() => { load() }, [load, refresh])
  const download = async (invoice) => {
    try {
      const response = await api.get(`/invoices/${invoice._id}/pdf`, { responseType: 'blob' })
      const url = URL.createObjectURL(response.data); const link = document.createElement('a')
      link.href = url; link.download = `${invoice.invoiceNumber.replaceAll('/', '-')}.pdf`; link.click(); URL.revokeObjectURL(url)
    } catch (err) { notify(errorMessage(err)) }
  }
  const viewPdf = async (invoice) => {
    const preview = window.open('about:blank', '_blank')
    try {
      const response = await api.get(`/invoices/${invoice._id}/pdf`, { responseType: 'blob' })
      const url = URL.createObjectURL(response.data)
      if (preview) { preview.location.href = url; preview.addEventListener('beforeunload', () => URL.revokeObjectURL(url), { once: true }) }
      else { URL.revokeObjectURL(url); notify('Allow pop-ups to preview this invoice') }
    } catch (err) { preview?.close(); notify(errorMessage(err)) }
  }
  const duplicate = async (invoice) => {
    try { await api.post(`/invoices/${invoice._id}/duplicate`); notify('Draft invoice created'); load(); onChanged() }
    catch (err) { notify(errorMessage(err)) }
  }
  const finalize = async (invoice) => {
    if (!window.confirm(`Finalize ${invoice.invoiceNumber}? Finalized invoices cannot be edited.`)) return
    try { await api.post(`/invoices/${invoice._id}/finalize`); notify('Invoice finalized'); load(); onChanged() }
    catch (err) { notify(errorMessage(err)) }
  }
  const cancel = async (invoice) => {
    if (!window.confirm(`Cancel ${invoice.invoiceNumber}? This action is recorded in the audit log.`)) return
    try { await api.post(`/invoices/${invoice._id}/cancel`); notify('Invoice cancelled'); load(); onChanged() }
    catch (err) { notify(errorMessage(err)) }
  }
  const renumber = async (invoice) => {
    const invoiceNumber = window.prompt('Enter the replacement invoice number:', invoice.invoiceNumber)
    if (!invoiceNumber || invoiceNumber === invoice.invoiceNumber) return
    try { await api.patch(`/invoices/${invoice._id}/number`, { invoiceNumber }); notify('Invoice number updated and audited'); load(); onChanged() }
    catch (err) { notify(errorMessage(err)) }
  }
  const thisYear = new Date().getFullYear()
  const currentFinancialYear = new Date().getMonth() >= 3 ? thisYear : thisYear - 1
  const yearOptions = [0, 1, 2, 3].map((offset) => {
    const start = currentFinancialYear - offset
    return `${start}-${String((start + 1) % 100).padStart(2, '0')}`
  })
  return <><PageTitle eyebrow="BILLING" title="Invoices" description="Search, review and manage your tax invoices." action={<button className="primary-btn" onClick={onNew}><Plus size={18} /> New invoice</button>} />
    <div className="filter-bar"><div className="search-field"><Search size={17} /><input placeholder="Invoice number or customer" value={query} onChange={(e) => setQuery(e.target.value)} /></div><label className="date-filter"><CalendarDays size={16} /><input aria-label="From date" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label><span className="date-separator">to</span><label className="date-filter"><CalendarDays size={16} /><input aria-label="To date" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label><select className="fy-filter" aria-label="Financial year" value={financialYearFilter} onChange={(e) => setFinancialYearFilter(e.target.value)}><option value="">All financial years</option>{yearOptions.map((year) => <option key={year} value={year}>{year}</option>)}</select></div>
    {error && <div className="banner-error">{error}</div>}
    <section className="section-card invoice-history"><div className="section-heading"><div><span className="eyebrow">RECORDS</span><h2>Invoice history <span className="count-badge">{invoices.length}</span></h2></div><span className="muted">{loading ? 'Updating…' : 'Newest first'}</span></div>
      {invoices.length ? <><InvoiceTable invoices={invoices} onDownload={download} /><div className="invoice-actions">{invoices.map((invoice) => <div key={invoice._id} className="row-actions"><span>{invoice.invoiceNumber}</span><div><button className="small-btn" onClick={() => viewPdf(invoice)}>View / print</button>{invoice.status === 'draft' && <button className="small-btn" onClick={() => onEdit(invoice._id)}>Edit</button>}{invoice.status === 'draft' && <button className="small-btn" onClick={() => finalize(invoice)}>Finalize</button>}<button className="small-btn" onClick={() => duplicate(invoice)}>Duplicate</button>{isAdmin && <button className="small-btn" onClick={() => renumber(invoice)}>Renumber</button>}{isAdmin && invoice.status !== 'cancelled' && <button className="small-btn danger-text" onClick={() => cancel(invoice)}>Cancel</button>}</div></div>)}</div></> : <EmptyState title="No matching invoices" text="Adjust your search or create a new invoice." />}
    </section>
  </>
}

function Customers({ notify }) {
  const [customers, setCustomers] = useState([])
  const [query, setQuery] = useState('')
  const [form, setForm] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => api.get('/customers', { params: { q: query } }).then(({ data }) => { setCustomers(data.customers); setError('') }).catch((err) => setError(errorMessage(err))), [query])
  useEffect(() => { load() }, [load])
  const save = async (event) => {
    event.preventDefault()
    try {
      if (form._id) await api.put(`/customers/${form._id}`, form)
      else await api.post('/customers', form)
      setForm(null); notify('Customer saved'); load()
    } catch (err) { notify(errorMessage(err)) }
  }
  const edit = (customer) => setForm({ name: '', address: '', city: '', state: '', country: 'India', gstin: '', pan: '', broker: '', ...customer })
  return <><PageTitle eyebrow="DIRECTORY" title="Customers" description="Keep customer billing details ready for your next invoice." action={<button className="primary-btn" onClick={() => edit({})}><Plus size={18} /> Add customer</button>} />
    <div className="filter-bar"><div className="search-field"><Search size={17} /><input placeholder="Search customers" value={query} onChange={(e) => setQuery(e.target.value)} /></div></div>
    {error && <div className="banner-error">{error}</div>}
    <section className="section-card"><div className="section-heading"><div><span className="eyebrow">CUSTOMER DIRECTORY</span><h2>Saved customers <span className="count-badge">{customers.length}</span></h2></div></div>
      {customers.length ? <div className="customer-grid">{customers.map((customer) => <article key={customer._id} className="customer-card"><div className="customer-top"><div className="customer-avatar">{customer.name?.slice(0, 1).toUpperCase()}</div><button className="text-btn" onClick={() => edit(customer)}>Edit</button></div><h3>{customer.name}</h3><p>{[customer.city, customer.state, customer.country].filter(Boolean).join(', ') || 'Address not provided'}</p><div className="customer-details"><span>GSTIN</span><strong>{customer.gstin || '—'}</strong></div><div className="customer-details"><span>PAN</span><strong>{customer.pan || '—'}</strong></div></article>)}</div> : <EmptyState title="No saved customers" text="Add a customer to speed up future invoice creation." action={<button className="secondary-btn" onClick={() => edit({})}><Plus size={16} /> Add customer</button>} />}
    </section>
    {form && <Modal title={form._id ? 'Edit customer' : 'Add customer'} close={() => setForm(null)}><form className="modal-form" onSubmit={save}><label className="span-2">Customer / company name<input required value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label><label className="span-2">Address<textarea rows="2" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} /></label><label>City<input value={form.city || ''} onChange={(e) => setForm({ ...form, city: e.target.value })} /></label><label>State<input value={form.state || ''} onChange={(e) => setForm({ ...form, state: e.target.value })} /></label><label>Country<input value={form.country || ''} onChange={(e) => setForm({ ...form, country: e.target.value })} /></label><label>GSTIN<input value={form.gstin || ''} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} maxLength="15" /></label><label>PAN<input value={form.pan || ''} onChange={(e) => setForm({ ...form, pan: e.target.value.toUpperCase() })} maxLength="10" /></label><label>Broker details<input value={form.broker || ''} onChange={(e) => setForm({ ...form, broker: e.target.value })} /></label><div className="modal-actions"><button type="button" className="secondary-btn" onClick={() => setForm(null)}>Cancel</button><button className="primary-btn"><Check size={16} /> Save customer</button></div></form></Modal>}
  </>
}

function SettingsPage({ user, notify }) {
  const [settings, setSettings] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { api.get('/company').then(({ data }) => setSettings(data.company)).catch((err) => setError(errorMessage(err))) }, [])
  const update = (key, value) => setSettings({ ...settings, [key]: value })
  const updateBank = (key, value) => setSettings({ ...settings, bank: { ...settings.bank, [key]: value } })
  const save = async (event) => {
    event.preventDefault()
    try { await api.put('/company', settings); notify('Company settings updated') }
    catch (err) { notify(errorMessage(err)) }
  }
  if (error) return <><PageTitle eyebrow="CONFIGURATION" title="Company settings" description="Your business details used on each invoice." /><div className="banner-error">{error}</div></>
  if (!settings) return <div className="loading-state">Loading company profile…</div>
  return <><PageTitle eyebrow="CONFIGURATION" title="Company settings" description="Your business details are captured in every new invoice." action={<div className="saved-badge"><ShieldCheck size={16} /> Saved to your workspace</div>} />
    <form className="settings-form" onSubmit={save}>
      <section className="section-card form-section"><div className="form-section-head"><div className="section-icon"><Building2 size={19} /></div><div><h2>Business profile</h2><p>Legal and contact details for your invoices.</p></div></div><div className="form-grid"><label>Company name<input required value={settings.name || ''} onChange={(e) => update('name', e.target.value)} /></label><label>Business type<input value={settings.businessType || ''} onChange={(e) => update('businessType', e.target.value)} /></label><label className="span-2">Registered address<textarea rows="2" value={settings.address || ''} onChange={(e) => update('address', e.target.value)} /></label><label>Email<input type="email" value={settings.email || ''} onChange={(e) => update('email', e.target.value)} /></label><label>Website<input value={settings.website || ''} onChange={(e) => update('website', e.target.value)} /></label><label>GSTIN<input maxLength="15" value={settings.gstin || ''} onChange={(e) => update('gstin', e.target.value.toUpperCase())} /></label><label>PAN<input maxLength="10" value={settings.pan || ''} onChange={(e) => update('pan', e.target.value.toUpperCase())} /></label></div></section>
      <section className="section-card form-section"><div className="form-section-head"><div className="section-icon"><BadgeIndianRupee size={19} /></div><div><h2>Bank details</h2><p>Payment information shown on the invoice.</p></div></div><div className="form-grid"><label>Account number<input value={settings.bank?.accountNumber || ''} onChange={(e) => updateBank('accountNumber', e.target.value)} /></label><label>Bank<input value={settings.bank?.bankName || ''} onChange={(e) => updateBank('bankName', e.target.value)} /></label><label>IFSC code<input value={settings.bank?.ifsc || ''} onChange={(e) => updateBank('ifsc', e.target.value.toUpperCase())} /></label><label>Branch<input value={settings.bank?.branch || ''} onChange={(e) => updateBank('branch', e.target.value)} /></label></div></section>
      <section className="section-card form-section"><div className="form-section-head"><div className="section-icon"><Activity size={19} /></div><div><h2>Default GST rates</h2><p>Starting values for a new invoice; each invoice keeps its own rates.</p></div></div><div className="form-grid rate-grid">{['cgst', 'sgst', 'igst'].map((key) => <label key={key}>{key.toUpperCase()} (%)<input type="number" min="0" max="100" step="0.01" value={settings.defaultTaxRates?.[key] ?? 0} onChange={(e) => update('defaultTaxRates', { ...settings.defaultTaxRates, [key]: Number(e.target.value) })} /></label>)}</div></section>
      <div className="settings-bottom"><div><ShieldCheck size={16} /> Only administrators can change company details.</div><button className="primary-btn" disabled={user.role !== 'admin'}><Check size={17} /> Save settings</button></div>
    </form>
  </>
}

function InvoiceEditor({ invoiceId, notify, onBack, onSaved }) {
  const [invoice, setInvoice] = useState(emptyInvoice())
  const [customers, setCustomers] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    Promise.all([api.get('/customers'), api.get('/company')]).then(([customerData, companyData]) => {
      setCustomers(customerData.data.customers)
      if (!invoiceId) setInvoice((current) => ({ ...current, taxRates: { ...companyData.data.company.defaultTaxRates } }))
    }).catch((err) => setError(errorMessage(err)))
    if (invoiceId) {
      api.get(`/invoices/${invoiceId}`).then(({ data }) => {
        const saved = data.invoice
        if (saved.status !== 'draft') throw new Error('Only draft invoices can be edited')
        setInvoice({
          customerId: saved.customerId || '',
          customer: saved.customer,
          invoiceDate: new Date(saved.invoiceDate).toISOString().slice(0, 10),
          dueDate: saved.dueDate ? new Date(saved.dueDate).toISOString().slice(0, 10) : '',
          paymentTerms: saved.paymentTerms || '', placeOfSupply: saved.placeOfSupply || '',
          taxType: saved.taxType, taxRates: saved.taxRates, products: saved.products, status: saved.status
        })
      }).catch((err) => setError(errorMessage(err)))
    }
  }, [invoiceId])
  const change = (key, value) => setInvoice((current) => ({ ...current, [key]: value }))
  const changeCustomer = (customerId) => {
    const found = customers.find((item) => item._id === customerId)
    setInvoice((current) => ({ ...current, customerId, customer: found ? {
      name: found.name, address: found.address, city: found.city, state: found.state,
      country: found.country, gstin: found.gstin, pan: found.pan, broker: found.broker
    } : current.customer }))
  }
  const changeProduct = (index, key, value) => {
    setInvoice((current) => ({ ...current, products: current.products.map((item, i) => i === index ? { ...item, [key]: value } : item) }))
  }
  const preview = useMemo(() => invoice.products.reduce((sum, product) => sum + Number(product.carat || 0) * Number(product.ratePerCarat || 0), 0), [invoice.products])
  const save = async (event) => {
    event.preventDefault(); setBusy(true); setError('')
    try {
      const payload = { ...invoice, products: invoice.products.map((product) => ({ ...product, carat: Number(product.carat), ratePerCarat: Number(product.ratePerCarat) })) }
      if (invoiceId) await api.put(`/invoices/${invoiceId}`, payload)
      else await api.post('/invoices', payload)
      notify(invoiceId ? 'Draft invoice updated' : 'Draft invoice saved'); onSaved()
    } catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }
  return <><div className="editor-top"><button className="back-btn" onClick={onBack}><ArrowLeft size={17} /> Back to invoices</button><span className="draft-state"><span className="status-dot" /> Draft invoice</span></div>
    <PageTitle eyebrow={`BILLING / ${invoiceId ? 'EDIT DRAFT' : 'NEW'}`} title={invoiceId ? 'Edit draft invoice' : 'Create invoice'} description="Enter the billing details. Tax and totals are calculated by the server." />
    {error && <div className="banner-error">{error}</div>}
    <form className="invoice-form" onSubmit={save}>
      <section className="section-card form-section"><div className="form-section-head"><div className="section-icon"><Users size={19} /></div><div><h2>Customer details</h2><p>Select an existing customer or enter billing details.</p></div></div>
        <div className="form-grid"><label className="span-2">Saved customers<select value={invoice.customerId} onChange={(e) => changeCustomer(e.target.value)}><option value="">Enter a new customer</option>{customers.map((customer) => <option value={customer._id} key={customer._id}>{customer.name}</option>)}</select></label><label className="span-2">Customer / company name<input required value={invoice.customer.name} onChange={(e) => change('customer', { ...invoice.customer, name: e.target.value })} /></label><label className="span-2">Billing address<textarea rows="2" value={invoice.customer.address} onChange={(e) => change('customer', { ...invoice.customer, address: e.target.value })} /></label><label>City<input value={invoice.customer.city} onChange={(e) => change('customer', { ...invoice.customer, city: e.target.value })} /></label><label>State<input value={invoice.customer.state} onChange={(e) => change('customer', { ...invoice.customer, state: e.target.value })} /></label><label>Country<input value={invoice.customer.country} onChange={(e) => change('customer', { ...invoice.customer, country: e.target.value })} /></label><label>GSTIN<input maxLength="15" value={invoice.customer.gstin} onChange={(e) => change('customer', { ...invoice.customer, gstin: e.target.value.toUpperCase() })} /></label><label>PAN<input maxLength="10" value={invoice.customer.pan} onChange={(e) => change('customer', { ...invoice.customer, pan: e.target.value.toUpperCase() })} /></label><label>Broker details<input value={invoice.customer.broker} onChange={(e) => change('customer', { ...invoice.customer, broker: e.target.value })} /></label></div>
      </section>
      <section className="section-card form-section"><div className="form-section-head"><div className="section-icon"><CalendarDays size={19} /></div><div><h2>Invoice information</h2><p>Dates, payment terms and applicable place of supply.</p></div></div><div className="form-grid"><label>Invoice date<input type="date" required value={invoice.invoiceDate} onChange={(e) => change('invoiceDate', e.target.value)} /></label><label>Due date<input type="date" value={invoice.dueDate} onChange={(e) => change('dueDate', e.target.value)} /></label><label>Payment terms<input placeholder="e.g. Due within 30 days" value={invoice.paymentTerms} onChange={(e) => change('paymentTerms', e.target.value)} /></label><label>Place of supply<input value={invoice.placeOfSupply} onChange={(e) => change('placeOfSupply', e.target.value)} /></label></div></section>
      <section className="section-card form-section products-section"><div className="form-section-head"><div className="section-icon"><FileText size={19} /></div><div><h2>Products & services</h2><p>Each line amount is carat multiplied by rate per carat.</p></div><button type="button" className="secondary-btn add-row" onClick={() => change('products', [...invoice.products, emptyProduct()])}><Plus size={16} /> Add line</button></div>
        <div className="product-list">{invoice.products.map((product, index) => <div className="product-row" key={index}><div className="product-row-head"><span>LINE {String(index + 1).padStart(2, '0')}</span>{invoice.products.length > 1 && <button type="button" className="remove-line" onClick={() => change('products', invoice.products.filter((_, i) => i !== index))}><Trash2 size={15} /> Remove</button>}</div><div className="product-grid"><label className="product-name">Product / service<input required value={product.name} onChange={(e) => changeProduct(index, 'name', e.target.value)} placeholder="e.g. Polished diamonds" /></label><label>HSN code<input value={product.hsnCode} onChange={(e) => changeProduct(index, 'hsnCode', e.target.value)} maxLength="8" inputMode="numeric" /></label><label>Carat<input type="number" min="0" step="0.001" required value={product.carat} onChange={(e) => changeProduct(index, 'carat', e.target.value)} /></label><label>Rate / carat<input type="number" min="0" step="0.01" required value={product.ratePerCarat} onChange={(e) => changeProduct(index, 'ratePerCarat', e.target.value)} /></label><div className="line-total"><span>LINE TOTAL</span><strong>{money(Number(product.carat || 0) * Number(product.ratePerCarat || 0))}</strong></div></div></div>)}</div>
      </section>
      <section className="section-card form-section"><div className="form-section-head"><div className="section-icon"><BadgeIndianRupee size={19} /></div><div><h2>Tax & amount</h2><p>Choose the transaction type and set invoice-specific tax rates.</p></div></div><div className="form-grid tax-form-grid"><label>Transaction type<select value={invoice.taxType} onChange={(e) => change('taxType', e.target.value)}><option value="intra">Intra-state (CGST + SGST)</option><option value="inter">Inter-state (IGST)</option></select></label>{(invoice.taxType === 'intra' ? ['cgst', 'sgst'] : ['igst']).map((key) => <label key={key}>{key.toUpperCase()} rate (%)<input type="number" min="0" max="100" step="0.01" value={invoice.taxRates[key]} onChange={(e) => change('taxRates', { ...invoice.taxRates, [key]: Number(e.target.value) })} /></label>)}</div><div className="subtotal-preview"><span>Current product subtotal <small>Server calculates final taxes and rounding when saved</small></span><strong>{money(preview)}</strong></div></section>
      <div className="form-submit"><span><ShieldCheck size={16} /> Review and finalize from invoice history.</span><button className="primary-btn" disabled={busy}>{busy ? 'Saving…' : invoiceId ? 'Update draft' : 'Save as draft'}<ArrowRight size={17} /></button></div>
    </form>
  </>
}

function Modal({ title, children, close }) {
  useEffect(() => {
    const keyDown = (event) => { if (event.key === 'Escape') close() }
    window.addEventListener('keydown', keyDown)
    return () => window.removeEventListener('keydown', keyDown)
  }, [close])
  return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) close() }}><section className="modal"><div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={close} aria-label="Close"><X size={19} /></button></div>{children}</section></div>
}

export default App
