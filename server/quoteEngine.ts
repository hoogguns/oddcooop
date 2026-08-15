import { QuoteRequest, QuoteResponse } from '../src/types.js';
import { db } from './db.js';
import { evaluateZipServiceability, ZipServiceabilityResult } from './zipLookup.js';

interface DeviceBasePrice {
  brand: string;
  model: string;
  storageOptions: Record<string, number>;
}

// Comprehensive Competitor Baseline Prices (Market Retail / Buyback Benchmarks for Like New condition)
const COMPETITOR_CATALOG: DeviceBasePrice[] = [
  // ── APPLE IPHONES ─────────────────────────────────────────────────────────────
  // iPhone 17 Series (2025 - 2027)
  { brand: 'Apple', model: 'iPhone 17 Pro Max', storageOptions: { '256GB': 1100, '512GB': 1250, '1TB': 1450, '2TB': 1650 } },
  { brand: 'Apple', model: 'iPhone 17 Pro', storageOptions: { '256GB': 950, '512GB': 1100, '1TB': 1250 } },
  { brand: 'Apple', model: 'iPhone 17 Air', storageOptions: { '128GB': 780, '256GB': 880, '512GB': 1020 } },
  { brand: 'Apple', model: 'iPhone 17', storageOptions: { '128GB': 720, '256GB': 820, '512GB': 950 } },
  { brand: 'Apple', model: 'iPhone SE (4th Gen)', storageOptions: { '128GB': 380, '256GB': 440 } },

  // iPhone 16 Series (2024)
  { brand: 'Apple', model: 'iPhone 16 Pro Max', storageOptions: { '256GB': 880, '512GB': 1020, '1TB': 1180 } },
  { brand: 'Apple', model: 'iPhone 16 Pro', storageOptions: { '128GB': 750, '256GB': 860, '512GB': 980, '1TB': 1100 } },
  { brand: 'Apple', model: 'iPhone 16 Plus', storageOptions: { '128GB': 620, '256GB': 710, '512GB': 820 } },
  { brand: 'Apple', model: 'iPhone 16', storageOptions: { '128GB': 560, '256GB': 650, '512GB': 750 } },

  // iPhone 15 Series (2023)
  { brand: 'Apple', model: 'iPhone 15 Pro Max', storageOptions: { '256GB': 680, '512GB': 780, '1TB': 900 } },
  { brand: 'Apple', model: 'iPhone 15 Pro', storageOptions: { '128GB': 550, '256GB': 630, '512GB': 730 } },
  { brand: 'Apple', model: 'iPhone 15 Plus', storageOptions: { '128GB': 460, '256GB': 530, '512GB': 620 } },
  { brand: 'Apple', model: 'iPhone 15', storageOptions: { '128GB': 420, '256GB': 490, '512GB': 580 } },

  // iPhone 14 Series (2022)
  { brand: 'Apple', model: 'iPhone 14 Pro Max', storageOptions: { '128GB': 520, '256GB': 590, '512GB': 680, '1TB': 780 } },
  { brand: 'Apple', model: 'iPhone 14 Pro', storageOptions: { '128GB': 440, '256GB': 510, '512GB': 590 } },
  { brand: 'Apple', model: 'iPhone 14 Plus', storageOptions: { '128GB': 360, '256GB': 420, '512GB': 490 } },
  { brand: 'Apple', model: 'iPhone 14', storageOptions: { '128GB': 330, '256GB': 390, '512GB': 460 } },

  // iPhone 13 Series (2021)
  { brand: 'Apple', model: 'iPhone 13 Pro Max', storageOptions: { '128GB': 410, '256GB': 470, '512GB': 540, '1TB': 630 } },
  { brand: 'Apple', model: 'iPhone 13 Pro', storageOptions: { '128GB': 350, '256GB': 410, '512GB': 480 } },
  { brand: 'Apple', model: 'iPhone 13', storageOptions: { '128GB': 280, '256GB': 330, '512GB': 390 } },
  { brand: 'Apple', model: 'iPhone 13 mini', storageOptions: { '128GB': 230, '256GB': 270, '512GB': 320 } },
  { brand: 'Apple', model: 'iPhone SE (3rd Gen)', storageOptions: { '64GB': 150, '128GB': 180, '256GB': 220 } },

  // ── APPLE MACBOOKS & IPADS ──────────────────────────────────────────────────
  { brand: 'Apple', model: 'MacBook Pro 16" M4 / M3 Max', storageOptions: { '512GB': 1400, '1TB': 1650, '2TB': 1950 } },
  { brand: 'Apple', model: 'MacBook Pro 14" M4 / M3 Pro', storageOptions: { '512GB': 1100, '1TB': 1300, '2TB': 1550 } },
  { brand: 'Apple', model: 'MacBook Air 15" M3 / M2', storageOptions: { '256GB': 750, '512GB': 880, '1TB': 1050 } },
  { brand: 'Apple', model: 'MacBook Air 13" M3 / M2 / M1', storageOptions: { '256GB': 550, '512GB': 680, '1TB': 820 } },
  { brand: 'Apple', model: 'iPad Pro 13" M4', storageOptions: { '256GB': 920, '512GB': 1080, '1TB': 1280 } },
  { brand: 'Apple', model: 'iPad Pro 12.9" M2 / M1', storageOptions: { '128GB': 580, '256GB': 680, '512GB': 800 } },
  { brand: 'Apple', model: 'iPad Air 11" M2 / 5th Gen', storageOptions: { '64GB': 360, '128GB': 420, '256GB': 500 } },
  { brand: 'Apple', model: 'iPad 10th Gen', storageOptions: { '64GB': 240, '256GB': 300 } },
  { brand: 'Apple', model: 'iPad mini 7 / 6', storageOptions: { '64GB': 280, '128GB': 340, '256GB': 410 } },

  // ── SAMSUNG GALAXY PHONES & FOLDS ───────────────────────────────────────────
  // Galaxy S27 Series (2027)
  { brand: 'Samsung', model: 'Galaxy S27 Ultra', storageOptions: { '256GB': 1050, '512GB': 1200, '1TB': 1380 } },
  { brand: 'Samsung', model: 'Galaxy S27+', storageOptions: { '256GB': 850, '512GB': 980 } },
  { brand: 'Samsung', model: 'Galaxy S27', storageOptions: { '128GB': 720, '256GB': 810 } },

  // Galaxy S26 Series (2026)
  { brand: 'Samsung', model: 'Galaxy S26 Ultra', storageOptions: { '256GB': 920, '512GB': 1050, '1TB': 1220 } },
  { brand: 'Samsung', model: 'Galaxy S26+', storageOptions: { '256GB': 740, '512GB': 850 } },
  { brand: 'Samsung', model: 'Galaxy S26', storageOptions: { '128GB': 610, '256GB': 690 } },

  // Galaxy S25 Series (2025)
  { brand: 'Samsung', model: 'Galaxy S25 Ultra', storageOptions: { '256GB': 780, '512GB': 900, '1TB': 1050 } },
  { brand: 'Samsung', model: 'Galaxy S25+', storageOptions: { '256GB': 610, '512GB': 710 } },
  { brand: 'Samsung', model: 'Galaxy S25', storageOptions: { '128GB': 490, '256GB': 560 } },

  // Galaxy S24 Series (2024)
  { brand: 'Samsung', model: 'Galaxy S24 Ultra', storageOptions: { '256GB': 640, '512GB': 740, '1TB': 880 } },
  { brand: 'Samsung', model: 'Galaxy S24+', storageOptions: { '256GB': 480, '512GB': 560 } },
  { brand: 'Samsung', model: 'Galaxy S24', storageOptions: { '128GB': 390, '256GB': 450 } },
  { brand: 'Samsung', model: 'Galaxy S24 FE', storageOptions: { '128GB': 330, '256GB': 380 } },

  // Galaxy S23 Series (2023)
  { brand: 'Samsung', model: 'Galaxy S23 Ultra', storageOptions: { '256GB': 490, '512GB': 580, '1TB': 680 } },
  { brand: 'Samsung', model: 'Galaxy S23+', storageOptions: { '256GB': 370, '512GB': 430 } },
  { brand: 'Samsung', model: 'Galaxy S23', storageOptions: { '128GB': 300, '256GB': 350 } },
  { brand: 'Samsung', model: 'Galaxy S23 FE', storageOptions: { '128GB': 240, '256GB': 280 } },

  // Galaxy S22 Series (2022)
  { brand: 'Samsung', model: 'Galaxy S22 Ultra', storageOptions: { '128GB': 350, '256GB': 410, '512GB': 480 } },
  { brand: 'Samsung', model: 'Galaxy S22+', storageOptions: { '128GB': 260, '256GB': 300 } },
  { brand: 'Samsung', model: 'Galaxy S22', storageOptions: { '128GB': 210, '256GB': 240 } },

  // Galaxy S21 Series (2021)
  { brand: 'Samsung', model: 'Galaxy S21 Ultra', storageOptions: { '128GB': 270, '256GB': 310, '512GB': 370 } },
  { brand: 'Samsung', model: 'Galaxy S21+', storageOptions: { '128GB': 200, '256GB': 230 } },
  { brand: 'Samsung', model: 'Galaxy S21', storageOptions: { '128GB': 160, '256GB': 190 } },
  { brand: 'Samsung', model: 'Galaxy S21 FE', storageOptions: { '128GB': 170, '256GB': 200 } },

  // Galaxy Z Fold & Flip
  { brand: 'Samsung', model: 'Galaxy Z Fold 6 / 5 / 4', storageOptions: { '256GB': 750, '512GB': 890, '1TB': 1080 } },
  { brand: 'Samsung', model: 'Galaxy Z Fold 3', storageOptions: { '256GB': 390, '512GB': 460 } },
  { brand: 'Samsung', model: 'Galaxy Z Flip 6 / 5 / 4', storageOptions: { '128GB': 380, '256GB': 440, '512GB': 520 } },
  { brand: 'Samsung', model: 'Galaxy Z Flip 3', storageOptions: { '128GB': 200, '256GB': 230 } },
  { brand: 'Samsung', model: 'Galaxy Tab S9 / S8 Ultra', storageOptions: { '128GB': 410, '256GB': 490, '512GB': 590 } },

  // ── GOOGLE PIXEL PHONES & TABLETS ──────────────────────────────────────────
  { brand: 'Google', model: 'Pixel 10 Pro XL / Fold', storageOptions: { '256GB': 820, '512GB': 950, '1TB': 1120 } },
  { brand: 'Google', model: 'Pixel 10 Pro', storageOptions: { '128GB': 700, '256GB': 790, '512GB': 900 } },
  { brand: 'Google', model: 'Pixel 10', storageOptions: { '128GB': 560, '256GB': 640 } },
  { brand: 'Google', model: 'Pixel 9 Pro XL / Fold', storageOptions: { '128GB': 620, '256GB': 710, '512GB': 820 } },
  { brand: 'Google', model: 'Pixel 9 Pro', storageOptions: { '128GB': 530, '256GB': 610, '512GB': 710 } },
  { brand: 'Google', model: 'Pixel 9', storageOptions: { '128GB': 430, '256GB': 500 } },
  { brand: 'Google', model: 'Pixel 8 Pro', storageOptions: { '128GB': 410, '256GB': 480, '512GB': 560 } },
  { brand: 'Google', model: 'Pixel 8 / 8a', storageOptions: { '128GB': 310, '256GB': 360 } },
  { brand: 'Google', model: 'Pixel 7 Pro / Fold', storageOptions: { '128GB': 290, '256GB': 340, '512GB': 400 } },
  { brand: 'Google', model: 'Pixel 7 / 7a', storageOptions: { '128GB': 210, '256GB': 250 } },
  { brand: 'Google', model: 'Pixel 6 Pro', storageOptions: { '128GB': 190, '256GB': 220 } },
  { brand: 'Google', model: 'Pixel 6 / 6a', storageOptions: { '128GB': 150, '256GB': 180 } },
  { brand: 'Google', model: 'Pixel Tablet', storageOptions: { '128GB': 240, '256GB': 290 } },

  // ── ONEPLUS & OTHERS ────────────────────────────────────────────────────────
  { brand: 'OnePlus', model: 'OnePlus 12 / 12R', storageOptions: { '256GB': 450, '512GB': 530 } },
  { brand: 'OnePlus', model: 'OnePlus Open Fold', storageOptions: { '512GB': 780 } },
  { brand: 'OnePlus', model: 'OnePlus 11 / 10 Pro', storageOptions: { '128GB': 270, '256GB': 320 } },
  { brand: 'OnePlus', model: 'OnePlus 9 / 9 Pro', storageOptions: { '128GB': 180, '256GB': 210 } }
];

