import React, { useState, useEffect } from 'react';
import { useToast } from '../context/ToastContext.js';
import { Tenant, Partner, Driver, AdminStats } from '../types.js';
import {
  ShieldAlert,
  Building,
  Truck,
  DollarSign,
  Activity,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Sliders,
  Users,
  Plus,
  Clock,
  Check,
  X,
  MapPin,
  Sparkles,
  ShieldCheck,
  Globe,
  Eye,
  Layers,
  FileText,
  CreditCard,
  Database
} from 'lucide-react';
import { DeviceSeederModal } from './DeviceSeederModal.js';
import {
  fetchAdminStats,
  fetchAdminPartners,
  updatePartnerStanding,
  fetchAdminCoops,
  createAdminCoop,
  updateCoopStatus,
  connectTenantCustomDomain
} from '../lib/api.js';
import { CorridorMapOverview } from './CorridorMapOverview.js';
import { GlobalStoreAdminMonitor } from './GlobalStoreAdminMonitor.js';
import { GoogleFormsIntegration } from './GoogleFormsIntegration.js';
import { GlobalOrderOverview } from './GlobalOrderOverview.js';
import { SaaSAdminPricing } from './SaaSAdminPricing.js';
import { NetworkHealthSummary } from './NetworkHealthSummary.js';
import { WebsiteCmsEditor } from './WebsiteCmsEditor.js';

interface AdminPanelProps {
  userToken: string;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({ userToken }) => {
  const toast = useToast();
  const [adminTab, setAdminTab] = useState<'network_health' | 'website_cms' | 'coops' | 'map' | 'orders_overview' | 'global_monitor' | 'saas_pricing' | 'partners' | 'forms'>('network_health');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [coops, setCoops] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(false);
  const [coopFilter, setCoopFilter] = useState<'all' | 'staging' | 'active' | 'declined'>('all');

  // Standing edit modal
  const [editingPartner, setEditingPartner] = useState<Partner | null>(null);
  const [newStanding, setNewStanding] = useState<'good' | 'probation' | 'suspended'>('good');
  const [newStrikes, setNewStrikes] = useState<number>(0);

  // New Coop Modal
  const [showAddCoopModal, setShowAddCoopModal] = useState(false);
  const [showDeviceSeederModal, setShowDeviceSeederModal] = useState(false);
  const [newCoopForm, setNewCoopForm] = useState({
    name: '',
    code: '',
    market: '',
    corridor: '',
    brand_color: '#06B6D4',
    logo_letter: 'S',
    contact_email: '',
    phone: '',
    hub_zip: '84101',
    logistics_provider: 'BuybackNetwork' as 'BuybackNetwork' | 'LocalCourier'
  });
  const [addCoopError, setAddCoopError] = useState<string | null>(null);
  const [addCoopLoading, setAddCoopLoading] = useState(false);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const statsRes = await fetchAdminStats(userToken);
      setStats(statsRes.stats);

      const partRes = await fetchAdminPartners(userToken);
      setPartners(partRes.partners);

      const coopRes = await fetchAdminCoops(userToken);
      setCoops(coopRes.coops);
    } catch (err) {
      console.error('Failed to load admin panel:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [userToken]);

  const handleUpdateStandingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPartner) return;
    try {
      await updatePartnerStanding(
        editingPartner.id,
        { standing: newStanding, late_payment_strikes: newStrikes },
        userToken
      );
      setEditingPartner(null);
      loadAdminData();
      toast.success(`Partner standing updated to ${newStanding.toUpperCase()}`, 'Standing Updated');
    } catch (err: any) {
      toast.error(err.message || 'Failed to update partner standing', 'Error');
    }
  };

