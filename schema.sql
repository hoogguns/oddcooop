-- OddCoop Neon PostgreSQL Schema
-- Idempotent: safe to run on every deploy (CREATE IF NOT EXISTS + ON CONFLICT DO NOTHING)

CREATE TABLE IF NOT EXISTS app_settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
INSERT INTO app_settings VALUES ('app_mode', 'live') ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS partners (
  -- Core identity
  id                       TEXT PRIMARY KEY,
  code                     TEXT UNIQUE NOT NULL,
  company                  TEXT NOT NULL,
  email                    TEXT UNIQUE NOT NULL,
  phone                    TEXT,
  password_hash            TEXT,

  -- Auth & billing
  plan                     TEXT,
  standing                 TEXT DEFAULT 'pending_approval',
  late_payment_strikes     INTEGER DEFAULT 0,
  stripe_customer_id       TEXT,
  stripe_subscription_id   TEXT,
  permissions              JSONB,
  deposit_paid             BOOLEAN DEFAULT false,
  pickup_service_fee       NUMERIC,
  custody_inventory_active BOOLEAN DEFAULT false,
  webhook_url              TEXT,

  -- Territory
  hub_zip                  TEXT,
  territory_zips           JSONB,
  center_lat               NUMERIC,
  center_lng               NUMERIC,
  radius_miles             NUMERIC DEFAULT 70,
  restrict_10_mile_radius  BOOLEAN DEFAULT false,

  -- Branding / domain / white-label
  subdomain_slug           TEXT UNIQUE,
  subdomain                TEXT,
  custom_domain            TEXT,
  domain_connected         BOOLEAN DEFAULT false,
  domain_dns_status        TEXT,
  brand_color              TEXT,
  logo_letter              TEXT,
  contact_email            TEXT,

  -- Market / corridor labels
  name                     TEXT,
  market                   TEXT,
  corridor                 TEXT,
  corridor_color           TEXT,
  logistics_provider       TEXT,
  dispatch_provider        TEXT,
  overlay_corridors        JSONB,

  -- Pricing
  pricing_mode             TEXT DEFAULT 'network_default',
  percentage_adjustment    NUMERIC,
  dollar_adjustment        NUMERIC,
  custom_price_matrix      JSONB,
  sameday_discount_percent NUMERIC,
  match_online_presence_name TEXT,

  -- Status
  status                   TEXT DEFAULT 'staging',

  created_at               TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS drivers (
  id            TEXT PRIMARY KEY,
  partner_id    TEXT REFERENCES partners(id),
  name          TEXT NOT NULL,
  email         TEXT UNIQUE NOT NULL,
  phone         TEXT,
  password_hash TEXT,
  vehicle       TEXT,
  zones         JSONB,
  rating        NUMERIC DEFAULT 5.0,
  trained       BOOLEAN DEFAULT false,
  driver_code   TEXT,
  status        TEXT DEFAULT 'active',
  lat           NUMERIC,
  lng           NUMERIC,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id                      TEXT PRIMARY KEY,
  order_number            TEXT UNIQUE NOT NULL,
  partner_id              TEXT REFERENCES partners(id),
  pickup_partner_id       TEXT,
  driver_id               TEXT,
  driver_name             TEXT,
  seller_name             TEXT,
  seller_email            TEXT,
  seller_phone            TEXT,
  pickup_address          TEXT,
  pickup_zip              TEXT,
  device_brand            TEXT,
  device_model            TEXT,
  device_storage          TEXT,
  device_condition        TEXT,
  seller_offer_standard   NUMERIC,
  seller_offer_sameday    NUMERIC,
  seller_chose_sameday    BOOLEAN,
  final_payout            NUMERIC,
  status                  TEXT DEFAULT 'pending',
  imei                    TEXT,
  imei_failed_attempts    INTEGER DEFAULT 0,
  imei_locked             BOOLEAN DEFAULT false,
  cross_coop              BOOLEAN DEFAULT false,
  coop_accept_required    BOOLEAN DEFAULT false,
  pickup_coop_accepted_at TIMESTAMPTZ,
  notes                   TEXT,
  checklist_responses     JSONB,
  inspection_passed_at    TIMESTAMPTZ,
  payment_deadline_at     TIMESTAMPTZ,
  paid_at                 TIMESTAMPTZ,
  created_at              TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_events (
  id          TEXT PRIMARY KEY,
  order_id    TEXT REFERENCES orders(id),
  actor_type  TEXT,
  actor_name  TEXT,
  action      TEXT,
  prev_status TEXT,
  new_status  TEXT,
  payload     JSONB,
  timestamp   TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS checklist_templates (
  id         TEXT PRIMARY KEY,
  partner_id TEXT REFERENCES partners(id),
  name       TEXT,
  items      JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS custody_inventory (
  id                       TEXT PRIMARY KEY,
  holding_partner_id       TEXT REFERENCES partners(id),
  holding_partner_name     TEXT,
  owner_partner_id         TEXT REFERENCES partners(id),
  owner_partner_name       TEXT,
  device_brand             TEXT,
  device_model             TEXT,
  device_storage           TEXT,
  device_condition         TEXT,
  imei                     TEXT,
  value_dollars            NUMERIC,
  monthly_custody_fee      NUMERIC,
  custody_agreement_active BOOLEAN DEFAULT true,
  status                   TEXT DEFAULT 'in_vault',
  received_at              TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS leads (
  id            TEXT PRIMARY KEY,
  partner_id    TEXT,
  name          TEXT,
  email         TEXT,
  phone         TEXT,
  company       TEXT,
  market        TEXT,
  message       TEXT,
  plan_interest TEXT,
  status        TEXT DEFAULT 'new',
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saas_config (
  id         INTEGER PRIMARY KEY DEFAULT 1,
  config     JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS device_catalog (
  id              TEXT PRIMARY KEY,
  brand           TEXT NOT NULL,
  model           TEXT NOT NULL,
  storage_options JSONB NOT NULL,
  UNIQUE(brand, model)
);
