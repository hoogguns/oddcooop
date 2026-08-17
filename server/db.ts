import dotenv from 'dotenv';
dotenv.config({ override: true });
dotenv.config({ path: '.env.local', override: true });

import fs from 'fs';
import path from 'path';
import { neon } from '@neondatabase/serverless';
import { realtimeHub } from './ws.js';
import { DEVICE_CATALOG_SEED_DATA, DeviceCatalogItem } from '../src/data/deviceCatalogData.js';

const DB_STORE_FILE = path.join(process.cwd(), 'data', 'oddcoop_db.json');
import type {
  Partner,
  Driver,
  Order,
  OrderEvent,
  ChecklistTemplate,
  Lead,
  SaasConfig,
  AdminStats,
  NetworkHealthStats,
  CustodyInventoryItem,
  PartnerReferral
} from '../src/types.js';

export type Tenant = Partner;

let dbWarned = false;
let sqlDisabled = false;

export function isPlaceholderUrl(urlStr?: string): boolean {
  if (!urlStr || typeof urlStr !== 'string' || !urlStr.trim()) return true;
  const lower = urlStr.toLowerCase();
  
  // Exact dummy placeholder indicator matching
  if (
    lower.includes('user:password@host.neon.tech') ||
    lower.includes('user:pass@ep-cool.neon.tech') ||
    lower.includes('tenant_slug:secret_pass') ||
    lower.includes('your-database') ||
    lower.includes('your-neon') ||
    lower.includes('example.com') ||
    lower.includes('placeholder')
  ) {
    return true;
  }

  // Check if host is literally dummy 'host.neon.tech'
  if (lower.includes('@host.neon.tech')) {
    return true;
  }

  return false;
}

export function enableSql() {
  sqlDisabled = false;
  dbWarned = false;
}

function disableSql(err?: any) {
  sqlDisabled = true;
  if (!dbWarned) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) {
      console.warn('⚠️  [OddCoop DB Notice] DATABASE_URL environment variable is missing.');
      console.warn('   → Operating in local in-memory fallback mode.');
    } else if (isPlaceholderUrl(url)) {
      console.warn('⚠️  [OddCoop DB Notice] DATABASE_URL is using placeholder host (host.neon.tech).');
      console.warn('   → Operating in local in-memory fallback mode. Configure a real Neon database URL in Settings to enable live PostgreSQL persistence.');
    } else {
      console.warn('⚠️  [OddCoop DB Notice] PostgreSQL connection unreachable:', err?.message || err);
      console.warn('   → Operating in local in-memory fallback mode.');
    }
    dbWarned = true;
  }
}

function getSql() {
  if (sqlDisabled) return null;
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url || isPlaceholderUrl(url)) {
    disableSql();
    return null;
  }
  try {
    return neon(url);
  } catch (err) {
    disableSql(err);
    return null;
  }
}

let schemaInitialized = false;
let schemaPromise: Promise<void> | null = null;

export async function ensureSchema() {
  if (schemaInitialized || sqlDisabled) return;
  if (!schemaPromise) {
    schemaPromise = initDbSchema().then(() => {
      schemaInitialized = true;
    }).catch(e => {
      disableSql(e);
    });
  }
  await schemaPromise;
}

export async function initDbSchema() {
  const sql = getSql();
  if (!sql) return;
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value TEXT
      );
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS partners (
        id TEXT PRIMARY KEY,
        code TEXT,
        company TEXT,
        name TEXT,
        email TEXT,
        phone TEXT,
        password_hash TEXT,
        plan TEXT,
        standing TEXT,
        status TEXT,
        contact_email TEXT,
        brand_color TEXT,
        logo_letter TEXT,
        market TEXT,
        corridor TEXT,
        corridor_color TEXT,
        hub_zip TEXT,
        center_lat DOUBLE PRECISION,
        center_lng DOUBLE PRECISION,
        radius_miles INTEGER,
        logistics_provider TEXT,
        territory_zips JSONB,
        domain_connected BOOLEAN,
        domain_dns_status TEXT,
        custom_domain TEXT,
        overlay_corridors JSONB,
        dispatch_provider TEXT,
        late_payment_strikes INTEGER,
        created_at TEXT
      );
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS drivers (
        id TEXT PRIMARY KEY,
        partner_id TEXT,
        name TEXT,
        email TEXT,
        phone TEXT,
        vehicle TEXT,
        zones JSONB,
        trained BOOLEAN,
        status TEXT,
        driver_code TEXT,
        created_at TEXT
      );
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        coop_id TEXT,
        partner_id TEXT,
        pickup_coop_id TEXT,
        pickup_partner_id TEXT,
        pickup_coop_name TEXT,
        order_number TEXT,
        seller_name TEXT,
        seller_email TEXT,
        seller_phone TEXT,
        pickup_address TEXT,
        pickup_zip TEXT,
        device_brand TEXT,
        device_model TEXT,
        device_storage TEXT,
        device_condition TEXT,
        seller_offer_standard NUMERIC,
        seller_offer_sameday NUMERIC,
        seller_chose_sameday BOOLEAN,
        status TEXT,
        driver_id TEXT,
        driver_name TEXT,
        driver_phone TEXT,
        scheduled_window TEXT,
        delivery_eta TEXT,
        door_inspection_checklist JSONB,
        imei TEXT,
        imei_failed_attempts INTEGER DEFAULT 0,
        imei_locked BOOLEAN DEFAULT FALSE,
        inspection_notes TEXT,
        inspection_passed BOOLEAN,
        final_payout NUMERIC,
        payout_method TEXT,
        payout_reference TEXT,
        payout_issued_at TEXT,
        custody_vault_id TEXT,
        inter_coop_fee NUMERIC,
        coop_settlement_status TEXT,
        pickup_fee NUMERIC,
        notes TEXT,
        cross_coop BOOLEAN DEFAULT FALSE,
        coop_accept_required BOOLEAN DEFAULT FALSE,
        pickup_coop_accepted_at TEXT,
        checklist_responses JSONB,
        inspection_passed_at TEXT,
        payment_deadline_at TEXT,
        paid_at TEXT,
        created_at TEXT
      );
    `;

    // Ensure existing Neon DB tables have all required columns added automatically
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS coop_id TEXT;`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS partner_id TEXT;`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS pickup_coop_id TEXT;`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS pickup_partner_id TEXT;`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS imei_failed_attempts INTEGER DEFAULT 0;`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS imei_locked BOOLEAN DEFAULT FALSE;`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS cross_coop BOOLEAN DEFAULT FALSE;`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS coop_accept_required BOOLEAN DEFAULT FALSE;`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS pickup_coop_accepted_at TEXT;`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS checklist_responses JSONB;`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS inspection_passed_at TEXT;`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_deadline_at TEXT;`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at TEXT;`;

    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS permissions JSONB;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS pricing_mode TEXT;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS percentage_adjustment NUMERIC;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS dollar_adjustment NUMERIC;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS sameday_discount_percent NUMERIC;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS buy_locked_devices BOOLEAN;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS locked_device_pay_percent NUMERIC;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS condition_multipliers JSONB;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS characteristic_deductions JSONB;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS custom_price_matrix JSONB;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS custom_msrp_matrix JSONB;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS subdomain_slug TEXT;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS subdomain TEXT;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS database_url TEXT;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS accepted_devices JSONB;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS oauth_provider TEXT;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS oauth_id TEXT;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS deposit_paid BOOLEAN;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS pickup_service_fee NUMERIC;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS custody_inventory_active BOOLEAN;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS webhook_url TEXT;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS restrict_10_mile_radius BOOLEAN;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS match_online_presence_name TEXT;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS referral_code TEXT;`;
    await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS referred_by TEXT;`;

    await sql`
      CREATE TABLE IF NOT EXISTS saas_config (
        id INTEGER PRIMARY KEY,
        config JSONB,
        updated_at TEXT
      );
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS partner_referrals (
        id TEXT PRIMARY KEY,
        referrer_partner_id TEXT,
        referrer_company TEXT,
        referral_code TEXT,
        referred_shop_name TEXT,
        referred_email TEXT,
        referred_phone TEXT,
        status TEXT,
        reward_amount NUMERIC,
        created_at TEXT,
        joined_at TEXT,
        notes TEXT,
        referred_partner_id TEXT
      );
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS checklist_templates (
        id TEXT PRIMARY KEY,
        partner_id TEXT,
        name TEXT,
        items JSONB,
        created_at TEXT
      );
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS order_events (
        id TEXT PRIMARY KEY,
        order_id TEXT,
        actor_type TEXT,
        actor_name TEXT,
        action TEXT,
        prev_status TEXT,
        new_status TEXT,
        payload JSONB,
        timestamp TEXT
      );
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS custody_inventory (
        id TEXT PRIMARY KEY,
        holding_coop_id TEXT,
        holding_partner_id TEXT,
        holding_coop_name TEXT,
        owner_coop_id TEXT,
        owner_partner_id TEXT,
        owner_coop_name TEXT,
        device_brand TEXT,
        device_model TEXT,
        device_storage TEXT,
        device_condition TEXT,
        imei TEXT,
        value_dollars NUMERIC,
        monthly_custody_fee NUMERIC,
        received_at TEXT,
        custody_agreement_active BOOLEAN,
        status TEXT
      );
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS leads (
        id TEXT PRIMARY KEY,
        coop_id TEXT,
        partner_id TEXT,
        name TEXT,
        email TEXT,
        phone TEXT,
        company TEXT,
        market TEXT,
        message TEXT,
        plan_interest TEXT,
        status TEXT,
        created_at TEXT
      );
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS devices (
        id TEXT PRIMARY KEY,
        model TEXT,
        brand TEXT,
        series TEXT,
        release_year INTEGER,
        category TEXT,
        base_value NUMERIC,
        created_at TEXT,
        updated_at TEXT
      );
    `;

    const existingPartners = await sql`SELECT id FROM partners LIMIT 1`;
    if (existingPartners.length === 0) {
      for (const p of INITIAL_PARTNERS) {
        await sql`
          INSERT INTO partners (
            id, code, company, name, email, phone, plan, standing, status,
            contact_email, brand_color, logo_letter, market, corridor,
            corridor_color, hub_zip, center_lat, center_lng, radius_miles,
            logistics_provider, territory_zips, domain_connected,
            domain_dns_status, custom_domain, overlay_corridors,
            dispatch_provider, late_payment_strikes, created_at
          ) VALUES (
            ${p.id}, ${p.code}, ${p.company}, ${p.company}, ${p.email}, ${p.phone},
            ${p.plan}, ${p.standing}, ${p.status}, ${p.contact_email},
            ${p.brand_color}, ${p.logo_letter}, ${p.market}, ${p.corridor},
            ${p.corridor_color}, ${p.hub_zip}, ${p.center_lat}, ${p.center_lng},
            ${p.radius_miles}, ${p.logistics_provider},
            ${JSON.stringify(p.territory_zips)}::jsonb, ${p.domain_connected},
            ${p.domain_dns_status}, ${p.custom_domain},
            ${JSON.stringify(p.overlay_corridors)}::jsonb, ${p.dispatch_provider},
            ${p.late_payment_strikes}, ${p.created_at}
          ) ON CONFLICT DO NOTHING
        `;
      }
    }
  } catch (err) {
    disableSql(err);
  }
}