  const handleCreateCoopSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddCoopError(null);
    setAddCoopLoading(true);
    try {
      const res = await createAdminCoop(newCoopForm, userToken);
      setShowAddCoopModal(false);
      setNewCoopForm({
        name: '',
        code: '',
        market: '',
        corridor: '',
        brand_color: '#06B6D4',
        logo_letter: 'S',
        contact_email: '',
        phone: '',
        hub_zip: '84101',
        logistics_provider: 'LocalCourier'
      });
      await loadAdminData();
      toast.success(res.message || 'New Coop created in STAGING status!', 'Coop Created');
    } catch (err: any) {
      setAddCoopError(err.message || 'Failed to create coop');
      toast.error(err.message || 'Failed to create coop', 'Error');
    } finally {
      setAddCoopLoading(false);
    }
  };

  const handleCoopStatusChange = async (coopId: string, newStatus: Tenant['status']) => {
    try {
      await updateCoopStatus(coopId, newStatus, userToken);
      await loadAdminData();
      toast.success(`Coop status updated to ${newStatus.toUpperCase()}`, 'Status Changed');
    } catch (err: any) {
      toast.error(err.message || 'Failed to update coop status', 'Error');
    }
  };

  const handleConnectDomain = async (coopId: string, customDomain: string) => {
    try {
      await connectTenantCustomDomain(coopId, customDomain, userToken);
      await loadAdminData();
      toast.success(`Custom domain ${customDomain} successfully bound!`, 'Domain Connected');
    } catch (err: any) {
      toast.error(err.message || 'Failed to bind custom domain', 'Error');
    }
  };

  const filteredCoops = coops.filter((c) => {
    if (coopFilter === 'all') return true;
    return c.status === coopFilter;
  });

  const stagingCoopsCount = coops.filter((c) => c.status === 'staging').length;

  return (
    <div className="space-y-8 text-slate-900">
      
      {/* ADMIN HEADER */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-indigo-600" />
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">OddCoop (OddCoop.com) SaaS Admin Panel</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            System-wide oversight across tenant coops, staging approvals, partner standings, risk enforcement, and overage billing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setShowDeviceSeederModal(true)}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-all shadow-xs flex items-center gap-1.5 uppercase tracking-wider border border-slate-700"
          >
            <Database className="w-4 h-4 text-indigo-400" />
            <span>Bulk Seed Devices</span>
          </button>

          <button
            onClick={() => setShowAddCoopModal(true)}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-all shadow-xs flex items-center gap-1.5 uppercase tracking-wider"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Coop</span>
          </button>

          <button
            onClick={loadAdminData}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 border border-slate-200 flex items-center gap-1.5 transition-all uppercase tracking-wider"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* METRICS GRID */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-1.5 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Monthly Recurring Revenue</span>
            <div className="text-2xl font-extrabold font-mono text-emerald-600">${stats.monthly_recurring_revenue}</div>
            <div className="text-[10px] text-slate-500 font-mono">ARR: ${(stats.monthly_recurring_revenue * 12).toLocaleString()}</div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-1.5 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Total Buyback Volume</span>
            <div className="text-2xl font-extrabold font-mono text-slate-900">${stats.completed_payouts_volume.toLocaleString()}</div>
            <div className="text-[10px] text-slate-500 font-sans">{stats.total_orders} total orders processed</div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-1.5 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Coop Hub Network</span>
            <div className="text-2xl font-extrabold font-mono text-indigo-600">{coops.length} Hubs</div>
            <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
              <span className="text-emerald-600 font-bold">{coops.filter((c) => c.status === 'active').length} Active</span>
              <span>•</span>
              <span className="text-amber-600 font-bold">{stagingCoopsCount} Staging</span>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-1.5 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Partner Standing Risk</span>
            <div className="flex items-center gap-2 text-xs font-bold pt-1">
              <span className="text-emerald-700">{stats.standing_breakdown.good} Good</span>
              <span className="text-slate-300">•</span>
              <span className="text-amber-700">{stats.standing_breakdown.probation} Prob</span>
              <span className="text-slate-300">•</span>
              <span className="text-rose-700">{stats.standing_breakdown.suspended} Susp</span>
            </div>
            <div className="text-[10px] text-slate-500">Auto-enforced on late payments</div>
          </div>
        </div>
      )}

      {/* ADMIN SUB-NAV NAVIGATION TABS */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto scrollbar-none whitespace-nowrap -mx-1 px-1 py-1">
        <button
          onClick={() => setAdminTab('network_health')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 uppercase tracking-wider shrink-0 min-h-[42px] ${
            adminTab === 'network_health'
              ? 'bg-slate-900 text-emerald-400 border border-emerald-500/40 shadow-xs'
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <Activity className="w-4 h-4 text-emerald-500 animate-pulse" />
          <span>Network Health & Telemetry</span>
        </button>

        <button
          onClick={() => setAdminTab('website_cms')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 uppercase tracking-wider shrink-0 min-h-[42px] ${
            adminTab === 'website_cms'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <Globe className="w-4 h-4 text-amber-400" />
          <span>Website CMS & Branding</span>
        </button>

        <button
          onClick={() => setAdminTab('coops')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 uppercase tracking-wider shrink-0 min-h-[42px] ${
            adminTab === 'coops'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <Building className="w-4 h-4" />
          <span>Coop Directory ({stagingCoopsCount} Staging)</span>
        </button>

        <button
          onClick={() => setAdminTab('map')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 uppercase tracking-wider shrink-0 min-h-[42px] ${
            adminTab === 'map'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <Globe className="w-4 h-4 text-cyan-400" />
          <span>Corridor Map & Domains</span>
        </button>

        <button
          onClick={() => setAdminTab('orders_overview')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 uppercase tracking-wider shrink-0 min-h-[42px] ${
            adminTab === 'orders_overview'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <Layers className="w-4 h-4 text-indigo-400" />
          <span>Global Orders</span>
        </button>

        <button
          onClick={() => setAdminTab('global_monitor')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 uppercase tracking-wider shrink-0 min-h-[42px] ${
            adminTab === 'global_monitor'
              ? 'bg-slate-900 text-cyan-300 border border-cyan-500/40 shadow-xs'
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <Eye className="w-4 h-4 text-cyan-400" />
          <span>Store Monitor</span>
        </button>

        <button
          onClick={() => setAdminTab('saas_pricing')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 uppercase tracking-wider shrink-0 min-h-[42px] ${
            adminTab === 'saas_pricing'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <CreditCard className="w-4 h-4 text-emerald-400" />
          <span>SaaS & Stripe Tiers</span>
        </button>

        <button
          onClick={() => setAdminTab('partners')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 uppercase tracking-wider shrink-0 min-h-[42px] ${
            adminTab === 'partners'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Partner Standings</span>
        </button>

        <button
          onClick={() => setAdminTab('forms')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 uppercase tracking-wider shrink-0 min-h-[42px] ${
            adminTab === 'forms'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Google Forms</span>
        </button>
      </div>

      {/* VIEW TAB 0: NETWORK HEALTH SUMMARY */}
      {adminTab === 'network_health' && (
        <NetworkHealthSummary userToken={userToken} />
      )}

      {/* VIEW TAB 0.5: WEBSITE CMS & BRANDING */}
      {adminTab === 'website_cms' && (
        <WebsiteCmsEditor userToken={userToken} />
      )}

      {/* VIEW TAB 1: COOPS DIRECTORY & STAGING */}
      {adminTab === 'coops' && (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Building className="w-5 h-5 text-indigo-600" />
              <span>Coop Network Directory & Staging Verification</span>
              {stagingCoopsCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold animate-pulse">
                  {stagingCoopsCount} Pending Verification
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              All newly created coops are placed in <strong className="text-amber-700 font-semibold">Staging</strong> for administrator review before activation.
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => setCoopFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                coopFilter === 'all' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({coops.length})
            </button>
            <button
              onClick={() => setCoopFilter('staging')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 ${
                coopFilter === 'staging' ? 'bg-amber-500 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="w-3 h-3" />
              <span>Staging ({coops.filter((c) => c.status === 'staging').length})</span>
            </button>
            <button
              onClick={() => setCoopFilter('active')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                coopFilter === 'active' ? 'bg-white text-emerald-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Active ({coops.filter((c) => c.status === 'active').length})
            </button>
            <button
              onClick={() => setCoopFilter('declined')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                coopFilter === 'declined' ? 'bg-white text-rose-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Declined ({coops.filter((c) => c.status === 'declined').length})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
          {filteredCoops.map((coop) => (
            <div
              key={coop.id}
              className={`p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-4 ${
                coop.status === 'staging'
                  ? 'bg-amber-50/50 border-amber-300 shadow-xs ring-2 ring-amber-400/20'
                  : coop.status === 'active'
                  ? 'bg-white border-slate-200 hover:border-slate-300'
                  : 'bg-slate-50 border-slate-200 opacity-75'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center space-x-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold italic shrink-0"
                      style={{ backgroundColor: coop.brand_color }}
                    >
                      {coop.logo_letter}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 leading-tight">{coop.name}</h4>
                      <span className="text-[10px] font-mono font-bold text-slate-500 uppercase">Code: {coop.code}</span>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                      coop.status === 'active'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : coop.status === 'staging'
                        ? 'bg-amber-100 text-amber-800 border border-amber-300 animate-pulse'
                        : coop.status === 'declined'
                        ? 'bg-rose-100 text-rose-800 border border-rose-300'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {coop.status === 'staging' && <Clock className="w-3 h-3 text-amber-600" />}
                    {coop.status === 'active' && <Check className="w-3 h-3 text-emerald-600" />}
                    {coop.status.toUpperCase()}
                  </span>
                </div>

                <div className="text-xs space-y-1 bg-white/80 p-3 rounded-xl border border-slate-200/80">
                  <div className="text-slate-700 font-semibold flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span className="truncate">{coop.market}</span>
                  </div>
                  <div className="text-slate-500 text-[11px]">Corridor: {coop.corridor}</div>
                  <div className="text-slate-500 text-[11px] font-mono">Contact: {coop.contact_email}</div>
                  <div className="text-slate-500 text-[11px] font-mono">Phone: {coop.phone}</div>
                </div>
              </div>

              {/* ACTION BUTTONS FOR COOPS */}
              <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between gap-2">
                {coop.status === 'staging' ? (
                  <>
                    <button
                      onClick={() => handleCoopStatusChange(coop.id, 'active')}
                      className="flex-1 py-1.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1 shadow-xs transition-all uppercase tracking-wider"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      onClick={() => handleCoopStatusChange(coop.id, 'declined')}
                      className="flex-1 py-1.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-1 transition-all uppercase tracking-wider"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Decline</span>
                    </button>
                  </>
                ) : (
                  <div className="w-full flex items-center justify-between text-xs">
                    <span className="text-[11px] text-slate-500">Status Governance:</span>
                    <select
                      value={coop.status}
                      onChange={(e) => handleCoopStatusChange(coop.id, e.target.value as Tenant['status'])}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-300 font-bold text-slate-800 text-xs focus:bg-white focus:outline-none"
                    >
                      <option value="active">Active</option>
                      <option value="staging">Staging</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="declined">Declined</option>
                    </select>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
      )}

      {/* VIEW TAB 2: INTERACTIVE CORRIDOR MAP & CUSTOM DOMAINS */}
      {adminTab === 'map' && (
        <CorridorMapOverview
          coops={coops}
          onConnectDomain={handleConnectDomain}
        />
      )}

      {/* VIEW TAB: GLOBAL ORDER OVERVIEW DASHBOARD */}
      {adminTab === 'orders_overview' && (
        <GlobalOrderOverview
          tenants={coops}
          partners={partners}
          userToken={userToken}
        />
      )}

      {/* VIEW TAB 3: GLOBAL READ-ONLY STORE MONITOR */}
      {adminTab === 'global_monitor' && (
        <GlobalStoreAdminMonitor userToken={userToken} />
      )}

      {/* VIEW TAB: SAAS PRICING & STRIPE INTEGRATION CONFIG */}
      {adminTab === 'saas_pricing' && (
        <SaaSAdminPricing userToken={userToken} />
      )}

      {/* VIEW TAB 4: PARTNER DIRECTORY & STANDING OVERRIDE */}
      {(adminTab === 'partners' || adminTab === 'coops') && (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-3">
          <Building className="w-4 h-4 text-indigo-600" />
          <span>Partner Directory & Standing Governance</span>
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
              <tr>
                <th className="p-3">Partner Company</th>
                <th className="p-3">Coop Region</th>
                <th className="p-3">SaaS Plan</th>
                <th className="p-3">Standing Status</th>
                <th className="p-3">Late Strikes</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {partners.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/80 transition-all">
                  <td className="p-3 font-bold text-slate-900">{p.company} ({p.email})</td>
                  <td className="p-3 font-mono font-bold text-indigo-600">{p.coop_id}</td>
                  <td className="p-3 font-medium text-slate-700">{p.plan}</td>
                  <td className="p-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase tracking-wider ${
                        p.standing === 'good'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : p.standing === 'probation'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {p.standing}
                    </span>
                  </td>
                  <td className="p-3 font-mono font-semibold">{p.late_payment_strikes}/3</td>
                  <td className="p-3 text-right">
                    <button
                      onClick={() => {
                        setEditingPartner(p);
                        setNewStanding(p.standing);
                        setNewStrikes(p.late_payment_strikes);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all uppercase tracking-wider shadow-xs"
                    >
                      Edit Standing
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* VIEW TAB 5: GOOGLE FORMS INTEGRATION */}
      {adminTab === 'forms' && (
        <GoogleFormsIntegration />
      )}

      {/* ADD NEW COOP MODAL */}
      {showAddCoopModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 p-6 space-y-5 text-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Building className="w-5 h-5 text-indigo-600" />
                  <span>Manually Add New Coop Hub</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  New coops are automatically placed into <strong className="text-amber-700 font-semibold">STAGING</strong> status for verification.
                </p>
              </div>
              <button
                onClick={() => setShowAddCoopModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {addCoopError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{addCoopError}</span>
              </div>
            )}

            <form onSubmit={handleCreateCoopSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Coop Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. OddCoop SLC - Greater Salt Lake Metro"
                    value={newCoopForm.name}
                    onChange={(e) => setNewCoopForm({ ...newCoopForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Region Code (Short Slug)</label>
                  <input
                    type="text"
                    placeholder="e.g. saltlake, sanantonio"
                    value={newCoopForm.code}
                    onChange={(e) => setNewCoopForm({ ...newCoopForm, code: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Market Description *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Salt Lake City, Provo, Orem, Ogden Metro"
                    value={newCoopForm.market}
                    onChange={(e) => setNewCoopForm({ ...newCoopForm, market: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Transit Corridor *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. I-15 Wasatch Front Corridor"
                    value={newCoopForm.corridor}
                    onChange={(e) => setNewCoopForm({ ...newCoopForm, corridor: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Brand Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={newCoopForm.brand_color}
                      onChange={(e) => setNewCoopForm({ ...newCoopForm, brand_color: e.target.value })}
                      className="w-9 h-9 p-0.5 rounded-lg border border-slate-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={newCoopForm.brand_color}
                      onChange={(e) => setNewCoopForm({ ...newCoopForm, brand_color: e.target.value })}
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-300 font-mono text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Logo Letter</label>
                  <input
                    type="text"
                    maxLength={2}
                    placeholder="U"
                    value={newCoopForm.logo_letter}
                    onChange={(e) => setNewCoopForm({ ...newCoopForm, logo_letter: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold uppercase text-center"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="(801) 438-9020"
                    value={newCoopForm.phone}
                    onChange={(e) => setNewCoopForm({ ...newCoopForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Hub Center ZIP Code (Mandatory 70-Mile Pickup Radius) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="84101"
                    value={newCoopForm.hub_zip}
                    onChange={(e) => setNewCoopForm({ ...newCoopForm, hub_zip: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                  />
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    The mandatory 70-mile pickup radius territory is calculated directly from this signup center ZIP.
                  </p>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Logistics Provider Integration *
                  </label>
                  <select
                    value={newCoopForm.logistics_provider}
                    onChange={(e) => setNewCoopForm({ ...newCoopForm, logistics_provider: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                  >
                    <option value="BuybackNetwork">Buyback Network Courier (Dedicated Fleet)</option>
                    <option value="LocalCourier">Local Co-op Independent Driver</option>
                  </select>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    All Buyback Network couriers are obligated to meet the mandatory 70-mile pickup radius requirement.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Dispatch Contact Email</label>
                <input
                  type="email"
                  placeholder="dispatch@slc.oddcoop.com"
                  value={newCoopForm.contact_email}
                  onChange={(e) => setNewCoopForm({ ...newCoopForm, contact_email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-medium"
                />
              </div>

              {/* LOGO SIZE RULES & SPECIFICATIONS */}
              <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-[11px] space-y-1">
                <div className="font-bold uppercase tracking-wider text-[10px] text-indigo-700">
                  Tenant Logo Directions & Size Rules:
                </div>
                <p>• <strong>Recommended Resolution:</strong> 256 x 256 pixels (1:1 square ratio, PNG/SVG/WebP under 500KB).</p>
                <p>• <strong>Rules Enforcement:</strong> All tenant logos are strictly framed inside a fixed <code className="font-mono bg-indigo-100 text-indigo-800 px-1 rounded">w-8 h-8 aspect-square object-contain</code> bounding box across header bars and courier checkouts. Improperly proportioned logos will be letterboxed without breaking container layout.</p>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Security Enforcement: Upon submission, this Coop will be initialized in <strong>Staging</strong>. You can verify and activate it from the Staging tab above.</span>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddCoopModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addCoopLoading}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-xs uppercase tracking-wider flex items-center gap-2"
                >
                  {addCoopLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Coop to Staging</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STANDING MODAL */}
      {editingPartner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 space-y-4 text-slate-900 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900">Override Standing: {editingPartner.company}</h3>

            <form onSubmit={handleUpdateStandingSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Standing Tier</label>
                <select
                  value={newStanding}
                  onChange={(e) => setNewStanding(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                >
                  <option value="good">Good (Full Privileges)</option>
                  <option value="probation">Probation (Warning Issued)</option>
                  <option value="suspended">Suspended (Cannot create new orders)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Late Payment Strikes Count</label>
                <input
                  type="number"
                  min="0"
                  max="5"
                  value={newStrikes}
                  onChange={(e) => setNewStrikes(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPartner(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-xs uppercase tracking-wider"
                >
                  Save Override
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DEVICE SEEDER MODAL */}
      <DeviceSeederModal
        isOpen={showDeviceSeederModal}
        onClose={() => setShowDeviceSeederModal(false)}
      />
    </div>
  );
};

