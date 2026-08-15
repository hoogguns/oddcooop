import React, { useState } from 'react';
import {
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Search,
  Building,
  Smartphone,
  ShieldCheck,
  Zap,
  Globe,
  Award,
  Users,
  CheckCircle2,
  Sparkles,
  Lock,
  Clock,
  DollarSign,
  Truck,
  ShieldAlert,
  FileText
} from 'lucide-react';

export interface FAQItem {
  id: string;
  category: 'seller' | 'safety' | 'payout' | 'partner';
  question: string;
  answer: string;
  badge: string;
  highlight?: string;
  icon?: any;
}

const FAQ_DATA: FAQItem[] = [
  {
    id: 'seller-payout-speed',
    category: 'payout',
    question: 'How fast do I receive my payout, and what payment methods are available?',
    answer: 'Payouts are released immediately on the spot before the courier leaves with your device! Once the 3-minute doorstep verification is complete, you receive instant electronic payment via Zelle, Venmo, CashApp, direct electronic bank deposit, or physical cash provided directly by your local servicing partner store.',
    badge: 'Instant On-Spot Payout',
    highlight: 'Payment released in under 60 seconds at your doorstep',
    icon: DollarSign
  },
  {
    id: 'courier-safety-checks',
    category: 'safety',
    question: 'Are OddCoop doorstep couriers safe, background-checked, and verified?',
    answer: 'Yes, 100%! Every OddCoop field courier undergoes strict state and federal criminal background checks, identity verification, and co-op store safety training. Couriers arrive in branded uniforms with official digital ID badges and operate under live GPS tracking that you can follow on your phone map.',
    badge: '100% Vetted Couriers',
    highlight: 'Background-checked, uniform-wearing couriers with live GPS tracking',
    icon: ShieldCheck
  },
  {
    id: 'buyback-doorstep-process',
    category: 'seller',
    question: 'How does the same-day doorstep buyback process work from start to finish?',
    answer: 'It takes only 3 simple steps: (1) Select your device and condition to lock in an instant quote on OddCoop.com. (2) Choose a doorstep pickup time—a local courier arrives within 60 minutes or at your scheduled window. (3) The courier verifies the device on site, assists with iCloud/Google logout, and transfers your instant payout on the spot.',
    badge: '3-Step Easy Process',
    highlight: 'Quote online, courier arrives in < 60 mins, get instant cash/Zelle',
    icon: Smartphone
  },
  {
    id: 'no-obligation-guarantee',
    category: 'seller',
    question: 'What happens if I change my mind or decide not to sell when the courier arrives?',
    answer: 'There is zero obligation and zero fee! Our doorstep evaluation is 100% free. If you change your mind or if a condition adjustment does not meet your expectations, the courier politely cancels the order with no penalty or cost to you.',
    badge: 'Zero Obligation',
    highlight: '100% Free Doorstep Evaluation — zero risk or cancellation fees',
    icon: Zap
  },
  {
    id: 'data-privacy-wipe',
    category: 'safety',
    question: 'How is my personal data protected and wiped from my phone or laptop?',
    answer: 'Your privacy is guaranteed. The courier helps you log out of Apple iCloud, Find My, or Google Account activation locks on site. Back at our certified partner store, every device undergoes military-grade DoD 5220.22-M certified data sanitization before any refurbishing or resale.',
    badge: 'DoD Certified Data Wipe',
    highlight: 'Full on-site account removal + certified military-grade data sanitization',
    icon: Lock
  },
  {
    id: 'doorstep-inspection-details',
    category: 'seller',
    question: 'What specific condition checks does the courier perform at my doorstep?',
    answer: 'The doorstep inspection is quick and transparent, taking under 3 minutes: (1) Dialing *#06# to confirm clean IMEI and stolen-database status, (2) Testing screen digitizer and camera responsiveness, (3) Confirming iCloud/Google activation locks are turned off, and (4) Verifying valid government photo ID.',
    badge: '3-Minute Inspection',
    highlight: 'Clean IMEI check, screen test & activation lock verification',
    icon: Clock
  },
  {
    id: 'damaged-cracked-devices',
    category: 'seller',
    question: 'Do you buy devices with cracked screens, worn batteries, or physical damage?',
    answer: 'Yes! We purchase devices in all conditions—brand new in box, gently used, cracked screens, bad battery health, or units that do not hold a charge. Simply select the accurate condition tier in our instant quote engine to get an honest, guaranteed trade-in value.',
    badge: 'All Conditions Accepted',
    highlight: 'Fair quotes for new, used, cracked, or non-charging electronics',
    icon: FileText
  },
  {
    id: 'comparison-to-mail-in',
    category: 'payout',
    question: 'How does OddCoop compare to carrier trade-ins or traditional mail-in buybacks?',
    answer: 'Carrier trade-ins lock you into 36-month bill credits, while mail-in buyback sites take 2-3 weeks and often downgrade your payout after you mail your phone. OddCoop gives you same-day cash/Zelle payouts at your doorstep in under 60 minutes with transparent in-person verification.',
    badge: 'Vs. Mail-In Sites',
    highlight: 'No 36-month bill credits, no mailing boxes, no waiting weeks',
    icon: Award
  },
  {
    id: 'preparation-checklist',
    category: 'safety',
    question: 'What do I need to prepare before the courier arrives at my location?',
    answer: 'To ensure a smooth 3-minute transaction: (1) Back up your photos/contacts and charge your device to at least 20%, (2) Have a valid government photo ID ready, and (3) Have your Apple ID or Google password handy to disable Find My / Activation Lock. Original box and charger are welcome but optional!',
    badge: 'Quick Prep Checklist',
    highlight: 'Charge device to 20%, have photo ID & account passwords ready',
    icon: CheckCircle2
  },
  {
    id: 'coop-partner-model',
    category: 'partner',
    question: 'How does the OddCoop retail store partner model work across the USA?',
    answer: 'OddCoop is a nationwide cooperative network connecting vetted local retail phone shops with trained couriers. Store partners gain expanded territory reach and same-day dispatch capabilities, while device sellers benefit from local store trust, fast courier pickup, and guaranteed payouts.',
    badge: 'Co-Op Network Model',
    highlight: 'Vetted local retail store partners & certified dispatch couriers',
    icon: Building
  }
];