// Schema is now initialized on-demand via ensureSchema()

const DEFAULT_SAAS_CONFIG: SaasConfig = {
  billing_enabled: false,
  stripe_publishable_key: '',
  stripe_secret_key: '',
  stripe_webhook_secret: '',
  currency: 'USD',
  tiers: [
    {
      id: 'starter',
      name: 'Starter',
      monthly_price: 99,
      annual_price: 990,
      active: true,
      description: 'Up to 50 buyback orders/mo with 1 courier driver seat',
      advantages: [
        'Up to 50 buyback orders/mo',
        '1 courier driver seat',
        'Subdomain included (yourstore.oddcoop.com)',
        'Quote engine embed',
        'Email support'
      ]
    },
    {
      id: 'pro',
      name: 'Pro',
      monthly_price: 249,
      annual_price: 2490,
      active: true,
      badge: 'Most Popular',
      description: 'Custom subdomain, pricing rule engine, and same-day dispatch tools',
      advantages: [
        'Up to 200 buyback orders/mo',
        '3 courier driver seats',
        'Custom subdomain + domain mapping',
        'Pricing rule engine',
        'Same-day dispatch tools',
        'Priority email & chat support'
      ]
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      monthly_price: 699,
      annual_price: 6990,
      active: true,
      badge: 'Best Value',
      description: 'Unlimited buyback orders and full white-label branding',
      advantages: [
        'Unlimited buyback orders',
        'Unlimited courier driver seats',
        'Full white-label branding',
        'Advanced analytics dashboard',
        'Custom SLA & invoicing'
      ]
    }
  ],
  cms: {
    site_title: 'OddCoop Retail BuyBack Co-Op Network',
    hero_headline: 'Turn Used Electronics Into Instant Same-Day Cash',
    hero_subheading: 'Local retail stores & doorstep courier network operating across Salt Lake, Wasatch Front, Austin & South Jersey corridors.',
    hero_cta_primary: 'Get Instant Phone Quote',
    hero_cta_secondary: 'Become a Retail Partner Store',
    support_phone: '(801) 438-9020',
    support_email: 'brandon.peterson@oddcoop.com',
    headquarters_address: '400 S Main St, Suite 100, Salt Lake City, UT 84101',
    announcement_banner_enabled: true,
    announcement_banner_text: '⚡ Salt Lake Corridor Pilot Active: Free doorstep courier pickup within 60 minutes across Wasatch Front!',
    announcement_banner_link: '#quote',
    brand_primary_color: '#4F46E5',
    feature_toggles: {
      enable_quote_engine: true,
      enable_sameday_courier: true,
      enable_partner_registration: true,
      enable_live_gps_map: true
    },
    custom_pages: [
      {
        id: 'page_saltlake_pilot',
        slug: 'salt-lake-pilot',
        title: 'Salt Lake Corridor Pilot Details',
        content_html: `<div class="prose max-w-none">
  <h2>Salt Lake Metro Doorstep Buyback Service</h2>
  <p>OddCoop has officially launched the Salt Lake Corridor Pilot serving SLC, Provo, Orem, and Ogden.</p>
  <ul>
    <li><strong>60-Minute Doorstep Pickup:</strong> Dispatched immediately upon quote acceptance.</li>
    <li><strong>Verified Drivers:</strong> Background-checked couriers with automated IMEI verification.</li>
    <li><strong>Instant Payout:</strong> Funds transferred via Venmo, Zelle, or CashApp as soon as courier verifies device hardware.</li>
  </ul>
</div>`,
        published: true
      }
    ]
  }
};

