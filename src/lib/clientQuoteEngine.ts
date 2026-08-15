import { QuoteResponse } from '../types.js';

interface DeviceBasePrice {
  brand: string;
  model: string;
  storageOptions: Record<string, number>;
}

const COMPETITOR_CATALOG: DeviceBasePrice[] = [
  // Apple iPhones
  { brand: 'Apple', model: 'iPhone 17 Pro Max', storageOptions: { '256GB': 1100, '512GB': 1250, '1TB': 1450, '2TB': 1650 } },
  { brand: 'Apple', model: 'iPhone 17 Pro', storageOptions: { '256GB': 950, '512GB': 1100, '1TB': 1250 } },
  { brand: 'Apple', model: 'iPhone 17 Air', storageOptions: { '128GB': 780, '256GB': 880, '512GB': 1020 } },
  { brand: 'Apple', model: 'iPhone 17', storageOptions: { '128GB': 720, '256GB': 820, '512GB': 950 } },
  { brand: 'Apple', model: 'iPhone SE (4th Gen)', storageOptions: { '128GB': 380, '256GB': 440 } },

  { brand: 'Apple', model: 'iPhone 16 Pro Max', storageOptions: { '256GB': 880, '512GB': 1020, '1TB': 1180 } },
  { brand: 'Apple', model: 'iPhone 16 Pro', storageOptions: { '128GB': 750, '256GB': 860, '512GB': 980, '1TB': 1100 } },
  { brand: 'Apple', model: 'iPhone 16 Plus', storageOptions: { '128GB': 620, '256GB': 710, '512GB': 820 } },
  { brand: 'Apple', model: 'iPhone 16', storageOptions: { '128GB': 560, '256GB': 650, '512GB': 750 } },

  { brand: 'Apple', model: 'iPhone 15 Pro Max', storageOptions: { '256GB': 680, '512GB': 780, '1TB': 900 } },
  { brand: 'Apple', model: 'iPhone 15 Pro', storageOptions: { '128GB': 550, '256GB': 630, '512GB': 730 } },
  { brand: 'Apple', model: 'iPhone 15 Plus', storageOptions: { '128GB': 460, '256GB': 530, '512GB': 620 } },
  { brand: 'Apple', model: 'iPhone 15', storageOptions: { '128GB': 420, '256GB': 490, '512GB': 580 } },

  { brand: 'Apple', model: 'iPhone 14 Pro Max', storageOptions: { '128GB': 520, '256GB': 590, '512GB': 680, '1TB': 780 } },
  { brand: 'Apple', model: 'iPhone 14 Pro', storageOptions: { '128GB': 440, '256GB': 510, '512GB': 590 } },
  { brand: 'Apple', model: 'iPhone 14 Plus', storageOptions: { '128GB': 360, '256GB': 420, '512GB': 490 } },
  { brand: 'Apple', model: 'iPhone 14', storageOptions: { '128GB': 330, '256GB': 390, '512GB': 460 } },

  { brand: 'Apple', model: 'iPhone 13 Pro Max', storageOptions: { '128GB': 410, '256GB': 470, '512GB': 540, '1TB': 630 } },
  { brand: 'Apple', model: 'iPhone 13 Pro', storageOptions: { '128GB': 350, '256GB': 410, '512GB': 480 } },
  { brand: 'Apple', model: 'iPhone 13', storageOptions: { '128GB': 280, '256GB': 330, '512GB': 390 } },
  { brand: 'Apple', model: 'iPhone 13 mini', storageOptions: { '128GB': 230, '256GB': 270, '512GB': 320 } },
  { brand: 'Apple', model: 'iPhone SE (3rd Gen)', storageOptions: { '64GB': 150, '128GB': 180, '256GB': 220 } },

  // Samsung Galaxy
  { brand: 'Samsung', model: 'Galaxy S27 Ultra', storageOptions: { '256GB': 1050, '512GB': 1200, '1TB': 1380 } },
  { brand: 'Samsung', model: 'Galaxy S26 Ultra', storageOptions: { '256GB': 920, '512GB': 1050, '1TB': 1220 } },
  { brand: 'Samsung', model: 'Galaxy S25 Ultra', storageOptions: { '256GB': 780, '512GB': 900, '1TB': 1050 } },
  { brand: 'Samsung', model: 'Galaxy S24 Ultra', storageOptions: { '256GB': 640, '512GB': 740, '1TB': 880 } },
  { brand: 'Samsung', model: 'Galaxy S23 Ultra', storageOptions: { '256GB': 490, '512GB': 580, '1TB': 680 } },
  { brand: 'Samsung', model: 'Galaxy Z Fold 6 / 5 / 4', storageOptions: { '256GB': 750, '512GB': 890, '1TB': 1080 } },
  { brand: 'Samsung', model: 'Galaxy Z Flip 6 / 5 / 4', storageOptions: { '128GB': 380, '256GB': 440, '512GB': 520 } },

  // Google Pixel
  { brand: 'Google', model: 'Pixel 10 Pro XL / Fold', storageOptions: { '256GB': 820, '512GB': 950, '1TB': 1120 } },
  { brand: 'Google', model: 'Pixel 9 Pro XL / Fold', storageOptions: { '128GB': 620, '256GB': 710, '512GB': 820 } },
  { brand: 'Google', model: 'Pixel 8 Pro', storageOptions: { '128GB': 410, '256GB': 480, '512GB': 560 } }
];

