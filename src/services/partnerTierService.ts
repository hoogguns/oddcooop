import { SaasTierConfig } from '../types.js';

export interface PartnerTierConfig {
  id: string;
  name: string;
  monthlyPrice: number;
  regularMonthlyPrice?: number;
  depositAmount?: number;
  depositWaived: boolean;
  badge: string;
  description: string;
  features: string[];
  pickupFeeCap?: number;
  expertHoursIncluded?: number;
  custodyInventoryEnabled?: boolean;
  tight10MileRadiusEnabled?: boolean;
  pricingAdjustmentAllowed: boolean;
  gpsTrackingAllowed: boolean;
}

export const PARTNER_TIERS: PartnerTierConfig[] = [
  {
    id: 'barebones',
    name: 'Free — Community Partner',
    monthlyPrice: 0,
    regularMonthlyPrice: 0,
    depositAmount: 500,
    depositWaived: false,
    badge: 'Free',
    description: 'Barebones platform access. Service local pickups & track outbound orders using standard network pricing — no custom adjustments.',
    features: [
      'Full Partner Portal & Multi-Store Order Tracking',
      'Service Incoming Local Pickups & Track Outbound Orders',
      'Standard Co-Op Network Pricing Engine (No Custom Adjustments)',
      'Same-Day Courier Pickups (24-Hour SLA Guarantee)',
      'Requires $500 Integrity Deposit (Refundable 30 Days After Exit via Blockchain Co-Op Vote)'
    ],
    pricingAdjustmentAllowed: false,
    gpsTrackingAllowed: false
  },
  {
    id: 'tier1_pilot',
    name: 'Tier 1 — Pilot Core',
    monthlyPrice: 75,
    regularMonthlyPrice: 150,
    depositAmount: 0,
    depositWaived: true,
    badge: 'Limited-Time Pilot Offer',
    description: '$500 deposit is WAIVED. Includes real-time courier GPS tracking and full access to adjust buyback pricing.',
    features: [
      '$500 Integrity Deposit Completely WAIVED',
      'Real-Time GPS Courier Map Tracking for All Pickups',
      'Full Access to Adjust Buyback Pricing (%, $, & Custom Match)',
      'Custom Doorstep Courier Payout Speed Factor (Default 20%)',
      'All Free Community Partner Capabilities Included'
    ],
    pricingAdjustmentAllowed: true,
    gpsTrackingAllowed: true
  },
  {
    id: 'tier2_api',
    name: 'Tier 2 — API Integration Pro',
    monthlyPrice: 200,
    regularMonthlyPrice: 400,
    depositAmount: 0,
    depositWaived: true,
    expertHoursIncluded: 10,
    pickupFeeCap: 25,
    badge: 'Most Popular',
    description: 'Includes up to 10 hours with expert engineers to integrate into your platform, plus the ability to charge up to $25 per pickup.',
    features: [
      'Up to 10 Hours Direct Engineering Integration Support ($400 Value)',
      'Ability to Charge Nominal Service Fee per Pickup (Up to $25 per pickup)',
      'Full REST API Access & Realtime Webhook Ingestion',
      'Custom Subdomain & Domain DNS Binding (yourbrand.com)',
      'All Tier 1 Pilot Core Features Included'
    ],
    pricingAdjustmentAllowed: true,
    gpsTrackingAllowed: true
  },
  {
    id: 'tier3_vault',
    name: 'Tier 3 — Co-Op Vault Sovereign',
    monthlyPrice: 350,
    regularMonthlyPrice: 600,
    depositAmount: 0,
    depositWaived: true,
    custodyInventoryEnabled: true,
    badge: 'Selective Vault Custody',
    description: 'Includes all pricing tools plus selective inventory custody. Maintain inventory in your vault for other stores at $50/mo per agreement.',
    features: [
      'Selective Cross-Store Inventory Storage & Vault Custody',
      'Earn $50/mo per Store for Vault Storage & Dropshipping Agreements',
      'Interactive Cross-Store Custody Panel (Track items belonging to other stores)',
      'Automated Shipping & Local Transfer Dispatch for Vaulted Devices',
      'All Tier 2 API Integration Pro Features Included'
    ],
    pricingAdjustmentAllowed: true,
    gpsTrackingAllowed: true
  }
];

export function getPartnerTierById(id: string): PartnerTierConfig | undefined {
  if (!id) return PARTNER_TIERS[1]; // default to Tier 1 Pilot
  const cleanId = id.toLowerCase();
  return PARTNER_TIERS.find((t) =>
    t.id.toLowerCase() === cleanId ||
    t.name.toLowerCase().includes(cleanId) ||
    (cleanId.includes('starter') && (t.id === 'tier1_pilot' || t.id === 'starter')) ||
    (cleanId.includes('growth') && (t.id === 'tier2_api' || t.id === 'growth')) ||
    (cleanId.includes('pro') && (t.id === 'tier2_api' || t.id === 'pro')) ||
    (cleanId.includes('network') && (t.id === 'tier3_vault' || t.id === 'network')) ||
    (cleanId.includes('pilot') && t.id === 'tier1_pilot') ||
    (cleanId.includes('api') && t.id === 'tier2_api') ||
    (cleanId.includes('vault') && t.id === 'tier3_vault') ||
    (cleanId.includes('barebones') && t.id === 'barebones') ||
    (cleanId.includes('free') && t.id === 'barebones')
  );
}