export const FAQSection: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<'all' | 'seller' | 'safety' | 'payout' | 'partner'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [openIds, setOpenIds] = useState<string[]>(['seller-payout-speed', 'courier-safety-checks', 'buyback-doorstep-process']);

  const toggleAccordion = (id: string) => {
    setOpenIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const filteredFaqs = FAQ_DATA.filter(item => {
    const matchesCategory = activeCategory === 'all' || item.category === activeCategory;
    const matchesSearch =
      searchQuery.trim() === '' ||
      item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.answer.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.badge.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div id="faq-section" className="space-y-8 bg-slate-900 text-white p-6 sm:p-10 rounded-3xl border border-slate-800 shadow-xl">
      
      {/* TRUST BADGES TOP ROW */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 border-b border-slate-800 pb-6">
        <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex items-center gap-3">
          <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 shrink-0">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-white leading-tight">Instant On-Spot Payout</div>
            <div className="text-[10px] text-slate-400">Zelle, Venmo or Cash</div>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-white leading-tight">Vetted Couriers</div>
            <div className="text-[10px] text-slate-400">100% Background-Checked</div>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-500/20 text-blue-400 shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-white leading-tight">DoD Certified Data Wipe</div>
            <div className="text-[10px] text-slate-400">100% Privacy Protection</div>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex items-center gap-3">
          <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-white leading-tight">Zero Obligation</div>
            <div className="text-[10px] text-slate-400">Free Doorstep Evaluation</div>
          </div>
        </div>
      </div>

      {/* FAQ HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-mono font-bold uppercase tracking-wider">
            <HelpCircle className="w-3.5 h-3.5 text-indigo-400" />
            <span>Seller Conversion & Safety Knowledge Base</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Everything you need to know about our <strong className="text-white">same-day doorstep buyback process</strong>, courier background verification, instant payout timelines, and device data wipe guarantees.
          </p>
        </div>

        {/* SEARCH INPUT */}
        <div className="w-full md:w-80 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search buyback, safety, or payouts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-800/90 border border-slate-700 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-white"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* FILTER CATEGORY TABS */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-semibold">
        {[
          { id: 'all', label: 'All Questions', icon: HelpCircle, count: FAQ_DATA.length },
          { id: 'seller', label: 'Buyback Process', icon: Smartphone, count: FAQ_DATA.filter(f => f.category === 'seller').length },
          { id: 'safety', label: 'Courier Safety & Data Privacy', icon: ShieldCheck, count: FAQ_DATA.filter(f => f.category === 'safety').length },
          { id: 'payout', label: 'Payouts & Timelines', icon: DollarSign, count: FAQ_DATA.filter(f => f.category === 'payout').length },
          { id: 'partner', label: 'Store Partners', icon: Building, count: FAQ_DATA.filter(f => f.category === 'partner').length }
        ].map((tab) => {
          const IconComp = tab.icon;
          const isActive = activeCategory === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveCategory(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl border transition-all whitespace-nowrap flex items-center gap-2 ${
                isActive
                  ? 'bg-indigo-600 border-indigo-500 text-white font-bold shadow-md'
                  : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <IconComp className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                isActive ? 'bg-indigo-700 text-white' : 'bg-slate-700 text-slate-300'
              }`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ACCORDION FAQ LIST */}
      <div className="space-y-3">
        {filteredFaqs.length === 0 ? (
          <div className="p-8 text-center bg-slate-800/50 rounded-2xl border border-slate-800 text-slate-400 space-y-2">
            <HelpCircle className="w-8 h-8 mx-auto text-slate-500" />
            <div className="text-sm font-bold text-slate-300">No matching questions found</div>
            <p className="text-xs text-slate-500">Try adjusting your search filter or category selection.</p>
          </div>
        ) : (
          filteredFaqs.map((faq) => {
            const isOpen = openIds.includes(faq.id);
            const IconComp = faq.icon || Smartphone;
            return (
              <div
                key={faq.id}
                className={`rounded-2xl border transition-all overflow-hidden ${
                  isOpen
                    ? 'bg-slate-800/90 border-indigo-500/50 shadow-lg'
                    : 'bg-slate-800/40 border-slate-800 hover:bg-slate-800/70 hover:border-slate-700'
                }`}
              >
                {/* QUESTION TRIGGER */}
                <button
                  onClick={() => toggleAccordion(faq.id)}
                  className="w-full text-left p-4 sm:p-5 flex items-start justify-between gap-4 focus:outline-none"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider border flex items-center gap-1 ${
                        faq.category === 'payout'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                          : faq.category === 'safety'
                          ? 'bg-indigo-500/20 text-indigo-300 border-indigo-400/30'
                          : faq.category === 'seller'
                          ? 'bg-blue-500/20 text-blue-300 border-blue-400/30'
                          : 'bg-amber-500/20 text-amber-300 border-amber-400/30'
                      }`}>
                        <IconComp className="w-3 h-3" />
                        <span>{faq.badge}</span>
                      </span>
                      {faq.highlight && (
                        <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                          <span>{faq.highlight}</span>
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm sm:text-base font-extrabold text-white leading-snug">
                      {faq.question}
                    </h3>
                  </div>

                  <div className={`p-2 rounded-xl border transition-all shrink-0 ${
                    isOpen ? 'bg-indigo-600 text-white border-indigo-500' : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}>
                    {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </button>

                {/* EXPANDABLE ANSWER BODY */}
                {isOpen && (
                  <div className="px-4 sm:px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-slate-700/50 space-y-3 animate-in fade-in-50 duration-200">
                    <p>{faq.answer}</p>

                    {/* KEY VALUE CALLOUT BOX FOR HIGHLIGHT */}
                    {faq.highlight && (
                      <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-700/80 flex items-center gap-2 text-xs font-semibold text-emerald-400">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>Key Takeaway: {faq.highlight}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* BOTTOM SELLER CONVERSION CALLOUT */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-950 border border-indigo-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-400" />
            <span>Ready to Cash Out Your Device Today?</span>
          </div>
          <p className="text-xs text-slate-400">
            Get an instant locked quote in under 60 seconds. A local background-checked courier will handle doorstep evaluation and payout.
          </p>
        </div>

        <a
          href="#quote-engine"
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-md shrink-0 text-center flex items-center justify-center gap-1.5"
        >
          <Zap className="w-4 h-4" />
          <span>Get Instant Quote</span>
        </a>
      </div>

    </div>
  );
};

// Export FAQ alias for versatility
export const FAQ = FAQSection;

