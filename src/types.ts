export type TenantCode = string;

export type PartnerPlan = 'Community' | 'Tier1_Pilot' | 'Tier2_API' | 'Tier3_Vault' | 'Tier4_Apex' | 'Starter' | 'Growth' | 'Network' | 'Pro' | 'Enterprise';
export type PartnerStanding = 'good' | 'probation' | 'suspended' | 'pending_approval';
export type DispatchProvider = 'manual' | 'buyback_network' | 'webhook';

export interface Partner {
  id: string;
  code: TenantCode;
  // company is the canonical name; 'name' is an alias used by tenant-facing views
  company: string;
  name?: string;
  email: string;
  phone?: string;
  password_hash?: string;

  // Auth & billing
  plan: PartnerPlan;
  standing: PartnerStanding;
  late_payment_strikes: number;
  stripe_customer_id?: string;
  stripe_subscription_id?: string;
  permissions?: string[];
  deposit_paid?: boolean;
  pickup_service_fee?: number;
  custody_inventory_active?: boolean;
  webhook_url?: string;

  // Territory
  territory_zips: string[];
  hub_zip?: string;
  center_lat?: number;
  center_lng?: number;
  radius_miles?: number;
  restrict_10_mile_radius?: boolean;

  // Branding / domain / white-label
  subdomain_slug?: string;
  subdomain?: string;
  custom_domain?: string;
  domain_connected?: boolean;
  domain_dns_status?: 'verified' | 'pending' | 'unconfigured';
  brand_color?: string;
  logo_letter?: string;
  contact_email?: string;

  // Market / corridor labels
  market?: string;
  corridor?: string;
  corridor_color?: string;
  overlay_corridors?: string[];
  logistics_provider?: 'BuybackNetwork' | 'LocalCourier';
  dispatch_provider: DispatchProvider;

  // Pricing
  pricing_mode?: 'network_default' | 'percentage_adjustment' | 'dollar_adjustment' | 'custom_override';
  percentage_adjustment?: number;
  dollar_adjustment?: number;
  sameday_discount_percent?: number;
  match_online_presence_name?: string;
  custom_price_matrix?: Record<string, number>;
  
  // Custom Base MSRP Matrix & Device Characteristic Rules Zone
  custom_msrp_matrix?: Record<string, number>;
  buy_locked_devices?: boolean;
  locked_device_pay_percent?: number;
  condition_multipliers?: {
    like_new?: number;
    good?: number;
    fair?: number;
    broken?: number;
  };
  characteristic_deductions?: {
    screen_cracked_pct?: number;
    battery_subpar_pct?: number;
    functional_issue_pct?: number;
  };

  // Database & Multi-Tenant Instance
  database_url?: string;
  accepted_devices?: string[];
  oauth_provider?: 'google' | 'firebase' | 'oauth';
  oauth_id?: string;

  // Referral Program
  referral_code?: string;
  referred_by_code?: string;
  referral_count?: number;
  referral_earnings?: number;

  // Status (active | staging | declined | maintenance)
  status?: 'active' | 'staging' | 'declined' | 'maintenance';

  created_at: string;
}

export interface PartnerReferral {
  id: string;
  referrer_partner_id: string;
  referrer_company?: string;
  referral_code: string;
  referred_shop_name: string;
  referred_email: string;
  referred_phone?: string;
  referred_partner_id?: string;
  status: 'invited' | 'registered' | 'active_coop' | 'rewarded';
  reward_amount: number;
  created_at: string;
  joined_at?: string;
  notes?: string;
}

// Tenant is an alias — same table, same type
export type Tenant = Partner;

export interface SaasTierConfig {
  id: 'barebones' | 'tier1_pilot' | 'tier2_api' | 'tier3_vault' | 'tier4_apex' | 'starter' | 'pro' | 'enterprise';
  name: string;
  monthly_price: number;
  regular_monthly_price?: number;
  deposit_amount?: number;
  deposit_waived?: boolean;
  annual_price?: number;
  transaction_fee_percent?: number;
  pickup_fee_cap?: number;
  expert_hours_included?: number;
  custody_inventory_enabled?: boolean;
  tight_10_mile_radius_enabled?: boolean;
  active: boolean;
  badge?: string;
  description: string;
  advantages: string[];
}

