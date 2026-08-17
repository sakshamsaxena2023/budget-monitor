# BudgetIQ — AI-Based Budget Utilization Monitoring System

> **Enterprise Government Financial Intelligence & Monitoring Platform**  
> Built strictly on the **MEAN Stack** (Angular 17, Node.js, Express.js, MongoDB, Mongoose).

---

## 1. Executive Summary

**BudgetIQ** is a centralized public finance and budget intelligence platform designed for state and national government departments. It enables authorized public officials to allocate budgets, track expenditures against sanctioned heads, detect under-utilization and overspending in real time, flag spending spikes, and maintain an immutable governance audit trail.

---

## 2. Technology Architecture (MEAN Stack)

```
┌──────────────────────────────────────────────────────────┐
│                   ANGULAR 17 FRONTEND                    │
│   TypeScript • SCSS Enterprise Design System • Chart.js  │
│   Lazy-Loaded Routing • Strict RBAC Guards • RxJS        │
└────────────────────────────┬─────────────────────────────┘
                             │  REST APIs (JSON / JWT)
                             ▼
┌──────────────────────────────────────────────────────────┐
│               NODE.JS / EXPRESS.JS BACKEND               │
│   Rule-Based Monitoring Engine • Automated Alert Engine  │
│   JWT Auth + Bcrypt • Rate Limiting • Audit Logger       │
└────────────────────────────┬─────────────────────────────┘
                             │  Mongoose ODM
                             ▼
┌──────────────────────────────────────────────────────────┐
│                    MONGODB DATABASE                      │
│   Collections: Users, Departments, Budgets,              │
│   Expenditures, Alerts, AuditLogs, ThresholdSettings     │
└──────────────────────────────────────────────────────────┘
```

---

## 3. Official User Roles & Access Control (RBAC)

| Role | Permissions & Scope |
| :--- | :--- |
| **ADMINISTRATOR** | System-wide oversight. Manage users, create departments, configure live monitoring thresholds, view all budgets & expenditures, trigger manual rule evaluation cycles, inspect full audit trail. |
| **FINANCE OFFICER** | Budget provisioning, sanction approvals, expenditure review (Approve / Reject workflow), system-wide utilization monitoring, official CSV/JSON reports generation. |
| **DEPARTMENT HEAD** | Scoped strictly to assigned department. View departmental allocations, submit disbursement requests with vendor & invoice references, track live utilization pace. |

### Demo Credentials

