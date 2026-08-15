# Incident and Audit Logging: OddCoop Omega

## Audit Log Strategy
OddCoop Omega tracks operational state changes and security events using the `order_events` table and structured server logs.

### Standard Log Schema (`OrderEvent`)
- `id`: Unique event ID (`evt_[timestamp]_[rand]`)
- `order_id`: Associated buyback order ID
- `actor_type`: `'seller' | 'partner' | 'driver' | 'admin' | 'system'`
- `actor_name`: Name or identification of actor
- `action`: Specific state change (e.g. `'ORDER_CREATED'`, `'DRIVER_DISPATCHED'`, `'DOOR_INSPECTION_PASSED'`, `'PAYOUT_ISSUED'`)
- `prev_status`: Previous status state
- `new_status`: New status state
- `payload`: Contextual JSON data
- `timestamp`: ISO-8601 timestamp

### System Security Events
The system logs the following critical security events:
1. Failed login attempts and rate-limit triggers.
2. Partner status changes (Staging -> Active / Suspended).
3. Cross-coop order dispatch events and territory overrides.
4. $350 Pilot Incentive award events.
5. SaaS configuration and Stripe API key updates.
