# TenantPeak - Property Management Platform

**tenantpeak.com** - A modern, high-performance property management SaaS platform built for mid-market property managers in Ontario, Canada. One API to connect to any website. Polar bear approved.

Inspired by Yardi's depth with a streamlined UX/UI similar to DoorLoop.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 + React 18 + Tailwind CSS + TypeScript |
| Backend | Node.js + Express.js |
| Database | PostgreSQL (double-entry accounting) |
| Auth | Clerk with RBAC (Admin, Property Manager, Tenant, Owner) |

## Project Structure

```
mb-app/
├── backend/
│   ├── db/
│   │   ├── migrations/       # PostgreSQL schema migrations
│   │   └── seeds/             # Chart of accounts, demo data
│   └── src/
│       ├── config/            # Database connection
│       ├── controllers/       # Request handlers
│       ├── middleware/         # Validation, error handling
│       ├── routes/            # Express route definitions
│       ├── services/          # Business logic (tax, documents)
│       └── server.js          # Application entry point
├── frontend/
│   └── src/
│       ├── app/               # Next.js app router pages
│       ├── components/        # React components
│       │   ├── dashboard/     # Dashboard widgets
│       │   └── layout/        # Sidebar, TopBar
│       ├── lib/               # API client, utilities
│       └── types/             # TypeScript type definitions
```

## Core Modules

### 1. Property & Unit Management
- Multi-family residential and commercial portfolio support
- Unit-level tracking with status (vacant, occupied, maintenance)
- Commercial units with CAM charges and HST handling

### 2. Tenant Lifecycle
- Full lifecycle: prospect → applicant → approved → active → moved out
- Lease management with Ontario Standard Lease support
- Automated move-in/move-out inspection workflows

### 3. Financial Engine (Double-Entry Accounting)
- Chart of Accounts with 35+ pre-configured accounts
- Journal entries with enforced debit/credit balance
- Automated rent charge generation with HST calculation
- Payment recording with auto-allocation to oldest charges
- Owner disbursement calculation
- Trial balance and income statement reports

### 4. Maintenance Portal
- Work order creation with priority levels (emergency → low)
- Photo upload support
- Vendor assignment and cost tracking
- Internal/external commenting system

### 5. Canadian Specifics (Ontario)
- **HST**: Automatic 13% HST on commercial leases (5% GST + 8% PST)
- **Ontario Standard Lease**: Template generation for residential tenancies
- **N-Series Forms**: N1 (rent increase), N4 (non-payment), N11 (mutual termination)
- **Input Tax Credits**: ITC tracking for vendor invoices

## API Endpoints

### Properties
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/properties` | List properties (filterable) |
| GET | `/api/properties/:id` | Get property with units |
| POST | `/api/properties` | Create property |
| PUT | `/api/properties/:id` | Update property |
| DELETE | `/api/properties/:id` | Soft-delete property |
| GET | `/api/properties/:id/units` | List units for property |
| POST | `/api/properties/:id/units` | Add unit to property |

### Tenants
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tenants` | List tenants (filterable) |
| GET | `/api/tenants/:id` | Get tenant with balance |
| POST | `/api/tenants` | Create tenant |
| PUT | `/api/tenants/:id` | Update tenant |
| GET | `/api/tenants/:id/leases` | Get tenant's leases |
| POST | `/api/tenants/:id/leases` | Create lease for tenant |
| GET | `/api/tenants/:id/balance` | Get outstanding balance |

### Accounting
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/accounting/accounts` | Chart of accounts |
| GET | `/api/accounting/journal-entries` | List journal entries |
| POST | `/api/accounting/journal-entries` | Create journal entry |
| POST | `/api/accounting/journal-entries/:id/post` | Post (finalize) entry |
| POST | `/api/accounting/journal-entries/:id/reverse` | Reverse posted entry |
| POST | `/api/accounting/rent-charges/generate` | Batch generate rent charges |
| GET | `/api/accounting/rent-charges` | List rent charges |
| POST | `/api/accounting/payments` | Record payment |
| GET | `/api/accounting/payments` | List payments |
| POST | `/api/accounting/disbursements/calculate` | Calculate owner disbursement |
| GET | `/api/accounting/reports/trial-balance` | Trial balance report |
| GET | `/api/accounting/reports/income-statement` | P&L report |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/overview` | Key metrics summary |
| GET | `/api/dashboard/occupancy` | Occupancy by property |
| GET | `/api/dashboard/delinquency` | Aging report |
| GET | `/api/dashboard/revenue` | Monthly revenue chart data |

### Maintenance
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/maintenance/work-orders` | List work orders |
| POST | `/api/maintenance/work-orders` | Create work order |
| PUT | `/api/maintenance/work-orders/:id` | Update work order |
| POST | `/api/maintenance/work-orders/:id/comments` | Add comment |
| GET | `/api/maintenance/vendors` | List vendors |
| POST | `/api/maintenance/vendors` | Create vendor |

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 15+

### Backend Setup
```bash
cd backend
cp .env.example .env    # Configure database credentials
npm install
npm run migrate          # Run database migrations
npm run seed             # Seed chart of accounts
npm run dev              # Start API server on port 3001
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev              # Start Next.js on port 3000
```

## Database Schema (ERD Summary)

```
users ──────────────┐
                    │
properties ◄────────┤ (manager_id, owner_id)
    │               │
    ├── units       │
    │     │         │
    │     ├── leases ◄── lease_tenants ──► tenants
    │     │     │                             │
    │     │     ├── rent_charges              │
    │     │     ├── move_events               │
    │     │     └── late_fees                 │
    │     │                                   │
    │     └── work_orders ──► vendors         │
    │           └── work_order_comments       │
    │                                         │
    ├── owner_disbursements                   │
    │                                         │
    └── journal_entries                       │
          └── journal_lines ──► chart_of_accounts
                                              │
documents ◄──────────────────────────────────┘
audit_log
```
