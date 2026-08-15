# Incident Response Plan: OddCoop Omega

## Incident Escalation Tiers

### Severity 1: Critical System Outage / Security Breach
- **Definition**: Core platform API down, database corruption, credential leak, unauthorized privilege escalation, or financial fraud event.
- **Immediate Actions**:
  1. Rotate `JWT_SECRET` and API keys immediately.
  2. Suspend affected partner accounts or driver credentials.
  3. Revert to stable deployment image if build issue.
  4. Review `order_events` and database logs for intrusion markers.

### Severity 2: Service Degradation / Third-Party Outage
- **Definition**: WebSocket disconnects, map rendering failures, or rate-limit alerts.
- **Immediate Actions**:
  1. System automatically falls back to HTTP polling for order status.
  2. In-memory database fallback maintains basic service if primary Postgres database drops connection.

### Severity 3: Minor Bug / Disputed Order
- **Definition**: Incorrect quote estimate, typo on storefront, or customer condition dispute.
- **Immediate Actions**:
  1. Store manager resolves dispute in Partner Dashboard order panel.
  2. Admin review available for cross-coop disputes.