// Fallback coop used when no tenant matches the requested ZIP
const FALLBACK_COOP = {
  id: 'coop_master',
  name: 'OddCoop National',
  pricing_mode: 'network_default' as const,
  custom_price_matrix: null,
  percentage_adjustment: 0,
  dollar_adjustment: 0,
  sameday_discount_percent: 20,
  restrict_10_mile_radius: false,
  match_online_presence_name: null,
};

/**
 * Normalizes model names for fuzzy matching (e.g. "iPhone 16 Pro Max 5G" -> "iphone 16 pro max")
 */
function normalizeModelName(m: string): string {
  return m
    .toLowerCase()
    .replace(/\s*5g\b/gi, '')
    .replace(/\s*\(\d{4}\)/g, '')
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Lookup or dynamically estimate benchmark competitor price for any brand/model/storage combination
 */
function getCompetitorBenchmarkPrice(brand: string, model: string, storage: string): number {
  const normModel = normalizeModelName(model);

  // 1. Try exact or normalized match in COMPETITOR_CATALOG
  const found = COMPETITOR_CATALOG.find((d) => {
    if (d.brand.toLowerCase() !== brand.toLowerCase()) return false;
    const catNorm = normalizeModelName(d.model);
    return catNorm === normModel || catNorm.includes(normModel) || normModel.includes(catNorm);
  });

  if (found) {
    if (found.storageOptions[storage]) {
      return found.storageOptions[storage];
    }
    // Fallback storage adjustment if requested storage isn't explicitly listed
    const availableStorages = Object.keys(found.storageOptions);
    const baseVal = found.storageOptions[availableStorages[0]] || 400;
    if (storage === '64GB') return Math.round(baseVal * 0.8);
    if (storage === '128GB') return Math.round(baseVal * 0.9);
    if (storage === '256GB') return baseVal;
    if (storage === '512GB') return Math.round(baseVal * 1.2);
    if (storage === '1TB') return Math.round(baseVal * 1.45);
    if (storage === '2TB') return Math.round(baseVal * 1.7);
    return baseVal;
  }

  // 2. Intelligent Dynamic Heuristic Fallback (ensures every model populates reasonable offers)
  let baseVal = 350;
  const isProUltra = /pro|ultra|max|fold/i.test(model);

  if (/17|27|2027/i.test(model)) baseVal = isProUltra ? 1000 : 750;
  else if (/16|26|10|2026/i.test(model)) baseVal = isProUltra ? 850 : 600;
  else if (/15|25|9|2025/i.test(model)) baseVal = isProUltra ? 700 : 500;
  else if (/14|24|8|2024/i.test(model)) baseVal = isProUltra ? 550 : 400;
  else if (/13|23|7|2023/i.test(model)) baseVal = isProUltra ? 420 : 300;
  else if (/12|22|6|2022/i.test(model)) baseVal = isProUltra ? 320 : 220;

  if (storage === '256GB') baseVal = Math.round(baseVal * 1.15);
  if (storage === '512GB') baseVal = Math.round(baseVal * 1.35);
  if (storage === '1TB') baseVal = Math.round(baseVal * 1.6);

  return baseVal;
}

export async function calculateQuote(req: QuoteRequest): Promise<QuoteResponse> {
  let competitorBase = getCompetitorBenchmarkPrice(req.brand, req.model, req.storage);

  // Check Neon PostgreSQL device catalog for custom base_value overrides
  try {
    const dbDevices = await db.getDevices();
    const reqModelNorm = normalizeModelName(req.model);
    const dbMatch = dbDevices.find((d) => normalizeModelName(d.model) === reqModelNorm || d.id.toLowerCase() === req.model.toLowerCase());
    if (dbMatch && typeof dbMatch.base_value === 'number' && dbMatch.base_value > 0) {
      competitorBase = dbMatch.base_value;
    }
  } catch (e) {
    // Fallback to competitorBase benchmark
  }

  // 1. Fetch tenants & locate servicing store
  const tenants = await db.getTenants();
  const tenantList = Array.isArray(tenants) ? tenants : [];

  let targetCoop: typeof FALLBACK_COOP | (typeof tenantList)[number] = FALLBACK_COOP;
  let isCovered = true;
  let serviceability: ZipServiceabilityResult | undefined;

  if (req.zip_code) {
    serviceability = evaluateZipServiceability(req.zip_code, tenantList);
    isCovered = serviceability.is_served;
    if (serviceability.servicing_coop_id) {
      const matched = tenantList.find((t) => t.id === serviceability!.servicing_coop_id);
      if (matched) targetCoop = matched;
    }
  } else if (tenantList.length > 0) {
    targetCoop = tenantList[0];
  }

  const deviceKey = `${req.brand}:${req.model}:${req.storage}`;

  // 2. Base MSRP Evaluation (Store Custom MSRP Matrix or Catalog Benchmark)
  const storeMsrpMatrix = (targetCoop as any).custom_msrp_matrix || {};
  const baseMSRP = typeof storeMsrpMatrix[deviceKey] === 'number' && storeMsrpMatrix[deviceKey] > 0
    ? storeMsrpMatrix[deviceKey]
    : competitorBase;

  // 3. Store Condition Multipliers
  const customConds = (targetCoop as any).condition_multipliers || {};
  let conditionMult = 0.85;
  switch (req.condition) {
    case 'like_new': conditionMult = customConds.like_new ?? 1.0; break;
    case 'good':     conditionMult = customConds.good ?? 0.85; break;
    case 'fair':     conditionMult = customConds.fair ?? 0.65; break;
    case 'broken':   conditionMult = customConds.broken ?? 0.40; break;
  }

  // Generate Available Prices from Competitors for this Model & Condition Benchmark
  const carrierName = req.brand === 'Apple' ? 'Apple Trade-In' : req.brand === 'Samsung' ? 'Samsung Direct' : 'Carrier Buyback';
  
  const decluttrOffer = Math.max(15, Math.round(baseMSRP * 1.02 * conditionMult));
  const gazelleOffer = Math.max(15, Math.round(baseMSRP * 0.98 * conditionMult));
  const carrierOffer = Math.max(15, Math.round(baseMSRP * 1.04 * conditionMult));
  const backmarketOffer = Math.max(15, Math.round(baseMSRP * 0.96 * conditionMult));

  const competitionPrices = [
    { competitor: 'Decluttr', offer: decluttrOffer },
    { competitor: 'Gazelle', offer: gazelleOffer },
    { competitor: carrierName, offer: carrierOffer },
    { competitor: 'BackMarket / Swappa', offer: backmarketOffer }
  ];

  // Calculate Average of Available Competition Prices
  const competition_avg_price = Math.round(
    competitionPrices.reduce((acc, curr) => acc + curr.offer, 0) / competitionPrices.length
  );

  // Network base benchmark (-20% from market average)
  const networkBaseOffer = Math.round(competition_avg_price * 0.80);
  const coop_margin_deduction = competition_avg_price - networkBaseOffer;

  // 4. Calculate Final Offer considering Device Characteristics (Locked status, Physical Defects)
  let standard_offer = networkBaseOffer;
  let tenantPricingApplied = false;
  let adjustmentSummary = 'Market Competition Avg - 20% Guarantee';
  const mode = (targetCoop as any).pricing_mode || 'network_default';

  const isLocked = req.is_locked === true;
  const buyLocked = (targetCoop as any).buy_locked_devices !== false; // Default true
  const lockedRate = typeof (targetCoop as any).locked_device_pay_percent === 'number'
    ? (targetCoop as any).locked_device_pay_percent
    : 5; // Default 5% for locked devices

  let totalDeductionPct = 0;
  const charDeductions = (targetCoop as any).characteristic_deductions || {};
  const screenDeductPct = charDeductions.screen_cracked_pct ?? 15;
  const batteryDeductPct = charDeductions.battery_subpar_pct ?? 10;
  const functionalDeductPct = charDeductions.functional_issue_pct ?? 20;

  if (isLocked) {
    if (!buyLocked) {
      standard_offer = 0;
      adjustmentSummary = 'Store Policy: Locked / iCloud Devices Not Accepted';
    } else {
      // Locked device payout calculated at partner rate (default 5% of MSRP/Value)
      standard_offer = Math.max(10, Math.round(baseMSRP * (lockedRate / 100)));
      tenantPricingApplied = true;
      adjustmentSummary = `Locked Device Buyback Policy (${lockedRate}% of Base Value)`;
    }
  } else {
    // Unlocked device - apply base mode
    if (mode === 'custom_override' && (targetCoop as any).custom_price_matrix && (targetCoop as any).custom_price_matrix[deviceKey]) {
      standard_offer = Math.round((targetCoop as any).custom_price_matrix[deviceKey] * conditionMult);
      tenantPricingApplied = true;
      adjustmentSummary = `Custom Store Matrix (${(targetCoop as any).match_online_presence_name || 'Store Match'})`;
    } else {
      // Calculate from Base MSRP * Condition Multiplier
      let calculatedBase = Math.round(baseMSRP * conditionMult);

      if (mode === 'percentage_adjustment' && (targetCoop as any).percentage_adjustment) {
        const pct = (targetCoop as any).percentage_adjustment;
        calculatedBase = Math.round(calculatedBase * (1 + pct / 100));
        tenantPricingApplied = true;
        adjustmentSummary = `${pct > 0 ? '+' : ''}${pct}% Store Margin Adjustment`;
      } else if (mode === 'dollar_adjustment' && (targetCoop as any).dollar_adjustment) {
        const dol = (targetCoop as any).dollar_adjustment;
        calculatedBase = Math.max(15, calculatedBase + dol);
        tenantPricingApplied = true;
        adjustmentSummary = `${dol > 0 ? '+' : ''}$${dol} Store Flat Adjustment`;
      }

      // Apply Characteristic Deductions (Cracked Screen, Degraded Battery, Functional Issues)
      if (req.screen_cracked) totalDeductionPct += screenDeductPct;
      if (req.battery_subpar) totalDeductionPct += batteryDeductPct;
      if (req.functional_issue) totalDeductionPct += functionalDeductPct;

      if (totalDeductionPct > 0) {
        standard_offer = Math.max(15, Math.round(calculatedBase * (1 - totalDeductionPct / 100)));
        adjustmentSummary += ` (-${totalDeductionPct}% Condition Adjustments)`;
      } else {
        standard_offer = calculatedBase;
      }
    }
  }

  const samedayDiscountPct = (targetCoop as any).sameday_discount_percent ?? 20;
  const sameday_offer = Math.round(standard_offer * (1 - samedayDiscountPct / 100));
  const discount_amount = standard_offer - sameday_offer;

  if ((targetCoop as any).restrict_10_mile_radius && serviceability && serviceability.distance_miles > 10) {
    serviceability.message = `Store Direct Radius (10 Miles Exceeded, ${Math.round(serviceability.distance_miles)} mi): Auto-Forwarded to Co-Op National Fleet.`;
  }

  return {
    brand: req.brand,
    model: req.model,
    storage: req.storage,
    condition: req.condition,
    standard_offer,
    sameday_offer,
    discount_amount,
    corridor_discount_percent: samedayDiscountPct,
    base_network_offer: networkBaseOffer,
    pickup_coop_name: (targetCoop as any).name,
    pickup_coop_id: (targetCoop as any).id,
    covered: isCovered,
    tenant_pricing_applied: tenantPricingApplied,
    tenant_pricing_mode: mode,
    tenant_adjustment_summary: adjustmentSummary,
    sameday_discount_percent: samedayDiscountPct,
    servicing_store_name: (targetCoop as any).name,
    servicing_store_id: (targetCoop as any).id,
    match_online_presence_name: (targetCoop as any).match_online_presence_name,
    serviceability_result: serviceability,

    // Competitor average pricing & -20% deduction metrics
    competition_avg_price,
    competition_prices: competitionPrices,
    coop_margin_deduction,
    coop_discount_percent: 20,

    // Custom MSRP Base & Device Characteristics Breakdown
    base_msrp_used: baseMSRP,
    is_locked_device: isLocked,
    locked_device_pay_rate_percent: lockedRate,
    locked_device_accepted: buyLocked,
    characteristic_deductions_applied: {
      screen_cracked: req.screen_cracked,
      battery_subpar: req.battery_subpar,
      functional_issue: req.functional_issue,
      total_deduction_amount: totalDeductionPct
    }
  };
}

export function getDeviceCatalog() {
  return COMPETITOR_CATALOG;
}
