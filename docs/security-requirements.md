# Security Requirements: OddCoop Omega

## Core Security Controls

### 1. Authentication & Password Security
- Passwords MUST be hashed using bcrypt with a minimum salt rounds of 12.
- Session tokens MUST use JSON Web Tokens (JWT) signed with a minimum 256-bit secret (`JWT_SECRET`).
- Authentication cookies MUST specify `HttpOnly`, `SameSite=Lax` (or `Strict`), and `Secure` in production environments.

### 2. Authorization & Role-Based Access Control (RBAC)
- All `/api/*` endpoints (except public quote and lead capture endpoints) MUST enforce authentication middleware (`requireAuth`).
- Access checks MUST verify that the authenticated user's `partner_id` matches the target resource or that the user holds the `admin` role.
- Direct Object Reference (IDOR) attacks MUST be prevented by validating resource ownership on every read/write operation.

### 3. Input Validation & Schema Enforcement
- Public endpoints (`/api/quotes`, `/api/leads`, `/api/orders`) MUST sanitize and validate all string, numeric, and enum inputs.
- Phone numbers, zip codes, and emails MUST be formatted and validated server-side.

### 4. API Key & Secret Management
- API keys (e.g. `GEMINI_API_KEY`, `STRIPE_SECRET_KEY`) MUST NEVER be exposed in frontend client bundles.
- Frontend code accesses AI or payment features solely via server proxy endpoints (`/api/*`).

### 5. Audit Logging & Security Operations
- Sensitive actions (login, store status changes, order completions, payout authorizations, incentive awards) MUST record an audit log entry in `order_events` or system logs containing timestamp, actor ID, action name, and IP/source.
