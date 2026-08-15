# Data Classification & Handling: OddCoop Omega

## Data Sensitivity Tiers

| Tier Level | Data Elements | Access Level | Storage & Encryption Standard |
| :--- | :--- | :--- | :--- |
| **Public** | Partner store names, market city labels, public pricing matrices, FAQ content | Unrestricted | Standard database storage; public REST endpoints |
| **Internal Operational** | Territory zip codes, driver active status, order count statistics | Authenticated store partners & couriers | Database storage; scoped API access |
| **Confidential / PII** | Seller full name, phone number, physical pickup address, seller email | Assigned store partner, assigned courier driver, admin | Encrypted in transit (TLS 1.3); REST endpoints scoped by auth |
| **Restricted / Credentials** | Password hashes, JWT secrets, Stripe secret keys, database connection strings | Backend process environment only | Never transmitted to browser; environment secret manager |

---

## Retention & Deletion Guidelines
- **Leads**: Retained for 12 months unless deletion requested by lead submitter.
- **Order Audit Logs**: Retained indefinitely for dispute resolution and financial reconciliation.
- **Seller PII**: Anonymized or deleted 90 days after order completion upon customer request.
