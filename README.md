# ClinicBridge

**ClinicBridge** is middleware for optical clinics. It does **not** replace the
clinic CRM/EMR — the CRM remains the source of truth for patient records,
visits, appointments, and billing.

ClinicBridge automates the **external** workflows clinics run outside their
CRM:

- Lab orders (Wink Lab, Vision Lab East, etc.)
- Lens/frame order PDFs
- Order tracking & lab confirmation matching
- Redos / remakes
- Insurance Assist (eligibility, predetermination, claim submission, status,
  feedback review) — **not billing**
- Document intake (lab confirmations, claim feedback, predetermination
  responses, lab invoices)
- External portal autofill demos
- Workflow timelines & audit log

## Product rules encoded in the code

- ⛔ No `Patient` model — only `PatientReference` (a thin pointer to the CRM).
- ⛔ No `BillingSession` or generic billing module.
- ✅ `ExternalWorkflowTask` is the core unit of work. Lab orders, redos, and
  insurance assists are typed specializations.
- ✅ Insurance work is **Insurance Assist**, never "billing".
- ✅ External portals are controlled by `PortalMapping`s and per-field
  `PortalFieldMapping`s.
- ✅ This first version uses **mock data and demo portals only**. No backend,
  no auth, no real PHI.

## Tech stack

- Next.js 14 App Router
- TypeScript
- Tailwind CSS
- shadcn/ui-style primitives (Card, Badge, Button, Input, Table, Separator)
- lucide-react

## Routes

| Route                       | Purpose                                           |
| --------------------------- | ------------------------------------------------- |
| `/dashboard`                | Operational overview (middleware-specific cards)  |
| `/workflow-tasks`           | All `ExternalWorkflowTask`s in one list           |
| `/documents`                | Inbound PDFs and parsing/matching status          |
| `/lab-orders`               | Lab order automations                             |
| `/lab-orders/[id]`          | Lab order (or redo) detail                        |
| `/insurance-assist`         | Carrier portal assist tasks                       |
| `/insurance-assist/[id]`    | Insurance Assist task detail                      |
| `/redos`                    | Redo / remake tracking                            |
| `/templates`                | Document templates and extraction rules           |
| `/portal-mappings`          | Lab and insurance portal field mappings           |
| `/demo-portals/wink-lab`    | Demo lab portal autofill (Wink)                   |
| `/demo-portals/telus`       | Demo carrier portal autofill (TELUS eClaims)      |
| `/settings`                 | Clinic profile, CRM connection, portal credentials |

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000 — you'll be redirected to `/dashboard`.

## Project layout

```
src/
  app/                    # Next.js App Router routes
  components/
    shell/                # AppShell, top bar, sidebar nav
    ui/                   # shadcn-style primitives
    dashboard/            # dashboard widgets
    demo-portals/         # demo portal frame & autofilled field
  data/                   # mock data for the demo
  domain/                 # domain types (PatientReference, ExternalWorkflowTask, …)
  lib/                    # utilities
```

## What ClinicBridge is **not**

- ❌ A CRM
- ❌ An EMR
- ❌ A billing system
- ❌ An appointment manager
- ❌ A clinic POS

ClinicBridge is the layer **around** those tools that automates the external
workflows that clinics today do by hand — submitting lab orders, chasing redos,
filling out carrier portals, and wrangling inbound PDFs.
