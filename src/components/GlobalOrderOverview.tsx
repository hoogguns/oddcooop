import React, { useState, useEffect, useMemo } from 'react';
import { Tenant, Partner, Order, OrderStatus } from '../types.js';
import { fetchOrders, fetchOrderDetail } from '../lib/api.js';
import {
  Package,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Truck,
  DollarSign,
  Globe,
  Building2,
  Eye,
  RefreshCw,
  ArrowRightLeft,
  ArrowRight,
  AlertTriangle,
  CreditCard,
  TrendingUp,
  BarChart3,
  X,
  Lock,
  MapPin,
  ShieldCheck,
  Layers,
  Sparkles,
  Smartphone,
  ChevronRight,
  Info
} from 'lucide-react';

interface GlobalOrderOverviewProps {
  tenants: Tenant[];
  partners: Partner[];
  userToken?: string;
}

export const GlobalOrderOverview: React.FC<GlobalOrderOverviewProps> = ({
  tenants,
  partners
}) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [tenantFilter, setTenantFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [crossCoopOnly, setCrossCoopOnly] = useState<boolean>(false);

  // Selected Order Detail Modal
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [selectedOrderEvents, setSelectedOrderEvents] = useState<any[]>([]);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);

  const loadAllOrders = async () => {
    setRefreshing(true);
    try {
      const res = await fetchOrders(); // No params = returns all orders across all tenants
      setOrders(res.orders || []);
    } catch (err) {
      console.error('Failed to load global orders:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAllOrders();
  }, []);

  const handleOpenDetail = async (order: Order) => {
    setSelectedOrder(order);
    setLoadingDetail(true);
    try {
      const detail = await fetchOrderDetail(order.id);
      setSelectedOrderEvents(detail.events || []);
    } catch (err) {
      console.error('Failed to load order events:', err);
      setSelectedOrderEvents([]);
    } finally {
      setLoadingDetail(false);
    }
  };

  // Maps for resolving coop names and partner names
  const coopMap = useMemo(() => {
    const map = new Map<string, Tenant>();
    tenants.forEach((t) => map.set(t.id, t));
    return map;
  }, [tenants]);

  const partnerMap = useMemo(() => {
    const map = new Map<string, Partner>();
    partners.forEach((p) => map.set(p.id, p));
    return map;
  }, [partners]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      // Tenant filter
      if (tenantFilter !== 'all') {
        if (order.coop_id !== tenantFilter && order.pickup_coop_id !== tenantFilter) {
          return false;
        }
      }

      // Status filter
      if (statusFilter !== 'all') {
        if (order.status !== statusFilter) return false;
      }

      // Cross coop filter
      if (crossCoopOnly && !order.cross_coop) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const originCoop = coopMap.get(order.coop_id)?.name.toLowerCase() || '';
        const pickupCoop = coopMap.get(order.pickup_coop_id)?.name.toLowerCase() || '';
        const partnerName = partnerMap.get(order.partner_id)?.company.toLowerCase() || '';
        
        const matchesOrderNum = order.order_number.toLowerCase().includes(q);
        const matchesSeller = order.seller_name.toLowerCase().includes(q) || order.seller_phone.includes(q);
        const matchesDevice = order.device_model.toLowerCase().includes(q) || order.device_brand.toLowerCase().includes(q);
        const matchesZip = order.pickup_zip.includes(q);

        if (!matchesOrderNum && !matchesSeller && !matchesDevice && !matchesZip && !originCoop.includes(q) && !pickupCoop.includes(q) && !partnerName.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [orders, tenantFilter, statusFilter, crossCoopOnly, searchQuery, coopMap, partnerMap]);

  // Financial & Aggregate Metrics
  const stats = useMemo(() => {
    const totalCount = orders.length;
    const totalValue = orders.reduce((acc, o) => acc + (o.final_payout || 0), 0);
    const completedOrders = orders.filter((o) => o.status === 'paid');
    const completedVolume = completedOrders.reduce((acc, o) => acc + (o.final_payout || 0), 0);
    const activeOrders = orders.filter((o) => ['pending', 'assigned', 'en_route', 'arrived', 'verified'].includes(o.status));
    const activeExposure = activeOrders.reduce((acc, o) => acc + (o.final_payout || 0), 0);
    
    // Delivery mode distribution
    const samedayCount = orders.filter((o) => o.seller_chose_sameday).length;
    const samedayPercent = totalCount > 0 ? Math.round((samedayCount / totalCount) * 100) : 0;

    // Cross-coop metrics
    const crossCoopOrders = orders.filter((o) => o.cross_coop);
    const crossCoopCount = crossCoopOrders.length;
    const crossCoopVolume = crossCoopOrders.reduce((acc, o) => acc + (o.final_payout || 0), 0);
    const crossCoopAccepted = crossCoopOrders.filter((o) => !o.coop_accept_required || o.pickup_coop_accepted_at).length;
    const crossCoopAcceptanceRate = crossCoopCount > 0 ? Math.round((crossCoopAccepted / crossCoopCount) * 100) : 100;
    const networkRoyalty = Math.round(crossCoopVolume * 0.03); // 3% inter-coop settlement routing fee

    // Brand breakdown
    const brandCounts: Record<string, { count: number; volume: number }> = {};
    orders.forEach((o) => {
      const b = o.device_brand || 'Apple';
      if (!brandCounts[b]) brandCounts[b] = { count: 0, volume: 0 };
      brandCounts[b].count += 1;
      brandCounts[b].volume += (o.final_payout || 0);
    });

    return {
      totalCount,
      totalValue,
      avgPayout: totalCount > 0 ? Math.round(totalValue / totalCount) : 0,
      completedCount: completedOrders.length,
      completedVolume,
      activeCount: activeOrders.length,
      activeExposure,
      samedayCount,
      samedayPercent,
      crossCoopCount,
      crossCoopVolume,
      crossCoopAcceptanceRate,
      networkRoyalty,
      brandCounts
    };
  }, [orders]);

  // Helper for Status Badge Render
  const renderStatusBadge = (status: OrderStatus, imeiLocked?: boolean) => {
    if (imeiLocked) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-700 border border-rose-300 font-mono text-[11px] font-extrabold uppercase">
          <Lock className="w-3 h-3 text-rose-600" />
          <span>Security Gate Locked</span>
        </span>
      );
    }

    switch (status) {
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-mono text-[11px] font-bold uppercase">
            <Clock className="w-3 h-3 text-amber-500" />
            <span>Pending Dispatch</span>
          </span>
        );
      case 'assigned':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-mono text-[11px] font-bold uppercase">
            <Truck className="w-3 h-3 text-blue-500" />
            <span>Courier Assigned</span>
          </span>
        );
      case 'en_route':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200 font-mono text-[11px] font-bold uppercase">
            <MapPin className="w-3 h-3 text-purple-500 animate-pulse" />
            <span>En Route to Seller</span>
          </span>
        );
      case 'arrived':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono text-[11px] font-bold uppercase">
            <MapPin className="w-3 h-3 text-indigo-600" />
            <span>Arrived at Doorstep</span>
          </span>
        );
      case 'verified':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono text-[11px] font-bold uppercase">
            <ShieldCheck className="w-3 h-3 text-emerald-600" />
            <span>Inspected & Verified</span>
          </span>
        );
      case 'paid':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 border border-emerald-300 font-mono text-[11px] font-extrabold uppercase">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>Payout Released</span>
          </span>
        );
      case 'mismatch':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 font-mono text-[11px] font-bold uppercase">
            <AlertTriangle className="w-3 h-3 text-amber-600" />
            <span>Spec Mismatch</span>
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-300 font-mono text-[11px] font-bold uppercase">
            <X className="w-3 h-3 text-slate-500" />
            <span>Cancelled</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-mono text-[11px] font-bold uppercase">
            <span>{status}</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 text-slate-900">
      
      {/* BANNER & TITLE */}
      <div className="bg-slate-950 border border-slate-800 text-white rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-indigo-600/10 via-emerald-500/5 to-transparent pointer-events-none" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 text-[10px] font-mono font-bold uppercase tracking-widest flex items-center gap-1">
                <Eye className="w-3 h-3 text-cyan-400" />
                <span>Read-Only SaaS Monitor</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono font-bold uppercase tracking-widest">
                Multi-Tenant Aggregator
              </span>
            </div>
            <h2 className="text-2xl font-extrabold text-white mt-2 tracking-tight flex items-center gap-2">
              <Layers className="w-6 h-6 text-indigo-400" />
              <span>Global Order Overview Dashboard</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Real-time read-only audit log aggregating trade-in orders across all active store hubs, tracking dual-offer pricing summaries, delivery tier preferences, and inter-coop corridor routing.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={loadAllOrders}
              disabled={refreshing}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-850 text-slate-200 border border-slate-700 text-xs font-bold transition-all shadow-md flex items-center gap-2 uppercase tracking-wider shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Syncing Network...' : 'Refresh Orders'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* METRICS & PRICING SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Total Volume */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2 relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Total Trade-in Volume</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 font-mono">
            ${stats.totalValue.toLocaleString()}
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
            <span>Total Orders: <strong className="text-slate-800 font-mono">{stats.totalCount}</strong></span>
            <span>Avg Payout: <strong className="text-emerald-700 font-mono">${stats.avgPayout}</strong></span>
          </div>
        </div>

        {/* Card 2: Completed Payouts */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Completed Payouts</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-3xl font-extrabold text-emerald-600 font-mono">
            ${stats.completedVolume.toLocaleString()}
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
            <span>Paid Trades: <strong className="text-emerald-800 font-mono">{stats.completedCount}</strong></span>
            <span>Active Exposure: <strong className="text-amber-700 font-mono">${stats.activeExposure.toLocaleString()}</strong></span>
          </div>
        </div>

        {/* Card 3: Speed Tier Preference */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Doorstep Speed Preference</span>
            <Truck className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-3xl font-extrabold text-indigo-600 font-mono">
            {stats.samedayPercent}%
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
            <span>60-Min Doorstep: <strong className="text-indigo-800 font-mono">{stats.samedayCount}</strong></span>
            <span>Standard Mail: <strong className="text-slate-700 font-mono">{stats.totalCount - stats.samedayCount}</strong></span>
          </div>
        </div>

        {/* Card 4: Cross-Coop Service Metrics */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 text-white shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-400">Cross-Coop Usage</span>
            <ArrowRightLeft className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-extrabold text-cyan-400 font-mono">
            {stats.crossCoopCount} Trades
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800">
            <span>Inter-Coop Volume: <strong className="text-cyan-300 font-mono">${stats.crossCoopVolume.toLocaleString()}</strong></span>
            <span>SLA Accept: <strong className="text-emerald-400 font-mono">{stats.crossCoopAcceptanceRate}%</strong></span>
          </div>
        </div>
      </div>

      {/* CROSS-COOP SERVICE USAGE DETAILED BREAKDOWN PANEL */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ArrowRightLeft className="w-5 h-5 text-indigo-600" />
              <span>Cross-Coop Inter-Hub Service Usage & Settlement Royalty</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Inter-territory trade-in transactions routed across neighboring 70-mile corridor hubs.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-bold font-mono">
              Network Routing Revenue: <span className="text-indigo-600 font-extrabold">${stats.networkRoyalty}</span> (3% Fee)
            </div>
            <button
              onClick={() => setCrossCoopOnly(!crossCoopOnly)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
                crossCoopOnly
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                  : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>{crossCoopOnly ? 'Showing Cross-Coop Only' : 'Filter Cross-Coop Only'}</span>
            </button>
          </div>
        </div>

        {/* Cross-Coop Key Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">In-Hub vs Inter-Coop Split</span>
            <div className="flex items-center justify-between text-xs font-bold pt-1">
              <span className="text-slate-700">In-Hub Direct Trades:</span>
              <span className="font-mono text-slate-900">{stats.totalCount - stats.crossCoopCount} ({stats.totalCount > 0 ? Math.round(((stats.totalCount - stats.crossCoopCount) / stats.totalCount) * 100) : 0}%)</span>
            </div>
            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden flex mt-2">
              <div
                className="bg-indigo-600 h-full"
                style={{ width: `${stats.totalCount > 0 ? ((stats.totalCount - stats.crossCoopCount) / stats.totalCount) * 100 : 100}%` }}
              />
              <div
                className="bg-cyan-500 h-full"
                style={{ width: `${stats.totalCount > 0 ? (stats.crossCoopCount / stats.totalCount) * 100 : 0}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
              <span className="text-indigo-600 font-semibold">• Local Hub</span>
              <span className="text-cyan-600 font-semibold">• Cross-Coop Network</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Device Category Value Distribution</span>
            <div className="space-y-1 mt-2 text-xs font-medium">
              {Object.entries(stats.brandCounts).map(([brand, data]) => {
                const bData = data as { count: number; volume: number };
                return (
                  <div key={brand} className="flex items-center justify-between">
                    <span className="text-slate-600 flex items-center gap-1.5">
                      <Smartphone className="w-3 h-3 text-slate-400" />
                      <span>{brand}</span>
                    </span>
                    <span className="font-mono text-slate-900 font-bold">{bData.count} units (${bData.volume.toLocaleString()})</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-950 to-slate-900 text-white border border-indigo-500/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest">Inter-Coop SLA Compliance</span>
              <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
            </div>
            <div className="text-xl font-extrabold font-mono text-white">
              {stats.crossCoopAcceptanceRate}% SLA Rate
            </div>
            <p className="text-[11px] text-slate-300 leading-snug">
              Cross-coop transfers automatically notify receiving partners to accept inventory within 30 minutes of doorstep inspection.
            </p>
          </div>
        </div>
      </div>

      {/* FILTER & SEARCH BAR */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          
          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Order #, device, zip, seller..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 transition-all font-medium"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filters Group */}
          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            {/* Tenant Filter */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
              <Building2 className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="all">All Co-Op Hubs ({tenants.length})</option>
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.market})
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="assigned">Assigned</option>
                <option value="en_route">En Route</option>
                <option value="arrived">Arrived</option>
                <option value="verified">Verified</option>
                <option value="paid">Paid</option>
                <option value="mismatch">Mismatch</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            {(tenantFilter !== 'all' || statusFilter !== 'all' || crossCoopOnly || searchQuery) && (
              <button
                onClick={() => {
                  setTenantFilter('all');
                  setStatusFilter('all');
                  setCrossCoopOnly(false);
                  setSearchQuery('');
                }}
                className="text-xs text-rose-600 hover:text-rose-700 font-bold px-2 py-1 rounded-lg hover:bg-rose-50 transition-colors"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {/* Results Counter */}
        <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 pt-2 px-1">
          <span>Showing <strong className="text-slate-900 font-mono">{filteredOrders.length}</strong> of <strong className="text-slate-900 font-mono">{orders.length}</strong> global orders</span>
          <span className="text-[11px] font-mono text-slate-400">Database Live Sync</span>
        </div>
      </div>

      {/* ORDERS DATA TABLE */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
            <p className="text-xs text-slate-500 font-medium">Aggregating order data across all Co-Op hubs...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Package className="w-10 h-10 text-slate-300 mx-auto" />
            <h4 className="text-sm font-bold text-slate-700">No matching orders found</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Try adjusting your search criteria or clearing tenant/status filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold uppercase text-slate-500 tracking-wider">
                  <th className="py-3.5 px-4">Order # & Date</th>
                  <th className="py-3.5 px-4">Store Hub / Tenant</th>
                  <th className="py-3.5 px-4">Device Trade-in</th>
                  <th className="py-3.5 px-4">Delivery & Pickup</th>
                  <th className="py-3.5 px-4 text-right">Pricing Summary</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-center">Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredOrders.map((order) => {
                  const originCoop = coopMap.get(order.coop_id);
                  const pickupCoop = coopMap.get(order.pickup_coop_id);

                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                      onClick={() => handleOpenDetail(order)}
                    >
                      {/* Order # & Date */}
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-extrabold text-slate-900 group-hover:text-indigo-600 transition-colors">
                          {order.order_number}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                          {new Date(order.created_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </div>
                      </td>

                      {/* Store Hub / Tenant */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <div className="font-bold text-slate-800 flex items-center gap-1.5">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: originCoop?.brand_color || '#06B6D4' }}
                            />
                            <span>{originCoop ? originCoop.name : order.coop_id}</span>
                          </div>

                          {order.cross_coop && (
                            <div className="flex items-center gap-1 text-[10px] text-indigo-600 font-semibold">
                              <ArrowRight className="w-3 h-3 shrink-0" />
                              <span>Cross-Coop to {pickupCoop ? pickupCoop.name : order.pickup_coop_id}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Device Trade-in */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">
                          {order.device_brand} {order.device_model}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1.5">
                          <span>{order.device_storage}</span>
                          <span>•</span>
                          <span className="capitalize">{order.device_condition}</span>
                        </div>
                      </td>

                      {/* Delivery & Pickup */}
                      <td className="py-3.5 px-4">
                        <div className="text-slate-800 font-medium">
                          {order.seller_name}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>ZIP {order.pickup_zip}</span>
                          <span className="ml-1 px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 font-sans text-[9px] uppercase font-bold">
                            {order.seller_chose_sameday ? '60-Min Doorstep' : 'Standard'}
                          </span>
                        </div>
                      </td>

                      {/* Pricing Summary */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="font-mono font-extrabold text-emerald-600 text-sm">
                          ${order.final_payout}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {order.seller_chose_sameday ? (
                            <span>Instant Cash offer</span>
                          ) : (
                            <span>Mail-in standard offer</span>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center">
                        {renderStatusBadge(order.status, order.imei_locked)}
                      </td>

                      {/* Audit */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenDetail(order);
                          }}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 transition-colors"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* READ-ONLY AUDIT DETAIL MODAL / DRAWER */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm p-4 flex items-center justify-center animate-fade-in">
          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 text-white rounded-2xl p-6 shadow-2xl space-y-5 my-auto max-h-[90vh] overflow-y-auto">
            
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 text-[10px] font-mono font-bold uppercase tracking-widest flex items-center gap-1">
                    <Eye className="w-3 h-3 text-cyan-400" />
                    <span>Read-Only SaaS Audit Trail</span>
                  </span>
                  {selectedOrder.cross_coop && (
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 text-[10px] font-mono font-bold uppercase tracking-widest">
                      Cross-Coop Trade
                    </span>
                  )}
                </div>
                <h3 className="text-xl font-extrabold text-white mt-1 flex items-center gap-2 font-mono">
                  <span>Order {selectedOrder.order_number}</span>
                </h3>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Status Summary Banner */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-widest block">Lifecycle Status</span>
                <div className="mt-1">{renderStatusBadge(selectedOrder.status, selectedOrder.imei_locked)}</div>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-widest block">Final Trade Payout</span>
                <div className="text-lg font-extrabold font-mono text-emerald-400">${selectedOrder.final_payout}</div>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-widest block">Delivery Speed Tier</span>
                <div className="text-xs font-bold text-indigo-300">
                  {selectedOrder.seller_chose_sameday ? '60-Min Doorstep Courier' : 'Standard Mail-In Shipping'}
                </div>
              </div>
            </div>

            {/* Spec & Pricing Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-indigo-400" />
                  <span>Device Trade Specifications</span>
                </div>
                <div className="space-y-1 text-xs text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Model:</span>
                    <strong className="text-white font-mono">{selectedOrder.device_brand} {selectedOrder.device_model}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Storage:</span>
                    <strong className="text-white font-mono">{selectedOrder.device_storage}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Condition:</span>
                    <strong className="text-white capitalize">{selectedOrder.device_condition}</strong>
                  </div>
                  {selectedOrder.imei && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">IMEI Check:</span>
                      <strong className="text-emerald-400 font-mono">{selectedOrder.imei}</strong>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-emerald-400" />
                  <span>Tenant & Partner Association</span>
                </div>
                <div className="space-y-1 text-xs text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Origin Hub:</span>
                    <strong className="text-white font-mono">{coopMap.get(selectedOrder.coop_id)?.name || selectedOrder.coop_id}</strong>
                  </div>
                  {selectedOrder.cross_coop && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">Pickup Hub:</span>
                      <strong className="text-indigo-400 font-mono">{coopMap.get(selectedOrder.pickup_coop_id)?.name || selectedOrder.pickup_coop_id}</strong>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-400">Partner Store:</span>
                    <strong className="text-white font-mono">{partnerMap.get(selectedOrder.partner_id)?.company || selectedOrder.partner_id}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Seller Location:</span>
                    <strong className="text-white font-mono">ZIP {selectedOrder.pickup_zip}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Chronological Order Event Audit Trail */}
            <div className="space-y-3">
              <div className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-cyan-400" />
                  <span>Order Audit Timeline ({selectedOrderEvents.length} Events)</span>
                </span>
                <span className="text-[10px] text-slate-400 font-normal">Immutable Audit Logs</span>
              </div>

              {loadingDetail ? (
                <div className="p-4 text-center text-xs text-slate-400 animate-pulse">
                  Loading timestamped event log...
                </div>
              ) : selectedOrderEvents.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-500 bg-slate-950 rounded-xl border border-slate-800">
                  Order created at {new Date(selectedOrder.created_at).toLocaleString()}
                </div>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {selectedOrderEvents.map((ev, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-3 text-xs">
                      <div className="shrink-0 mt-0.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      </div>
                      <div className="flex-1 space-y-0.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <strong className="text-emerald-300 font-mono uppercase">{ev.type}</strong>
                          <span className="text-slate-500 font-mono">{new Date(ev.timestamp).toLocaleTimeString()}</span>
                        </div>
                        <p className="text-slate-300">{ev.description}</p>
                        {ev.actor && <span className="text-[10px] text-slate-500">By: {ev.actor.name} ({ev.actor.type})</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Read-Only Notice */}
            <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-[11px] text-indigo-300 flex items-center gap-2">
              <Info className="w-4 h-4 text-indigo-400 shrink-0" />
              <span>
                As SaaS Admin, you are reviewing read-only global metrics. Status transitions and payout releases are executed by local store partners and couriers.
              </span>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