const INITIAL_PARTNERS: Partner[] = [
  {
    id: 'coop_master', code: 'oddcoop', company: 'OddCoop (Ogden Hub 84405)', name: 'OddCoop (Ogden Hub 84405)',
    email: 'support@oddcoop.com', phone: '(801) 555-6336', plan: 'Network', standing: 'good', status: 'active',
    contact_email: 'support@oddcoop.com', brand_color: '#4F46E5', logo_letter: 'O',
    market: 'Ogden & Wasatch Front Central Corridor (84405)', corridor: 'I-15 Wasatch Front Founder Hub',
    corridor_color: '#4F46E5', hub_zip: '84405', center_lat: 41.1874, center_lng: -111.9750, radius_miles: 70,
    logistics_provider: 'BuybackNetwork', territory_zips: ['84405'], domain_connected: true,
    domain_dns_status: 'verified', custom_domain: 'oddcoop.com', overlay_corridors: [], dispatch_provider: 'manual',
    late_payment_strikes: 0, created_at: new Date().toISOString()
  },
  {
    id: 'coop_saltlake', code: 'saltlake', company: 'Wasatch BuyBacks - SLC Metro', name: 'Wasatch BuyBacks - SLC Metro',
    email: 'slc@oddcoop.com', phone: '(801) 438-9020', plan: 'Network', standing: 'good', status: 'active',
    contact_email: 'slc@oddcoop.com', brand_color: '#06B6D4', logo_letter: 'W',
    market: 'Salt Lake City, Provo, Orem, Ogden Metro', corridor: 'I-15 Wasatch Front Corridor',
    corridor_color: '#06B6D4', hub_zip: '84101', center_lat: 40.7608, center_lng: -111.8910, radius_miles: 70,
    logistics_provider: 'BuybackNetwork', territory_zips: ['84101','84102','84103','84104','84105','84106','84043','84601','84401'],
    domain_connected: true, domain_dns_status: 'verified', custom_domain: 'wasatchbuybacks.com',
    overlay_corridors: ['coop_denver','coop_austin'], dispatch_provider: 'manual', late_payment_strikes: 0,
    created_at: new Date().toISOString()
  },
  {
    id: 'coop_austin', code: 'austin', company: 'Capital City Device Exchange - ATX', name: 'Capital City Device Exchange - ATX',
    email: 'dispatch@atx.oddcoop.com', phone: '(512) 888-3920', plan: 'Growth', standing: 'good', status: 'active',
    contact_email: 'dispatch@atx.oddcoop.com', brand_color: '#10B981', logo_letter: 'C',
    market: 'Austin Metro & Central Texas', corridor: 'I-35 Central Corridor', corridor_color: '#10B981',
    hub_zip: '78701', center_lat: 30.2672, center_lng: -97.7431, radius_miles: 70, logistics_provider: 'LocalCourier',
    territory_zips: ['78701','78702','78704','78745','78759'], domain_connected: true, domain_dns_status: 'verified',
    custom_domain: 'atxbuybacks.com', overlay_corridors: ['coop_dallas','coop_saltlake'], dispatch_provider: 'manual',
    late_payment_strikes: 0, created_at: new Date().toISOString()
  },
  {
    id: 'coop_swedes', code: 'swedes', company: 'Swedes Buy Backs', name: 'Swedes Buy Backs',
    email: 'swedes@oddcoop.com', phone: '(856) 555-0808', plan: 'Growth', standing: 'good', status: 'active',
    contact_email: 'swedes@oddcoop.com', brand_color: '#8B5CF6', logo_letter: 'S',
    market: 'Southern New Jersey & Philadelphia Metro (08083)', corridor: 'I-295 & NJ Turnpike South Jersey Corridor',
    corridor_color: '#8B5CF6', hub_zip: '08083', center_lat: 39.7890, center_lng: -74.9800, radius_miles: 70,
    logistics_provider: 'LocalCourier', territory_zips: ['08083','08085','08002','08003','08102','19102','19104'],
    domain_connected: true, domain_dns_status: 'verified', custom_domain: 'swedesbuybacks.com',
    overlay_corridors: ['coop_saltlake'], dispatch_provider: 'manual', late_payment_strikes: 0,
    created_at: new Date().toISOString()
  }
];

const INITIAL_REFERRALS: PartnerReferral[] = [
  {
    id: 'ref_1',
    referrer_partner_id: 'coop_saltlake',
    referrer_company: 'Wasatch BuyBacks - SLC Metro',
    referral_code: 'REF-SALTLAKE',
    referred_shop_name: 'Provo Tech Repairs & Buyback',
    referred_email: 'contact@provotech.com',
    referred_phone: '(801) 555-9012',
    status: 'rewarded',
    reward_amount: 100,
    created_at: new Date(Date.now() - 15 * 86400000).toISOString(),
    joined_at: new Date(Date.now() - 10 * 86400000).toISOString(),
    notes: 'Provo location joined Wasatch corridor network.'
  },
  {
    id: 'ref_2',
    referrer_partner_id: 'coop_saltlake',
    referrer_company: 'Wasatch BuyBacks - SLC Metro',
    referral_code: 'REF-SALTLAKE',
    referred_shop_name: 'Orem Cell Doctor',
    referred_email: 'owner@oremcelldoctor.com',
    referred_phone: '(801) 555-8834',
    status: 'registered',
    reward_amount: 100,
    created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    joined_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    notes: 'Registered and pending first buyback dispatch.'
  },
  {
    id: 'ref_3',
    referrer_partner_id: 'coop_saltlake',
    referrer_company: 'Wasatch BuyBacks - SLC Metro',
    referral_code: 'REF-SALTLAKE',
    referred_shop_name: 'Draper iDevice Exchange',
    referred_email: 'draper@ideviceexchange.com',
    referred_phone: '(801) 555-7711',
    status: 'invited',
    reward_amount: 100,
    created_at: new Date(Date.now() - 1 * 86400000).toISOString(),
    notes: 'Invitation sent via email & SMS.'
  }
];

class DatabaseEngine {
  private inMemoryAppMode: 'live' | 'demo' = 'live';
  private partnersMap = new Map<string, Partner>();
  private driversMap = new Map<string, Driver>();
  private ordersMap = new Map<string, Order>();
  private eventsMap = new Map<string, OrderEvent[]>();
  private checklistsMap = new Map<string, ChecklistTemplate>();
  private custodyMap = new Map<string, CustodyInventoryItem>();
  private referralsMap = new Map<string, PartnerReferral>();
  private leadsMap = new Map<string, Lead>();
  private devicesMap = new Map<string, DeviceCatalogItem>();
  private saasConfigState: SaasConfig = DEFAULT_SAAS_CONFIG;

  constructor() {
    INITIAL_PARTNERS.forEach(p => {
      if (!p.referral_code) {
        p.referral_code = `REF-${(p.code || p.subdomain_slug || p.id).toUpperCase()}`;
      }
      this.partnersMap.set(p.id, p);
      if (p.code) this.partnersMap.set(p.code, p);
    });
    INITIAL_REFERRALS.forEach(r => {
      this.referralsMap.set(r.id, r);
    });
    this.loadFromDisk();
  }

