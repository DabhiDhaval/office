# Rudra Gems – Invoice Management System

A React/Vite admin dashboard and Node/Express/Mongoose API for customer records, GST invoices, audit history and printable A4 PDFs.

## Requirements

- Node.js 22.17 or newer and npm
- MongoDB (local for development, MongoDB Atlas or another reachable MongoDB deployment for Vercel)
- Network access on first install so Puppeteer/Chromium can download

## Local development

1. Install dependencies from the project root:

   ```powershell
   npm.cmd install
   ```

2. Configure the API:

   ```powershell
   Copy-Item server\.env.example server\.env
   ```

   Set `MONGODB_URI`, `JWT_SECRET` (at least 32 characters), and `CLIENT_ORIGIN` in `server\.env`. The server loads this file relative to its own source directory, including when a workspace script is launched from the repository root. The example URI is local-only; for Atlas, use a URI such as `mongodb+srv://<db-user>:<url-encoded-password>@<cluster-host>/<database>?retryWrites=true&w=majority` and use the same database URI in Vercel. Never commit `.env`.

3. Create the first administrator. Use a unique password with at least 10 characters:

   ```powershell
   npm.cmd run create-admin -w server -- admin@yourcompany.com "choose-a-unique-password-10-chars-or-more" "Office Admin"
   ```

   Create staff accounts using `npm.cmd run create-staff -w server -- staff@yourcompany.com "choose-a-unique-password-10-chars-or-more" "Staff Name"`.

4. Start both applications:

   ```powershell
   npm.cmd run dev
   ```

   The Vite UI runs at `http://localhost:5173`; the API runs at `http://localhost:4000`. Vite proxies `/api` requests to the local API. MongoDB must be available before starting the API.

5. Sign in with the administrator account. On a new database the company profile is initialized as **Rudra Gems** with other company details blank. Add and verify your legal, tax, address and bank information under **Company settings** before issuing invoices.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `PORT` | Local API port (default `4000`) |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign 8-hour JWT sessions |
| `CLIENT_ORIGIN` | Exact UI origin allowed by CORS |
| `INVOICE_PREFIX` | Invoice number prefix (default `MD`) |
| `INVOICE_START_NUMBER` | First number in each financial year (default `85`) |
| `NODE_ENV` | `development`, `test`, or `production` |
| `VITE_API_URL` | Optional API base URL; normally leave unset so the app uses same-origin `/api` |

Financial years run April–March. MongoDB's yearly counter and unique invoice-number index prevent duplicate generated invoice numbers under concurrent requests. Server-side calculations are the source of truth; intra-state invoices apply CGST/SGST and inter-state invoices apply IGST. Totals round to the nearest whole rupee, with the difference recorded as round off.

## Deploy to Vercel

The root `vercel.json` builds the Vite client as static assets in the root `dist` directory, routes `/api/*` to the root `api/index.js` serverless function before the SPA fallback, and sends all other client-side routes to `dist/index.html`. The function restores the original API path before dispatching to Express. The API reuses its Mongoose connection across warm function invocations. PDF generation uses local Puppeteer during development and `@sparticuz/chromium` with `puppeteer-core` in Vercel.

1. Push the project to a Git provider and import the repository in Vercel. Keep the **Root Directory** at the repository root.
2. Use Node.js **24.x** in the Vercel project settings. The root package requires Node.js 22.17+ for the serverless Chromium runtime.
3. Add these Vercel environment variables for Preview and Production:
   - `MONGODB_URI`: a MongoDB Atlas connection string. A local MongoDB address will not be reachable by Vercel.
   - `JWT_SECRET`: a unique random secret of at least 32 characters.
   - `CLIENT_ORIGIN`: the deployed UI origin, for example `https://your-project.vercel.app`.
   - Optionally set `INVOICE_PREFIX` and `INVOICE_START_NUMBER` before generating any invoices.
   - Leave `VITE_API_URL` unset; the client calls `/api` on the same deployment.
4. In MongoDB Atlas, create a database user and allow network access for the Vercel deployment. Prefer Vercel Static IPs/Secure Compute where available; avoid broad public access when a restricted network path is available.
5. Deploy. The configured build command is `npm run build`, with output in `dist`. Create the first admin against the production database from a secure terminal with the production `MONGODB_URI` and a unique password of at least 10 characters. Do not put database credentials or admin passwords in source control or Vercel build logs.
6. Visit the deployment URL, sign in, and complete **Company settings**. Verify GSTIN, PAN, address, bank account and tax rates before issuing any production invoice.

Vercel Functions have execution time and package-size limits. The configured PDF function has a 60-second maximum; test PDF output on the target Vercel plan. For large documents or heavier traffic, move PDF rendering to a dedicated worker/service.

## Tests and build

```powershell
npm.cmd test
npm.cmd run build
npm.cmd audit
```

Calculation and validation tests run without MongoDB. Full API/PDF smoke tests require a reachable MongoDB instance and Puppeteer/Chromium.

## Business and security notes

- User registration is disabled. Provision admin/staff accounts through the CLI; passwords are stored as bcrypt hashes.
- After provisioning, verify the account in MongoDB Atlas Data Explorer under the database selected by `MONGODB_URI`, in the `users` collection. Search by email and confirm the role; `passwordHash` is a hash, not the original password.
- Staff can create and edit drafts; only administrators can change company details, cancel invoices or change invoice numbers. Finalized invoice content is immutable; cancellations and number changes are audited.
- Cancelling an invoice preserves its original record and does not recycle its number.
- Existing invoice snapshots are preserved during rebranding. Existing company profiles keep their current contact, GST and bank fields when the name is changed; verify those details in settings before issuing invoices under Rudra Gems.
