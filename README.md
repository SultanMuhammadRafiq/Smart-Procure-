# SmartProcure

SmartProcure is a procurement workflow MVP built with Next.js, React, TypeScript, Supabase, and OpenRouter.

It covers a controlled purchasing lifecycle from requisition to payment. The core sourcing flow is:

Purchase Requisition → PR Review and Approval → Supplier Selection → Quotation Collection → Comparative Statement

## Links

- Live site: https://smart-procure-puw9nnr0f-sultan-muhammads-projects.vercel.app/
- Source code: https://github.com/SultanMuhammadRafiq/Smart-Procure-

## Architecture

```mermaid
flowchart LR
  U[Browser] --> N[Next.js app and API routes on Vercel]
  U --> A[Supabase Auth]
  N --> D[(Supabase Postgres with row-level security)]
  N --> O[OpenRouter API]
```

The browser signs in with Supabase Auth. API routes check the session, then read and write records in Postgres. The chatbot route loads the signed-in user's records and sends them with the question to OpenRouter.

## Features

- Responsive procurement dashboard
- Persistent light and dark color schemes
- Interactive dashboard charts for estimated department spend, request status, and quotation price/delivery trade-offs
- Supabase email/password sign-up and sign-in
- Supplier directory and supplier status
- Purchase request creation and tracking
- Quotation recording for approved purchase requests
- Comparative statements with price, delivery, and payment terms
- OpenRouter procurement analysis assistant
- RFQ management
- Approval workflow
- Purchase order tracking
- Goods receipt management
- PO and goods receipt-based invoice verification
- Payment processing
- Demo data and browser persistence without external credentials
- Supabase row-level security policies for role-based access

## Technology

- Next.js 16
- React 19
- TypeScript
- Supabase SSR and Supabase JS
- OpenRouter API
- Lucide React icons

## Getting Started

### Requirements

- Node.js 20.9 or newer
- npm
- Optional: Supabase project
- Optional: OpenRouter API key

### Installation

```powershell
npm install
```

### Environment Variables

Copy the example environment file:

```powershell
Copy-Item frontend\.env.example frontend\.env.local
```

Configure these values as needed:

```text
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
OPENROUTER_API_KEY=your-openrouter-key
OPENROUTER_MODEL=openai/gpt-4o-mini
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Use the Supabase project's publishable key here. Existing deployments may continue using `NEXT_PUBLIC_SUPABASE_ANON_KEY`; the app supports both names. Make sure the URL and key belong to the same Supabase project. Supabase and OpenRouter are optional for the demo. When credentials are absent, the app uses local demo data and the AI route returns a demo response.
When Supabase is configured, sign in with a Supabase Auth account; procurement data is loaded and changed through authenticated server APIs. Requests are not silently saved to local demo storage in this mode.

### Run the Application

```powershell
npm run dev
```

Open `http://localhost:3000`.

### Production Build

```powershell
npm run build
npm start
```

### Deploy to Vercel

Import the GitHub repository and set the Vercel **Root Directory** to `frontend`.
Vercel should detect Next.js from `frontend/package.json`; keep the default build
command (`npm run build`) and output directory. Add any required environment
variables from `frontend/.env.example` in the Vercel project settings.

## Supabase Setup

1. Create a Supabase project.
2. Open the SQL editor.
3. Run [frontend/supabase/schema.sql](./frontend/supabase/schema.sql).
4. Add the project URL and publishable key to `frontend/.env.local`.

The schema creates the tables, role-specific row-level security policies, and database functions that atomically submit and decide purchase-request approvals:

- `suppliers`
- `purchase_requests`
- `quotations`
- `rfqs`, `approvals`, `purchase_orders`, `goods_receipts`, `invoices`, and `payments`
- Row-level security policies for admin, procurement, approver, warehouse, and finance roles
- Database functions for atomic request approvals, invoice verification, and payment completion

Set each user's role in Supabase Auth `app_metadata` (for example in a trusted admin process). Never let a client update its own `app_metadata` role:

```json
{
  "role": "procurement"
}
```

The `/api/procurement` route verifies the session and role before processing reads or writes. The AI route also requires a session when Supabase is configured. Apply the schema in the Supabase SQL editor after changes to keep the database policies and RPCs current.

## OpenRouter Setup

Set `OPENROUTER_API_KEY` in `frontend/.env.local` to enable live AI analysis.

The default model is `openai/gpt-4o-mini` and can be changed with `OPENROUTER_MODEL`.

The assistant is restricted to analysis and recommendations. It cannot approve transactions or act as an authorized approver.

## Business Rules

- Purchase requests require a unique PR number.
- Only approved purchase requests can receive quotations.
- Each quotation must reference an existing PR and supplier.
- Multiple suppliers may quote against one PR.
- Quotation totals are stored and displayed automatically.
- Comparative statements show price, delivery, and payment terms.
- Lowest price is only an indicator and never an automatic award.
- Supplier selection requires an authorized user decision.
- Transactions are stored in Supabase when integration is configured.

## Project Structure

```text
frontend/
  app/                  Next.js routes, layout, and global styles
  components/           Screens and client workflows
  lib/                  Domain types, demo data, and Supabase client
  supabase/schema.sql   Database tables and RLS policies
  .env.example          Environment variable template
  next.config.ts        Next.js configuration
  tsconfig.json         Frontend TypeScript configuration
package.json            Root dependencies and frontend commands
```

## Available Commands

```powershell
npm run dev      # Start the development server
npm run build    # Create a production build
npm start        # Start the production server
npm run lint     # Run ESLint
```

## MVP Scope

Implemented in Priority 1:

- Authentication
- Dashboard
- Supplier management
- Purchase request management
- Quotation management
- Comparative statement
- OpenRouter AI assistant

Priority 2 is implemented for RFQ management, approval workflows, purchase orders, goods receipts, invoice verification, and payment processing.
