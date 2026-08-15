# Rebuild Inventory: OddCoop Omega

## Project Overview
OddCoop Omega is a multi-tenant cooperative logistics and same-day-payment platform designed for:
- Electronics Buyback Stores
- Device Repair Shops
- Recommerce E-Commerce Websites
- Local & Regional Electronics Trade-In Operators

The platform empowers independent stores to pool courier fulfillment, expand their service coverage to 70-mile regional corridors, offer doorstep inspections and <60-minute seller payouts, and monetize regional logistics capacity.

---

## Route & Navigation Inventory

### Public Routes
1. `/` (Landing Page): Value proposition, hero pilot promotion, interactive territory map, calculation cards, workflow breakdown, FAQ, pilot lead capture form.
2. `/quote` (Device Quote Engine): Instant dual-offer evaluation (standard vs same-day doorstep), IMEI check, address validation, scheduling.
3. `/register` (Partner Registration): Multi-step onboarding, territory selection, subdomain reservation, business verification, deposit terms.
4. `/privacy` (Privacy Policy): PII handling, data retention, consent mechanisms.
5. `/terms` (Terms of Service & Pilot Program Terms): Co-op rules, $350 incentive rules, territory obligations, anti-fraud terms.

### Authenticated Partner Routes (`/partner/dashboard`)
1. **Overview**: Key metrics, territory status, recent orders, live driver map.
2. **Pickups**: Real-time order dispatch, driver assignment, door inspection checklist, status updates.
3. **Territory**: Zip code serviceability manager, 70-mile corridor bounds, overlap settings, territory intelligence.
4. **Network**: Cross-coop order sharing, overlay corridors, partner directory.
5. **Earnings**: Completed payout volume, $350 pilot incentive progress, custody vault fees, invoice history.
6. **Store Settings**: Custom domain DNS status, brand color, logo, pricing margin adjustments, webhook setup.
7. **Custody Vault**: Inventory holding management for inter-store custody transfers.

### Admin Routes (`/admin`)
1. **Admin Dashboard**: System-wide GMV, total partners, active corridors, health stats.
2. **Partners / Tenants**: Partner status management (staging, active, suspended), plan management.
3. **Global Orders & Dispatch**: Cross-corridor dispatch monitoring and dispute resolution.
4. **SaaS Tiers & Config**: Plan pricing, Stripe integration parameters, pilot program parameters.
5. **Audit Logs & Security**: Event log monitoring, security alerts, access review.

---

## Component Inventory

### Core Components (`/src/components`)
- `SellerLanding.tsx`: High-conversion landing page with hero pilot offer, territory calculator, workflows, lead capture.
- `QuoteEngine.tsx`: Device quote generator and doorstep order submission.
- `CorridorMapOverview.tsx`: Interactive Leaflet map displaying 70-mile regional corridors.
- `PartnerDashboard.tsx`: Primary authenticated portal for retail partner store managers.
- `AdminPanel.tsx` & `GlobalStoreAdminMonitor.tsx`: Super-admin control panel.
- `DriverPortal.tsx`: Mobile-responsive field courier interface for doorstep inspections.
- `CustodyInventoryPanel.tsx`: Inventory vault tracking inter-coop device custody.
- `UniversalWorkflowSection.tsx`: Process comparison (Doorstep Courier vs Mail-In).
- `SaltLakePilotBanner.tsx`: Contextual pilot banner for Wasatch Front corridor users.

---

## Data Model Entities
- **Partner / Tenant**: ID, store code, company name, email, phone, plan, standing, territory zips, domain, pricing rules.
- **Driver**: ID, partner ID, name, email, phone, vehicle, active zones, rating, trained status, driver code.
- **Order**: ID, order number, partner ID, pickup partner ID, seller details, device info, offers, status, IMEI status.
- **OrderEvent**: ID, order ID, actor type, actor name, action, prev status, new status, timestamp.
- **CustodyInventoryItem**: ID, holding partner ID, owner partner ID, device info, IMEI, vault status, custody fee.
- **Lead**: ID, partner ID, name, email, phone, company, market, message, plan interest, status.
- **SaasConfig**: Billing flags, currency, tier definitions, Stripe API key configs.

---

## Technology Stack
- **Frontend**: React 18, Vite, Tailwind CSS, Lucide React, Leaflet Maps.
- **Backend**: Express.js (Node.js runtime), TypeScript, Neon Serverless Postgres (with resilient in-memory fallback).
- **Authentication**: JWT, bcrypt password hashing, HTTP-only secure cookie support.
- **Real-Time**: WebSockets for live driver location and instant order status updates.