  private ensureDataDir() {
    try {
      const dir = path.dirname(DB_STORE_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    } catch (err) {
      console.error('⚠️ [OddCoop DB] Could not create data directory:', err);
    }
  }

  private loadFromDisk() {
    try {
      this.ensureDataDir();
      if (fs.existsSync(DB_STORE_FILE)) {
        const raw = fs.readFileSync(DB_STORE_FILE, 'utf-8');
        if (raw && raw.trim()) {
          const data = JSON.parse(raw);
          if (data.partners && Array.isArray(data.partners)) {
            data.partners.forEach((p: Partner) => {
              this.partnersMap.set(p.id, p);
              if (p.code) this.partnersMap.set(p.code, p);
            });
          }
          if (data.drivers && Array.isArray(data.drivers)) {
            data.drivers.forEach((d: Driver) => this.driversMap.set(d.id, d));
          }
          if (data.orders && Array.isArray(data.orders)) {
            data.orders.forEach((o: Order) => this.ordersMap.set(o.id, o));
          }
          if (data.events && typeof data.events === 'object') {
            Object.entries(data.events).forEach(([k, v]) => this.eventsMap.set(k, v as OrderEvent[]));
          }
          if (data.checklists && Array.isArray(data.checklists)) {
            data.checklists.forEach((c: ChecklistTemplate) => this.checklistsMap.set(c.id, c));
          }
          if (data.custody && Array.isArray(data.custody)) {
            data.custody.forEach((c: CustodyInventoryItem) => this.custodyMap.set(c.id, c));
          }
          if (data.referrals && Array.isArray(data.referrals)) {
            data.referrals.forEach((r: PartnerReferral) => this.referralsMap.set(r.id, r));
          }
          if (data.leads && Array.isArray(data.leads)) {
            data.leads.forEach((l: Lead) => this.leadsMap.set(l.id, l));
          }
          if (data.saasConfig) {
            this.saasConfigState = data.saasConfig;
          }
          console.log(`✅ [OddCoop DB] Loaded persistent database state from disk (${DB_STORE_FILE})`);
        }
      }
    } catch (err) {
      console.error('⚠️ [OddCoop DB] Error reading persistent database file:', err);
    }
  }

  public persistToDisk() {
    try {
      this.ensureDataDir();
      const payload = {
        partners: Array.from(new Set(this.partnersMap.values())),
        drivers: Array.from(this.driversMap.values()),
        orders: Array.from(this.ordersMap.values()),
        events: Object.fromEntries(this.eventsMap.entries()),
        checklists: Array.from(this.checklistsMap.values()),
        custody: Array.from(this.custodyMap.values()),
        referrals: Array.from(this.referralsMap.values()),
        leads: Array.from(this.leadsMap.values()),
        saasConfig: this.saasConfigState,
        updated_at: new Date().toISOString()
      };
      fs.writeFileSync(DB_STORE_FILE, JSON.stringify(payload, null, 2), 'utf-8');
    } catch (err) {
      console.error('⚠️ [OddCoop DB] Error writing persistent database file:', err);
    }
  }

  // ── APP MODE ────────────────────────────────────────────────────────────
  async getAppMode(): Promise<'live' | 'demo'> {
    const sql = getSql();
    if (sql) {
      try {
        const rows = await sql`SELECT value FROM app_settings WHERE key = 'app_mode'`;
        return (rows[0]?.value as 'live' | 'demo') ?? 'live';
      } catch (e) {
        disableSql(e);
      }
    }
    return this.inMemoryAppMode;
  }

  async setAppMode(mode: 'live' | 'demo'): Promise<'live' | 'demo'> {
    this.inMemoryAppMode = mode;
    const sql = getSql();
    if (sql) {
      try {
        await sql`
          INSERT INTO app_settings (key, value) VALUES ('app_mode', ${mode})
          ON CONFLICT (key) DO UPDATE SET value = ${mode}
        `;
      } catch (e) {
        disableSql(e);
      }
    }
    return mode;
  }

  // ── PARTNERS / TENANTS ──────────────────────────────────────────────────
  async getTenants(): Promise<Partner[]> {
    return this.getPartners();
  }

  async getAllTenants(): Promise<Partner[]> {
    return this.getPartners();
  }

  async getTenantById(id: string): Promise<Partner | undefined> {
    return this.getPartnerById(id);
  }

  async saveTenant(partner: Partner): Promise<Partner> {
    return this.savePartner(partner);
  }

  async updateTenantStatus(id: string, status: Partner['status']): Promise<Partner | undefined> {
    const partner = await this.getPartnerById(id);
    if (!partner) return undefined;
    partner.status = status;
    return this.savePartner(partner);
  }

  async updateTenantDomain(id: string, custom_domain: string): Promise<Partner | undefined> {
    const partner = await this.getPartnerById(id);
    if (!partner) return undefined;
    partner.custom_domain = custom_domain.trim().toLowerCase();
    partner.domain_connected = true;
    partner.domain_dns_status = 'verified';
    return this.savePartner(partner);
  }

  async getPartners(): Promise<Partner[]> {
    const sql = getSql();
    if (sql) {
      try {
        const mode = await this.getAppMode();
        const rows = await sql`SELECT * FROM partners ORDER BY created_at`;
        if (rows.length > 0) {
          return rows.map(r => ({
            ...r,
            territory_zips: r.territory_zips ?? [],
            overlay_corridors: r.overlay_corridors ?? [],
            status: mode === 'live'
              ? (r.code === 'oddcoop' ? 'active' : r.status)
              : 'active'
          })) as Partner[];
        }
      } catch (e) {
        disableSql(e);
      }
    }

    const mode = this.inMemoryAppMode;
    const list = Array.from(new Set(this.partnersMap.values()));
    return list.map(r => ({
      ...r,
      territory_zips: r.territory_zips ?? [],
      overlay_corridors: r.overlay_corridors ?? [],
      status: mode === 'live'
        ? (r.code === 'oddcoop' ? 'active' : r.status)
        : 'active'
    }));
  }

  async getPartnerById(id: string): Promise<Partner | undefined> {
    const sql = getSql();
    if (sql) {
      try {
        const rows = await sql`
          SELECT * FROM partners WHERE id = ${id} OR code = ${id} LIMIT 1
        `;
        if (rows[0]) {
          const r = rows[0];
          return {
            ...r,
            territory_zips: r.territory_zips ?? [],
            overlay_corridors: r.overlay_corridors ?? []
          } as Partner;
        }
      } catch (e) {
        disableSql(e);
      }
    }
    const found = this.partnersMap.get(id);
    if (!found) return undefined;
    return {
      ...found,
      territory_zips: found.territory_zips ?? [],
      overlay_corridors: found.overlay_corridors ?? []
    };
  }

  async getPartnerByEmail(email: string): Promise<Partner | undefined> {
    const sql = getSql();
    if (sql) {
      try {
        const rows = await sql`
          SELECT * FROM partners WHERE lower(email) = lower(${email}) LIMIT 1
        `;
        if (rows[0]) {
          const r = rows[0];
          return {
            ...r,
            territory_zips: r.territory_zips ?? [],
            overlay_corridors: r.overlay_corridors ?? []
          } as Partner;
        }
      } catch (e) {
        disableSql(e);
      }
    }

    const lower = email.toLowerCase();
    return Array.from(new Set(this.partnersMap.values())).find(
      p => p.email && p.email.toLowerCase() === lower
    );
  }

  async savePartner(partner: Partner): Promise<Partner> {
    this.partnersMap.set(partner.id, partner);
    if (partner.code) this.partnersMap.set(partner.code, partner);

    const sql = getSql();
    if (sql) {
      try {
        const p = {
          ...partner,
          territory_zips: JSON.stringify(partner.territory_zips ?? []),
          overlay_corridors: JSON.stringify((partner as any).overlay_corridors ?? []),
          custom_price_matrix: partner.custom_price_matrix
            ? JSON.stringify(partner.custom_price_matrix)
            : null,
          permissions: partner.permissions
            ? JSON.stringify(partner.permissions)
            : null
        };
        await sql`
          INSERT INTO partners (
            id, code, company, name, email, phone, password_hash,
            plan, standing, late_payment_strikes, stripe_customer_id, stripe_subscription_id,
            permissions, deposit_paid, pickup_service_fee, custody_inventory_active, webhook_url,
            hub_zip, territory_zips, center_lat, center_lng, radius_miles, restrict_10_mile_radius,
            subdomain_slug, subdomain, custom_domain, domain_connected, domain_dns_status,
            database_url, accepted_devices, oauth_provider, oauth_id,
            brand_color, logo_letter, contact_email,
            market, corridor, corridor_color, logistics_provider, dispatch_provider, overlay_corridors,
            pricing_mode, percentage_adjustment, dollar_adjustment, custom_price_matrix,
            sameday_discount_percent, match_online_presence_name, status, created_at
          ) VALUES (
            ${p.id}, ${p.code}, ${p.company}, ${(p as any).name ?? p.company}, ${p.email}, ${p.phone ?? null}, ${p.password_hash ?? null},
            ${p.plan ?? null}, ${p.standing ?? 'pending_approval'}, ${p.late_payment_strikes ?? 0},
            ${(p as any).stripe_customer_id ?? null}, ${(p as any).stripe_subscription_id ?? null},
            ${p.permissions ?? null}::jsonb, ${(p as any).deposit_paid ?? false},
            ${(p as any).pickup_service_fee ?? null}, ${(p as any).custody_inventory_active ?? false},
            ${(p as any).webhook_url ?? null},
            ${(p as any).hub_zip ?? null}, ${p.territory_zips}::jsonb,
            ${(p as any).center_lat ?? null}, ${(p as any).center_lng ?? null},
            ${(p as any).radius_miles ?? 70}, ${(p as any).restrict_10_mile_radius ?? false},
            ${p.subdomain_slug ?? null}, ${p.subdomain ?? null}, ${p.custom_domain ?? null},
            ${p.domain_connected ?? false}, ${p.domain_dns_status ?? null},
            ${p.database_url ?? null}, ${(p.accepted_devices as any) ?? null}::jsonb,
            ${p.oauth_provider ?? null}, ${p.oauth_id ?? null},
            ${(p as any).brand_color ?? null}, ${(p as any).logo_letter ?? null},
            ${(p as any).contact_email ?? p.email},
            ${(p as any).market ?? null}, ${(p as any).corridor ?? null}, ${(p as any).corridor_color ?? null},
            ${(p as any).logistics_provider ?? null}, ${p.dispatch_provider ?? 'manual'},
            ${p.overlay_corridors}::jsonb,
            ${p.pricing_mode ?? 'network_default'}, ${p.percentage_adjustment ?? null},
            ${p.dollar_adjustment ?? null},
            ${p.custom_price_matrix ?? null}::jsonb,
            ${p.sameday_discount_percent ?? null}, ${p.match_online_presence_name ?? null},
            ${(p as any).status ?? 'staging'}, ${p.created_at ?? new Date().toISOString()}
          )
          ON CONFLICT (id) DO UPDATE SET
            company = EXCLUDED.company, name = EXCLUDED.name, email = EXCLUDED.email,
            phone = EXCLUDED.phone, plan = EXCLUDED.plan, standing = EXCLUDED.standing,
            late_payment_strikes = EXCLUDED.late_payment_strikes,
            stripe_customer_id = EXCLUDED.stripe_customer_id,
            stripe_subscription_id = EXCLUDED.stripe_subscription_id,
            permissions = EXCLUDED.permissions, deposit_paid = EXCLUDED.deposit_paid,
            pickup_service_fee = EXCLUDED.pickup_service_fee,
            custody_inventory_active = EXCLUDED.custody_inventory_active,
            webhook_url = EXCLUDED.webhook_url,
            hub_zip = EXCLUDED.hub_zip, territory_zips = EXCLUDED.territory_zips,
            center_lat = EXCLUDED.center_lat, center_lng = EXCLUDED.center_lng,
            radius_miles = EXCLUDED.radius_miles,
            restrict_10_mile_radius = EXCLUDED.restrict_10_mile_radius,
            subdomain_slug = EXCLUDED.subdomain_slug, subdomain = EXCLUDED.subdomain,
            custom_domain = EXCLUDED.custom_domain,
            domain_connected = EXCLUDED.domain_connected,
            domain_dns_status = EXCLUDED.domain_dns_status,
            database_url = EXCLUDED.database_url,
            accepted_devices = EXCLUDED.accepted_devices,
            oauth_provider = EXCLUDED.oauth_provider,
            oauth_id = EXCLUDED.oauth_id,
            brand_color = EXCLUDED.brand_color, logo_letter = EXCLUDED.logo_letter,
            contact_email = EXCLUDED.contact_email,
            market = EXCLUDED.market, corridor = EXCLUDED.corridor,
            corridor_color = EXCLUDED.corridor_color,
            logistics_provider = EXCLUDED.logistics_provider,
            dispatch_provider = EXCLUDED.dispatch_provider,
            overlay_corridors = EXCLUDED.overlay_corridors,
            pricing_mode = EXCLUDED.pricing_mode,
            percentage_adjustment = EXCLUDED.percentage_adjustment,
            dollar_adjustment = EXCLUDED.dollar_adjustment,
            custom_price_matrix = EXCLUDED.custom_price_matrix,
            sameday_discount_percent = EXCLUDED.sameday_discount_percent,
            match_online_presence_name = EXCLUDED.match_online_presence_name,
            status = EXCLUDED.status
        `;
      } catch (e) {
        disableSql(e);
      }
    }
    this.persistToDisk();
    return partner;
  }

  // ── DRIVERS ─────────────────────────────────────────────────────────────
  async getDrivers(): Promise<Driver[]> {
    const sql = getSql();
    if (sql) {
      try {
        const rows = await sql`SELECT * FROM drivers ORDER BY created_at DESC`;
        return rows.map(r => ({ ...r, zones: r.zones ?? [] })) as Driver[];
      } catch (e) {
        disableSql(e);
      }
    }
    return Array.from(this.driversMap.values());
  }

  async getDriverById(id: string): Promise<Driver | undefined> {
    const sql = getSql();
    if (sql) {
      try {
        const rows = await sql`SELECT * FROM drivers WHERE id = ${id} LIMIT 1`;
        if (rows[0]) return { ...rows[0], zones: rows[0].zones ?? [] } as Driver;
      } catch (e) {
        disableSql(e);
      }
    }
    return this.driversMap.get(id);
  }

  async getDriverByEmail(email: string): Promise<Driver | undefined> {
    const sql = getSql();
    if (sql) {
      try {
        const rows = await sql`
          SELECT * FROM drivers WHERE lower(email) = lower(${email}) LIMIT 1
        `;
        if (rows[0]) return { ...rows[0], zones: rows[0].zones ?? [] } as Driver;
      } catch (e) {
        disableSql(e);
      }
    }
    const lower = email.toLowerCase();
    return Array.from(this.driversMap.values()).find(d => d.email && d.email.toLowerCase() === lower);
  }

  async saveDriver(driver: Driver): Promise<Driver> {
    this.driversMap.set(driver.id, driver);
    const sql = getSql();
    if (sql) {
      try {
        const d = { ...driver, zones: JSON.stringify(driver.zones ?? []) };
        await sql`
          INSERT INTO drivers (
            id, partner_id, name, email, phone, password_hash,
            vehicle, zones, rating, trained, driver_code, status, created_at
          ) VALUES (
            ${d.id}, ${(d as any).coop_id ?? (d as any).partner_id ?? null},
            ${d.name}, ${d.email}, ${d.phone ?? null}, ${d.password_hash ?? null},
            ${d.vehicle ?? null}, ${d.zones}::jsonb, ${d.rating ?? 5.0},
            ${d.trained ?? false}, ${d.driver_code ?? null},
            ${d.status ?? 'active'}, ${d.created_at ?? new Date().toISOString()}
          )
          ON CONFLICT (id) DO UPDATE SET
            partner_id = EXCLUDED.partner_id, name = EXCLUDED.name,
            phone = EXCLUDED.phone, vehicle = EXCLUDED.vehicle,
            zones = EXCLUDED.zones, rating = EXCLUDED.rating,
            trained = EXCLUDED.trained, driver_code = EXCLUDED.driver_code,
            status = EXCLUDED.status
        `;
      } catch (e) {
        disableSql(e);
      }
    }
    this.persistToDisk();
    return driver;
  }

  // ── ORDERS ──────────────────────────────────────────────────────────────
  async getOrders(): Promise<Order[]> {
    const sql = getSql();
    if (sql) {
      try {
        const rows = await sql`SELECT * FROM orders ORDER BY created_at DESC`;
        return rows.map(r => ({
          ...r,
          coop_id: r.partner_id,
          pickup_coop_id: r.pickup_partner_id
        })) as Order[];
      } catch (e) {
        disableSql(e);
      }
    }
    return Array.from(this.ordersMap.values());
  }

  async getOrderById(id: string): Promise<Order | undefined> {
    const sql = getSql();
    if (sql) {
      try {
        const rows = await sql`
          SELECT * FROM orders WHERE id = ${id} OR order_number = ${id} LIMIT 1
        `;
        if (rows[0]) {
          return {
            ...rows[0],
            coop_id: rows[0].partner_id,
            pickup_coop_id: rows[0].pickup_partner_id
          } as Order;
        }
      } catch (e) {
        disableSql(e);
      }
    }
    return this.ordersMap.get(id);
  }

  async saveOrder(
    order: Order,
    actor?: { type: OrderEvent['actor_type']; name: string },
    eventAction?: string
  ): Promise<Order> {
    const existing = await this.getOrderById(order.id);
    const prevStatus = existing?.status;
    this.ordersMap.set(order.id, order);

    let createdEvent: OrderEvent | undefined;
    if (actor && eventAction) {
      createdEvent = {
        id: `evt_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        order_id: order.id,
        actor_type: actor.type,
        actor_name: actor.name,
        action: eventAction,
        prev_status: prevStatus,
        new_status: order.status,
        timestamp: new Date().toISOString()
      };
      await this.addEvent(createdEvent);
    }

    const sql = getSql();
    if (sql) {
      try {
        const checklist = order.checklist_responses
          ? JSON.stringify(order.checklist_responses)
          : null;

        await sql`
          INSERT INTO orders (
            id, order_number, partner_id, coop_id, pickup_partner_id, pickup_coop_id,
            driver_id, driver_name,
            seller_name, seller_email, seller_phone,
            pickup_address, pickup_zip,
            device_brand, device_model, device_storage, device_condition,
            seller_offer_standard, seller_offer_sameday, seller_chose_sameday, final_payout,
            status, imei, imei_failed_attempts, imei_locked,
            cross_coop, coop_accept_required, pickup_coop_accepted_at,
            notes, checklist_responses,
            inspection_passed_at, payment_deadline_at, paid_at, created_at
          ) VALUES (
            ${order.id}, ${order.order_number},
            ${order.partner_id ?? order.coop_id},
            ${order.partner_id ?? order.coop_id},
            ${(order as any).pickup_partner_id ?? order.pickup_coop_id ?? null},
            ${(order as any).pickup_partner_id ?? order.pickup_coop_id ?? null},
            ${order.driver_id ?? null}, ${order.driver_name ?? null},
            ${order.seller_name}, ${order.seller_email}, ${order.seller_phone},
            ${order.pickup_address}, ${order.pickup_zip},
            ${order.device_brand}, ${order.device_model}, ${order.device_storage}, ${order.device_condition},
            ${order.seller_offer_standard}, ${order.seller_offer_sameday},
            ${order.seller_chose_sameday}, ${order.final_payout},
            ${order.status}, ${order.imei ?? null},
            ${order.imei_failed_attempts ?? 0}, ${order.imei_locked ?? false},
            ${order.cross_coop ?? false}, ${order.coop_accept_required ?? false},
            ${(order as any).pickup_coop_accepted_at ?? null},
            ${order.notes ?? null}, ${checklist}::jsonb,
            ${order.inspection_passed_at ?? null}, ${order.payment_deadline_at ?? null},
            ${order.paid_at ?? null}, ${order.created_at ?? new Date().toISOString()}
          )
          ON CONFLICT (id) DO UPDATE SET
            partner_id = EXCLUDED.partner_id,
            coop_id = EXCLUDED.coop_id,
            pickup_partner_id = EXCLUDED.pickup_partner_id,
            pickup_coop_id = EXCLUDED.pickup_coop_id,
            driver_id = EXCLUDED.driver_id, driver_name = EXCLUDED.driver_name,
            status = EXCLUDED.status, imei = EXCLUDED.imei,
            imei_failed_attempts = EXCLUDED.imei_failed_attempts,
            imei_locked = EXCLUDED.imei_locked,
            final_payout = EXCLUDED.final_payout,
            notes = EXCLUDED.notes,
            checklist_responses = EXCLUDED.checklist_responses,
            inspection_passed_at = EXCLUDED.inspection_passed_at,
            payment_deadline_at = EXCLUDED.payment_deadline_at,
            paid_at = EXCLUDED.paid_at,
            pickup_coop_accepted_at = EXCLUDED.pickup_coop_accepted_at
        `;
      } catch (e: any) {
        console.error('[AI Studio DB] saveOrder SQL write failed:', e?.message || e);
      }
    }

    try { realtimeHub.broadcastOrderUpdate(order, createdEvent); }
    catch (err) { console.error('WS broadcast error:', err); }

    this.persistToDisk();
    return order;
  }

  // ── ORDER EVENTS ────────────────────────────────────────────────────────
  async getEventsByOrder(orderId: string): Promise<OrderEvent[]> {
    const sql = getSql();
    if (sql) {
      try {
        const rows = await sql`
          SELECT * FROM order_events WHERE order_id = ${orderId} ORDER BY timestamp DESC
        `;
        return rows as any;
      } catch (e) {
        disableSql(e);
      }
    }
    return this.eventsMap.get(orderId) || [];
  }

  async addEvent(event: OrderEvent): Promise<OrderEvent> {
    const list = this.eventsMap.get(event.order_id) || [];
    list.unshift(event);
    this.eventsMap.set(event.order_id, list);

    const sql = getSql();
    if (sql) {
      try {
        await sql`
          INSERT INTO order_events (id, order_id, actor_type, actor_name, action, prev_status, new_status, payload, timestamp)
          VALUES (
            ${event.id}, ${event.order_id}, ${event.actor_type}, ${event.actor_name},
            ${event.action}, ${event.prev_status ?? null}, ${event.new_status ?? null},
            ${event.payload ? JSON.stringify(event.payload) : null}::jsonb,
            ${event.timestamp ?? new Date().toISOString()}
          )
          ON CONFLICT (id) DO NOTHING
        `;
      } catch (e) {
        disableSql(e);
      }
    }
    this.persistToDisk();
    return event;
  }

  // ── CHECKLISTS ──────────────────────────────────────────────────────────
  async getChecklists(partnerId?: string): Promise<ChecklistTemplate[]> {
    const sql = getSql();
    if (sql) {
      try {
        if (partnerId) {
          return await sql`SELECT * FROM checklist_templates WHERE partner_id = ${partnerId}` as any;
        }
        return await sql`SELECT * FROM checklist_templates` as any;
      } catch (e) {
        disableSql(e);
      }
    }
    const all = Array.from(this.checklistsMap.values());
    if (partnerId) return all.filter(c => c.partner_id === partnerId || (c as any).coop_id === partnerId);
    return all;
  }

  async saveChecklist(template: ChecklistTemplate): Promise<ChecklistTemplate> {
    this.checklistsMap.set(template.id, template);
    const sql = getSql();
    if (sql) {
      try {
        await sql`
          INSERT INTO checklist_templates (id, partner_id, name, items, created_at)
          VALUES (
            ${template.id},
            ${template.partner_id ?? (template as any).coop_id ?? null},
            ${template.name},
            ${JSON.stringify(template.items)}::jsonb,
            ${template.created_at ?? new Date().toISOString()}
          )
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name, items = EXCLUDED.items
        `;
      } catch (e) {
        disableSql(e);
      }
    }
    this.persistToDisk();
    return template;
  }

  // ── CUSTODY INVENTORY ───────────────────────────────────────────────────
  async getCustodyInventory(partnerId?: string): Promise<CustodyInventoryItem[]> {
    const sql = getSql();
    if (sql) {
      try {
        if (partnerId) {
          return await sql`
            SELECT * FROM custody_inventory
            WHERE holding_partner_id = ${partnerId} OR owner_partner_id = ${partnerId}
            ORDER BY received_at DESC
          ` as any;
        }
        return await sql`SELECT * FROM custody_inventory ORDER BY received_at DESC` as any;
      } catch (e) {
        disableSql(e);
      }
    }
    const all = Array.from(this.custodyMap.values());
    if (partnerId) {
      return all.filter(
        i => (i as any).holding_partner_id === partnerId || (i as any).owner_partner_id === partnerId
      );
    }
    return all;
  }

  async addCustodyInventoryItem(
    item: Omit<CustodyInventoryItem, 'id' | 'received_at'>
  ): Promise<CustodyInventoryItem> {
    const newItem: CustodyInventoryItem = {
      ...item,
      id: `cust_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      received_at: new Date().toISOString()
    };
    this.custodyMap.set(newItem.id, newItem);

    const sql = getSql();
    if (sql) {
      try {
        await sql`
          INSERT INTO custody_inventory (
            id, holding_partner_id, holding_partner_name,
            owner_partner_id, owner_partner_name,
            device_brand, device_model, device_storage, device_condition,
            imei, value_dollars, monthly_custody_fee,
            custody_agreement_active, status, received_at
          ) VALUES (
            ${newItem.id},
            ${(newItem as any).holding_partner_id ?? (newItem as any).holding_coop_id},
            ${newItem.holding_coop_name},
            ${(newItem as any).owner_partner_id ?? (newItem as any).owner_coop_id},
            ${newItem.owner_coop_name},
            ${newItem.device_brand}, ${newItem.device_model},
            ${newItem.device_storage}, ${newItem.device_condition},
            ${newItem.imei ?? null}, ${newItem.value_dollars},
            ${newItem.monthly_custody_fee},
            ${newItem.custody_agreement_active ?? true},
            ${newItem.status ?? 'in_vault'}, ${newItem.received_at}
          )
        `;
      } catch (e) {
        disableSql(e);
      }
    }
    this.persistToDisk();
    return newItem;
  }

  async updateCustodyInventoryStatus(
    id: string,
    status: string
  ): Promise<CustodyInventoryItem | null> {
    const item = this.custodyMap.get(id);
    if (item) {
      item.status = status;
      this.custodyMap.set(id, item);
    }
    const sql = getSql();
    if (sql) {
      try {
        const rows = await sql`
          UPDATE custody_inventory SET status = ${status} WHERE id = ${id} RETURNING *
        `;
        if (rows[0]) {
          this.persistToDisk();
          return rows[0] as CustodyInventoryItem;
        }
      } catch (e) {
        disableSql(e);
      }
    }
    this.persistToDisk();
    return item ?? null;
  }

  // ── REFERRALS ────────────────────────────────────────────────────────────
  async getPartnerReferrals(partnerId: string): Promise<PartnerReferral[]> {
    const sql = getSql();
    if (sql) {
      try {
        const rows = await sql`
          SELECT * FROM partner_referrals 
          WHERE referrer_partner_id = ${partnerId} OR ${partnerId === 'coop_master' || partnerId === 'part_admin'} = true
          ORDER BY created_at DESC
        `;
        if (rows.length > 0) return rows as PartnerReferral[];
      } catch (e) {
        disableSql(e);
      }
    }
    const list = Array.from(this.referralsMap.values()).filter(
      r => r.referrer_partner_id === partnerId || partnerId === 'coop_master' || partnerId === 'part_admin'
    );
    return list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  async createPartnerReferral(ref: PartnerReferral): Promise<PartnerReferral> {
    this.referralsMap.set(ref.id, ref);
    const sql = getSql();
    if (sql) {
      try {
        await sql`
          INSERT INTO partner_referrals (
            id, referrer_partner_id, referrer_company, referral_code,
            referred_shop_name, referred_email, referred_phone, status, reward_amount, created_at, notes
          ) VALUES (
            ${ref.id}, ${ref.referrer_partner_id}, ${ref.referrer_company ?? null}, ${ref.referral_code},
            ${ref.referred_shop_name}, ${ref.referred_email}, ${ref.referred_phone ?? null},
            ${ref.status}, ${ref.reward_amount}, ${ref.created_at}, ${ref.notes ?? null}
          )
          ON CONFLICT (id) DO NOTHING
        `;
      } catch (e) {
        disableSql(e);
      }
    }
    this.persistToDisk();
    return ref;
  }

  async getReferralByCode(code: string): Promise<PartnerReferral | undefined> {
    const cleanCode = code.trim().toUpperCase();
    const sql = getSql();
    if (sql) {
      try {
        const rows = await sql`
          SELECT * FROM partner_referrals WHERE UPPER(referral_code) = ${cleanCode} LIMIT 1
        `;
        if (rows[0]) return rows[0] as PartnerReferral;
      } catch (e) {
        disableSql(e);
      }
    }
    return Array.from(this.referralsMap.values()).find(
      r => r.referral_code.toUpperCase() === cleanCode
    );
  }

  async updateReferralStatus(
    id: string,
    status: PartnerReferral['status'],
    referredPartnerId?: string
  ): Promise<PartnerReferral | undefined> {
    const ref = this.referralsMap.get(id);
    if (ref) {
      ref.status = status;
      if (referredPartnerId) ref.referred_partner_id = referredPartnerId;
      if (status === 'registered' || status === 'active_coop' || status === 'rewarded') {
        ref.joined_at = ref.joined_at || new Date().toISOString();
      }
      this.referralsMap.set(id, ref);
    }
    const sql = getSql();
    if (sql) {
      try {
        const joinedAt = new Date().toISOString();
        const rows = await sql`
          UPDATE partner_referrals
          SET status = ${status},
              referred_partner_id = COALESCE(${referredPartnerId ?? null}, referred_partner_id),
              joined_at = COALESCE(joined_at, ${joinedAt})
          WHERE id = ${id}
          RETURNING *
        `;
        if (rows[0]) {
          this.persistToDisk();
          return rows[0] as PartnerReferral;
        }
      } catch (e) {
        disableSql(e);
      }
    }
    this.persistToDisk();
    return ref;
  }

  // ── LEADS ────────────────────────────────────────────────────────────────
  async getLeads(): Promise<Lead[]> {
    const sql = getSql();
    if (sql) {
      try {
        return await sql`SELECT * FROM leads ORDER BY created_at DESC` as any;
      } catch (e) {
        disableSql(e);
      }
    }
    return Array.from(this.leadsMap.values());
  }

  async saveLead(lead: Lead): Promise<Lead> {
    this.leadsMap.set(lead.id, lead);
    const sql = getSql();
    if (sql) {
      try {
        await sql`
          INSERT INTO leads (id, partner_id, name, email, phone, company, market, message, plan_interest, status, created_at)
          VALUES (
            ${lead.id},
            ${(lead as any).partner_id ?? (lead as any).coop_id ?? null},
            ${lead.name}, ${lead.email}, ${lead.phone ?? null},
            ${lead.company ?? null}, ${lead.market ?? null},
            ${lead.message ?? null}, ${lead.plan_interest ?? null},
            ${lead.status ?? 'new'}, ${lead.created_at ?? new Date().toISOString()}
          )
          ON CONFLICT (id) DO NOTHING
        `;
      } catch (e) {
        disableSql(e);
      }
    }
    this.persistToDisk();
    return lead;
  }

  // ── SAAS CONFIG ──────────────────────────────────────────────────────────
  async getSaasConfig(): Promise<SaasConfig> {
    const sql = getSql();
    if (sql) {
      try {
        const rows = await sql`SELECT config FROM saas_config WHERE id = 1 LIMIT 1`;
        const stored = rows[0]?.config as SaasConfig | undefined;
        if (stored && stored.tiers && stored.tiers.length > 0) {
          return stored;
        }
      } catch (e) {
        disableSql(e);
      }
    }
    return this.saasConfigState;
  }

  async saveSaasConfig(config: SaasConfig): Promise<SaasConfig> {
    const updated = { ...config, updated_at: new Date().toISOString() };
    this.saasConfigState = updated;
    const sql = getSql();
    if (sql) {
      try {
        await sql`
          INSERT INTO saas_config (id, config, updated_at)
          VALUES (1, ${JSON.stringify(updated)}::jsonb, NOW())
          ON CONFLICT (id) DO UPDATE SET
            config = ${JSON.stringify(updated)}::jsonb,
            updated_at = NOW()
        `;
      } catch (e) {
        disableSql(e);
      }
    }
    this.persistToDisk();
    return updated;
  }

  // ── ADMIN STATS ──────────────────────────────────────────────────────────
  async getAdminStats(): Promise<AdminStats> {
    const [partners, drivers, orders] = await Promise.all([
      this.getPartners(),
      this.getDrivers(),
      this.getOrders()
    ]);
    const completed_payouts_volume = orders
      .filter(o => o.status === 'paid')
      .reduce((s, o) => s + (o.final_payout || 0), 0);
    return {
      total_partners: partners.length,
      active_drivers: drivers.filter(d => d.status === 'active').length,
      total_orders: orders.length,
      completed_payouts_volume,
      active_coops_count: partners.filter(p => (p as any).status === 'active').length,
      standing_breakdown: {
        good:      partners.filter(p => p.standing === 'good').length,
        probation: partners.filter(p => p.standing === 'probation').length,
        suspended: partners.filter(p => p.standing === 'suspended').length
      },
      monthly_recurring_revenue: partners.reduce((s, p) => {
        const prices: Record<string, number> = {
          Starter: 99, Growth: 249, Network: 499, Pro: 699, Enterprise: 999
        };
        return s + (prices[p.plan ?? ''] ?? 0);
      }, 0)
    };
  }

  // ── NETWORK HEALTH ───────────────────────────────────────────────────────
  async getNetworkHealth(): Promise<NetworkHealthStats> {
    const [partners, drivers, orders] = await Promise.all([
      this.getPartners(),
      this.getDrivers(),
      this.getOrders()
    ]);
    const activePartners = partners.filter(p => (p as any).status === 'active');
    const verifiedOrders = orders.filter(o => o.status === 'verified' || o.status === 'paid');
    const brandCounts = orders.reduce((acc: Record<string, number>, o) => {
      if (o.device_brand) acc[o.device_brand] = (acc[o.device_brand] ?? 0) + 1;
      return acc;
    }, {});
    const modelCounts = orders.reduce((acc: Record<string, number>, o) => {
      if (o.device_model) acc[o.device_model] = (acc[o.device_model] ?? 0) + 1;
      return acc;
    }, {});
    return {
      active_partners_count:  activePartners.length,
      total_partners_count:   partners.length,
      standing_breakdown: {
        good:      partners.filter(p => p.standing === 'good').length,
        probation: partners.filter(p => p.standing === 'probation').length,
        suspended: partners.filter(p => p.standing === 'suspended').length
      },
      plan_breakdown: {
        starter: partners.filter(p => p.plan === 'Starter').length,
        growth:  partners.filter(p => p.plan === 'Growth').length,
        network: partners.filter(p => p.plan === 'Network').length
      },
      active_corridors_count: activePartners.length,
      total_corridors_count:  partners.length,
      corridors: activePartners.map(p => ({
        id: p.id, code: p.code,
        name: (p as any).name ?? p.company,
        market: (p as any).market ?? '',
        corridor: (p as any).corridor ?? '',
        hub_zip: (p as any).hub_zip,
        radius_miles: (p as any).radius_miles,
        status: (p as any).status ?? 'active',
        active_partners: 1,
        orders_count: orders.filter(o => o.partner_id === p.id || o.coop_id === p.id).length,
        logistics_provider: (p as any).logistics_provider
      })),
      device_throughput: {
        total_verifications: verifiedOrders.length,
        passed_verifications: verifiedOrders.filter(o => o.status === 'paid').length,
        mismatch_verifications: orders.filter(o => o.status === 'mismatch').length,
        verification_success_rate: verifiedOrders.length
          ? Math.round(verifiedOrders.filter(o => o.status === 'paid').length / verifiedOrders.length * 100)
          : 0,
        total_imei_checks: orders.filter(o => o.imei).length,
        imei_locked_count: orders.filter(o => o.imei_locked).length,
        avg_payout_dollars: orders.filter(o => o.final_payout).length
          ? Math.round(orders.reduce((s, o) => s + (o.final_payout || 0), 0) / orders.filter(o => o.final_payout).length)
          : 0,
        top_verified_brands: Object.entries(brandCounts)
          .sort((a, b) => b[1] - a[1]).slice(0, 5)
          .map(([brand, count]) => ({ brand, count })),
        top_verified_models: Object.entries(modelCounts)
          .sort((a, b) => b[1] - a[1]).slice(0, 5)
          .map(([model, count]) => ({ model, count })),
        throughput_history: []
      },
      fleet_summary: {
        total_drivers:   drivers.length,
        active_drivers:  drivers.filter(d => d.status === 'active').length,
        busy_drivers:    drivers.filter(d => d.status === 'busy').length,
        offline_drivers: drivers.filter(d => d.status === 'offline').length,
        trained_drivers: drivers.filter(d => d.trained).length
      },
      updated_at: new Date().toISOString()
    };
  }

  // ── DEVICE CATALOG & BASE VALUES (Neon PostgreSQL) ──────────────────────
  async getDevices(): Promise<DeviceCatalogItem[]> {
    const sql = getSql();
    if (sql) {
      try {
        const rows = await sql`SELECT * FROM devices ORDER BY release_year DESC, brand ASC, model ASC`;
        if (rows.length > 0) {
          const list: DeviceCatalogItem[] = rows.map(r => ({
            id: r.id,
            model: r.model,
            brand: r.brand,
            series: r.series,
            release_year: Number(r.release_year),
            category: r.category as 'smartphone' | 'tablet',
            base_value: r.base_value ? Number(r.base_value) : 300,
            createdAt: r.created_at,
            updatedAt: r.updated_at
          }));
          list.forEach(d => this.devicesMap.set(d.id, d));
          return list;
        }
        // Auto-seed if empty
        await this.seedDevicesTable(DEVICE_CATALOG_SEED_DATA);
        const seeded = await sql`SELECT * FROM devices ORDER BY release_year DESC, brand ASC, model ASC`;
        return seeded.map(r => ({
          id: r.id,
          model: r.model,
          brand: r.brand,
          series: r.series,
          release_year: Number(r.release_year),
          category: r.category as 'smartphone' | 'tablet',
          base_value: r.base_value ? Number(r.base_value) : 300,
          createdAt: r.created_at,
          updatedAt: r.updated_at
        }));
      } catch (e) {
        disableSql(e);
      }
    }
    if (this.devicesMap.size === 0) {
      DEVICE_CATALOG_SEED_DATA.forEach(d => this.devicesMap.set(d.id, { ...d, base_value: d.base_value || 300 }));
    }
    return Array.from(this.devicesMap.values());
  }

  async getDeviceById(id: string): Promise<DeviceCatalogItem | undefined> {
    const sql = getSql();
    if (sql) {
      try {
        const rows = await sql`SELECT * FROM devices WHERE id = ${id} LIMIT 1`;
        if (rows[0]) {
          return {
            id: rows[0].id,
            model: rows[0].model,
            brand: rows[0].brand,
            series: rows[0].series,
            release_year: Number(rows[0].release_year),
            category: rows[0].category as 'smartphone' | 'tablet',
            base_value: rows[0].base_value ? Number(rows[0].base_value) : 300,
            createdAt: rows[0].created_at,
            updatedAt: rows[0].updated_at
          };
        }
      } catch (e) {
        disableSql(e);
      }
    }
    return this.devicesMap.get(id);
  }

  async updateDeviceBaseValue(id: string, baseValue: number): Promise<DeviceCatalogItem | undefined> {
    const now = new Date().toISOString();
    const sql = getSql();
    if (sql) {
      try {
        const rows = await sql`
          UPDATE devices
          SET base_value = ${baseValue}, updated_at = ${now}
          WHERE id = ${id}
          RETURNING *
        `;
        if (rows[0]) {
          const item: DeviceCatalogItem = {
            id: rows[0].id,
            model: rows[0].model,
            brand: rows[0].brand,
            series: rows[0].series,
            release_year: Number(rows[0].release_year),
            category: rows[0].category as 'smartphone' | 'tablet',
            base_value: Number(rows[0].base_value),
            createdAt: rows[0].created_at,
            updatedAt: rows[0].updated_at
          };
          this.devicesMap.set(id, item);
          return item;
        }
      } catch (e) {
        disableSql(e);
      }
    }
    const inMem = this.devicesMap.get(id);
    if (inMem) {
      inMem.base_value = baseValue;
      (inMem as any).updatedAt = now;
      this.devicesMap.set(id, inMem);
      return inMem;
    }
    return undefined;
  }

  async seedDevicesTable(items: DeviceCatalogItem[] = DEVICE_CATALOG_SEED_DATA): Promise<number> {
    const now = new Date().toISOString();
    const sql = getSql();
    let count = 0;
    if (sql) {
      try {
        for (const item of items) {
          const defaultVal = item.base_value || 300;
          await sql`
            INSERT INTO devices (id, model, brand, series, release_year, category, base_value, created_at, updated_at)
            VALUES (${item.id}, ${item.model}, ${item.brand}, ${item.series}, ${item.release_year}, ${item.category}, ${defaultVal}, ${now}, ${now})
            ON CONFLICT (id) DO UPDATE SET
              model = EXCLUDED.model,
              brand = EXCLUDED.brand,
              series = EXCLUDED.series,
              release_year = EXCLUDED.release_year,
              category = EXCLUDED.category,
              base_value = COALESCE(devices.base_value, EXCLUDED.base_value),
              updated_at = ${now}
          `;
          count++;
        }
      } catch (e) {
        disableSql(e);
      }
    }
    items.forEach(d => this.devicesMap.set(d.id, { ...d, base_value: d.base_value || 300 }));
    return count || items.length;
  }
}

export const db = new DatabaseEngine();
