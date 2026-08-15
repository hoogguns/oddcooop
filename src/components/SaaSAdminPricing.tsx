import React, { useState, useEffect } from 'react';
import { SaasConfig, SaasTierConfig } from '../types.js';
import { useCentralSaasConfig } from '../services/saasConfigModule.js';
import { useToast } from '../context/ToastContext.js';
import {
  CreditCard,
  Key,
  ShieldCheck,
  Zap,
  CheckCircle2,
  Plus,
  Trash2,
  Save,
  RefreshCw,
  Sparkles,
  Eye,
  EyeOff,
  DollarSign,
  TrendingUp,
  Layers,
  HelpCircle,
  Building2,
  Check,
  AlertCircle,
  Copy,
  Sliders,
  ToggleLeft,
  ToggleRight,
  Database,
  Server
} from 'lucide-react';

interface SaaSAdminPricingProps {
  userToken: string;
}

export const SaaSAdminPricing: React.FC<SaaSAdminPricingProps> = ({ userToken }) => {
  const toast = useToast();
  const { saasConfig, updateConfig, refreshConfig, loading: centralLoading } = useCentralSaasConfig();

  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [showSecretKey, setShowSecretKey] = useState<boolean>(false);
  const [copiedWebhook, setCopiedWebhook] = useState<boolean>(false);

  // Database Connection State
  const [dbUrlInput, setDbUrlInput] = useState<string>('');
  const [testingDb, setTestingDb] = useState<boolean>(false);
  const [savingDb, setSavingDb] = useState<boolean>(false);
  const [dbStatusMsg, setDbStatusMsg] = useState<{ success: boolean; text: string; details?: any } | null>(null);

  // Form State
  const [billingEnabled, setBillingEnabled] = useState<boolean>(false);
  const [publishableKey, setPublishableKey] = useState<string>('');
  const [secretKey, setSecretKey] = useState<string>('');
  const [webhookSecret, setWebhookSecret] = useState<string>('');
  const [currency, setCurrency] = useState<string>('USD');
  const [tiers, setTiers] = useState<SaasTierConfig[]>([]);

  // Track advantage addition input per tier
  const [newAdvantageInput, setNewAdvantageInput] = useState<Record<string, string>>({});

  useEffect(() => {
    if (saasConfig) {
      setBillingEnabled(saasConfig.billing_enabled ?? false);
      setPublishableKey(saasConfig.stripe_publishable_key || '');
      setSecretKey(saasConfig.stripe_secret_key || '');
      setWebhookSecret(saasConfig.stripe_webhook_secret || '');
      setCurrency(saasConfig.currency || 'USD');
      setTiers(saasConfig.tiers || []);
      setLoading(false);
    }
  }, [saasConfig]);

  const checkHealthDb = async () => {
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      if (data.database) {
        if (data.database.connected && !data.database.using_placeholder) {
          setDbStatusMsg({
            success: true,
            text: `PostgreSQL Live Database Connected! (Host: ${data.database.raw_host})`
          });
        } else if (data.database.using_placeholder) {
          setDbStatusMsg({
            success: false,
            text: 'Current DATABASE_URL is using dummy placeholder (host.neon.tech).'
          });
        }
      }
    } catch {}
  };

  const handleTestDbUrl = async () => {
    if (!dbUrlInput || !dbUrlInput.trim()) {
      toast.error('Please enter a PostgreSQL database connection string', 'Input Required');
      return;
    }
    setTestingDb(true);
    setDbStatusMsg(null);
    try {
      const res = await fetch('/api/admin/test-db-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: dbUrlInput })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setDbStatusMsg({
          success: true,
          text: `Success! Connected to database '${data.details?.db_name || 'neondb'}' at ${data.details?.current_time}`,
          details: data.details
        });
        toast.success('Database connection test successful!', 'Connected');
      } else {
        setDbStatusMsg({ success: false, text: data.error || 'Connection failed' });
        toast.error(data.error || 'Failed to connect to database', 'Connection Failed');
      }
    } catch (err: any) {
      setDbStatusMsg({ success: false, text: err.message || 'Connection error' });
      toast.error(err.message || 'Error connecting to database', 'Error');
    } finally {
      setTestingDb(false);
    }
  };

  const handleSaveDbUrl = async () => {
    if (!dbUrlInput || !dbUrlInput.trim()) {
      toast.error('Please enter a PostgreSQL database connection string', 'Input Required');
      return;
    }
    setSavingDb(true);
    try {
      const res = await fetch('/api/admin/save-db-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: dbUrlInput })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setDbStatusMsg({
          success: true,
          text: '✓ Live DATABASE_URL verified and active in application process environment!'
        });
        toast.success('Real DATABASE_URL saved and activated!', 'Database Active');
      } else {
        toast.error(data.error || 'Failed to save database URL', 'Error');
      }
    } catch (err: any) {
      toast.error(err.message || 'Error saving database URL', 'Error');
    } finally {
      setSavingDb(false);
    }
  };

  const loadConfig = async () => {
    setLoading(true);
    try {
      const cfg = await refreshConfig();
      if (cfg) {
        setBillingEnabled(cfg.billing_enabled ?? false);
        setPublishableKey(cfg.stripe_publishable_key || '');
        setSecretKey(cfg.stripe_secret_key || '');
        setWebhookSecret(cfg.stripe_webhook_secret || '');
        setCurrency(cfg.currency || 'USD');
        setTiers(cfg.tiers || []);
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to load SaaS pricing configuration', 'Error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const payload: SaasConfig = {
        billing_enabled: billingEnabled,
        stripe_publishable_key: publishableKey,
        stripe_secret_key: secretKey,
        stripe_webhook_secret: webhookSecret,
        currency,
        tiers
      };

      const res = await updateConfig(payload, userToken);
      toast.success(res.message || 'SaaS Pricing and Stripe settings saved to central database!', 'Pricing Updated');
      if (res.config) {
        setTiers(res.config.tiers);
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to update SaaS configuration', 'Error');
    } finally {
      setSaving(false);
    }
  };

  // Tier Editing Handlers
  const handleTierPriceChange = (tierId: string, field: 'monthly_price' | 'annual_price' | 'transaction_fee_percent', val: number) => {
    setTiers((prev) =>
      prev.map((t) => (t.id === tierId ? { ...t, [field]: Math.max(0, val) } : t))
    );
  };

  const handleTierTextChange = (tierId: string, field: 'name' | 'badge' | 'description', val: string) => {
    setTiers((prev) =>
      prev.map((t) => (t.id === tierId ? { ...t, [field]: val } : t))
    );
  };

  const handleToggleTierActive = (tierId: string) => {
    setTiers((prev) =>
      prev.map((t) => (t.id === tierId ? { ...t, active: !t.active } : t))
    );
  };

  const handleAddAdvantage = (tierId: string) => {
    const text = (newAdvantageInput[tierId] || '').trim();
    if (!text) return;

    setTiers((prev) =>
      prev.map((t) => {
        if (t.id === tierId) {
          return { ...t, advantages: [...t.advantages, text] };
        }
        return t;
      })
    );

    setNewAdvantageInput((prev) => ({ ...prev, [tierId]: '' }));
    toast.info(`Added advantage to tier`, 'Advantage Added');
  };

  const handleRemoveAdvantage = (tierId: string, index: number) => {
    setTiers((prev) =>
      prev.map((t) => {
        if (t.id === tierId) {
          const nextAdv = [...t.advantages];
          nextAdv.splice(index, 1);
          return { ...t, advantages: nextAdv };
        }
        return t;
      })
    );
  };

  const webhookUrl = `${window.location.origin}/api/webhooks/stripe`;

  return (
    <div className="space-y-6 text-slate-900">
      
      {/* HEADER BANNER */}
      <div className="bg-slate-950 border border-slate-800 text-white rounded-2xl p-6 shadow-2xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-emerald-600/10 via-indigo-500/5 to-transparent pointer-events-none" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono font-bold uppercase tracking-widest flex items-center gap-1">
                <DollarSign className="w-3 h-3 text-emerald-400" />
                <span>Global SaaS Monetization</span>
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-widest border ${
                billingEnabled
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
              }`}>
                {billingEnabled ? '● Live Paid Engine' : '○ Free Beta Mode'}
              </span>
            </div>
            <h2 className="text-2xl font-extrabold text-white mt-2 tracking-tight flex items-center gap-2">
              <CreditCard className="w-6 h-6 text-emerald-400" />
              <span>SaaS Tier Pricing & Stripe Integration</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Configure 3 custom SaaS tiers, define tier advantages, and easily connect Stripe secret payment keys to activate automated monthly subscriptions & inter-coop settlement fees.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleSave}
              disabled={saving || loading}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition-all shadow-lg flex items-center gap-2 shrink-0 cursor-pointer"
            >
              <Save className="w-4 h-4 text-slate-950" />
              <span>{saving ? 'Saving Config...' : 'Save & Deploy Pricing'}</span>
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl shadow-xs space-y-3">
          <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin mx-auto" />
          <p className="text-xs text-slate-500 font-medium">Fetching global SaaS pricing configuration & Stripe setup...</p>
        </div>
      ) : (
        <div className="space-y-6">
          
          {/* SECTION 0: LIVE POSTGRESQL DATABASE & SECRETS CONFIGURATION */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl text-white space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Database className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-base font-extrabold text-white">Live PostgreSQL Connection &amp; Secrets Config</h3>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Connect your real Neon PostgreSQL database URL (<code className="text-indigo-400 font-mono">DATABASE_URL</code>). Tested &amp; updated live in process memory and environment configuration.
                </p>
              </div>

              {dbStatusMsg && (
                <div className={`px-3.5 py-1.5 rounded-full border text-xs font-mono font-bold shrink-0 ${
                  dbStatusMsg.success
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                }`}>
                  {dbStatusMsg.success ? '✓ Live PostgreSQL Connected' : '⚠️ Placeholder Host Detected'}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-300">
                Neon Connection String (<code className="text-indigo-400 font-mono">DATABASE_URL</code>)
              </label>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={dbUrlInput}
                  onChange={(e) => setDbUrlInput(e.target.value)}
                  placeholder="postgresql://user:pass@ep-cool-flower-12345.us-east-2.aws.neon.tech/neondb?sslmode=require"
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono font-medium text-emerald-300 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                />

                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={testingDb || !dbUrlInput}
                    onClick={handleTestDbUrl}
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase tracking-wider disabled:opacity-50 transition-all flex items-center gap-1.5"
                  >
                    <Server className="w-4 h-4" />
                    <span>{testingDb ? 'Testing...' : 'Test Connection'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={savingDb || !dbUrlInput}
                    onClick={handleSaveDbUrl}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider disabled:opacity-50 transition-all flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{savingDb ? 'Activating...' : 'Activate & Save URL'}</span>
                  </button>
                </div>
              </div>

              {dbStatusMsg && (
                <div className={`p-3 rounded-xl border text-xs font-mono ${
                  dbStatusMsg.success
                    ? 'bg-emerald-950/60 border-emerald-800 text-emerald-300'
                    : 'bg-amber-950/60 border-amber-800 text-amber-300'
                }`}>
                  {dbStatusMsg.text}
                </div>
              )}
            </div>
          </div>

          {/* SECTION 1: MASTER BILLING ENGINE & STRIPE KEYS MANAGEMENT */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Key className="w-5 h-5 text-indigo-600" />
                  <span>Stripe Payment Gateway & Billing Mode</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter your Stripe API keys below. Toggle the Billing Engine to switch between Free Beta and Live Subscriptions.
                </p>
              </div>

              {/* Master Billing Engine Toggle Switch */}
              <div className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200 shrink-0">
                <span className="text-xs font-bold text-slate-700">Billing Mode:</span>
                <button
                  type="button"
                  onClick={() => setBillingEnabled(!billingEnabled)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                    billingEnabled ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      billingEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
                <span className={`text-xs font-mono font-extrabold ${billingEnabled ? 'text-emerald-600' : 'text-slate-500'}`}>
                  {billingEnabled ? 'ACTIVE' : 'FREE BETA'}
                </span>
              </div>
            </div>

            {/* Active Status Info Banner */}
            <div className={`p-4 rounded-xl border text-xs flex items-start gap-3 ${
              billingEnabled
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}>
              {billingEnabled ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <strong className="font-bold">
                  {billingEnabled
                    ? 'Live SaaS Subscription Engine is ACTIVE'
                    : 'App running in Free Beta Mode (No charges billed)'}
                </strong>
                <p className="text-[11px] leading-relaxed">
                  {billingEnabled
                    ? 'New partners enrolling in store hubs will be directed to Stripe checkout based on their selected tier price ($149, $399, or $899/mo). Predefined advantages are active.'
                    : 'Store hubs and partner accounts operate with full access to all tier advantages at zero cost. Toggle to Active when you are ready to collect payments.'}
                </p>
              </div>
            </div>

            {/* Stripe Keys Form Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Stripe Publishable Key */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>Stripe Publishable Key</span>
                  <span className="text-[10px] text-slate-400 font-mono">pk_live_... or pk_test_...</span>
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={publishableKey}
                    onChange={(e) => setPublishableKey(e.target.value)}
                    placeholder="pk_test_51OddCoopDemo..."
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-indigo-500 font-medium"
                  />
                </div>
              </div>

              {/* Stripe Secret Key */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>Stripe Secret Key</span>
                  <span className="text-[10px] text-slate-400 font-mono">sk_live_... or sk_test_...</span>
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type={showSecretKey ? 'text' : 'password'}
                    value={secretKey}
                    onChange={(e) => setSecretKey(e.target.value)}
                    placeholder="sk_test_51OddCoopDemo..."
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-indigo-500 font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecretKey(!showSecretKey)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showSecretKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Stripe Webhook Signing Secret */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>Webhook Signing Secret</span>
                  <span className="text-[10px] text-slate-400 font-mono">whsec_...</span>
                </label>
                <div className="relative">
                  <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={webhookSecret}
                    onChange={(e) => setWebhookSecret(e.target.value)}
                    placeholder="whsec_OddCoopDemo..."
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-indigo-500 font-medium"
                  />
                </div>
              </div>

              {/* Billing Currency */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">Billing Currency</label>
                <div className="relative">
                  <DollarSign className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="USD">USD ($) - United States Dollar</option>
                    <option value="CAD">CAD ($) - Canadian Dollar</option>
                    <option value="EUR">EUR (€) - Euro</option>
                    <option value="GBP">GBP (£) - British Pound</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Webhook Endpoint Helper Box */}
            <div className="p-3.5 rounded-xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <span className="text-[10px] text-emerald-400 font-mono font-bold uppercase tracking-wider block">Stripe Event Webhook URL</span>
                <code className="text-slate-200 font-mono text-[11px]">{webhookUrl}</code>
              </div>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(webhookUrl);
                  setCopiedWebhook(true);
                  setTimeout(() => setCopiedWebhook(false), 2000);
                  toast.info('Stripe Webhook URL copied to clipboard!', 'URL Copied');
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors border border-slate-700 shrink-0 self-start sm:self-center"
              >
                <Copy className="w-3.5 h-3.5 text-emerald-400" />
                <span>{copiedWebhook ? 'Copied!' : 'Copy Webhook URL'}</span>
              </button>
            </div>
          </div>

          {/* SECTION 2: EDITABLE 5-TIER SAAS PRICING CARDS WITH PREDEFINED ADVANTAGES */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-emerald-600" />
                  <span>5-Tier Co-Op Membership Structure & Feature Control</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Customize prices, pilot discounts, deposit requirements, expert hours, and custody flags for each tier. Changes go live immediately upon saving.
                </p>
              </div>

              <span className="px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold font-mono">
                5 Co-Op Tiers Configured
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {tiers.map((tier, tIdx) => {
                const isPro = tier.id === 'pro';
                const isEnterprise = tier.id === 'enterprise';

                return (
                  <div
                    key={tier.id}
                    className={`rounded-2xl border p-6 flex flex-col justify-between space-y-5 transition-all relative ${
                      isPro
                        ? 'bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-950 border-indigo-500/50 text-white shadow-xl ring-2 ring-indigo-500/30'
                        : isEnterprise
                        ? 'bg-slate-900 border-slate-800 text-white shadow-lg'
                        : 'bg-white border-slate-200 text-slate-900 shadow-xs'
                    }`}
                  >
                    {/* Badge */}
                    <div className="flex items-center justify-between">
                      <span
                        className={`px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider ${
                          isPro
                            ? 'bg-indigo-500/30 text-indigo-300 border border-indigo-500/40'
                            : isEnterprise
                            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {tier.badge || tier.name}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleToggleTierActive(tier.id)}
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border transition-colors ${
                          tier.active
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                            : 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                        }`}
                      >
                        {tier.active ? 'Active' : 'Inactive'}
                      </button>
                    </div>

                    {/* Tier Name & Description */}
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={tier.name}
                        onChange={(e) => handleTierTextChange(tier.id, 'name', e.target.value)}
                        className={`w-full text-lg font-extrabold bg-transparent border-b pb-1 focus:outline-none ${
                          isPro || isEnterprise
                            ? 'text-white border-slate-700 focus:border-emerald-400'
                            : 'text-slate-900 border-slate-200 focus:border-indigo-600'
                        }`}
                      />

                      <textarea
                        value={tier.description}
                        onChange={(e) => handleTierTextChange(tier.id, 'description', e.target.value)}
                        rows={2}
                        className={`w-full text-xs p-2 rounded-xl focus:outline-none resize-none ${
                          isPro || isEnterprise
                            ? 'bg-slate-950/80 text-slate-300 border border-slate-800 focus:border-indigo-500'
                            : 'bg-slate-50 text-slate-600 border border-slate-200 focus:border-indigo-500'
                        }`}
                      />
                    </div>

                    {/* Pricing Config Fields */}
                    <div className={`p-4 rounded-xl border space-y-3 ${
                      isPro || isEnterprise
                        ? 'bg-slate-950/90 border-slate-800'
                        : 'bg-slate-50 border-slate-200'
                    }`}>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1 ${
                            isPro || isEnterprise ? 'text-slate-400' : 'text-slate-500'
                          }`}>
                            Monthly ($)
                          </label>
                          <div className="relative">
                            <span className="absolute left-2.5 top-2 text-xs font-mono font-bold">$</span>
                            <input
                              type="number"
                              value={tier.monthly_price}
                              onChange={(e) => handleTierPriceChange(tier.id, 'monthly_price', parseFloat(e.target.value) || 0)}
                              className={`w-full pl-6 pr-2 py-1.5 rounded-lg text-sm font-extrabold font-mono focus:outline-none ${
                                isPro || isEnterprise
                                  ? 'bg-slate-900 text-emerald-400 border border-slate-700'
                                  : 'bg-white text-emerald-700 border border-slate-200'
                              }`}
                            />
                          </div>
                        </div>

                        <div>
                          <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1 ${
                            isPro || isEnterprise ? 'text-slate-400' : 'text-slate-500'
                          }`}>
                            Annual ($/mo)
                          </label>
                          <div className="relative">
                            <span className="absolute left-2.5 top-2 text-xs font-mono font-bold">$</span>
                            <input
                              type="number"
                              value={tier.annual_price}
                              onChange={(e) => handleTierPriceChange(tier.id, 'annual_price', parseFloat(e.target.value) || 0)}
                              className={`w-full pl-6 pr-2 py-1.5 rounded-lg text-sm font-extrabold font-mono focus:outline-none ${
                                isPro || isEnterprise
                                  ? 'bg-slate-900 text-indigo-300 border border-slate-700'
                                  : 'bg-white text-indigo-700 border border-slate-200'
                              }`}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Settlement Royalty % */}
                      <div>
                        <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1 ${
                          isPro || isEnterprise ? 'text-slate-400' : 'text-slate-500'
                        }`}>
                          Inter-Coop Settlement Fee (%)
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            step="0.1"
                            value={tier.transaction_fee_percent}
                            onChange={(e) => handleTierPriceChange(tier.id, 'transaction_fee_percent', parseFloat(e.target.value) || 0)}
                            className={`w-full pl-3 pr-7 py-1.5 rounded-lg text-xs font-mono font-bold focus:outline-none ${
                              isPro || isEnterprise
                                ? 'bg-slate-900 text-cyan-300 border border-slate-700'
                                : 'bg-white text-cyan-700 border border-slate-200'
                            }`}
                          />
                          <span className="absolute right-3 top-2 text-xs font-mono font-bold">%</span>
                        </div>
                      </div>
                    </div>

                    {/* Predefined Advantages List */}
                    <div className="space-y-3 flex-1">
                      <div className="flex items-center justify-between border-b pb-2 border-slate-700/50">
                        <span className={`text-xs font-bold uppercase tracking-wider ${
                          isPro || isEnterprise ? 'text-slate-300' : 'text-slate-700'
                        }`}>
                          Predefined Tier Advantages
                        </span>
                        <span className="text-[10px] font-mono text-emerald-400 font-bold">
                          {tier.advantages.length} Live Features
                        </span>
                      </div>

                      <ul className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {tier.advantages.map((adv, aIdx) => (
                          <li
                            key={aIdx}
                            className={`p-2 rounded-xl text-xs flex items-start justify-between gap-2 border ${
                              isPro || isEnterprise
                                ? 'bg-slate-950/60 border-slate-800 text-slate-200'
                                : 'bg-slate-50 border-slate-200 text-slate-800'
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                              <span className="leading-tight">{adv}</span>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveAdvantage(tier.id, aIdx)}
                              className="text-slate-400 hover:text-rose-400 transition-colors shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>

                      {/* Add Advantage Input */}
                      <div className="flex items-center gap-2 pt-2">
                        <input
                          type="text"
                          value={newAdvantageInput[tier.id] || ''}
                          onChange={(e) =>
                            setNewAdvantageInput({ ...newAdvantageInput, [tier.id]: e.target.value })
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddAdvantage(tier.id);
                            }
                          }}
                          placeholder="Add new tier feature..."
                          className={`flex-1 px-3 py-1.5 rounded-xl text-xs focus:outline-none ${
                            isPro || isEnterprise
                              ? 'bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:border-emerald-400'
                              : 'bg-slate-100 border border-slate-200 text-slate-900 placeholder-slate-400 focus:border-indigo-600'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => handleAddAdvantage(tier.id)}
                          className="p-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors font-bold shrink-0 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Live Status Indicator */}
                    <div className={`p-3 rounded-xl border text-[11px] font-mono flex items-center justify-between ${
                      billingEnabled && tier.monthly_price > 0
                        ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
                        : 'bg-slate-950/40 border-slate-800 text-slate-400'
                    }`}>
                      <span>Status:</span>
                      <strong className="font-bold">
                        {billingEnabled && tier.monthly_price > 0
                          ? `LIVE ($${tier.monthly_price}/mo)`
                          : 'FREE BETA ACTIVE'}
                      </strong>
                    </div>

                  </div>
                );
              })}
            </div>
          </div>

          {/* SAVE BUTTON BANNER AT BOTTOM */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-emerald-500" />
              <div className="text-xs">
                <strong className="font-bold text-slate-900 block">Ready to deploy changes?</strong>
                <span className="text-slate-500">
                  Saving will update live tier advantages and Stripe key connections across all partner onboarding portals.
                </span>
              </div>
            </div>

            <button
              onClick={handleSave}
              disabled={saving || loading}
              className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider transition-all shadow-lg flex items-center gap-2 cursor-pointer shrink-0"
            >
              <Save className="w-4 h-4 text-slate-950" />
              <span>{saving ? 'Deploying Changes...' : 'Save & Publish SaaS Pricing'}</span>
            </button>
          </div>

        </div>
      )}

    </div>
  );
};
