import React, { useState } from 'react';
import { useToast } from '../context/ToastContext.js';
import { Tenant } from '../types.js';
import { MarketInfo } from '../lib/useMarket.js';
import {
  Zap,
  ShieldCheck,
  Smartphone,
  Truck,
  DollarSign,
  Clock,
  ArrowRight,
  CheckCircle2,
  Building,
  Check,
  Send,
  Globe,
  MapPin,
  Users,
  Sparkles
} from 'lucide-react';
import { submitLead } from '../lib/api.js';
import { getTerritoryDemographics } from '../lib/zipDemographics.js';
import { CorridorMapOverview } from './CorridorMapOverview.js';
import { FAQSection } from './FAQSection.js';
import { UniversalWorkflowSection } from './UniversalWorkflowSection.js';

interface SellerLandingProps {
  currentCoop: Tenant;
  coops?: Tenant[];
  onSelectCoop?: (coop: Tenant) => void;
  onGoToQuote: () => void;
  onGoToPartnerReg: () => void;
  market?: MarketInfo;
}

export const SellerLanding: React.FC<SellerLandingProps> = ({
  currentCoop,
  coops = [],
  onSelectCoop,
  onGoToQuote,
  onGoToPartnerReg,
  market
}) => {
  const toast = useToast();
  const [leadForm, setLeadForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    market: currentCoop.market,
    message: '',
    plan_interest: 'Growth',
    consent: false
  });
  const [leadSubmitted, setLeadSubmitted] = useState(false);
  const [leadLoading, setLeadLoading] = useState(false);

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadForm.consent) {
      toast.error('Please accept the pilot terms and privacy policy before submitting.', 'Consent Required');
      return;
    }
    setLeadLoading(true);
    try {
      await submitLead({ ...leadForm, coop_id: currentCoop.id });
      setLeadSubmitted(true);
      toast.success('Thank you! Our Co-Op partner specialist will reach out shortly.', 'Lead Submitted');
    } catch (err) {
      toast.error('Failed to submit contact form. Please try again.', 'Submission Error');
    } finally {
      setLeadLoading(false);
    }
  };

  // Dynamic market labels — fall back to coop data if hook hasn't resolved yet
  const heroCity = market?.marketCity && market.marketCity !== 'Your City'
    ? market.marketCity
    : currentCoop.name;
  const corridorLabel = market?.marketLabel && market.marketLabel !== 'Your Market'
    ? market.marketLabel
    : currentCoop.market;
  const userCityTag = market?.userCity && market.userCity !== ''
    ? `${market.userCity}, ${market.userState}`
    : null;

  // Deterministic Territory Opportunity Calculator
  const territoryName = heroCity.toLowerCase().includes('salt lake')
    ? 'Wasatch Front Metro Exchange Zone'
    : heroCity.toLowerCase().includes('ogden')
    ? 'Ogden–Layton Regional Pickup Corridor'
    : heroCity.toLowerCase().includes('weber')
    ? 'South Weber Neighborhood Trade-In Zone'
    : `${heroCity} Recommerce Service Area`;

  const currentDemographics = getTerritoryDemographics(currentCoop.hub_zip || '84405');

  const activeCoopsList = (coops && coops.length > 0 ? coops : [currentCoop]).filter(
    (c) => c.status === 'active' || c.code === 'oddcoop' || c.id === 'coop_master'
  );

  const totalNetworkPop = activeCoopsList.reduce((acc, partner) => {
    return acc + getTerritoryDemographics(partner.hub_zip || '84405').territory_population;
  }, 0);

  return (
    <div className="space-y-12 py-4 text-slate-900">
      
      {/* HERO SECTION */}
      <div className="relative overflow-hidden rounded-2xl bg-white border border-slate-200 p-8 md:p-12 shadow-sm">
        <div className="max-w-4xl space-y-6">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-emerald-600 animate-pulse" />
            <span>Join the Coop Completely Free During Our Pilot Launch</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
            Cooperative Logistics & Same-Day Payout Network for{' '}
            <span className="text-indigo-600">Buyback Stores, Repair Shops & Recommerce Websites</span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
            Turn local pickup capacity into a better trade-in experience. OddCoop helps buyback and repair businesses offer fast, convenient logistics, reach more sellers, and earn through a cooperative 70-mile regional pickup network across <strong className="text-slate-900 font-semibold">{corridorLabel}</strong>.
          </p>

          {/* PILOT INCENTIVE PROMINENT CALLOUT */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white border border-indigo-500/30 space-y-3 shadow-md">
            <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
              <DollarSign className="w-4 h-4 text-amber-400" />
              <span>Pilot Member Bonus Offer</span>
            </div>
            <div className="text-lg sm:text-xl font-bold text-white">
              Complete 2 pickups for other stores before we enter the production phase and we’ll give you $350—no questions asked.
            </div>
            <p className="text-[11px] text-slate-300 leading-normal border-t border-indigo-800/60 pt-2 font-mono">
              <strong>Disclaimer:</strong> Pilot incentive is subject to program eligibility, verification of completed pickups, fraud prevention review, applicable terms, and availability. Reward rules may change before production launch.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              onClick={() => {
                const el = document.getElementById('partner-marketing-flow');
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth' });
                } else {
                  onGoToPartnerReg();
                }
              }}
              className="px-6 py-3.5 rounded-xl bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-700 transition-all shadow-sm flex items-center gap-2 uppercase tracking-wider"
            >
              <Building className="w-4 h-4" />
              <span>Join Free During Pilot Launch</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                const el = document.getElementById('territory-opportunity');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-6 py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-all flex items-center gap-2 uppercase tracking-wider"
            >
              <MapPin className="w-4 h-4 text-indigo-600" />
              <span>See Your Territory Opportunity</span>
            </button>

            <button
              onClick={onGoToQuote}
              className="px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs border border-slate-300 transition-all flex items-center gap-2 uppercase tracking-wider"
            >
              <Smartphone className="w-4 h-4 text-indigo-600" />
              <span>Get Instant Device Quote</span>
            </button>
          </div>
        </div>
      </div>

      {/* FEATURED NATIONWIDE COVERAGE MAP & TERRITORY OPPORTUNITY CALCULATOR */}
      <div id="territory-opportunity" className="space-y-6 pt-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-cyan-50 text-cyan-800 border border-cyan-200 uppercase tracking-wider">
            <Globe className="w-3.5 h-3.5 text-cyan-600" />
            <span>Interactive Territory Opportunity Engine</span>
          </div>
          <div className="text-xs text-slate-500 font-mono">
            Data Source: U.S. Census Bureau ACS Population Data (Updated 2026)
          </div>
        </div>

        {/* DETERMINISTIC TERRITORY OPPORTUNITY CARDS */}
        <div className="p-6 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-6 shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="text-xs text-indigo-400 font-mono font-bold uppercase tracking-wider">Assigned Territory Zone</div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
                <MapPin className="w-5 h-5 text-indigo-400" />
                <span>{territoryName}</span>
              </h2>
            </div>
            <div className="flex items-center gap-2 bg-indigo-950/80 border border-indigo-800/80 px-3.5 py-1.5 rounded-xl text-xs text-indigo-200">
              <Zap className="w-4 h-4 text-amber-400 shrink-0" />
              <span>70-Mile Regional Pickup Corridor</span>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1">
              <div className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">Addressable Population</div>
              <div className="text-xl sm:text-2xl font-extrabold text-white">
                {currentDemographics.territory_population.toLocaleString()}+
              </div>
              <div className="text-[10px] text-emerald-400 font-mono font-medium">
                {totalNetworkPop.toLocaleString()}+ across active network
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1">
              <div className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">Addressable Households</div>
              <div className="text-xl sm:text-2xl font-extrabold text-white">
                {Math.round(currentDemographics.territory_population / 2.7).toLocaleString()}+
              </div>
              <div className="text-[10px] text-slate-400">Target recommerce households</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1">
              <div className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">Annual Device Trade-Ins</div>
              <div className="text-xl sm:text-2xl font-extrabold text-emerald-400">
                {(currentDemographics.monthly_tradein_devices_est * 12).toLocaleString()} units
              </div>
              <div className="text-[10px] text-slate-400">Estimated regional turnover</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1">
              <div className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">Est. Monthly Trade-Ins</div>
              <div className="text-xl sm:text-2xl font-extrabold text-cyan-400">
                ~{currentDemographics.monthly_tradein_devices_est.toLocaleString()} / mo
              </div>
              <div className="text-[10px] text-slate-400">Estimated doorstep conversions</div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gradient-to-r from-indigo-950 to-slate-900 border border-indigo-700/50 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-bold text-amber-400 uppercase tracking-wider">Estimated Revenue Opportunity Range</div>
              <div className="text-2xl font-black text-white">
                ${(currentDemographics.monthly_coop_profit_est * 6).toLocaleString()} – ${(currentDemographics.monthly_coop_profit_est * 14).toLocaleString()}{' '}
                <span className="text-xs font-normal text-slate-300">/ yr incremental gross margin</span>
              </div>
            </div>
            <button
              onClick={() => {
                const el = document.getElementById('partner-marketing-flow');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-wider transition-all shrink-0 cursor-pointer"
            >
              Claim Territory Corridor
            </button>
          </div>

          <p className="text-[11px] text-slate-400 leading-normal border-t border-slate-800 pt-3 font-mono">
            <strong>Methodology & Disclaimer:</strong> Territory figures are modeled estimates, not guarantees. Results depend on local demand, participating businesses, operational capacity, pricing, and customer adoption. Data sourced from public Census records and regional mobile turnover benchmarks.
          </p>
        </div>

        <CorridorMapOverview
          coops={coops}
          currentCoop={currentCoop}
          onSelectCoop={onSelectCoop}
        />
      </div>

      {/* UNIVERSAL SELLER WORKFLOW & ENGINE ARCHITECTURE */}
      <UniversalWorkflowSection onGoToQuote={onGoToQuote} />

      {/* PARTNER MARKETING FLOW SECTION */}
      <div id="partner-marketing-flow" className="space-y-12 pt-6 border-t border-slate-200">
        
        {/* MARKETING FLOW HEADER / BENEFITS OVERVIEW */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-8 border border-indigo-500/30 space-y-4 shadow-md">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-mono font-bold uppercase tracking-wider">
            <Building className="w-3.5 h-3.5 text-indigo-400" />
            <span>OddCoop Partner Network Benefits</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Why Join as a Retail Co-Op Partner?
          </h2>

          <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
            OddCoop turns local device buyback into a high-margin, automated revenue stream. As an onboarded partner, you capture trade-in volume across your 70-mile corridor while leveraging our shared co-op fulfillment network.
          </p>

          <div className="grid sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800">
            <div className="space-y-1">
              <div className="text-xs font-bold text-indigo-400 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-400" />
                <span>Shared Co-Op Fulfillment Network</span>
              </div>
              <p className="text-[11px] text-slate-400">Leverage shared dispatch infrastructure and redundant courier routing across your 70-mile corridor to ensure maximum order completion and zero dropped trade-ins.</p>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-bold text-indigo-400 flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-cyan-400" />
                <span>Instant Doorstep Verification</span>
              </div>
              <p className="text-[11px] text-slate-400">Field couriers run strict IMEI fraud gates & visual checklists at the seller's door before issuing payout.</p>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-bold text-indigo-400 flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-indigo-400" />
                <span>Custom Domain Storefront</span>
              </div>
              <p className="text-[11px] text-slate-400">Bind your own web domain or custom subdomain to give local customers a seamless white-labeled buyback experience.</p>
            </div>
          </div>
        </div>

        {/* HOW IT WORKS COMPARISON */}
        <div className="space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-1">
            <h2 className="text-2xl font-bold text-slate-900">
              Doorstep Courier vs. Traditional Mail-In
            </h2>
            <p className="text-xs text-slate-500">
              Eliminate postal fraud, false grading disputes, and multi-day shipping friction.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            
            {/* ODDCOOP SAME DAY */}
            <div className="p-6 rounded-2xl bg-indigo-50/60 border border-indigo-200 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded bg-indigo-600 text-white font-mono uppercase tracking-wider">
                  ODDCOOP SAME-DAY
                </span>
                <Clock className="w-5 h-5 text-indigo-600" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Verified & Paid in &lt;60 Minutes</h3>
              <ul className="space-y-2.5 text-xs text-slate-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>On-site courier verifies iCloud, IMEI lock, and screen condition at door</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Dual-offer pricing engine gives sellers immediate cash option</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Zero chargeback risk for retail partners once door inspection passes</span>
                </li>
              </ul>
            </div>

            {/* TRADITIONAL MAIL IN */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded bg-slate-100 text-slate-500 font-mono uppercase tracking-wider">
                  TRADITIONAL MAIL-IN
                </span>
                <Clock className="w-5 h-5 text-slate-400" />
              </div>
              <h3 className="text-base font-bold text-slate-600">3 - 7 Days Delayed Shipping</h3>
              <ul className="space-y-2.5 text-xs text-slate-500">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                  <span>Sellers risk lost packages or transit damage</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                  <span>Re-quoting after inspection creates customer friction</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                  <span>High administrative overhead for retail stores</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* 100% FREE CO-OP NETWORK MODEL SHOWCASE */}
        <div className="space-y-6">
          <div className="text-center max-w-3xl mx-auto space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>100% Free Network Membership • No Monthly SaaS Fees</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Buyback-as-a-Service (BaaS) Co-Op Model
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              We removed all monthly subscription tiers to rapidly build the largest network of verified buyback stores in the USA. Plug into <strong className="text-slate-900">oddcoop.com</strong> and expand your store's buying power nationwide!
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            
            {/* FEATURE 1: NATIONWIDE OPEN BUYING */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between space-y-4 shadow-sm hover:border-indigo-300 transition-all">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                  <Globe className="w-5 h-5" />
                </div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Nationwide Buying & Same-Day Payouts
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Offer same-day payouts across the USA. When you buy a device from a seller in another urban zone, the resident trained partner store in that territory performs the doorstep pickup, qualifies the device, pays the seller, and ships it directly to you.
                </p>
                <div className="pt-2 border-t border-slate-100 text-[11px] font-semibold text-indigo-700 flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Access growing list of trained tenant stores</span>
                </div>
              </div>
            </div>

            {/* FEATURE 2: MANDATORY LOCAL TERRITORY PICKUPS */}
            <div className="p-6 rounded-2xl bg-white border-2 border-indigo-600 relative flex flex-col justify-between space-y-4 shadow-md">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-indigo-600 text-white font-bold text-[10px] uppercase px-3 py-0.5 rounded-full tracking-wider">
                100% Free To Join
              </div>
              <div className="space-y-3 pt-1">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 font-bold">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Shared Territory Pickup Obligations
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  When you sign up as an active partner store, you agree to complete all doorstep pickups within your 70-mile territory regardless of which member store purchased the item. Once verified, you mail it to the buying store using a pre-made label.
                </p>
                <div className="pt-2 border-t border-slate-100 text-[11px] font-semibold text-emerald-700 flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Automated pre-made shipping label generation</span>
                </div>
              </div>
              <button
                onClick={onGoToPartnerReg}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 font-bold text-xs text-white transition-all shadow-sm uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <span>Register Partner Shop ($0/mo)</span>
              </button>
            </div>

            {/* FEATURE 3: ZERO-TOLERANCE ANTI-FRAUD DEPOSIT */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between space-y-4 shadow-sm hover:border-indigo-300 transition-all">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 font-bold">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-base font-extrabold text-slate-900">
                  $500 Deposit & Anti-Fraud Safeguard
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  To protect every member store, partners deposit a $500 refundable security deposit (refundable at a future date determined by co-op vote). We enforce a strict zero-tolerance policy against stealing or bypassing partner orders, with immediate deposit loss and network expulsion.
                </p>
                <div className="pt-2 border-t border-slate-100 text-[11px] font-semibold text-amber-700 flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Strict zero-tolerance anti-stealing safeguards</span>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* FREQUENTLY ASKED QUESTIONS SECTION */}
        <FAQSection />

        {/* LEAD CONTACT FORM */}
        <div className="max-w-2xl mx-auto rounded-2xl bg-white border border-slate-200 p-8 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-1">Partner Inquiry & Custom Corridor Requests</h3>
          <p className="text-xs text-slate-500 mb-6">
            Interested in opening a buyback corridor in your market? Submit your info to connect with our regional coop directors.
          </p>

          {leadSubmitted ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold text-center space-y-1">
              <CheckCircle2 className="w-6 h-6 mx-auto mb-1 text-emerald-600" />
              <div>Inquiry Submitted Successfully!</div>
              <div className="text-slate-600 font-normal">Our team will contact your business within 1 business day.</div>
            </div>
          ) : (
            <form onSubmit={handleLeadSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={leadForm.name}
                    onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Business Email</label>
                  <input
                    type="email"
                    required
                    value={leadForm.email}
                    onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Company / Store Name</label>
                  <input
                    type="text"
                    required
                    value={leadForm.company}
                    onChange={(e) => setLeadForm({ ...leadForm, company: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Target Market / Corridor</label>
                  <input
                    type="text"
                    value={leadForm.market}
                    onChange={(e) => setLeadForm({ ...leadForm, market: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Message</label>
                <textarea
                  rows={3}
                  placeholder="Tell us about your expected monthly trade-in order volume..."
                  value={leadForm.message}
                  onChange={(e) => setLeadForm({ ...leadForm, message: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="flex items-start gap-2.5 pt-1">
                <input
                  type="checkbox"
                  id="lead-consent"
                  required
                  checked={leadForm.consent}
                  onChange={(e) => setLeadForm({ ...leadForm, consent: e.target.checked })}
                  className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="lead-consent" className="text-[11px] text-slate-600 leading-tight">
                  I agree to the pilot program terms, qualification rules, verification requirements, and privacy policy. I consent to be contacted regarding co-op membership.
                </label>
              </div>

              <button
                type="submit"
                disabled={leadLoading || !leadForm.consent}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs transition-all shadow-xs flex items-center justify-center gap-2 uppercase tracking-wider"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{leadLoading ? 'Submitting...' : 'Submit Partner Inquiry'}</span>
              </button>
            </form>
          )}
        </div>

        {/* DIRECT NEW PARTNER SIGN-UP CTA AT BOTTOM OF MARKETING FLOW */}
        <div className="rounded-2xl bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 p-8 border border-indigo-500/30 text-white text-center space-y-4 shadow-lg">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-mono font-bold uppercase tracking-wider">
            <Building className="w-3.5 h-3.5 text-indigo-400" />
            <span>Ready to Launch Your 70-Mile Buyback Corridor?</span>
          </div>

          <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Register Your Retail Shop as an OddCoop Partner
          </h3>

          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
            Gain immediate access to instant doorstep courier dispatch, IMEI fraud verification tools, custom domain branding, and automated seller payouts.
          </p>

          <div className="pt-2">
            <button
              onClick={onGoToPartnerReg}
              className="px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs transition-all shadow-md uppercase tracking-wider inline-flex items-center gap-2"
            >
              <Building className="w-4 h-4" />
              <span>Proceed to New Partner Registration</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
