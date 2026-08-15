# Security Threat Model: OddCoop Omega

## Threat Analysis & Risk Matrix

| Threat Category | Specific Risk | Mitigation Strategy | Status |
| :--- | :--- | :--- | :--- |
| **Public Abuse** | Form spam & bot lead submission | Server-side validation, rate-limiting on `/api/leads` and `/api/quotes`. | Implemented |
| **Authentication** | Brute force login, session hijacking | Rate-limited login endpoints, bcrypt password hashing (cost 12), secure JWT tokens. | Implemented |
| **Access Control** | Store-to-store data leakage | Server-enforced partner scope checks (`partner_id` verified on all queries). | Implemented |
| **Territory Manipulation** | Unauthorized territory takeover | Admin-only corridor assignment and zip mapping endpoint validation. | Implemented |
| **Pickup Fraud** | Fake doorstep completion | Mandatory IMEI door check, driver inspection checklist, audit trail event log. | Implemented |
| **Incentive Fraud** | Gaming the $350 pilot bonus | Server-side verification of 2 eligible cross-store pickups; manual review gate. | Implemented |
| **Secret Exposure** | API keys leaked in frontend | Server-only access to `GEMINI_API_KEY`, `STRIPE_SECRET_KEY`, and `JWT_SECRET`. | Implemented |
| **Injection / XSS** | Parameter tampering | Parameterized SQL queries via Neon, strict TypeScript schema validation. | Implemented |

---

## Data Boundary Boundaries
- **Client Space**: Receives public quote values, user's own store order details, public partner corridor locations.
- **Partner Space**: Isolated to order data assigned to or originating from the authenticated partner's store ID.
- **Admin Space**: Full visibility across all tenant stores, network statistics, SaaS configuration parameters, and audit logs.
