# OddCoop Omega — Cooperative Logistics & Recommerce Platform

OddCoop Omega is a multi-tenant cooperative logistics and same-day-payment platform designed for buyback stores, device-repair shops, electronics trade-in businesses, and recommerce websites.

---

## 🚀 Key Features & Capabilities

- **Cooperative Logistics Network**: Independent retail buyback shops pool courier fulfillment to offer same-day doorstep device inspection and instant payouts across 70-mile regional corridors.
- **Pilot Program Incentive**: Complete 2 pickups for other member stores before the production phase transition and receive a **$350 bonus**.
- **Interactive Territory Opportunity Engine**: Deterministic territory naming (e.g., *Wasatch Front Metro Exchange Zone*, *Ogden–Layton Regional Pickup Corridor*), population & household estimates, trade-in turnover metrics, and revenue potential ranges ($35,000 – $95,000/yr).
- **Server-Authoritative Quote & Pricing Engine**: Instant dual-offer generation (Standard Mail-In vs Same-Day Doorstep) with custom store margin rules.
- **Multi-Tenant Partner Portals**: Custom subdomains or custom domains (e.g., `store.oddcoop.com`), white-label branding, live dispatch tracking, and custody vault management.
- **Security & Anti-Fraud**: Strict IMEI doorstep checks, driver inspection checklists, bcrypt password encryption, JWT authentication, and comprehensive audit logs.

---

## 📚 Technical Documentation (`/docs`)

All system architecture, threat models, and operational runbooks are documented in `/docs`:

1. [`docs/rebuild-inventory.md`](docs/rebuild-inventory.md): Full inventory of routes, components, data entities, and APIs.
2. [`docs/architecture.md`](docs/architecture.md): Full-stack Node.js / Express and Vite React architecture.
3. [`docs/security-threat-model.md`](docs/security-threat-model.md): Threat analysis and mitigation matrix.
4. [`docs/security-requirements.md`](docs/security-requirements.md): Password hashing, JWT, input validation, and secret controls.
5. [`docs/data-classification.md`](docs/data-classification.md): PII and data classification tiers.
6. [`docs/authz-matrix.md`](docs/authz-matrix.md): Role-based access control matrix.
7. [`docs/incident-and-audit-logging.md`](docs/incident-and-audit-logging.md): Audit logging schemas and event tracking.
8. [`docs/domain-model.md`](docs/domain-model.md): Entities (`Partner`, `Driver`, `Order`, `CustodyInventoryItem`).
9. [`docs/user-flows.md`](docs/user-flows.md): Step-by-step user workflows.
10. [`docs/navigation-map.md`](docs/navigation-map.md): Public, Partner, and Admin navigation structures.
11. [`docs/territory-methodology.md`](docs/territory-methodology.md): Territory naming rules, census formulas, and disclaimers.
12. [`docs/api-contracts.md`](docs/api-contracts.md): REST API contracts for quotes, leads, orders, and partner settings.
13. [`docs/deployment-runbook.md`](docs/deployment-runbook.md): Production compilation and deployment instructions.
14. [`docs/incident-response.md`](docs/incident-response.md): Incident severity levels and emergency procedures.
15. [`docs/data-retention.md`](docs/data-retention.md): Data retention, anonymization, and deletion policies.

---

## 💻 Local Development Setup

### Prerequisites
- Node.js 18+
- npm 9+

### Quick Start
1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure Environment Variables:
   Copy `.env.example` to `.env` and supply required variables.

3. Launch Development Server:
   ```bash
   npm run dev
   ```
   The application runs at `http://localhost:3000`.

---

## 🛠️ Build & Verification Commands

- **Type Check / Lint**:
  ```bash
  npm run lint
  ```
- **Production Build**:
  ```bash
  npm run build
  ```
- **Production Server Start**:
  ```bash
  npm run start
  ```