function normalizeModelName(m: string): string {
  return m
    .toLowerCase()
    .replace(/\s*5g\b/gi, '')
    .replace(/\s*\(\d{4}\)/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function getCompetitorBenchmarkPrice(brand: string, model: string, storage: string): number {
  const normModel = normalizeModelName(model);

  const found = COMPETITOR_CATALOG.find((d) => {
    if (d.brand.toLowerCase() !== brand.toLowerCase()) return false;
    const catNorm = normalizeModelName(d.model);
    return catNorm === normModel || catNorm.includes(normModel) || normModel.includes(catNorm);
  });

  if (found) {
    if (found.storageOptions[storage]) {
      return found.storageOptions[storage];
    }
    const availableStorages = Object.keys(found.storageOptions);
    const baseVal = found.storageOptions[availableStorages[0]] || 400;
    if (storage === '64GB') return Math.round(baseVal * 0.8);
    if (storage === '128GB') return Math.round(baseVal * 0.9);
    if (storage === '256GB') return baseVal;
    if (storage === '512GB') return Math.round(baseVal * 1.2);
    if (storage === '1TB') return Math.round(baseVal * 1.45);
    return baseVal;
  }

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

export function computeClientQuoteFallback(req: {
  brand: string;
  model: string;
  storage: string;
  condition: string;
  zip_code?: string;
  is_locked?: boolean;
  screen_cracked?: boolean;
  battery_subpar?: boolean;
  functional_issue?: boolean;
}): QuoteResponse {
  const baseMSRP = getCompetitorBenchmarkPrice(req.brand, req.model, req.storage);

  let conditionMult = 0.85;
  switch (req.condition) {
    case 'like_new': conditionMult = 1.0; break;
    case 'good':     conditionMult = 0.85; break;
    case 'fair':     conditionMult = 0.65; break;
    case 'broken':   conditionMult = 0.40; break;
  }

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

  const competition_avg_price = Math.round(
    competitionPrices.reduce((acc, curr) => acc + curr.offer, 0) / competitionPrices.length
  );

  const networkBaseOffer = Math.round(competition_avg_price * 0.80);
  const coop_margin_deduction = competition_avg_price - networkBaseOffer;

  let standard_offer = networkBaseOffer;
  let adjustmentSummary = 'Market Competition Avg - 20% Guarantee';

  const isLocked = req.is_locked === true;
  const lockedRate = 5;

  let totalDeductionPct = 0;
  if (isLocked) {
    standard_offer = Math.max(10, Math.round(baseMSRP * (lockedRate / 100)));
    adjustmentSummary = `Locked Device Buyback Policy (${lockedRate}% of Base Value)`;
  } else {
    let calculatedBase = Math.round(baseMSRP * conditionMult);
    if (req.screen_cracked) totalDeductionPct += 15;
    if (req.battery_subpar) totalDeductionPct += 10;
    if (req.functional_issue) totalDeductionPct += 20;

    if (totalDeductionPct > 0) {
      standard_offer = Math.max(15, Math.round(calculatedBase * (1 - totalDeductionPct / 100)));
      adjustmentSummary += ` (-${totalDeductionPct}% Condition Adjustments)`;
    } else {
      standard_offer = calculatedBase;
    }
  }

  const samedayDiscountPct = 20;
  const sameday_offer = Math.round(standard_offer * (1 - samedayDiscountPct / 100));
  const discount_amount = standard_offer - sameday_offer;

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
    pickup_coop_name: 'OddCoop Partner',
    pickup_coop_id: 'coop_saltlake',
    covered: true,
    tenant_pricing_applied: false,
    tenant_pricing_mode: 'network_default',
    tenant_adjustment_summary: adjustmentSummary,
    sameday_discount_percent: samedayDiscountPct,
    servicing_store_name: 'OddCoop Store Hub',
    servicing_store_id: 'coop_saltlake',
    serviceability_result: {
      seller_zip: req.zip_code || '08083',
      city: 'Salt Lake City',
      state: 'UT',
      lat: 40.7608,
      lng: -111.8910,
      is_served: true,
      servicing_coop_id: 'coop_saltlake',
      servicing_coop_name: 'Wasatch BuyBacks - SLC Metro',
      distance_miles: 4.2,
      drive_time_mins: 12,
      max_radius_miles: 70,
      logistics_provider: 'LocalCourier',
      within_one_hour_drive: true,
      message: 'Same-day doorstep courier pickup active in your ZIP corridor.'
    },

    competition_avg_price,
    competition_prices: competitionPrices,
    coop_margin_deduction,
    coop_discount_percent: 20,

    base_msrp_used: baseMSRP,
    is_locked_device: isLocked,
    locked_device_pay_rate_percent: lockedRate,
    locked_device_accepted: true,
    characteristic_deductions_applied: {
      screen_cracked: req.screen_cracked,
      battery_subpar: req.battery_subpar,
      functional_issue: req.functional_issue,
      total_deduction_amount: totalDeductionPct
    }
  };
}
