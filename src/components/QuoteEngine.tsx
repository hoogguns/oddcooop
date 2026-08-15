import React, { useState, useEffect } from 'react';
import { useToast } from '../context/ToastContext.js';
import { Tenant, QuoteResponse, Order } from '../types.js';
import {
  Smartphone,
  ShieldCheck,
  Zap,
  DollarSign,
  Truck,
  MapPin,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Info,
  Users,
  Navigation,
  Loader2,
  MessageSquare,
  Send,
  Lock,
  Check,
  X
} from 'lucide-react';
import { getQuote, createOrder, sendSmsVerificationCode, verifySmsCode } from '../lib/api.js';
import { computeClientQuoteFallback } from '../lib/clientQuoteEngine.js';

interface QuoteEngineProps {
  currentCoop: Tenant;
  onOrderCreated: (order: Order) => void;
}

export const QuoteEngine: React.FC<QuoteEngineProps> = ({
  currentCoop,
  onOrderCreated
}) => {
  const toast = useToast();
  const [brand, setBrand] = useState('Apple');
  const [model, setModel] = useState('iPhone 16 Pro Max');
  const [storage, setStorage] = useState('256GB');
  const [condition, setCondition] = useState<'like_new' | 'good' | 'fair' | 'broken'>('good');
  const [zipCode, setZipCode] = useState('84101');
  const [detectingZip, setDetectingZip] = useState(false);

  // Device Characteristics
  const [isLocked, setIsLocked] = useState(false);
  const [screenCracked, setScreenCracked] = useState(false);
  const [batterySubpar, setBatterySubpar] = useState(false);
  const [functionalIssue, setFunctionalIssue] = useState(false);

  // Check if viewing user is admin or partner account
  const [isPartnerOrAdmin, setIsPartnerOrAdmin] = useState(false);

  useEffect(() => {
    try {
      const rawUser = localStorage.getItem('auth_user');
      if (rawUser) {
        const u = JSON.parse(rawUser);
        if (u && (u.role === 'admin' || u.role === 'partner')) {
          setIsPartnerOrAdmin(true);
        }
      }
    } catch (e) {
      // Ignore
    }
  }, []);

  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [sellerChoseSameday, setSellerChoseSameday] = useState(true);

  // Order submission & SMS fields
  const [sellerName, setSellerName] = useState('');
  const [sellerEmail, setSellerEmail] = useState('');
  const [sellerPhone, setSellerPhone] = useState('');
  const [pickupAddress, setPickupAddress] = useState('');
  const [notes, setNotes] = useState('');

  // SMS Opt-In & Phone Verification
  const [smsOptIn, setSmsOptIn] = useState(true);
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const [showSmsModal, setShowSmsModal] = useState(false);
  const [smsCodeInput, setSmsCodeInput] = useState('');
  const [sendingSmsCode, setSendingSmsCode] = useState(false);
  const [verifyingSmsCode, setVerifyingSmsCode] = useState(false);
  const [smsSentNotice, setSmsSentNotice] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);

  const handleRequestSmsCode = async () => {
    if (!sellerPhone || sellerPhone.replace(/\D/g, '').length < 10) {
      toast.warning('Please enter a valid 10-digit mobile phone number first.', 'Valid Phone Required');
      return;
    }
    setSendingSmsCode(true);
    setSmsSentNotice(null);
    try {
      const res = await sendSmsVerificationCode(sellerPhone);
      setShowSmsModal(true);
      if (res.testCode) {
        setSmsSentNotice(`SMS Sent! (Simulation Code: ${res.testCode})`);
        setSmsCodeInput(res.testCode);
      } else {
        setSmsSentNotice('SMS verification code sent to your phone number!');
      }
      toast.info('6-digit PIN sent via SMS!', 'Check Mobile Phone');
    } catch (err: any) {
      toast.error(err.message || 'Failed to send SMS code', 'SMS Dispatch Error');
    } finally {
      setSendingSmsCode(false);
    }
  };

  const handleConfirmSmsCode = async () => {
    if (!smsCodeInput || smsCodeInput.length < 6) {
      toast.warning('Please enter the 6-digit code received via SMS.', 'Incomplete Code');
      return;
    }
    setVerifyingSmsCode(true);
    try {
      const res = await verifySmsCode(sellerPhone, smsCodeInput);
      if (res.success) {
        setIsPhoneVerified(true);
        setShowSmsModal(false);
        toast.success('Mobile phone verified successfully for SMS notifications!', 'Phone Verified');
      }
    } catch (err: any) {
      toast.error(err.message || 'Invalid or expired SMS code.', 'Verification Failed');
    } finally {
      setVerifyingSmsCode(false);
    }
  };

  // Complete device models list manufactured since 2021 up to 2027
  const modelOptions: Record<string, string[]> = {
    Apple: [
      'iPhone 17 Pro Max', 'iPhone 17 Pro', 'iPhone 17 Air', 'iPhone 17',
      'iPhone 16 Pro Max', 'iPhone 16 Pro', 'iPhone 16 Plus', 'iPhone 16',
      'iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15 Plus', 'iPhone 15',
      'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 14 Plus', 'iPhone 14',
      'iPhone 13 Pro Max', 'iPhone 13 Pro', 'iPhone 13', 'iPhone 13 mini', 'iPhone SE (3rd Gen)',
      'MacBook Pro 16" M4 / M3 Max', 'MacBook Pro 14" M4 / M3 Pro', 'MacBook Air 15" M3 / M2', 'MacBook Air 13" M3 / M2 / M1',
      'iPad Pro 13" M4', 'iPad Pro 12.9" M2 / M1', 'iPad Air 11" M2 / 5th Gen', 'iPad 10th Gen', 'iPad mini 7 / 6'
    ],
    Samsung: [
      'Galaxy S27 Ultra', 'Galaxy S27+', 'Galaxy S27',
      'Galaxy S26 Ultra', 'Galaxy S26+', 'Galaxy S26',
      'Galaxy S25 Ultra', 'Galaxy S25+', 'Galaxy S25',
      'Galaxy S24 Ultra', 'Galaxy S24+', 'Galaxy S24', 'Galaxy S24 FE',
      'Galaxy S23 Ultra', 'Galaxy S23+', 'Galaxy S23', 'Galaxy S23 FE',
      'Galaxy S22 Ultra', 'Galaxy S22+', 'Galaxy S22',
      'Galaxy S21 Ultra', 'Galaxy S21+', 'Galaxy S21', 'Galaxy S21 FE',
      'Galaxy Z Fold 6 / 5 / 4', 'Galaxy Z Fold 3', 'Galaxy Z Flip 6 / 5 / 4', 'Galaxy Z Flip 3', 'Galaxy Tab S9 / S8 Ultra'
    ],
    Google: [
      'Pixel 10 Pro XL / Fold', 'Pixel 10 Pro', 'Pixel 10',
      'Pixel 9 Pro XL / Fold', 'Pixel 9 Pro', 'Pixel 9',
      'Pixel 8 Pro', 'Pixel 8 / 8a',
      'Pixel 7 Pro / Fold', 'Pixel 7 / 7a',
      'Pixel 6 Pro', 'Pixel 6 / 6a', 'Pixel Tablet'
    ],
    OnePlus: [
      'OnePlus 12 / 12R', 'OnePlus Open Fold', 'OnePlus 11 / 10 Pro', 'OnePlus 9 / 9 Pro'
    ]
  };

  // Auto gather user's ZIP code using GPS or IP geolocation
  const autoDetectUserZip = async () => {
    setDetectingZip(true);
    try {
      if ('geolocation' in navigator) {
        try {
          const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 3500 });
          });
          const { latitude, longitude } = pos.coords;
          const res = await fetch(`/api/market/detect-coords?lat=${latitude}&lng=${longitude}`);
          if (res.ok) {
            const data = await res.json();
            if (data.zip) {
              setZipCode(data.zip);
              localStorage.setItem('oddcoop_user_zip', data.zip);
              toast.success(`Location matched to ZIP ${data.zip} (${data.userCity}, ${data.userState})!`, 'Closest Tenant Auto-Matched');
              setDetectingZip(false);
              return;
            }
          }
        } catch {
          // Fallback to IP geolocation if GPS is denied or timeout
        }
      }

      const ipRes = await fetch('https://ipapi.co/json/').catch(() => null);
      if (ipRes && ipRes.ok) {
        const ipData = await ipRes.json();
        if (ipData.postal && /^\d{5}$/.test(ipData.postal)) {
          setZipCode(ipData.postal);
          localStorage.setItem('oddcoop_user_zip', ipData.postal);
          toast.success(`Network IP matched to ZIP ${ipData.postal} (${ipData.city}, ${ipData.region_code})`, 'Closest Tenant Auto-Matched');
          setDetectingZip(false);
          return;
        }
      }
    } catch (err) {
      console.warn('Auto-ZIP detection notice:', err);
    } finally {
      setDetectingZip(false);
    }
  };

  useEffect(() => {
    const savedZip = localStorage.getItem('oddcoop_user_zip');
    if (savedZip && /^\d{5}$/.test(savedZip)) {
      setZipCode(savedZip);
    } else {
      autoDetectUserZip();
    }
  }, []);

  const calculateCurrentQuote = async () => {
    setLoading(true);
    try {
      const res = await getQuote({
        brand,
        model,
        storage,
        condition,
        zip_code: zipCode,
        is_locked: isLocked,
        screen_cracked: screenCracked,
        battery_subpar: batterySubpar,
        functional_issue: functionalIssue
      });
      if (res && res.quote) {
        setQuote(res.quote);
        if (res.quote.serviceability_result && !res.quote.serviceability_result.is_served) {
          setSellerChoseSameday(false);
        } else {
          setSellerChoseSameday(true);
        }
      } else {
        throw new Error('Empty response from quote endpoint');
      }
    } catch (err) {
      console.warn('[QuoteEngine] Backend live quote calculation API unreachable or delayed, utilizing local quote engine fallback:', err);
      const fallbackQuote = computeClientQuoteFallback({
        brand,
        model,
        storage,
        condition,
        zip_code: zipCode,
        is_locked: isLocked,
        screen_cracked: screenCracked,
        battery_subpar: batterySubpar,
        functional_issue: functionalIssue
      });
      setQuote(fallbackQuote);
      setSellerChoseSameday(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    calculateCurrentQuote();
  }, [brand, model, storage, condition, zipCode, isLocked, screenCracked, batterySubpar, functionalIssue]);

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sellerName || !sellerPhone || !pickupAddress) {
      toast.warning('Please fill in your name, mobile phone number, and pickup address.', 'Missing Information');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createOrder({
        seller_name: sellerName,
        seller_email: sellerEmail || 'seller@example.com',
        seller_phone: sellerPhone,
        sms_opt_in: smsOptIn,
        phone_verified: isPhoneVerified,
        pickup_address: pickupAddress,
        pickup_zip: zipCode,
        device_brand: brand,
        device_model: model,
        device_storage: storage,
        device_condition: condition,
        seller_chose_sameday: sellerChoseSameday,
        notes
      });
      toast.success(`Trade-in order #${res.order.order_number} successfully placed!`, 'Order Created');
      onOrderCreated(res.order);
    } catch (err: any) {
      toast.error(err.message || 'Failed to place order', 'Order Creation Failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 text-slate-900">
      
      {/* HEADER */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 uppercase tracking-wider">
          <Zap className="w-3.5 h-3.5 text-indigo-600" />
          <span>Real-time Device Valuation Engine</span>
        </div>
        <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Instant Device Buyback Quote</h2>
        <p className="text-xs sm:text-sm text-slate-500">
          Select your device specifications for an instant dual offer in {currentCoop.market}.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT FORM: DEVICE SELECTION */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-3">
            <Smartphone className="w-4 h-4 text-indigo-600" />
            <span>Step 1: Select Device & Condition</span>
          </h3>

          {/* BRAND */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Device Brand</label>
            <div className="grid grid-cols-4 gap-2">
              {['Apple', 'Samsung', 'Google', 'OnePlus'].map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => {
                    setBrand(b);
                    if (modelOptions[b] && modelOptions[b].length > 0) {
                      setModel(modelOptions[b][0]);
                    }
                  }}
                  className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                    brand === b
                      ? 'bg-indigo-50 border-2 border-indigo-600 text-indigo-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          {/* MODEL */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Model</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
            >
              {(modelOptions[brand] || []).map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* STORAGE */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Storage Capacity</label>
            <div className="grid grid-cols-4 gap-2">
              {['128GB', '256GB', '512GB', '1TB'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStorage(s)}
                  className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                    storage === s
                      ? 'bg-indigo-50 border-2 border-indigo-600 text-indigo-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* CONDITION */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Physical & Functional Condition</label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setCondition('like_new')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  condition === 'like_new'
                    ? 'bg-indigo-50 border-2 border-indigo-600 text-indigo-900'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <div className="font-bold">Like New (100%)</div>
                <div className="text-[10px] text-slate-500">Flawless screen, 90%+ battery</div>
              </button>

              <button
                type="button"
                onClick={() => setCondition('good')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  condition === 'good'
                    ? 'bg-indigo-50 border-2 border-indigo-600 text-indigo-900'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <div className="font-bold">Good (85%)</div>
                <div className="text-[10px] text-slate-500">Minor micro-scratches, fully functional</div>
              </button>

              <button
                type="button"
                onClick={() => setCondition('fair')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  condition === 'fair'
                    ? 'bg-indigo-50 border-2 border-indigo-600 text-indigo-900'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <div className="font-bold">Fair (65%)</div>
                <div className="text-[10px] text-slate-500">Heavy body wear, screen intact</div>
              </button>

              <button
                type="button"
                onClick={() => setCondition('broken')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  condition === 'broken'
                    ? 'bg-indigo-50 border-2 border-indigo-600 text-indigo-900'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <div className="font-bold">Broken / Cracked (40%)</div>
                <div className="text-[10px] text-slate-500">Cracked screen or back glass</div>
              </button>
            </div>
          </div>

          {/* LOCK STATUS & DEVICE CHARACTERISTICS ZONE */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-indigo-600" />
                <span>Device Lock Status</span>
              </label>
              <div className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-lg text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setIsLocked(false)}
                  className={`px-2.5 py-1 rounded-md transition-all ${
                    !isLocked ? 'bg-white text-emerald-700 shadow-xs font-bold' : 'text-slate-600'
                  }`}
                >
                  Fully Unlocked
                </button>
                <button
                  type="button"
                  onClick={() => setIsLocked(true)}
                  className={`px-2.5 py-1 rounded-md transition-all ${
                    isLocked ? 'bg-red-600 text-white shadow-xs font-bold' : 'text-slate-600'
                  }`}
                >
                  Locked / iCloud
                </button>
              </div>
            </div>

            {isLocked ? (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-[11px] text-red-900 flex items-start gap-2">
                <Info className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">Activation / iCloud / Carrier Locked Device:</span>
                  <span>Partner stores accept locked devices at a policy rate (typically 5% of base MSRP value).</span>
                </div>
              </div>
            ) : (
              <div className="space-y-2 pt-1 border-t border-slate-200">
                <label className="block text-[11px] font-semibold text-slate-700">Specific Physical / Functional Defects (Optional):</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                  <label className="flex items-center gap-2 p-2 rounded-lg bg-white border border-slate-200 cursor-pointer hover:bg-slate-100">
                    <input
                      type="checkbox"
                      checked={screenCracked}
                      onChange={(e) => setScreenCracked(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-slate-700 font-medium">Cracked Screen/Back (-15%)</span>
                  </label>
                  <label className="flex items-center gap-2 p-2 rounded-lg bg-white border border-slate-200 cursor-pointer hover:bg-slate-100">
                    <input
                      type="checkbox"
                      checked={batterySubpar}
                      onChange={(e) => setBatterySubpar(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-slate-700 font-medium">Battery &lt;80% (-10%)</span>
                  </label>
                  <label className="flex items-center gap-2 p-2 rounded-lg bg-white border border-slate-200 cursor-pointer hover:bg-slate-100">
                    <input
                      type="checkbox"
                      checked={functionalIssue}
                      onChange={(e) => setFunctionalIssue(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-slate-700 font-medium">Camera/FaceID Issue (-20%)</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* ZIP CODE & REALTIME SERVICEABILITY SCRAPING */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">Pickup ZIP Code</label>
              <button
                type="button"
                onClick={autoDetectUserZip}
                disabled={detectingZip}
                className="text-[10px] text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2 py-0.5 rounded-lg font-mono font-bold flex items-center gap-1 transition-all disabled:opacity-50 cursor-pointer"
              >
                {detectingZip ? (
                  <Loader2 className="w-3 h-3 text-indigo-600 animate-spin" />
                ) : (
                  <Navigation className="w-3 h-3 text-indigo-600" />
                )}
                <span>{detectingZip ? 'Detecting...' : 'Auto-Gather My ZIP'}</span>
              </button>
            </div>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={zipCode}
                onChange={(e) => {
                  setZipCode(e.target.value);
                  if (e.target.value.length === 5) {
                    localStorage.setItem('oddcoop_user_zip', e.target.value);
                  }
                }}
                placeholder="84101"
                className="w-full pl-9 pr-24 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 font-mono font-bold"
              />
              <span className="absolute right-3 top-2.5 text-[10px] text-emerald-700 font-mono font-bold bg-emerald-100 px-1.5 py-0.5 rounded border border-emerald-200">
                Auto-Matched
              </span>
            </div>

            {/* REAL-TIME ZIP SERVICEABILITY CARD */}
            {quote?.serviceability_result && (
              <div className={`mt-3 p-3.5 rounded-xl border text-xs space-y-2 transition-all ${
                quote.serviceability_result.is_served
                  ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
                  : 'bg-amber-50/90 border-amber-200 text-amber-950'
              }`}>
                <div className="flex items-center justify-between gap-2 border-b border-black/5 pb-2">
                  <div className="flex items-center gap-1.5 font-extrabold text-[11px] uppercase tracking-wider">
                    {quote.serviceability_result.is_served ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="text-emerald-900">Served by Buyback Network</span>
                      </>
                    ) : (
                      <>
                        <Info className="w-4 h-4 text-amber-600 shrink-0" />
                        <span className="text-amber-900">Outside 70-Mile Mandatory Pickup Radius</span>
                      </>
                    )}
                  </div>

                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                    quote.serviceability_result.is_served
                      ? 'bg-emerald-200 text-emerald-900'
                      : 'bg-amber-200 text-amber-900'
                  }`}>
                    {quote.serviceability_result.city}, {quote.serviceability_result.state} ({quote.serviceability_result.seller_zip})
                  </span>
                </div>

                <p className="text-[11px] leading-relaxed">
                  {quote.serviceability_result.message}
                </p>

                <div className="pt-1.5 border-t border-black/5 flex flex-wrap items-center justify-between gap-2 text-[10px]">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-700">Logistics Provider:</span>
                    <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono font-semibold text-indigo-700">
                      Buyback Network Courier
                    </span>
                  </div>

                  <div className="text-[10px] text-slate-600 italic">
                    Served by Buyback Network couriers strictly bound by mandatory 70-mile pickup radius policy
                  </div>
                </div>

                {quote.serviceability_result.demographics && (
                  <div className="pt-2 border-t border-black/5 flex flex-wrap items-center justify-between gap-2 text-[10px]">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800">
                      <Users className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      <span>70-Mi Territory:</span>
                      <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-900 font-mono font-extrabold">
                        {quote.serviceability_result.demographics.tier_name}
                      </span>
                      <span className="text-slate-600 font-normal">
                        ({quote.serviceability_result.demographics.territory_population.toLocaleString()} pop)
                      </span>
                    </div>

                    <div className="font-mono font-bold text-emerald-800 bg-emerald-100/70 px-2 py-0.5 rounded border border-emerald-300/60">
                      Est. Market: ~{quote.serviceability_result.demographics.monthly_tradein_devices_est.toLocaleString()} devs/mo (${(quote.serviceability_result.demographics.annual_buyback_market_value / 1000000).toFixed(1)}M/yr)
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT DUAL OFFER DISPLAY & PICKUP SUBMISSION */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* DUAL OFFER CARD */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                <span>Dual Offer Summary</span>
              </span>
              <span className="text-[10px] font-mono bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded border border-emerald-200 uppercase tracking-wider font-bold">
                Live Pricing
              </span>
            </h3>

            {quote ? (
              <div className="space-y-3">
                
                {/* SAME DAY INSTANT OFFER */}
                {quote.serviceability_result?.is_served ? (
                  <div
                    onClick={() => setSellerChoseSameday(true)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      sellerChoseSameday
                        ? 'bg-indigo-50/70 border-2 border-indigo-600 shadow-xs'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-extrabold text-indigo-700 flex items-center gap-1 uppercase tracking-wider">
                        <Zap className="w-3.5 h-3.5 text-indigo-600" /> INSTANT SAME-DAY COURIER
                      </span>
                      <span className="text-xs font-bold text-emerald-600">Doorstep Cash</span>
                    </div>
                    <div className="text-3xl font-extrabold font-mono text-slate-900">${quote.sameday_offer}</div>
                    <div className="text-[11px] text-slate-600 mt-1">
                      Courier verifies at your door. Paid immediately upon verification pass.
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl border bg-slate-100/80 border-slate-200 opacity-70">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-slate-500 flex items-center gap-1 uppercase tracking-wider">
                        <Zap className="w-3.5 h-3.5 text-slate-400" /> INSTANT SAME-DAY COURIER
                      </span>
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded font-mono uppercase">
                        Outside 70-Mi Zone
                      </span>
                    </div>
                    <div className="text-xl font-bold font-mono text-slate-400 line-through">${quote.sameday_offer}</div>
                    <div className="text-[11px] text-slate-500 mt-1 italic">
                      Doorstep courier unavailable for ZIP {zipCode}. Please use the Standard Mail-In Offer below.
                    </div>
                  </div>
                )}

                {/* STANDARD MAIL-IN OFFER */}
                <div
                  onClick={() => setSellerChoseSameday(false)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    !sellerChoseSameday
                      ? 'bg-indigo-50/70 border-2 border-indigo-600 shadow-xs'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-slate-700 flex items-center gap-1 uppercase tracking-wider">
                      <Truck className="w-3.5 h-3.5 text-slate-500" /> STANDARD MAIL-IN OFFER
                    </span>
                    <span className="text-xs text-slate-500">3-5 Days</span>
                  </div>
                  <div className="text-2xl font-bold font-mono text-slate-700">${quote.standard_offer}</div>
                  <div className="text-[11px] text-slate-600 mt-1">
                    Full mail-in trade value. Our partner mails you a padded box with a prepaid label.
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1.5">
                  <div className="font-semibold text-slate-900 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1">
                      <Info className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Handling Store: {quote.pickup_coop_name}</span>
                    </span>
                    {quote.tenant_pricing_applied && (
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 font-mono text-[10px] font-bold">
                        ⚡ {quote.tenant_adjustment_summary || 'Store Rates Applied'}
                      </span>
                    )}
                  </div>

                  {quote.match_online_presence_name && (
                    <div className="text-[10px] text-indigo-700 font-medium">
                      Matched to online store pricing: <span className="font-bold">{quote.match_online_presence_name}</span>
                    </div>
                  )}

                  <div className="text-slate-500">
                    {quote.serviceability_result?.is_served
                      ? '70-Mile pickup corridor active with zero seller delivery fees.'
                      : 'Out-of-territory delivery via prepaid postal box provided by winning partner.'}
                  </div>
                </div>

                {/* COMPETITOR MARKET BENCHMARK & -20% DEDUCTION CARD (VISIBLE ONLY TO GLOBAL ADMIN & PARTNERS FOR PRICING DECISIONS) */}
                {isPartnerOrAdmin && quote.competition_avg_price && quote.competition_prices && (
                  <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3 shadow-md border border-slate-800">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-indigo-400" />
                        <span>Competitor Market Benchmark</span>
                      </span>
                      <span className="text-[10px] font-mono text-emerald-400 font-bold bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800/80">
                        Avg Market Value: ${quote.competition_avg_price}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      {quote.competition_prices.map((cp) => (
                        <div key={cp.competitor} className="p-2 rounded-xl bg-slate-800/70 border border-slate-700/60 flex items-center justify-between">
                          <span className="text-slate-300 font-medium text-[10px] truncate max-w-[90px]">{cp.competitor}</span>
                          <span className="font-mono font-bold text-slate-100">${cp.offer}</span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-slate-800/80 space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between text-slate-300">
                        <span>Available Competition Average:</span>
                        <strong className="font-mono text-white">${quote.competition_avg_price}</strong>
                      </div>
                      <div className="flex items-center justify-between text-amber-300">
                        <span>Subtract 20% Courier Operational Margin:</span>
                        <strong className="font-mono text-amber-400">-${quote.coop_margin_deduction}</strong>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-indigo-950/90 border border-indigo-700/80 text-[11px] text-indigo-200 flex items-center justify-between font-mono font-bold">
                      <span>Guaranteed Base Direct Offer:</span>
                      <span className="text-base text-emerald-400 font-black">${quote.standard_offer}</span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-6 text-xs text-slate-400">Calculating live quote...</div>
            )}
          </div>

          {/* STEP 2: ORDER PICKUP FORM */}
          <form onSubmit={handleCreateOrder} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-3">
              <Truck className="w-4 h-4 text-indigo-600" />
              <span>
                {sellerChoseSameday
                  ? 'Step 2: Schedule Doorstep Courier'
                  : 'Step 2: Request Mail-In Shipping Box & Prepaid Label'}
              </span>
            </h3>

            {!sellerChoseSameday && (
              <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-950 text-xs space-y-1">
                <div className="font-extrabold flex items-center gap-1.5 text-amber-900">
                  <Info className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Standard Mail-In Box Workflow (No Courier Scheduled)</span>
                </div>
                <p className="text-[11px] text-amber-900/80 leading-relaxed">
                  Our winning partner (<strong className="font-bold text-amber-950">{quote?.pickup_coop_name || 'OddCoop Partner'}</strong>) will ship a padded device box and prepaid shipping label to your address. Simply pack up your device and drop it off with the postal carrier.
                </p>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Seller Full Name</label>
              <input
                type="text"
                required
                placeholder="Alex Rivera"
                value={sellerName}
                onChange={(e) => setSellerName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Mobile Phone Number
                  </label>
                  {isPhoneVerified ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 dark:bg-emerald-950/80 dark:text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-300">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" />
                      Verified
                    </span>
                  ) : (
                    sellerPhone.replace(/\D/g, '').length >= 10 && (
                      <button
                        type="button"
                        onClick={handleRequestSmsCode}
                        disabled={sendingSmsCode}
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 px-2 py-0.5 rounded-full border border-indigo-200 transition-all"
                      >
                        {sendingSmsCode ? <Loader2 className="w-3 h-3 animate-spin" /> : <MessageSquare className="w-3 h-3 text-indigo-600" />}
                        <span>Verify Number</span>
                      </button>
                    )
                  )}
                </div>
                <div className="relative">
                  <input
                    type="tel"
                    required
                    placeholder="(512) 555-0199"
                    value={sellerPhone}
                    onChange={(e) => {
                      setSellerPhone(e.target.value);
                      setIsPhoneVerified(false);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                  />
                  {isPhoneVerified && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-3 top-1/2 -translate-y-1/2" />
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  placeholder="seller@example.com"
                  value={sellerEmail}
                  onChange={(e) => setSellerEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                />
              </div>
            </div>

            {/* SMS OPT-IN CHECKBOX */}
            <div className="p-3 bg-indigo-50/60 dark:bg-slate-800/60 border border-indigo-200/80 dark:border-indigo-900/50 rounded-xl space-y-2">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={smsOptIn}
                  onChange={(e) => setSmsOptIn(e.target.checked)}
                  className="mt-0.5 rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                />
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Opt-in to real-time SMS status updates</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                    Receive instant text messages when your doorstep courier is dispatched, when inspection passes, and when your payment is issued.
                  </p>
                </div>
              </label>

              {smsOptIn && (
                <div className="pt-1 border-t border-indigo-100 dark:border-slate-700/50 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">
                    {isPhoneVerified ? '✓ Phone verified via SMS provider' : 'Phone unverified (optional verification)'}
                  </span>
                  {!isPhoneVerified && sellerPhone.replace(/\D/g, '').length >= 10 && (
                    <button
                      type="button"
                      onClick={handleRequestSmsCode}
                      className="text-indigo-600 hover:text-indigo-800 font-bold underline cursor-pointer"
                    >
                      Send Verification Code
                    </button>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {sellerChoseSameday ? 'Street Address for Doorstep Courier Pickup' : 'Mailing Address for Prepaid Shipping Box'}
              </label>
              <input
                type="text"
                required
                placeholder="1401 S Congress Ave, Apt 304"
                value={pickupAddress}
                onChange={(e) => setPickupAddress(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {sellerChoseSameday ? 'Special Driver / Entry Notes' : 'Apt / Unit / Mailing Instructions'}
              </label>
              <input
                type="text"
                placeholder={sellerChoseSameday ? 'e.g. Ring Apt 304 doorbell or call upon arrival' : 'e.g. Leave package at front porch / gate code #1234'}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-all shadow-xs flex items-center justify-center gap-2 uppercase tracking-wider"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {submitting
                  ? (sellerChoseSameday ? 'Dispatching Courier...' : 'Requesting Mail-In Box...')
                  : (sellerChoseSameday ? 'Confirm & Dispatch Doorstep Courier' : 'Confirm & Request Prepaid Shipping Box')}
              </span>
            </button>
          </form>
        </div>
      </div>

      {/* SMS PHONE VERIFICATION MODAL */}
      {showSmsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md overflow-hidden">
            <div className="p-5 bg-gradient-to-r from-indigo-900 to-indigo-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-500/20 rounded-xl text-indigo-300">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">Verify Mobile Phone</h3>
                  <p className="text-[11px] text-indigo-200">SMS Verification Code</p>
                </div>
              </div>
              <button
                onClick={() => setShowSmsModal(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-300">
                We sent a 6-digit verification code via SMS to <strong className="text-slate-900 dark:text-white font-bold">{sellerPhone}</strong>.
              </p>

              {smsSentNotice && (
                <div className="p-3 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-200 text-xs rounded-xl font-medium">
                  {smsSentNotice}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  6-Digit Verification PIN
                </label>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="123456"
                  value={smsCodeInput}
                  onChange={(e) => setSmsCodeInput(e.target.value.replace(/\D/g, ''))}
                  className="w-full text-center tracking-widest text-lg font-mono font-bold px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleConfirmSmsCode}
                  disabled={verifyingSmsCode}
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2"
                >
                  {verifyingSmsCode ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                  <span>Verify Mobile Code</span>
                </button>

                <button
                  type="button"
                  onClick={handleRequestSmsCode}
                  disabled={sendingSmsCode}
                  className="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl transition-all"
                >
                  Resend
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