export function getPartnerTierInfo(
  plan: string,
  customTiers?: PartnerTierConfig[]
): {
  tierNumber: string;
  config: PartnerTierConfig;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  iconColor: string;
} {
  let config: PartnerTierConfig | undefined;
  if (customTiers && customTiers.length > 0) {
    const clean = (plan || '').toLowerCase();
    config = customTiers.find(
      (t) =>
        t.id.toLowerCase() === clean ||
        t.name.toLowerCase() === clean ||
        t.name.toLowerCase().includes(clean) ||
        (clean.includes('starter') && (t.id === 'tier1_pilot' || t.id === 'starter')) ||
        (clean.includes('growth') && (t.id === 'tier2_api' || t.id === 'growth')) ||
        (clean.includes('pro') && (t.id === 'tier2_api' || t.id === 'pro')) ||
        (clean.includes('network') && (t.id === 'tier3_vault' || t.id === 'network' || t.id === 'enterprise'))
    );
  }

  if (!config) {
    config = getPartnerTierById(plan) || PARTNER_TIERS[1];
  }

  if (config.id === 'barebones') {
    return {
      tierNumber: 'Free',
      config,
      badgeBg: 'bg-slate-100',
      badgeText: 'text-slate-800',
      badgeBorder: 'border-slate-300',
      iconColor: 'text-slate-500'
    };
  }
  if (config.id === 'tier1_pilot' || config.id === 'starter') {
    return {
      tierNumber: 'Starter / Tier 1',
      config,
      badgeBg: 'bg-emerald-50 shadow-xs',
      badgeText: 'text-emerald-800',
      badgeBorder: 'border-emerald-300',
      iconColor: 'text-emerald-600'
    };
  }
  if (config.id === 'tier2_api' || config.id === 'growth' || config.id === 'pro') {
    return {
      tierNumber: 'Growth / Tier 2',
      config,
      badgeBg: 'bg-indigo-50 shadow-xs',
      badgeText: 'text-indigo-900',
      badgeBorder: 'border-indigo-300',
      iconColor: 'text-indigo-600'
    };
  }
  // tier3_vault / network / enterprise
  return {
    tierNumber: 'Network / Tier 3',
    config,
    badgeBg: 'bg-purple-50 shadow-xs',
    badgeText: 'text-purple-900',
    badgeBorder: 'border-purple-300',
    iconColor: 'text-purple-600'
  };
}

export function getAllPartnerTiers(): PartnerTierConfig[] {
  return PARTNER_TIERS;
}

export function mapSaasTiersToPartnerTiers(saasTiers?: SaasTierConfig[]): PartnerTierConfig[] {
  // If no SaaS config from DB, fall back to hardcoded default tiers
  if (!saasTiers || saasTiers.length === 0) return PARTNER_TIERS;

  // Map ALL active or configured SaaS tiers from admin settings
  return saasTiers.map((s) => {
    const matched = getPartnerTierById(s.id);
    const monthlyPrice =
      typeof s.monthly_price === 'number' && !isNaN(s.monthly_price)
        ? s.monthly_price
        : typeof (s as any).price_monthly === 'number' && !isNaN((s as any).price_monthly)
        ? (s as any).price_monthly
        : matched?.monthlyPrice ?? 0;

    const regularMonthlyPrice =
      typeof s.regular_monthly_price === 'number' && !isNaN(s.regular_monthly_price)
        ? s.regular_monthly_price
        : s.annual_price ? Math.round(s.annual_price / 12) : matched?.regularMonthlyPrice;

    return {
      id: s.id,
      name: s.name || matched?.name || s.id,
      monthlyPrice,
      regularMonthlyPrice,
      depositAmount: s.deposit_amount ?? matched?.depositAmount ?? 0,
      depositWaived: s.deposit_waived ?? matched?.depositWaived ?? true,
      badge: s.badge || matched?.badge || (s.active ? 'Active' : ''),
      description: s.description || matched?.description || '',
      features: (s.advantages && s.advantages.length > 0) ? s.advantages : (matched?.features || []),
      pickupFeeCap: s.pickup_fee_cap ?? matched?.pickupFeeCap,
      expertHoursIncluded: s.expert_hours_included ?? matched?.expertHoursIncluded,
      custodyInventoryEnabled: s.custody_inventory_enabled ?? matched?.custodyInventoryEnabled ?? false,
      tight10MileRadiusEnabled: s.tight_10_mile_radius_enabled ?? matched?.tight10MileRadiusEnabled ?? false,
      pricingAdjustmentAllowed: s.id !== 'barebones',
      gpsTrackingAllowed: s.id !== 'barebones'
    };
  });
}
