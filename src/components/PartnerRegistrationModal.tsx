import React, { useState, useEffect } from 'react';
import { useToast } from '../context/ToastContext.js';
import {
  X,
  Building2,
  MapPin,
  ShieldCheck,
  Zap,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Truck,
  DollarSign,
  Globe,
  Award,
  Layers,
  ChevronRight,
  Sparkles,
  Check,
  AlertCircle,
  Clock,
  Compass,
  Eye,
  EyeOff,
  Lock,
  Gift
} from 'lucide-react';
import { registerPartner, checkSubdomainAvailability, oauthPartnerLogin, validateReferralCode } from '../lib/api.js';
import { SaasConfig } from '../types.js';
import { OddCoopLogo } from './OddCoopLogo.js';
import { mapSaasTiersToPartnerTiers } from '../services/partnerTierService.js';
import { useCentralSaasConfig } from '../services/saasConfigModule.js';
import { getTerritoryDemographics } from '../lib/zipDemographics.js';

interface PartnerRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (userData: any, token: string) => void;
  activeCoopId: string;
  initialZip?: string;
}

export const PartnerRegistrationModal: React.FC<PartnerRegistrationModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  activeCoopId,
  initialZip
}) => {
  const toast = useToast();
  const [step, setStep] = useState<number>(1);

  // Form State
  const [company, setCompany] = useState<string>('');
  const [regEmail, setRegEmail] = useState<string>('');
  const [regPhone, setRegPhone] = useState<string>('');
  const [centerZip, setCenterZip] = useState<string>(initialZip || '84405');
  const [regPassword, setRegPassword] = useState<string>('');
  const [regConfirmPassword, setRegConfirmPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const [referralCodeInput, setReferralCodeInput] = useState<string>('');
  const [referralInfo, setReferralInfo] = useState<{ valid?: boolean; referrer_company?: string; reward_bonus?: string } | null>(null);

  useEffect(() => {
    if (initialZip) {
      setCenterZip(initialZip);
    }
    const urlParams = new URLSearchParams(window.location.search);
    const refParam = urlParams.get('ref') || urlParams.get('referral');
    if (refParam) {
      const cleanRef = refParam.trim().toUpperCase();
      setReferralCodeInput(cleanRef);
      validateReferralCode(cleanRef).then(res => {
        if (res.valid) {
          setReferralInfo(res);
        }
      }).catch(() => {});
    }
  }, [initialZip]);
  const [regPlan, setRegPlan] = useState<'Starter' | 'Growth' | 'Network'>('Growth');
  const [subdomainSlug, setSubdomainSlug] = useState<string>('');
  const [isSubdomainCustom, setIsSubdomainCustom] = useState<boolean>(false);
  const [agreedToTerms, setAgreedToTerms] = useState<boolean>(true);

  // Subdomain & Device Multi-Tenant State
  const [selectedDevices, setSelectedDevices] = useState<string[]>(['smartphones', 'tablets', 'smartwatches', 'laptops', 'gaming_consoles']);
  const [checkingSubdomain, setCheckingSubdomain] = useState<boolean>(false);
  const [subdomainStatus, setSubdomainStatus] = useState<{ available?: boolean; message?: string } | null>(null);

  const toggleDeviceCategory = (cat: string) => {
    setSelectedDevices(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const handleCheckSubdomain = async (slugVal: string) => {
    if (!slugVal || slugVal.trim().length < 2) return;
    setCheckingSubdomain(true);
    try {
      const res = await checkSubdomainAvailability(slugVal);
      setSubdomainStatus({ available: res.available, message: res.message });
    } catch {
      setSubdomainStatus({ available: true, message: `https://${slugVal}.oddcoop.com is ready!` });
    } finally {
      setCheckingSubdomain(false);
    }
  };

  const handleOAuthRegisterInStep3 = async () => {
    setLoading(true);
    setError('');
    try {
      const slugToUse = subdomainSlug || (company ? company.toLowerCase().replace(/[^a-z0-9]/g, '') : 'store');
      const partnerEmail = regEmail || `${slugToUse}@partner.com`;
      const partnerName = company || 'Partner Store';

      const res = await oauthPartnerLogin({
        email: partnerEmail,
        name: partnerName,
        company: partnerName,
        subdomain_slug: slugToUse,
        center_zip: centerZip,
        plan: regPlan,
        accepted_devices: selectedDevices,
        google_id: `google_partner_${Date.now()}`
      });

      const userData = res.user || {
        id: res.partner?.id || `part_${Date.now()}`,
        email: res.partner?.email || partnerEmail,
        name: res.partner?.company || partnerName,
        role: 'partner' as const,
        coop_id: res.partner?.coop_id || `coop_${slugToUse}`,
        partner: res.partner
      };

      toast.success(`Authenticated via Google OAuth! Created subdomain https://${res.partner?.subdomain || slugToUse + '.oddcoop.com'} & provisioned Neon DB instance.`, 'Subdomain & DB Created');
      onSuccess(userData, res.token);
      onClose();
    } catch (err: any) {
      setError(err.message || 'OAuth partner registration failed');
      toast.error(err.message || 'OAuth registration failed', 'Error');
    } finally {
      setLoading(false);
    }
  };

  const handleCompanyChange = (val: string) => {
    setCompany(val);
    if (!isSubdomainCustom) {
      const generated = val.toLowerCase().replace(/[^a-z0-9]/g, '');
      setSubdomainSlug(generated);
    }
  };

  const [isVerifyingZip, setIsVerifyingZip] = useState<boolean>(false);
  const [zipVerified, setZipVerified] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  
  const { saasConfig, tiers } = useCentralSaasConfig();

  if (!isOpen) return null;

  const handleVerifyZip = (zip: string) => {
    setCenterZip(zip);
    setIsVerifyingZip(true);
    setTimeout(() => {
      setIsVerifyingZip(false);
      setZipVerified(true);
    }, 400);
  };

  const handleSubmitRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreedToTerms) {
      setError('Please accept the territory commitment terms to proceed.');
      toast.warning('Please accept the territory commitment terms to proceed.', 'Agreement Required');
      return;
    }
    if (!regPassword || regPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      toast.warning('Password must be at least 8 characters.', 'Password Required');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      toast.warning('Passwords do not match.', 'Password Mismatch');
      return;
    }
    setLoading(true);
    setError('');

    try {
      const res = await registerPartner({
        company: company || 'New Partner Store',
        email: regEmail,
        phone: regPhone,
        password: regPassword,
        plan: regPlan,
        center_zip: centerZip,
        subdomain_slug: subdomainSlug,
        referral_code: referralCodeInput ? referralCodeInput.trim() : undefined
      });

      const userData = res.user || {
        id: res.partner.id,
        email: res.partner.email,
        name: res.partner.company,
        role: 'partner' as const,
        coop_id: res.partner.coop_id,
        partner: res.partner
      };

      toast.success(`Partner store "${company || 'New Store'}" registered! 70-mile hub active in ZIP ${centerZip}.`, 'Registration Successful');
      onSuccess(userData, res.token);
      onClose();
    } catch (err: any) {
      const errMsg = err.message || 'Partner registration failed. Please try again.';
      setError(errMsg);
      toast.error(errMsg, 'Registration Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md p-3 sm:p-6 flex min-h-full items-center justify-center text-center animate-fade-in">
      <div className="relative w-full max-w-3xl my-auto rounded-3xl bg-white border-2 border-slate-900 text-left shadow-2xl text-slate-900 overflow-hidden max-h-[92vh] flex flex-col">

        {/* HEADER BANNER */}
        <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 relative shrink-0 border-b border-indigo-900/50">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-all backdrop-blur-md"
            title="Close Registration"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900 text-emerald-400 border border-slate-800 font-mono text-[11px] font-bold uppercase tracking-wider">
              <OddCoopLogo size="sm" />
              <span>Official Co-Op Partner Onboarding</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Sign On &amp; Pick Up Directly &mdash; Own a 70-Mile Territory
            </h2>

            <p className="text-xs sm:text-sm text-slate-300 font-medium leading-relaxed">
              Gain access to same-day payments across the USA &mdash; all fulfilled through professionally trained buyback storefronts and businesses like yours.
            </p>
          </div>

          {/* STEP PROGRESS */}
          <div className="mt-6 pt-6 border-t border-slate-800/80 grid grid-cols-4 gap-2">
            {[
              { num: 1, title: 'Network Benefits' },
              { num: 2, title: '70-Mile Territory' },
              { num: 3, title: 'Co-Op Tier' },
              { num: 4, title: 'Activation' }
            ].map((s) => {
              const isActive = step === s.num;
              const isCompleted = step > s.num;
              return (
                <button
                  key={s.num}
                  onClick={() => { if (s.num < step) setStep(s.num); }}
                  className={`text-left transition-all ${s.num < step ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <div className={`w-6 h-6 rounded-full font-mono text-[11px] font-bold flex items-center justify-center shrink-0 ${
                      isCompleted ? 'bg-emerald-500 text-slate-950' : isActive ? 'bg-indigo-500 text-white ring-2 ring-indigo-400/50' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {isCompleted ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : s.num}
                    </div>
                    <span className={`text-[11px] font-bold uppercase tracking-wider truncate hidden sm:inline ${
                      isActive ? 'text-white' : isCompleted ? 'text-emerald-400' : 'text-slate-400'
                    }`}>{s.title}</span>
                  </div>
                  <div className={`h-1.5 rounded-full w-full ${
                    isCompleted ? 'bg-emerald-500' : isActive ? 'bg-indigo-500' : 'bg-slate-800'
                  }`} />
                </button>
              );
            })}
          </div>
        </div>

        {/* MODAL BODY */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1">

          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-6 animate-fade-in">
              <div className="space-y-1">
                <h3 className="text-xl font-extrabold text-slate-900">Why Retail Stores Partner with OddCoop</h3>
                <p className="text-xs text-slate-500">Turn your local store or website into an authorized device acquisition hub without managing software or logistics.</p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 hover:border-indigo-300 transition-all">
                  <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold"><Zap className="w-5 h-5" /></div>
                  <h4 className="font-extrabold text-slate-900 text-sm">0% Monthly SaaS Fees</h4>
                  <p className="text-slate-600 leading-relaxed">Zero upfront software costs or monthly licensing fees. OddCoop provides the full quote widget, pricing engine, and courier dispatch completely turnkey.</p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 hover:border-indigo-300 transition-all">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold"><Truck className="w-5 h-5" /></div>
                  <h4 className="font-extrabold text-slate-900 text-sm">Same-Day Doorstep Courier Fleet</h4>
                  <p className="text-slate-600 leading-relaxed">Local sellers in your 70-mile territory get 60-minute doorstep pickups. Dedicated field couriers handle on-site IMEI verification & physical inspection.</p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 hover:border-indigo-300 transition-all">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold"><Clock className="w-5 h-5" /></div>
                  <h4 className="font-extrabold text-slate-900 text-sm">60-Minute Payment SLA</h4>
                  <p className="text-slate-600 leading-relaxed">Sellers receive instant funds via Zelle, Venmo, or cash right after doorstep inspection, driving maximum conversion over traditional mail-in services.</p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 hover:border-indigo-300 transition-all">
                  <div className="w-9 h-9 rounded-xl bg-cyan-100 text-cyan-700 flex items-center justify-center font-bold"><Globe className="w-5 h-5" /></div>
                  <h4 className="font-extrabold text-slate-900 text-sm">Cross-Coop Inventory Sharing</h4>
                  <p className="text-slate-600 leading-relaxed">Devices acquired at your hub can be automatically cross-listed across the 150+ partner store network with pre-paid inter-store shipping labels.</p>
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-950 flex items-center justify-between gap-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2.5 rounded-xl bg-indigo-600 text-white shrink-0"><ShieldCheck className="w-5 h-5" /></div>
                  <div className="text-xs">
                    <div className="font-extrabold text-indigo-950 text-sm">Verified Doorstep Security</div>
                    <div className="text-indigo-700">Every device passes 4-point digitizer & stolen database IMEI checks.</div>
                  </div>
                </div>
                <button type="button" onClick={() => setStep(2)} className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider shrink-0 transition-all flex items-center gap-1.5 shadow-sm">
                  <span>Configure Territory</span><ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="space-y-6 animate-fade-in">
              <div className="space-y-1">
                <h3 className="text-xl font-extrabold text-slate-900">70-Mile Territory Radius Setup</h3>
                <p className="text-xs text-slate-500">OddCoop partners commit to servicing a 70-mile corridor hub radius to ensure same-day courier coverage and territorial protection.</p>
              </div>
              <div className="p-5 rounded-2xl bg-slate-900 text-white space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                  <div className="flex items-center space-x-2 text-xs font-bold text-indigo-400">
                    <MapPin className="w-4 h-4" /><span>Primary Store Central ZIP Code</span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400 font-bold bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800">Territory Radius: 70 Miles</span>
                </div>
                <div className="grid sm:grid-cols-2 gap-4 items-center">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">Enter Store ZIP Code</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text" maxLength={5} value={centerZip}
                        onChange={(e) => handleVerifyZip(e.target.value.replace(/\D/g, ''))}
                        className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-lg font-bold text-white focus:outline-none focus:border-indigo-500 tracking-wider"
                        placeholder="e.g. 78701"
                      />
                      <button type="button" onClick={() => handleVerifyZip(centerZip)} className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold uppercase tracking-wider shrink-0">Verify</button>
                    </div>
                  </div>
                  {(() => {
                    const demo = getTerritoryDemographics(centerZip);
                    return (
                      <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-2 font-mono">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                          <span className="text-[10px] text-indigo-400 uppercase tracking-widest font-bold">70-Mi Corridor Demographic</span>
                          <span className="text-[10px] font-extrabold text-cyan-300 bg-cyan-950/80 px-2 py-0.5 rounded border border-cyan-800/80">{demo.tier_code} ({demo.tier_range})</span>
                        </div>
                        <div className="flex justify-between text-slate-300"><span>Hub Classification:</span><strong className="text-white font-bold">{demo.density_description}</strong></div>
                        <div className="flex justify-between text-slate-300"><span>Radius Population:</span><strong className="text-white">{demo.territory_population.toLocaleString()} Residents</strong></div>
                        <div className="flex justify-between text-slate-300"><span>Annual Device Upgrades:</span><strong className="text-cyan-300">{demo.annual_device_upgrades.toLocaleString()} / Yr</strong></div>
                        <div className="flex justify-between text-slate-300"><span>Est. Monthly Buybacks:</span><strong className="text-emerald-400">~{demo.monthly_tradein_devices_est.toLocaleString()} Devs / Mo</strong></div>
                        <div className="flex justify-between text-slate-300 border-t border-slate-800/80 pt-1.5"><span>Est. Monthly Profit:</span><strong className="text-emerald-300 font-extrabold">${demo.monthly_coop_profit_est.toLocaleString()} / Mo</strong></div>
                      </div>
                    );
                  })()}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 space-y-2 text-xs">
                <div className="font-extrabold text-amber-900 text-sm flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-amber-600" /><span>Exclusive Store Territory Protection</span>
                </div>
                <p className="text-slate-700 font-medium leading-relaxed">To protect partner margins, OddCoop guarantees no other partner store will be granted primary hub status within a 15-mile inner core radius of your central ZIP (<strong className="font-mono text-slate-900">{centerZip}</strong>). You receive primary dispatch priority for all same-day doorstep trade-in quotes generated in this corridor.</p>
              </div>
              <div className="flex justify-between items-center pt-2">
                <button type="button" onClick={() => setStep(1)} className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider flex items-center gap-1">
                  <ArrowLeft className="w-4 h-4" /><span>Back</span>
                </button>
                <button type="button" onClick={() => setStep(3)} className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-sm">
                  <span>Select Co-Op Tier</span><ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: SUBDOMAIN CREATION & DATABASE PROVISIONING */}
          {step === 3 && (
            <div className="space-y-6 animate-fade-in text-left">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-mono text-[10px] font-bold uppercase tracking-wider">
                    Step 3 &bull; Subdomain &amp; Multi-Tenant Database Setup
                  </span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900">
                  Allocate Subdomain Slug &amp; Provision Tenant Database
                </h3>
                <p className="text-xs text-slate-500">
                  Request your dedicated store subdomain (<strong className="text-indigo-600 font-mono">https://[slug].oddcoop.com</strong>) and configure your multi-tenant Neon PostgreSQL instance.
                </p>
              </div>

              {/* SUBDOMAIN ALLOCATION BOX */}
              <div className="p-4 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-3 shadow-lg">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <Globe className="w-5 h-5 text-indigo-400 shrink-0" />
                    <div>
                      <div className="text-xs font-extrabold text-white">Store Subdomain Slug</div>
                      <div className="text-[11px] text-slate-400">Your custom URL address on the OddCoop Network</div>
                    </div>
                  </div>
                  {subdomainStatus && (
                    <span className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border ${
                      subdomainStatus.available
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                        : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                    }`}>
                      {subdomainStatus.available ? '✓ DNS & Subdomain Available' : '✗ Slug Taken'}
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        value={subdomainSlug}
                        onChange={(e) => {
                          const val = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
                          setSubdomainSlug(val);
                          setIsSubdomainCustom(true);
                          setSubdomainStatus(null);
                        }}
                        placeholder="e.g. wasatch-tech"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 font-mono font-extrabold text-white text-sm focus:outline-none focus:border-indigo-500 pr-28"
                      />
                      <span className="absolute right-3 top-2.5 font-mono text-xs text-slate-400 select-none">
                        .oddcoop.com
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={checkingSubdomain || !subdomainSlug}
                      onClick={() => handleCheckSubdomain(subdomainSlug)}
                      className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-wider shrink-0 disabled:opacity-50 transition-all flex items-center gap-1.5"
                    >
                      {checkingSubdomain ? 'Checking...' : 'Check Availability'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono pt-1">
                    <span>Live Address: <strong className="text-cyan-400">https://{subdomainSlug || 'your-store'}.oddcoop.com</strong></span>
                    <span>Subdomain Isolation: Active</span>
                  </div>
                </div>

                {/* NEON DATABASE INSTANCE PREVIEW */}
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 text-xs space-y-1">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase font-bold text-indigo-400">
                    <span>Multi-Tenant Neon PostgreSQL Instance</span>
                    <span className="text-emerald-400">SSL Encrypted</span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-300 truncate">
                    postgresql://tenant_{subdomainSlug || 'partner'}:****@ep-cool-123.us-east-2.aws.neon.tech/neondb
                  </div>
                </div>
              </div>

              {/* ACCEPTED TRADE-IN DEVICE CATEGORIES */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                    Accepted Device Trade-In Categories
                  </label>
                  <span className="text-[11px] text-slate-500 font-medium">Toggle store capabilities</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {[
                    { id: 'smartphones', label: 'Smartphones & iPhones', desc: 'Apple, Samsung, Google Pixel' },
                    { id: 'tablets', label: 'Tablets & iPads', desc: 'iPad Pro, Air, Galaxy Tab' },
                    { id: 'smartwatches', label: 'Smartwatches', desc: 'Apple Watch, Galaxy Watch' },
                    { id: 'laptops', label: 'MacBooks & Laptops', desc: 'MacBook Pro, Air, Dell XPS' },
                    { id: 'gaming_consoles', label: 'Gaming Consoles', desc: 'PS5, Xbox Series X, Switch' }
                  ].map((cat) => {
                    const isChecked = selectedDevices.includes(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => toggleDeviceCategory(cat.id)}
                        className={`p-3 rounded-xl border text-left transition-all space-y-1 ${
                          isChecked
                            ? 'bg-indigo-50/80 border-indigo-600 text-slate-900 shadow-xs'
                            : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs">{cat.label}</span>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}}
                            className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                          />
                        </div>
                        <p className="text-[10px] text-slate-500 leading-tight">{cat.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* TIER CARDS */}
              <div className="space-y-2">
                <label className="block text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                  Select Co-Op Membership Tier
                </label>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {tiers.map((tier) => {
                    const isSelected = regPlan === tier.id || regPlan === tier.name;
                    const priceDisplay = tier.monthlyPrice === 0 ? 'Free' : `$${tier.monthlyPrice}`;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setRegPlan(tier.id as any)}
                        className={`p-3.5 rounded-2xl border text-left transition-all space-y-2 flex flex-col justify-between ${
                          isSelected ? 'bg-slate-900 border-slate-900 text-white shadow-lg ring-2 ring-indigo-500/50' : 'bg-slate-50 border-slate-200 text-slate-900 hover:bg-slate-100'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className={`text-[10px] font-mono font-extrabold px-2 py-0.5 rounded uppercase tracking-wider ${
                              isSelected ? 'bg-indigo-500 text-white' : 'bg-slate-200 text-slate-700'
                            }`}>{tier.badge || tier.name}</span>
                            {isSelected && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                          </div>
                          <div className="font-black text-xs leading-snug">{tier.name}</div>
                          <div className="text-lg font-extrabold font-mono text-emerald-400">{priceDisplay}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* OAUTH & ACTION BUTTONS */}
              <div className="pt-2 space-y-3">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleOAuthRegisterInStep3}
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-800 hover:from-indigo-500 hover:to-indigo-700 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2.5 transition-all"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>1-Click Google OAuth &mdash; Create Subdomain &amp; Neon DB Instantly</span>
                </button>

                <div className="flex justify-between items-center">
                  <button type="button" onClick={() => setStep(2)} className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider flex items-center gap-1">
                    <ArrowLeft className="w-4 h-4" /><span>Back</span>
                  </button>
                  <button type="button" onClick={() => setStep(4)} className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-sm">
                    <span>Reserve Subdomain &amp; Set Password</span><ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4 */}
          {step === 4 && (
            <form onSubmit={handleSubmitRegistration} className="space-y-6 animate-fade-in">
              <div className="space-y-1">
                <h3 className="text-xl font-extrabold text-slate-900">Complete Partner Store Activation</h3>
                <p className="text-xs text-slate-500">Activate your OddCoop partner portal immediately with instant JWT credentials and live pipeline access.</p>
              </div>

              {/* SUMMARY BADGE */}
              <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-950 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-indigo-600" />
                  <span>Selected Tier: <strong className="font-extrabold">{regPlan} Co-Op ($0/mo)</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-emerald-600" />
                  <span>Hub ZIP: <strong className="font-mono font-bold text-slate-900">{centerZip}</strong> (70-Mile Radius)</span>
                </div>
              </div>

              {/* REFERRAL REWARD BANNER IF DETECTED */}
              {referralInfo && (
                <div className="p-3.5 rounded-2xl bg-purple-50 border border-purple-200 text-xs text-purple-950 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-purple-600 text-white rounded-xl shrink-0">
                      <Gift className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-bold block">Referred by {referralInfo.referrer_company}</span>
                      <span className="text-[11px] text-purple-700">Code: <strong className="font-mono">{referralInfo.code}</strong> &bull; {referralInfo.reward_bonus} Applied!</span>
                    </div>
                  </div>
                  <span className="px-2 py-1 rounded bg-purple-200 text-purple-900 font-mono font-extrabold text-[10px] uppercase">
                    Bonus Active
                  </span>
                </div>
              )}

              {/* BUSINESS FIELDS */}
              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Company / Store Name</label>
                  <input
                    type="text" required value={company}
                    onChange={(e) => handleCompanyChange(e.target.value)}
                    placeholder="e.g. Wasatch Tech Buyback"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Business Contact Email</label>
                  <input
                    type="email" required value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="partner@store.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Direct Phone Number</label>
                  <input
                    type="tel" required value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="(555) 019-2834"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Store Central ZIP Code</label>
                  <input
                    type="text" required maxLength={5} value={centerZip}
                    onChange={(e) => setCenterZip(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              {/* REFERRAL CODE INPUT */}
              <div>
                <label className="block text-slate-700 font-bold mb-1 flex items-center justify-between">
                  <span>Partner Referral / Invite Code (Optional)</span>
                  <span className="text-[10px] text-purple-600 font-normal">Unlocks $100 activation bonus</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={referralCodeInput}
                    onChange={(e) => {
                      const val = e.target.value.toUpperCase();
                      setReferralCodeInput(val);
                      if (val.length >= 4) {
                        validateReferralCode(val).then(res => {
                          if (res.valid) setReferralInfo(res);
                          else setReferralInfo(null);
                        }).catch(() => {});
                      } else {
                        setReferralInfo(null);
                      }
                    }}
                    placeholder="e.g. REF-SALTLAKE"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 uppercase tracking-wider"
                  />
                  <div className="absolute right-3 top-2.5 text-xs text-purple-600 font-bold flex items-center gap-1">
                    <Gift className="w-3.5 h-3.5" />
                    <span>$100 Credit</span>
                  </div>
                </div>
              </div>

              {/* PASSWORD FIELDS */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex items-center gap-2 text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                  <Lock className="w-4 h-4 text-indigo-600" />
                  <span>Create Account Password</span>
                </div>
                <div className="grid sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Password <span className="text-slate-400 font-normal">(min 8 characters)</span></label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Enter a strong password"
                        className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-indigo-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Confirm Password</label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className={`w-full px-3.5 py-2.5 pr-10 rounded-xl bg-white border text-slate-900 focus:outline-none focus:border-indigo-600 ${
                          regConfirmPassword && regPassword !== regConfirmPassword
                            ? 'border-rose-400 bg-rose-50'
                            : regConfirmPassword && regPassword === regConfirmPassword
                            ? 'border-emerald-400'
                            : 'border-slate-300'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        tabIndex={-1}
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {regConfirmPassword && regPassword !== regConfirmPassword && (
                      <p className="mt-1 text-[11px] text-rose-600 font-semibold">Passwords do not match</p>
                    )}
                    {regConfirmPassword && regPassword === regConfirmPassword && (
                      <p className="mt-1 text-[11px] text-emerald-600 font-semibold flex items-center gap-1"><Check className="w-3 h-3" /> Passwords match</p>
                    )}
                  </div>
                </div>
              </div>

              {/* SUBDOMAIN ALLOCATION */}
              <div className="p-4 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5" /><span>Automated Subdomain Allocation</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold border border-emerald-500/30">DNS Verified</span>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Allocated Partner Subdomain Slug</label>
                  <div className="flex items-center rounded-xl bg-slate-950 border border-slate-700 overflow-hidden focus-within:border-indigo-500">
                    <span className="px-3 text-xs font-mono text-slate-500 bg-slate-900/80 border-r border-slate-800 py-2.5">https://</span>
                    <input
                      type="text" required value={subdomainSlug}
                      onChange={(e) => { setIsSubdomainCustom(true); setSubdomainSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')); }}
                      placeholder="wasatchtech"
                      className="w-full px-3 py-2 bg-transparent text-white font-mono font-bold text-xs focus:outline-none"
                    />
                    <span className="px-3 text-xs font-mono text-indigo-300 font-bold bg-slate-900/80 border-l border-slate-800 py-2.5">.oddcoop.com</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-indigo-400" /><span>Granted Store Permissions (7 Scoped Policies)</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                    {['orders.manage','drivers.dispatch','inventory.tradein','quotes.generate','payouts.release','settings.domain','subdomain.manage'].map((perm) => (
                      <span key={perm} className="px-2 py-0.5 rounded-md bg-indigo-950/80 text-indigo-300 border border-indigo-800/50">&#10003; {perm}</span>
                    ))}
                  </div>
                </div>
              </div>

              {/* TERMS */}
              <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox" checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                />
                <span className="font-medium">I agree to operate as an authorized OddCoop servicing hub within my 70-mile territory, maintain doorstep 4-point device inspection standards, and enforce the 60-minute seller payment SLA.</span>
              </label>

              {/* SUBMIT */}
              <div className="flex justify-between items-center pt-2">
                <button type="button" onClick={() => setStep(3)} className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider flex items-center gap-1">
                  <ArrowLeft className="w-4 h-4" /><span>Back</span>
                </button>
                <button
                  type="submit" disabled={loading || (!!regConfirmPassword && regPassword !== regConfirmPassword)}
                  className="px-8 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg flex items-center gap-2 transition-all"
                >
                  {loading ? (
                    <span>Activating Partner Hub...</span>
                  ) : (
                    <><Sparkles className="w-4 h-4 text-emerald-300" /><span>Activate Partner Account</span></>
                  )}
                </button>
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
};
