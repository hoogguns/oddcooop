import React, { useState, useEffect } from 'react';
import { NetworkHealthStats } from '../types.js';
import { fetchNetworkHealthStats } from '../lib/api.js';
import { useToast } from '../context/ToastContext.js';
import {
  Activity,
  Users,
  Building2,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
  MapPin,
  Smartphone,
  TrendingUp,
  Award,
  Zap,
  Globe,
  Truck,
  AlertTriangle,
  BarChart2,
  DollarSign,
  PieChart,
  Sliders,
  Layers,
  Sparkles
} from 'lucide-react';

interface NetworkHealthSummaryProps {
  userToken: string;
}

export const NetworkHealthSummary: React.FC<NetworkHealthSummaryProps> = ({ userToken }) => {
  const toast = useToast();
  const [loading, setLoading] = useState<boolean>(true);
  const [health, setHealth] = useState<NetworkHealthStats | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'corridors' | 'throughput' | 'partners'>('overview');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchNetworkHealthStats(userToken);
      if (res.health) {
        setHealth(res.health);
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to fetch network health stats', 'Health Error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // Auto refresh every 30 seconds for live network monitoring
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, [userToken]);

  if (loading && !health) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-xs space-y-3">
        <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin mx-auto" />
        <p className="text-xs text-slate-500 font-medium">Gathering nationwide network health metrics & verification throughput...</p>
      </div>
    );
  }

  if (!health) return null;

  const {
    active_partners_count,
    total_partners_count,
    standing_breakdown,
    plan_breakdown,
    active_corridors_count,
    total_corridors_count,
    corridors,
    device_throughput,
    fleet_summary
  } = health;

  return (
    <div className="space-y-6 text-slate-900">
      
      {/* NETWORK HEALTH HERO HEADER */}
      <div className="bg-slate-950 border border-slate-800 text-white rounded-2xl p-6 shadow-2xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-emerald-500/10 via-cyan-500/5 to-transparent pointer-events-none" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono font-bold uppercase tracking-widest flex items-center gap-1">
                <Activity className="w-3 h-3 text-emerald-400 animate-pulse" />
                <span>Live Network Diagnostics</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[10px] font-mono font-bold uppercase tracking-widest">
                Real-Time Sync Active
              </span>
            </div>

            <h2 className="text-2xl font-extrabold text-white mt-2 tracking-tight flex items-center gap-2">
              <Globe className="w-6 h-6 text-emerald-400" />
              <span>National Network Health & Corridor Throughput</span>
            </h2>

            <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Comprehensive real-time telemetry across active co-op partners, nationwide 70-mile doorstep pickup corridors, device verification pass rates, and hardware inspection throughput.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={loadData}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Refreshing...' : 'Refresh Health'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* THREE CORE METRICS CARDS (REQUESTED BY USER) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* CARD 1: TOTAL ACTIVE PARTNERS */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs relative overflow-hidden space-y-4 hover:border-emerald-300 transition-all">
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
              <Users className="w-6 h-6" />
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold uppercase tracking-wider">
              {Math.round((active_partners_count / Math.max(1, total_partners_count)) * 100)}% Good Standing
            </span>
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">Total Active Partners</span>
            <div className="text-3xl font-extrabold text-slate-900 font-mono mt-1 flex items-baseline gap-2">
              <span>{active_partners_count}</span>
              <span className="text-xs font-normal text-slate-500">/ {total_partners_count} Total Registered</span>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3 grid grid-cols-3 gap-2 text-center">
            <div className="p-2 rounded-lg bg-emerald-50/50">
              <span className="text-[10px] text-emerald-700 font-bold block uppercase">Good</span>
              <span className="text-sm font-extrabold text-emerald-800 font-mono">{standing_breakdown.good}</span>
            </div>
            <div className="p-2 rounded-lg bg-amber-50/50">
              <span className="text-[10px] text-amber-700 font-bold block uppercase">Probation</span>
              <span className="text-sm font-extrabold text-amber-800 font-mono">{standing_breakdown.probation}</span>
            </div>
            <div className="p-2 rounded-lg bg-rose-50/50">
              <span className="text-[10px] text-rose-700 font-bold block uppercase">Suspended</span>
              <span className="text-sm font-extrabold text-rose-800 font-mono">{standing_breakdown.suspended}</span>
            </div>
          </div>
        </div>

        {/* CARD 2: ACTIVE PICKUP CORRIDORS NATIONWIDE */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs relative overflow-hidden space-y-4 hover:border-cyan-300 transition-all">
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-xl bg-cyan-50 text-cyan-600 border border-cyan-100">
              <MapPin className="w-6 h-6" />
            </div>
            <span className="px-2.5 py-1 rounded-full bg-cyan-100 text-cyan-800 text-[10px] font-mono font-bold uppercase tracking-wider">
              70-Mile Radius Mandate
            </span>
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">Active Pickup Corridors</span>
            <div className="text-3xl font-extrabold text-slate-900 font-mono mt-1 flex items-baseline gap-2">
              <span>{active_corridors_count}</span>
              <span className="text-xs font-normal text-slate-500">/ {total_corridors_count} Total Hubs</span>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs text-slate-600">
            <div className="flex items-center gap-1.5 font-medium">
              <Truck className="w-3.5 h-3.5 text-cyan-600" />
              <span>Logistics Coverage:</span>
            </div>
            <span className="font-mono font-bold text-slate-900">100% Doorstep Active</span>
          </div>
        </div>

        {/* CARD 3: CUMULATIVE DEVICE VERIFICATION THROUGHPUT */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs relative overflow-hidden space-y-4 hover:border-indigo-300 transition-all">
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
              <Smartphone className="w-6 h-6" />
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>{device_throughput.verification_success_rate}% Pass Rate</span>
            </span>
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">Device Verification Throughput</span>
            <div className="text-3xl font-extrabold text-slate-900 font-mono mt-1 flex items-baseline gap-2">
              <span>{device_throughput.passed_verifications}</span>
              <span className="text-xs font-normal text-slate-500">Verified Units</span>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">IMEI Checks:</span>
              <span className="font-mono font-bold text-slate-900">{device_throughput.total_imei_checks}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Avg Unit Payout:</span>
              <span className="font-mono font-bold text-emerald-600">${device_throughput.avg_payout_dollars}</span>
            </div>
          </div>
        </div>

      </div>

      {/* SUB-NAVIGATION TAB SELECTOR */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto scrollbar-none whitespace-nowrap -mx-1 px-1 py-1">
        <button
          onClick={() => setActiveSubTab('overview')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 uppercase tracking-wider shrink-0 min-h-[42px] ${
            activeSubTab === 'overview'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <BarChart2 className="w-4 h-4 text-emerald-400" />
          <span>Verification Telemetry</span>
        </button>

        <button
          onClick={() => setActiveSubTab('corridors')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 uppercase tracking-wider shrink-0 min-h-[42px] ${
            activeSubTab === 'corridors'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <MapPin className="w-4 h-4 text-cyan-400" />
          <span>Nationwide Corridors ({corridors.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('partners')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 uppercase tracking-wider shrink-0 min-h-[42px] ${
            activeSubTab === 'partners'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <Users className="w-4 h-4 text-indigo-400" />
          <span>Partner Plan Breakdown</span>
        </button>
      </div>

      {/* SUB-TAB 1: DEVICE VERIFICATION TELEMETRY & HARDWARE ANALYTICS */}
      {(activeSubTab === 'overview' || activeSubTab === 'throughput') && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Top Verified Brands & Models */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b pb-3 border-slate-100">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-emerald-600" />
                  <span>Top Hardware Throughput by Brand</span>
                </h3>
                <span className="text-[10px] font-mono text-slate-400 uppercase font-bold">Inspection Volume</span>
              </div>

              <div className="space-y-3">
                {device_throughput.top_verified_brands.map((b, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-800">{b.brand}</span>
                      <span className="font-mono text-emerald-600">{b.count} Verified Units</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-emerald-500 h-2.5 rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, Math.max(10, (b.count / Math.max(1, device_throughput.total_verifications)) * 100))}%`
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Verification Quality & IMEI Inspection Stats */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b pb-3 border-slate-100">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  <span>Inspection & Carrier Blacklist Telemetry</span>
                </h3>
                <span className="text-[10px] font-mono text-indigo-600 font-bold uppercase">Automated Checkers</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] text-slate-500 font-bold uppercase block">Verification Pass Rate</span>
                  <div className="text-2xl font-black font-mono text-emerald-600">
                    {device_throughput.verification_success_rate}%
                  </div>
                  <p className="text-[10px] text-slate-400">Doorstep inspection pass ratio</p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] text-slate-500 font-bold uppercase block">IMEI Checks Executed</span>
                  <div className="text-2xl font-black font-mono text-slate-900">
                    {device_throughput.total_imei_checks}
                  </div>
                  <p className="text-[10px] text-slate-400">Carrier lock & blacklists</p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] text-slate-500 font-bold uppercase block">Mismatch Alerts</span>
                  <div className="text-2xl font-black font-mono text-amber-600">
                    {device_throughput.mismatch_verifications}
                  </div>
                  <p className="text-[10px] text-slate-400">Recalculated offer triggers</p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] text-slate-500 font-bold uppercase block">Carrier Lock Blocks</span>
                  <div className="text-2xl font-black font-mono text-rose-600">
                    {device_throughput.imei_locked_count}
                  </div>
                  <p className="text-[10px] text-slate-400">Rejected locked units</p>
                </div>
              </div>
            </div>

          </div>

          {/* Courier Fleet Operational Health */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b pb-3 border-slate-100">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Truck className="w-4 h-4 text-cyan-600" />
                <span>Nationwide Courier Fleet Health & Driver Status</span>
              </h3>
              <span className="text-[10px] font-mono text-emerald-600 font-bold uppercase">
                {fleet_summary.active_drivers} Active Drivers
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-0.5">
                <span className="text-[10px] text-slate-500 font-bold uppercase block">Total Drivers</span>
                <span className="text-xl font-extrabold font-mono text-slate-900">{fleet_summary.total_drivers}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-0.5">
                <span className="text-[10px] text-emerald-700 font-bold uppercase block">Active</span>
                <span className="text-xl font-extrabold font-mono text-emerald-700">{fleet_summary.active_drivers}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-center space-y-0.5">
                <span className="text-[10px] text-amber-700 font-bold uppercase block">On Pickup Run</span>
                <span className="text-xl font-extrabold font-mono text-amber-700">{fleet_summary.busy_drivers}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-center space-y-0.5">
                <span className="text-[10px] text-slate-500 font-bold uppercase block">Offline</span>
                <span className="text-xl font-extrabold font-mono text-slate-600">{fleet_summary.offline_drivers}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-center space-y-0.5 col-span-2 md:col-span-1">
                <span className="text-[10px] text-indigo-700 font-bold uppercase block">Certified Trained</span>
                <span className="text-xl font-extrabold font-mono text-indigo-700">{fleet_summary.trained_drivers}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: NATIONWIDE CORRIDORS DIRECTORY */}
      {activeSubTab === 'corridors' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-cyan-600" />
                <span>Nationwide Co-Op Hub Corridors ({corridors.length})</span>
              </h3>
              <p className="text-xs text-slate-500">
                Active 70-mile doorstep pickup radii mapped across all regional co-op hubs.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {corridors.map((c) => (
              <div
                key={c.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3 hover:border-indigo-300 transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono text-[10px] font-bold uppercase border border-slate-200">
                    Hub Code: {c.code}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                    c.status === 'active'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : 'bg-amber-100 text-amber-800 border border-amber-200'
                  }`}>
                    {c.status}
                  </span>
                </div>

                <div>
                  <h4 className="text-base font-extrabold text-slate-900">{c.name}</h4>
                  <p className="text-xs text-slate-500">{c.market} • {c.corridor}</p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Hub Center Zip:</span>
                    <span className="font-mono font-bold text-slate-800">{c.hub_zip}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Pickup Radius:</span>
                    <span className="font-mono font-bold text-cyan-700">{c.radius_miles} Miles</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Active Partners:</span>
                    <span className="font-mono font-bold text-indigo-700">{c.active_partners} Stores</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Logistics Provider:</span>
                    <span className="font-mono font-bold text-slate-800">{c.logistics_provider}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: PARTNER PLAN BREAKDOWN */}
      {activeSubTab === 'partners' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="border-b pb-3 border-slate-100">
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-600" />
              <span>Partner Subscription Tier Distribution</span>
            </h3>
            <p className="text-xs text-slate-500">
              Overview of active partners broken down by enrolled SaaS tier.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Starter Co-Op Plan</span>
              <div className="text-3xl font-extrabold text-slate-900 font-mono">{plan_breakdown.starter}</div>
              <p className="text-xs text-slate-500">Single store hub locations</p>
            </div>

            <div className="p-5 rounded-2xl bg-indigo-50 border border-indigo-200 space-y-2">
              <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider block">Pro / Growth Network</span>
              <div className="text-3xl font-extrabold text-indigo-900 font-mono">{plan_breakdown.growth}</div>
              <p className="text-xs text-indigo-700">Up to 5 regional store hubs</p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-2">
              <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider block">Enterprise Corridor</span>
              <div className="text-3xl font-extrabold text-white font-mono">{plan_breakdown.network}</div>
              <p className="text-xs text-slate-400">Unlimited store hubs & custom APIs</p>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
