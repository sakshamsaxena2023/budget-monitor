# DETAILED PROJECT REPORT (DPR)

# AI-Based Budget Utilization Monitoring System
**An Enterprise Financial Intelligence & Automated Anomaly Detection Platform for Public Governance**

---

## 1. Executive Summary & Abstract

The **AI-Based Budget Utilization Monitoring System (BudgetIQ)** is a centralized public financial management and monitoring platform designed for state and national government ministries. Built strictly using the **MEAN Stack (Angular 17, Node.js, Express.js, MongoDB, Mongoose)**, the platform enables authorized finance officers, auditors, and department heads to:

1. **Allocate and sanction public funds** across multi-tier budget classifications.
2. **Track expenditure disbursements** in real-time against sanctioned budget heads with verifiable invoice references.
3. **Automate financial anomaly and threshold monitoring** using rule-based detection logic to prevent under-utilization, overspending, and unexpected disbursement spikes.
4. **Enforce Role-Based Access Control (RBAC)** ensuring data isolation between ministerial departments while maintaining centralized oversight.
5. **Generate audit-ready reports** (in CSV and JSON formats) and maintain an immutable governance audit trail.

---

## 2. Problem Statement & Motivation

Public sector financial management frequently faces challenges including:
- **Year-End Spending Spikes ("March Rush")**: Departments under-spend during early quarters and disburse large amounts rapidly at year-end, risking procurement irregularities.
- **Under-Utilization of Critical Welfare Funds**: Public funds allocated for healthcare, education, or infrastructure remain unspent due to a lack of early warning mechanisms.
- **Budget Overruns**: Lack of automated guardrails allowing disbursements beyond sanctioned allocation limits.
- **Siloed Departmental Accounting**: Absence of a unified command center providing high-level visibility across ministries.

**BudgetIQ** resolves these systemic challenges by introducing an automated, continuous monitoring engine embedded within the core transaction workflow.

---

## 3. Technology Stack & Architecture

```
┌──────────────────────────────────────────────────────────┐
│                   ANGULAR 17 FRONTEND                    │
│   TypeScript • SCSS Command Center Design • Chart.js     │
│   Lazy-Loaded Standalone Components • Strict RBAC Guards │
└────────────────────────────┬─────────────────────────────┘
                             │  RESTful APIs (JSON / JWT)
                             ▼
┌──────────────────────────────────────────────────────────┐
│               NODE.JS / EXPRESS.JS BACKEND               │
│   Rule-Based Monitoring Engine • Automated Alert Engine  │
│   JWT Authentication + Bcrypt • Rate Limiting • Winston  │
└────────────────────────────┬─────────────────────────────┘
                             │  Mongoose ODM (Indexes & Virtuals)
                             ▼
┌──────────────────────────────────────────────────────────┐
│                    MONGODB DATABASE                      │
│   Collections: Users, Departments, Projects, Budgets,    │
│   Expenditures, Alerts, AuditLogs, ThresholdSettings     │
└──────────────────────────────────────────────────────────┘
```

| Component | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend UI** | **Angular 17 (TypeScript)** | Single Page Application with SCSS design system, Chart.js visualizations, and reactive state management. |
| **Backend API** | **Node.js + Express.js** | Modular RESTful API server, RBAC middleware, transaction verification, and cron scheduling. |
| **Database** | **MongoDB 7.0 + Mongoose** | NoSQL document database with schemas, validation, compound indexes, and calculated virtuals. |
| **Security** | **JWT + Bcrypt.js** | Stateless token-based authentication with encrypted password hashing and department scoping. |
| **Container** | **Docker & Docker Compose** | Multi-container orchestration for local development and cloud production deployment. |

---

## 4. System Architecture & Key Modules

### 4.1. Authentication & Role-Based Access Control (RBAC)
- **ADMINISTRATOR**: Full system oversight, threshold parameters adjustment, ministerial department creation, user provisioning, audit log inspection.
- **FINANCE OFFICER**: Budget head provisioning, sanction approval, transaction review & approval workflow, official report generation.
- **DEPARTMENT HEAD**: Scoped view strictly restricted to the assigned ministry, disbursement request submission with invoice attachments, live utilization tracking.

### 4.2. Rule-Based & Analytical Monitoring Engine
The monitoring engine runs continuously on a background scheduler (`node-cron`) and evaluates active budget heads against five core analytical rules:

1. **Under-Utilization Rule**:
   $$\text{Condition: } \text{Financial Year Progress} \ge 70\% \quad \land \quad \text{Budget Utilization} < 40\%$$
   Generates warnings for departments lagging behind expected disbursement milestones.

2. **Overspending Rule**:
   $$\text{Condition: } \text{Actual Expenditure} > \text{Allocated Budget}$$
   Flags critical alerts and prevents unauthorized fiscal deficits.

3. **Multi-Tier Threshold Rules**:
   - $\ge 70\% \rightarrow$ Warning (`MEDIUM`)
   - $\ge 85\% \rightarrow$ High Risk (`HIGH`)
   - $\ge 95\% \rightarrow$ Critical Ceiling (`CRITICAL`)
   - $\ge 100\% \rightarrow$ Budget Exceeded (`CRITICAL`)

