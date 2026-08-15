import React, { useState, useEffect } from 'react';
import {
  Eye,
  ShieldCheck,
  TrendingUp,
  DollarSign,
  Package,
  ArrowRightLeft,
  Building,
  RefreshCw,
  Search,
  Lock,
  ChevronDown,
  ChevronUp,
  AlertCircle
} from 'lucide-react';
import { fetchGlobalStoreMetrics } from '../lib/api.js';

interface GlobalStoreAdminMonitorProps {
  userToken: string;
}

export const GlobalStoreAdminMonitor: React.FC<GlobalStoreAdminMonitorProps> = ({ userToken }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedStoreId, setExpandedStoreId] = useState<string | null>(null);

  const loadMetrics = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchGlobalStoreMetrics(userToken);
      setData(res.metrics);
    } catch (err: any) {
      setError(err.message || 'Failed to load global store metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMetrics();
  }, [userToken]);

  if (loading && !data) {
    return (
      <div className="p-12 text-center space-y-3 bg-white border border-slate-200 rounded-2xl">
        <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
        <p className="text-xs font-bold text-slate-600">Loading global read-only store order & buyout metrics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs font-semibold flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
        <button
          onClick={loadMetrics}
          className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold uppercase text-[10px]"
        >
          Retry
        </button>
      </div>
    );
  }

  const stores = data?.storeMetrics || [];
  const filteredStores = stores.filter((s: any) =>
    s.tenant.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.tenant.market.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 text-slate-900">
      {/* HEADER WITH READ-ONLY BADGE */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <Eye className="w-6 h-6 text-cyan-400" />
            <h2 className="text-xl font-extrabold tracking-tight">Global Admin Store Monitoring</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
              <Lock className="w-3 h-3 text-cyan-400" /> Strictly Read-Only Mode
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            Complete network oversight across all store buyouts, pricing payouts, order sales volume, and cross-coop fulfillment frequencies. No edits or write permissions allowed.
          </p>
        </div>

        <button
          onClick={loadMetrics}
          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold text-xs border border-slate-700 flex items-center gap-1.5 transition-all uppercase tracking-wider self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Sync Network Metrics</span>
        </button>
      </div>

      {/* GLOBAL SUMMARY STATS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-1.5 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Network Active Stores</span>
          <div className="text-2xl font-extrabold font-mono text-indigo-600">{data?.totalStores || 0} Stores</div>
          <div className="text-[10px] text-slate-500">Subdomains & Custom Domain Stores</div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-1.5 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Total Device Buyout Volume</span>
          <div className="text-2xl font-extrabold font-mono text-emerald-600">
            ${(data?.totalNetworkBuyoutVolume || 0).toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-500">Cash/Zelle paid directly to sellers</div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-1.5 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Total Network Orders</span>
          <div className="text-2xl font-extrabold font-mono text-cyan-600">{data?.totalNetworkOrders || 0} Orders</div>
          <div className="text-[10px] text-slate-500">Same-day courier & mail-in orders</div>
        </div>
      </div>

      {/* SEARCH BAR */}
      <div className="flex items-center gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <Search className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
        <input
          type="text"
          placeholder="Filter store metrics by name, market, or corridor..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none"
        />
      </div>

      {/* STORES BREAKDOWN LIST */}
      <div className="space-y-4">
        {filteredStores.map((item: any) => {
          const tenant = item.tenant;
          const isExpanded = expandedStoreId === tenant.id;

          return (
            <div
              key={tenant.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm hover:border-slate-300 transition-all"
            >
              {/* Store Summary Header */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center space-x-3">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center font-bold text-white text-lg shrink-0 shadow-xs"
                    style={{ backgroundColor: tenant.brand_color || '#06B6D4' }}
                  >
                    {tenant.logo_letter}
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                      <span>{tenant.name}</span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono text-[10px]">
                        {tenant.code}.oddcoop.com
                      </span>
                    </h3>
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                      <span>Market: <strong>{tenant.market}</strong></span>
                      <span>•</span>
                      <span>Domain: <strong className="text-indigo-600 font-mono">{tenant.custom_domain || 'Subdomain Only'}</strong></span>
                    </div>
                  </div>
                </div>

                {/* Key Metrics Chips */}
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <div className="bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 text-center">
                    <div className="text-[10px] text-slate-400 font-bold uppercase">Orders Sold</div>
                    <div className="font-mono font-extrabold text-slate-900">{item.totalOrders}</div>
                  </div>

                  <div className="bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 text-center">
                    <div className="text-[10px] text-slate-400 font-bold uppercase">Device Payouts</div>
                    <div className="font-mono font-extrabold text-emerald-600">${item.totalBuyoutVolume.toLocaleString()}</div>
                  </div>

                  <div className="bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 text-center">
                    <div className="text-[10px] text-slate-400 font-bold uppercase">Avg Device Cost</div>
                    <div className="font-mono font-extrabold text-indigo-600">${item.avgBuyoutPrice}</div>
                  </div>

                  <div className="bg-cyan-50 px-3 py-2 rounded-xl border border-cyan-200 text-center">
                    <div className="text-[10px] text-cyan-700 font-bold uppercase flex items-center gap-1">
                      <ArrowRightLeft className="w-3 h-3 text-cyan-600" /> Inter-Coop Rate
                    </div>
                    <div className="font-mono font-extrabold text-cyan-800">
                      {item.crossCoopMetrics.crossCoopPercentage}% ({item.crossCoopMetrics.outboundCrossCoopCount} pickups)
                    </div>
                  </div>

                  <button
                    onClick={() => setExpandedStoreId(isExpanded ? null : tenant.id)}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-all ml-1"
                  >
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* EXPANDED DETAILS (READ-ONLY DEVICE BREAKDOWN & ORDER LOGS) */}
              {isExpanded && (
                <div className="pt-4 border-t border-slate-200 space-y-4 animate-in fade-in">
                  {/* Device Buyout Breakdown Table */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Device Buyout Breakdown & Prices Paid</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                      {Object.keys(item.deviceBreakdown).length === 0 ? (
                        <div className="text-xs text-slate-400 italic p-2">No completed device buyouts recorded yet.</div>
                      ) : (
                        Object.entries(item.deviceBreakdown).map(([device, metrics]: [string, any]) => (
                          <div key={device} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs flex items-center justify-between">
                            <span className="font-semibold text-slate-800">{device}</span>
                            <div className="text-right">
                              <span className="font-mono font-bold text-indigo-600 block">{metrics.count} units</span>
                              <span className="text-[10px] text-slate-500 font-mono">${metrics.totalPayout} payout</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Inter-Coop Order Pickup Logs */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <ArrowRightLeft className="w-3.5 h-3.5 text-cyan-600" />
                      <span>Inter-Coop Fulfillment & Cross-Territory Pickups</span>
                    </h4>

                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600">Outbound Cross-Pickups (Created here, picked up by other Coop):</span>
                        <span className="font-mono font-bold text-indigo-600">{item.crossCoopMetrics.outboundCrossCoopCount} orders</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600">Inbound Cross-Pickups (Picked up by this Coop for other stores):</span>
                        <span className="font-mono font-bold text-emerald-600">{item.crossCoopMetrics.inboundCrossCoopCount} orders</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