| Role | Email | Password | Scope |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@budgetmonitor.gov.in` | `Admin@1234` | All Systems |
| **Finance Officer** | `finance@budgetmonitor.gov.in` | `Finance@1234` | Financial Control |
| **Dept Head (PID)** | `head.pid@budgetmonitor.gov.in` | `Dept@1234` | Public Infrastructure |
| **Dept Head (HSD)** | `head.hsd@budgetmonitor.gov.in` | `Dept@1234` | Health Services |
| **Dept Head (EDU)** | `head.edu@budgetmonitor.gov.in` | `Dept@1234` | Education |

---

## 4. Rule-Based & Analytical Monitoring Engine

The core monitoring engine runs inside the Node.js backend on a configurable cron schedule (`node-cron`) and evaluates active budget heads against established governance rules:

### Rule 1: Under-Utilization Rule
- **Condition**: $\text{Financial Year Progress} \ge 70\%$ **AND** $\text{Budget Utilization} < 40\%$
- **Severity**: `MEDIUM` ($\ge 70\%$ FY elapsed), `HIGH` ($\ge 90\%$ FY elapsed)
- **Action**: Generates `UNDER_UTILIZATION` alert indicating slow disbursement pace before financial year closes.

### Rule 2: Overspending Rule
- **Condition**: $\text{Actual Expenditure} > \text{Allocated Budget}$
- **Severity**: `CRITICAL`
- **Action**: Generates `OVERSPENDING` alert with calculated overspend amount and percentage.

### Rule 3: Configurable Utilization Threshold Rules
- $\ge 70\% \rightarrow$ `THRESHOLD_WARNING` (`MEDIUM`)
- $\ge 85\% \rightarrow$ `THRESHOLD_HIGH` (`HIGH`)
- $\ge 95\% \rightarrow$ `THRESHOLD_CRITICAL` (`CRITICAL`)
- $\ge 100\% \rightarrow$ `BUDGET_EXCEEDED` (`CRITICAL`)
- Thresholds are stored in MongoDB and dynamically adjustable via the Admin Control Panel.

### Rule 4: Spending Spike Detection
- **Condition**: $\text{Current Month Disbursement} > \text{6-Month Moving Average} \times \text{Multiplier}$ (Default: $2.5\times$)
- **Severity**: `MEDIUM` ($> 2.5\times$), `HIGH` ($> 3.0\times$), `CRITICAL` ($> 4.0\times$)
- **Action**: Flags anomalous disbursement bursts for mandatory review.

### Rule 5: Budget Deviation Rule
- **Condition**: Actual spend deviates by $> 30\%$ from expected linear pro-rata pace at current FY progress point.
- **Action**: Generates `BUDGET_DEVIATION` alert.

---

## 5. Realistic Data Source & Transformation Note

> **Public Data Transparency Statement**:  
> The demonstration dataset represents realistic Indian public governance structures derived from publicly available budget allocations and reports (e.g. Ministry of Road Transport & Highways, Ministry of Health & Family Welfare, Ministry of Education, Ministry of Rural Development).  
> *Note*: Individual transaction-level records are derived demonstration transactions created from publicly available aggregate figures to facilitate thorough testing of anomaly detection, approval workflows, and threshold monitoring.

### Departments Included
1. **Public Infrastructure Department (PID)** — ₹84.75 Cr allocation
2. **Education Department (EDU)** — ₹62.40 Cr allocation
3. **Health Services Department (HSD)** — ₹51.20 Cr allocation
4. **Rural Development Department (RDD)** — ₹43.80 Cr allocation
5. **Transport Department (TRD)** — ₹38.60 Cr allocation
6. **Water Resources Department (WRD)** — ₹29.40 Cr allocation
7. **Urban Development Department (UDD)** — ₹35.90 Cr allocation

---

## 6. Project Structure

```
budget-monitor/
├── backend/                       # Node.js + Express.js API
│   ├── src/
│   │   ├── config/                # Database connection (Mongoose)
│   │   ├── middleware/            # JWT Auth, Role Guard, Error Handler
│   │   ├── models/                # User, Department, Project, Budget,
│   │   │                          # Expenditure, Alert, AuditLog, ThresholdSettings
│   │   ├── routes/                # Auth, Dashboard, Budgets, Expenditures,
│   │   │                          # Departments, Alerts, Reports, Users, Settings, Audit
│   │   ├── seed/                  # Realistic Indian governance seed script
│   │   ├── services/              # Rule-Based Monitoring Engine (Cron + Event Trigger)
│   │   ├── utils/                 # Winston Logger, formatters
│   │   └── server.js              # Express app entry point
│   ├── tests/                     # Unit tests (Financial accuracy + Monitoring rules)
│   ├── package.json
│   └── Dockerfile
│
├── frontend/                      # Angular 17 Application
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/              # Models, Services, Interceptors, Guards
│   │   │   ├── shared/            # Navbar, Sidebar, KPI Card, Progress Bar, Pipes
│   │   │   ├── pages/             # 11 Dedicated Command Center Views
│   │   │   │   ├── login/         # Government SSO Login with One-Click Demo
│   │   │   │   ├── dashboard/     # Executive Command Center + Live Charts
│   │   │   │   ├── budgets/       # Budget Allocations & Provisioning
│   │   │   │   ├── budget-detail/ # Budget Gauge, Thresholds & Txn History
│   │   │   │   ├── expenditures/  # Transaction Ledger & Approval Workflow
│   │   │   │   ├── departments/   # State Ministries Utilization Matrix
│   │   │   │   ├── department-detail/ # Department Deep Dive Profile
│   │   │   │   ├── alerts/        # Monitoring & Anomaly Command Center
│   │   │   │   ├── reports/       # Audit-Ready CSV & JSON Intelligence Reports
│   │   │   │   ├── admin/         # Configurable Threshold Sliders & User Admin
│   │   │   │   └── audit-logs/    # Immutable Governance Audit Trail
│   │   │   ├── app.component.ts   # Shell layout (Sidebar + Topbar + Router)
│   │   │   ├── app.config.ts      # HTTP Interceptors & Routing Config
│   │   │   └── app.routes.ts      # Lazy-loaded routes with RBAC guards
│   │   ├── styles.scss            # Government Command Center Design System
│   │   └── index.html
│   ├── package.json
│   ├── angular.json
│   └── Dockerfile
│
├── docker-compose.yml             # Orchestration for MongoDB, Backend, and Frontend
└── README.md
```

---

## 7. Installation & Quick Start

### Prerequisites
- Node.js (v18+)
- MongoDB (v6.0+) or MongoDB Atlas
- npm (v9+)

### Step 1: Clone and Configure Backend
```bash
cd backend
cp .env.example .env
npm install
```

### Step 2: Seed Database with Realistic Data
```bash
npm run seed
```

### Step 3: Run Backend Tests
```bash
npm test
```

### Step 4: Start Backend Server
```bash
npm start
# Backend runs at http://localhost:5000
```

### Step 5: Start Angular Frontend
```bash
cd ../frontend
npm install
npm start
# Frontend runs at http://localhost:4200
```

---

## 8. Docker Deployment

Deploy the entire stack with a single command:
```bash
docker-compose up --build -d
```
- Frontend UI: `http://localhost:4200`
- Backend API: `http://localhost:5000`
- MongoDB: `mongodb://localhost:27017`

---

## 9. Cloud Deployment

- **Frontend**: Deploy Angular production build (`dist/frontend/browser`) to **Render Static Site**, **Vercel**, or **AWS S3 + CloudFront**.
- **Backend**: Deploy Node.js Express service to **Render Web Service**, **AWS App Runner**, or **Azure App Service**.
- **Database**: Connect to **MongoDB Atlas** managed cluster.

---

## 10. License & Compliance

Built for public sector governance monitoring. Follows strict role-based access control, parameterized queries, and audit logging standards.