4. **Spending Spike Detection Rule**:
   $$\text{Condition: } \text{Current Month Disbursement} > \text{6-Month Moving Average} \times \text{Multiplier (Default 2.5}\times\text{)}$$
   Detects abnormal procurement bursts and potential year-end fund dumping.

5. **Budget Deviation Rule**:
   Flags expenditures deviating by $> 30\%$ from expected pro-rata pace.

---

## 5. Database Schema Design (Mongoose)

### 5.1. `Budget` Schema
- `title`: String (Required, trimmed)
- `financialYear`: String (Format: `YYYY-YYYY`)
- `departmentId`: ObjectId $\rightarrow$ `Department` (Indexed)
- `allocatedAmount`: Number (Positive numeric value)
- `utilizedAmount`: Number (Incremented upon transaction approval)
- `category`: Enum (`INFRASTRUCTURE`, `HEALTHCARE`, `EDUCATION`, `SALARIES`, `EQUIPMENT`, `OPERATIONS`, etc.)
- `warningThreshold`: Number (Default: 70%)
- `criticalThreshold`: Number (Default: 90%)
- `status`: Enum (`DRAFT`, `ACTIVE`, `CLOSED`, `SUSPENDED`)
- *Virtual Fields*: `remainingAmount`, `utilizationPct`

### 5.2. `Expenditure` Schema
- `transactionId`: String (Unique, e.g. `TXN-2024-PID-00042`)
- `budgetId`: ObjectId $\rightarrow$ `Budget`
- `departmentId`: ObjectId $\rightarrow$ `Department`
- `amount`: Number (Minimum: 0.01)
- `category`: Enum (`CIVIL_WORKS`, `MEDICAL_EQUIPMENT`, `SALARIES`, etc.)
- `date`: Date (Indexed)
- `vendorName`: String (e.g. Larsen & Toubro Ltd)
- `paymentMethod`: Enum (`BANK_TRANSFER`, `CHEQUE`, `ONLINE`, `DD`, `CASH`)
- `status`: Enum (`PENDING`, `APPROVED`, `REJECTED`, `PAID`)
- `isFlagged`: Boolean (Anomaly indicator)
- `flagReason`: String

### 5.3. `Alert` Schema
- `departmentId`: ObjectId $\rightarrow$ `Department`
- `budgetId`: ObjectId $\rightarrow$ `Budget`
- `type`: Enum (`UNDER_UTILIZATION`, `OVERSPENDING`, `SPENDING_SPIKE`, `THRESHOLD_CRITICAL`, etc.)
- `severity`: Enum (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`)
- `message`: String
- `triggerValue`: Number
- `thresholdValue`: Number
- `status`: Enum (`ACTIVE`, `REVIEWED`, `RESOLVED`, `DISMISSED`)
- `resolutionNote`: String

---

## 6. Realistic Dataset & Governance Sourcing

To provide authentic demonstration data without using generic placeholder text:
- **Public Governance Sources**: Modeled from publicly available state and national ministry budget classifications (e.g., MoRTH, MoHFW, MoE, MoRD).
- **Ministries Represented**:
  1. Public Infrastructure Department (PID) — ₹84.75 Cr
  2. Education Department (EDU) — ₹62.40 Cr
  3. Health Services Department (HSD) — ₹51.20 Cr
  4. Rural Development Department (RDD) — ₹43.80 Cr
  5. Transport Department (TRD) — ₹38.60 Cr
  6. Water Resources Department (WRD) — ₹29.40 Cr
  7. Urban Development Department (UDD) — ₹35.90 Cr
- **Derived Transactions**: Over 300 historical transactions across 12 public projects with verified vendor entities and deliberate edge-case anomalies for testing.

---

## 7. Verification & Testing

### 7.1. Automated Unit Tests (Jest)
- **Financial Calculation Tests**: Verifies mathematical precision for remaining balances, utilization percentages, and divide-by-zero protection.
- **Monitoring Rule Tests**: Verifies trigger conditions for under-utilization, overspending, threshold crossings, and spending spikes.
- **Result**: `15 passed, 15 total` (100% pass rate).

### 7.2. Production Compilation
- **Angular 17 Build**: Compiled using `@angular-devkit/build-angular` with production optimizations (AOT, tree-shaking, chunk splitting).
- **Result**: 0 compile errors, 11 lazy-loaded chunks.

---

## 8. Deployment Strategy

- **Database**: MongoDB Atlas (M0 Free Tier / Dedicated Cluster).
- **Backend API**: Render Web Service / AWS App Runner (Node.js 20 runtime).
- **Frontend SPA**: Render Static Site / Vercel / Netlify (Production NGINX or static CDN).
- **Environment Variables**:
  - `PORT=5000`
  - `MONGODB_URI=<mongodb_connection_string>`
  - `JWT_SECRET=<secure_random_key>`
  - `FRONTEND_URL=<deployed_frontend_url>`

---

## 9. Conclusion & Future Scope

The **BudgetIQ** platform demonstrates an enterprise-grade financial intelligence system adhering strictly to the MEAN stack. Future enhancements post-Phase 1 may include:
- Machine learning-based predictive budget forecasting (ARIMA / Gradient Boosting).
- Public treasury gateway and PFMS (Public Financial Management System) API integration.
- Native mobile companion application for field officers.
