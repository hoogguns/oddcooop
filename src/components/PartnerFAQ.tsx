import React, { useState } from 'react';
import { useCentralSaasConfig } from '../services/saasConfigModule.js';
import {
  HelpCircle,
  Building2,
  MapPin,
  Layers,
  ShieldCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Truck,
  Smartphone,
  DollarSign,
  Globe,
  Users,
  CreditCard,
  FileText,
  Zap,
  Lock,
  ArrowRight,
  Database,
  Check
} from 'lucide-react';

export const PartnerFAQ: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0); // First open by default
  const { tiers, saasConfig, publicFeeSummary } = useCentralSaasConfig();

  const toggleAccordion = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const dynamicTierText = tiers && tiers.length > 0
    ? tiers.map((t) => `• ${t.name} (${t.monthlyPrice === 0 ? 'Free' : `$${t.monthlyPrice}/mo`}): ${t.description}`).join('\n')
    : '• Starter ($99/mo): Basic store hub\n• Pro ($249/mo): Priority corridor routing\n• Enterprise ($699/mo): Unlimited order volume';

  const faqItems = [
    {
      id: 'coop-model',
      category: 'Cooperative Buyback Model',
      icon: Building2,
      badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      question: 'What is the OddCoop Cooperative Buyback Model and how does it work?',
      answer: `The OddCoop Cooperative model empowers independent electronics repair shops, refurbishers, and retail stores to operate as unified, regional buyback hubs. Instead of competing individually against massive nationwide trade-in monoliths, member stores pool local demand, logistics infrastructure, and inventory liquidity.

Key Highlights:
• Shared Liquidity & Cross-Coop Routing: When a customer requests a trade-in quote outside your immediate store location, the order is routed through the regional co-op corridor. If you service that zip code, you claim the doorstep pickup or store walk-in.
• Instant Automated Valuation Engine: All member stores gain access to our real-time device grading algorithms, market price feeds, and automated payout calculators.
• Collective Bargaining & Buyer Liquidity: Bulk device inventory collected across the co-op network is syndicated to tier-1 enterprise buyers at higher bulk payouts than an individual shop could command alone.`
    },
    {
      id: 'territory-corridors',
      category: 'Territory & Corridor Requirements',
      icon: MapPin,
      badgeColor: 'bg-cyan-100 text-cyan-800 border-cyan-200',
      question: 'What are the 70-Mile Territory and Corridor Requirements for member stores?',
      answer: `To ensure seamless same-day or next-day doorstep device pickups for sellers, each co-op hub operates within a designated 70-mile operational radius centered around your primary store zip code.

Key Requirements:
• 70-Mile Doorstep Pickup Coverage: Your store or assigned courier fleet must be capable of fulfilling doorstep pickups within your active 70-mile hub radius.
• Corridor Routing & Zip Mapping: The platform automatically maps customer zip codes to the nearest active co-op hub. If a customer is within 70 miles, doorstep pickup dispatch is enabled.
• Shipping Label Fallback: For customers outside the 70-mile doorstep radius, the system automatically switches to prepaid FedEx/UPS/USPS shipping label generation so you never lose a device trade-in lead.
• Exclusive Regional Corridors: Partner stores enrolled in Growth or Enterprise plans receive priority territory assignment across key metropolitan corridors.`
    },
    {
      id: 'shared-infrastructure',
      category: 'Benefits of Shared Infrastructure',
      icon: Layers,
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      question: 'What shared technological and operational infrastructure do partners receive?',
      answer: `Member stores eliminate massive upfront software development costs by plugging directly into OddCoop’s enterprise SaaS platform.

Shared Platform Capabilities:
1. Automated IMEI & Carrier Blacklist Verification: Real-time checks verify iCloud lock status, Google Find My status, ESN blacklist databases, and carrier financial holds before any cash is disbursed.
2. Courier Dispatch & Doorstep Inspection Engine: Assign local drivers or third-party couriers with automated turn-by-turn tracking, seller ETA SMS alerts, and digital inspection checklists.
3. Custom Inspection Checklist Builder: Configure mandatory doorstep inspection protocols (e.g., touch screen test, camera test, seller photo ID verification).
4. Direct Stripe Billing & Instant Seller Payouts: Integrated Stripe Connect infrastructure handles subscription management, platform fees, and instant digital wallet payouts to sellers upon doorstep verification pass.
5. Google Forms & Lead Syndication: Capture trade-in leads from external websites, social channels, or Google Forms with automated ingestion directly into your store pipeline.`
    },
    {
      id: 'doorstep-process',
      category: 'Operational Workflow',
      icon: Truck,
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      question: 'How does doorstep verification work for courier drivers in the field?',
      answer: `When a customer accepts an instant trade-in quote on your co-op landing page, the order appears in your Partner Dashboard.

Doorstep Verification Steps:
1. Dispatch: You assign a store courier or network driver with 1-click dispatch. The seller receives a live tracking link with courier ETA.
2. Doorstep Inspection: Upon arrival, the driver opens the mobile inspection checklist on their phone. They test device functions, confirm IMEI/serial numbers, check activation lock status, and upload mandatory photos.
3. Offer Recalculation (If Mismatched): If the device condition differs from the quote (e.g., cracked back glass), the app recalculates the offer on the spot for seller approval.
4. Instant Payout: Once the inspection checklist is marked passed, funds are immediately released to the seller's wallet, and the courier returns the verified device to your hub.`
    },
    {
      id: 'plans-billing',
      category: 'SaaS Plans & Stripe Setup',
      icon: CreditCard,
      badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      question: 'How do SaaS subscription plans and Stripe payment integrations work?',
      answer: `OddCoop offers flexible subscription tiers managed directly from our single database configuration module.

Current Central Database Tier Breakdown:
${dynamicTierText}

Stripe Integration: All billing is processed securely via Stripe. Partners can connect their own Stripe account to process trade-in liquidity or receive automated payout settlements.`
    }
  ];

  return (
    <div className="space-y-6 text-slate-900">
      {/* FAQ HEADER BANNER */}
      <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-indigo-500/10 via-emerald-500/5 to-transparent pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] font-mono font-bold uppercase tracking-widest flex items-center gap-1">
                <HelpCircle className="w-3.5 h-3.5 text-indigo-400" />
                <span>Partner Knowledge Base</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono font-bold uppercase tracking-widest">
                Co-Op Guidelines
              </span>
            </div>

            <h2 className="text-2xl font-extrabold text-white mt-2 tracking-tight flex items-center gap-2">
              <Building2 className="w-6 h-6 text-indigo-400" />
              <span>Cooperative Buyback Model & Infrastructure FAQ</span>
            </h2>

            <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Everything you need to know about operating an OddCoop buyback hub, fulfilling 70-mile doorstep pickup corridors, and leveraging our shared technical infrastructure.
            </p>
          </div>
        </div>
      </div>

      {/* THREE VALUE PROPOSITION CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-2 hover:border-indigo-300 transition-all">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-extrabold text-slate-900">Cooperative Buyback Power</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Unify local repair shops into a high-liquidity buyback network with shared customer leads and bulk buyer pricing.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-2 hover:border-cyan-300 transition-all">
          <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 border border-cyan-100 flex items-center justify-center">
            <MapPin className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-extrabold text-slate-900">70-Mile Pickup Corridors</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Exclusive territorial hub routing covering a 70-mile radius with fallback shipping label generation for remote leads.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-2 hover:border-emerald-300 transition-all">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-extrabold text-slate-900">Shared Infrastructure</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Automated IMEI carrier locks, doorstep verification checklists, real-time courier tracking, and instant Stripe payouts.
          </p>
        </div>
      </div>

      {/* INTERACTIVE ACCORDION FAQ SECTION */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>Frequently Asked Questions</span>
            </h3>
            <p className="text-xs text-slate-500">
              Click any topic below to expand detailed operational procedures.
            </p>
          </div>
          <span className="text-[10px] font-mono text-slate-400 uppercase font-bold">
            {faqItems.length} Topics Available
          </span>
        </div>

        <div className="space-y-3">
          {faqItems.map((item, index) => {
            const isOpen = openIndex === index;
            const IconComponent = item.icon;

            return (
              <div
                key={item.id}
                className={`border rounded-2xl transition-all overflow-hidden ${
                  isOpen ? 'border-indigo-300 bg-slate-50/50 shadow-xs' : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <button
                  onClick={() => toggleAccordion(index)}
                  className="w-full text-left p-4 flex items-center justify-between gap-4 cursor-pointer focus:outline-none"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-xl border ${item.badgeColor}`}>
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
                        {item.category}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 mt-0.5">{item.question}</h4>
                    </div>
                  </div>

                  <div className="p-1.5 rounded-lg bg-slate-100 text-slate-600 shrink-0">
                    {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-1 border-t border-slate-200/60 text-xs text-slate-700 leading-relaxed space-y-3 animate-in fade-in duration-200">
                    {item.answer.split('\n\n').map((paragraph, pIdx) => {
                      if (paragraph.startsWith('• ') || paragraph.startsWith('1. ') || paragraph.includes(':\n• ')) {
                        const lines = paragraph.split('\n');
                        return (
                          <div key={pIdx} className="space-y-1.5 pl-2">
                            {lines.map((line, lIdx) => {
                              if (line.endsWith(':')) {
                                return <p key={lIdx} className="font-bold text-slate-900 mt-2">{line}</p>;
                              }
                              return (
                                <div key={lIdx} className="flex items-start gap-2">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                                  <span>{line.replace(/^[•\d\.\s]+/, '')}</span>
                                </div>
                              );
                            })}
                          </div>
                        );
                      }
                      return <p key={pIdx} className="text-slate-600 font-normal">{paragraph}</p>;
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* LIVE CENTRAL DATABASE PUBLIC FEE SCHEDULE MATRIX */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1">
                <Database className="w-3.5 h-3.5 text-emerald-600" />
                <span>Single Source of Truth Database</span>
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                Live Public Fee Schedule
              </span>
            </div>
            <h3 className="text-lg font-black text-slate-900 tracking-tight">
              SaaS Membership Tiers & Official Co-Op Pricing Matrix
            </h3>
          </div>
          <div className="text-xs font-mono text-slate-500 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 shrink-0">
            Currency: <strong className="text-slate-800 font-bold">{publicFeeSummary.currency}</strong>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {publicFeeSummary.tiers.map((tier) => (
            <div
              key={tier.id}
              className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between space-y-4 hover:border-indigo-300 transition-all shadow-2xs"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-slate-900 text-sm">{tier.name}</span>
                  {tier.badge && (
                    <span className="bg-indigo-600 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                      {tier.badge}
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black font-mono text-slate-900">
                    {tier.formattedMonthly}
                  </span>
                  {tier.regularPrice && tier.regularPrice > tier.monthlyPrice && (
                    <span className="text-xs text-slate-400 line-through font-mono">
                      ${tier.regularPrice}/mo
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600 leading-relaxed font-medium">{tier.description}</p>

                {tier.features && tier.features.length > 0 && (
                  <ul className="space-y-2 pt-3 border-t border-slate-200 text-xs text-slate-700">
                    {tier.features.map((feat, fIdx) => (
                      <li key={fIdx} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between text-[11px] font-mono text-slate-500">
                <span>Pickup Fee Cap: <strong className="text-slate-800 font-bold">{tier.pickupFeeCap}</strong></span>
                <span className="text-emerald-600 font-bold">{tier.depositWaived ? 'Deposit Waived' : 'Deposit Required'}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