export interface CustodyInventoryItem {
  id: string;
  holding_coop_id: string;
  holding_coop_name: string;
  holding_partner_id?: string;
  owner_coop_id: string;
  owner_coop_name: string;
  owner_partner_id?: string;
  device_brand: string;
  device_model: string;
  device_storage: string;
  device_condition: string;
  imei?: string | null;
  value_dollars: number;
  monthly_custody_fee: number;
  custody_agreement_active: boolean;
  status: 'in_vault' | 'ship_requested' | 'transferred' | 'sold' | 'graded' | 'dispatched' | 'returned' | 'scrapped' | string;
  received_at: string;
}

export interface CustomPage {
  id: string;
  slug: string;
  title: string;
  content_html: string;
  published: boolean;
  updated_at?: string;
}

export interface WebsiteCmsConfig {
  site_title?: string;
  logo_url?: string;
  hero_headline?: string;
  hero_subheading?: string;
  hero_cta_primary?: string;
  hero_cta_secondary?: string;
  support_phone?: string;
  support_email?: string;
  headquarters_address?: string;
  announcement_banner_text?: string;
  announcement_banner_enabled?: boolean;
  announcement_banner_link?: string;
  brand_primary_color?: string;
  custom_landing_html?: string;
  custom_pages?: CustomPage[];
  feature_toggles?: {
    enable_quote_engine?: boolean;
    enable_sameday_courier?: boolean;
    enable_partner_registration?: boolean;
    enable_live_gps_map?: boolean;
  };
}

export interface SaasConfig {
  billing_enabled: boolean;
  stripe_publishable_key: string;
  stripe_secret_key: string;
  stripe_webhook_secret: string;
  currency: string;
  tiers: SaasTierConfig[];
  cms?: WebsiteCmsConfig;
  updated_at?: string;
}

export interface Driver {
  id: string;
  partner_id?: string;
  coop_id?: string;
  store_name?: string;
  name: string;
  email: string;
  phone: string;
  vehicle: string;
  zones: string[];
  rating: number;
  trained: boolean;
  driver_code: string;
  status: 'active' | 'busy' | 'offline';
  password_hash?: string;
  created_at: string;
}

export interface DriverLocation {
  order_id: string;
  driver_id: string;
  driver_name: string;
  lat: number;
  lng: number;
  progress_percent: number;
  speed_mph: number;
  eta_minutes: number;
  current_street: string;
  heading_deg?: number;
  status: OrderStatus;
  updated_at: string;
}

export type OrderStatus =
  | 'pending'
  | 'assigned'
  | 'en_route'
  | 'arrived'
  | 'verified'
  | 'mismatch'
  | 'paid'
  | 'cancelled';

export interface OrderChecklistResponse {
  itemId: string;
  itemText: string;
  passed: boolean;
  value?: string;
}

export interface Order {
  id: string;
  order_number: string;
  // partner_id is canonical; coop_id kept as alias for backwards compat
  partner_id: string;
  coop_id?: string;
  pickup_partner_id?: string;
  pickup_coop_id?: string;
  store_name?: string;
  driver_id?: string;
  driver_name?: string;

  seller_name: string;
  seller_email: string;
  seller_phone: string;
  sms_opt_in?: boolean;
  phone_verified?: boolean;
  pickup_address: string;
  pickup_zip: string;

  device_brand: string;
  device_model: string;
  device_storage: string;
  device_condition: string;

  seller_offer_standard: number;
  seller_offer_sameday: number;
  seller_chose_sameday: boolean;
  final_payout: number;

  status: OrderStatus;
  imei?: string;
  imei_failed_attempts: number;
  imei_locked: boolean;

  inspection_passed_at?: string;
  payment_deadline_at?: string;
  paid_at?: string;

  cross_coop: boolean;
  coop_accept_required: boolean;
  pickup_coop_accepted_at?: string;

  checklist_responses?: OrderChecklistResponse[];
  notes?: string;
  created_at: string;
}

export interface OrderEvent {
  id: string;
  order_id: string;
  actor_type: 'partner' | 'driver' | 'seller' | 'system' | 'admin';
  actor_name: string;
  action: string;
  prev_status?: OrderStatus;
  new_status?: OrderStatus;
  payload?: Record<string, any>;
  timestamp: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  required: boolean;
  type: 'boolean' | 'photo' | 'text';
}

export interface ChecklistTemplate {
  id: string;
  // partner_id is canonical; coop_id kept as alias
  partner_id?: string;
  coop_id?: string;
  name: string;
  items: ChecklistItem[];
  created_at: string;
}

