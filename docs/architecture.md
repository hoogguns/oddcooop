# Architecture Specification: OddCoop Omega

## Architectural Philosophy
OddCoop Omega uses a full-stack Node.js / Express architecture paired with a Vite React SPA frontend. The system relies on server-authoritative logic for all pricing, territory validation, permissions, and status transitions.

```
+-------------------------------------------------------------------+
|                        Client Browser (React SPA)                 |
|  - Seller Landing & Territory Intelligence                        |
|  - Device Quote Engine & Order Booking                             |
|  - Partner Store Portal & Dispatch Dashboard                       |
|  - Field Courier Inspection Interface                             |
+-------------------------------------------------------------------+
                                  |
                           HTTPS / WebSocket
                                  v
+-------------------------------------------------------------------+
|                     Express.js Backend Server                     |
|  - API Routes (/api/*)                                             |
|  - JWT Authentication & RBAC Middleware                          |
|  - Server-Side Quote Engine & Zip Serviceability Evaluator         |
|  - Territory Calculation Model (Demographics & Estimates)          |
|  - Stripe Checkout & Webhook Processor                             |
|  - Real-time WebSocket Dispatch Hub                                |
+-------------------------------------------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
|                     Neon Serverless Postgres                      |
|  (With Resilient In-Memory Fallback Engine for Local Testing)     |
+-------------------------------------------------------------------+
```

## Key Modules

### 1. Server-Authoritative Quote Engine (`server/quoteEngine.ts`)
- Calculates base device trade-in values based on catalog matrices.
- Applies partner pricing adjustments (percentage, fixed dollar adjustment, custom matrices).
- Generates dual offers: Standard Mail-In Offer vs Same-Day Doorstep Offer.

### 2. Territory Serviceability Evaluator (`server/zipLookup.ts`)
- Evaluates zip code serviceability against partner hub zip codes and 70-mile corridor radiuses.
- Uses geodesic distance calculations (Haversine formula) to determine primary and pickup co-op corridor coverage.

### 3. Dispatch & Real-Time Engine (`server/ws.ts`)
- WebSockets provide live driver position tracking and order status transitions across store managers and couriers.
- Server verifies state transitions and broadcasts updates to authorized store channels.

### 4. Database Layer (`server/db.ts`)
- PostgreSQL queries via Neon serverless driver.
- Graceful in-memory database engine fallback ensures continuous operation even when remote database connections are offline.

### 5. Payment Integration (`server/stripeService.ts`)
- Lazy-initialized Stripe SDK wrapper.
- Creates partner SaaS upgrade checkout sessions and processes webhook events idempotently.