export interface Lead {
  id: string;
  // partner_id is canonical; coop_id kept as alias
  partner_id?: string;
  coop_id?: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  market: string;
  message: string;
  plan_interest: PartnerPlan;
  status: 'new' | 'contacted' | 'converted';
  created_at: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'partner' | 'driver' | 'admin';
  // partner_id is canonical; coop_id kept as alias for any legacy JWT tokens
  partner_id?: string;
  coop_id?: string;
  company?: string;
  partner?: Partner;
  driver?: Driver;
}

export interface QuoteRequest {
  brand: string;
  model: string;
  storage: string;
  condition: 'like_new' | 'good' | 'fair' | 'broken';
  zip_code?: string;
  
  // Device Characteristics
  is_locked?: boolean;
  screen_cracked?: boolean;
  battery_subpar?: boolean;
  functional_issue?: boolean;
}

export interface TerritoryDemographics {
  territory_population: number;
  tier_code: string;
  tier_name: string;
  tier_range: string;
  median_income: number;
  annual_device_upgrades: number;
  monthly_tradein_devices_est: number;
  annual_buyback_market_value: number;
  monthly_coop_profit_est: number;
  smartphone_penetration_pct: number;
  coverage_area_sq_miles: number;
  density_description: string;
}

export interface ZipServiceabilityResult {
  seller_zip: string;
  city: string;
  state: string;
  lat: number;
  lng: number;
  is_served: boolean;
  servicing_coop_id: string | null;
  servicing_coop_name: string | null;
  distance_miles: number;
  drive_time_mins: number;
  max_radius_miles: number;
  logistics_provider: 'BuybackNetwork' | 'LocalCourier';
  within_one_hour_drive: boolean;
  message: string;
  demographics?: TerritoryDemographics;
}

export interface QuoteResponse {
  brand: string;
  model: string;
  storage: string;
  condition: string;
  standard_offer: number;
  sameday_offer: number;
  discount_amount: number;
  corridor_discount_percent: number;
  base_network_offer?: number;
  pickup_coop_name: string;
  pickup_coop_id: string;
  covered: boolean;
  tenant_pricing_applied?: boolean;
  tenant_pricing_mode?: string;
  tenant_adjustment_summary?: string;
  sameday_discount_percent?: number;
  servicing_store_name?: string;
  servicing_store_id?: string;
  match_online_presence_name?: string;
  serviceability_result?: ZipServiceabilityResult;

  // Competitor average pricing & -20% deduction metrics
  competition_avg_price?: number;
  competition_prices?: { competitor: string; offer: number }[];
  coop_margin_deduction?: number;
  coop_discount_percent?: number;

  // Custom MSRP Base & Device Characteristics Breakdown
  base_msrp_used?: number;
  is_locked_device?: boolean;
  locked_device_pay_rate_percent?: number;
  locked_device_accepted?: boolean;
  characteristic_deductions_applied?: {
    screen_cracked?: boolean;
    battery_subpar?: boolean;
    functional_issue?: boolean;
    total_deduction_amount?: number;
  };
}

export interface AdminStats {
  total_partners: number;
  active_drivers: number;
  total_orders: number;
  completed_payouts_volume: number;
  active_coops_count: number;
  standing_breakdown: {
    good: number;
    probation: number;
    suspended: number;
  };
  monthly_recurring_revenue: number;
}

export interface NetworkHealthCorridor {
  id: string;
  code: string;
  name: string;
  market: string;
  corridor: string;
  hub_zip?: string;
  radius_miles?: number;
  status: string;
  active_partners: number;
  orders_count: number;
  logistics_provider?: string;
}

export interface NetworkHealthStats {
  active_partners_count: number;
  total_partners_count: number;
  standing_breakdown: {
    good: number;
    probation: number;
    suspended: number;
  };
  plan_breakdown: {
    starter: number;
    growth: number;
    network: number;
  };
  active_corridors_count: number;
  total_corridors_count: number;
  corridors: NetworkHealthCorridor[];
  device_throughput: {
    total_verifications: number;
    passed_verifications: number;
    mismatch_verifications: number;
    verification_success_rate: number;
    total_imei_checks: number;
    imei_locked_count: number;
    avg_payout_dollars: number;
    top_verified_brands: { brand: string; count: number }[];
    top_verified_models: { model: string; count: number }[];
    throughput_history: { date: string; count: number; volume: number }[];
  };
  fleet_summary: {
    total_drivers: number;
    active_drivers: number;
    busy_drivers: number;
    offline_drivers: number;
    trained_drivers: number;
  };
  updated_at: string;
}
