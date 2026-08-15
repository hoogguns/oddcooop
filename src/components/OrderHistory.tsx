import React, { useState, useEffect } from 'react';
import { Order, OrderEvent } from '../types.js';
import {
  Phone,
  Search,
  CheckCircle2,
  Clock,
  Truck,
  MapPin,
  ShieldCheck,
  DollarSign,
  AlertTriangle,
  Package,
  RefreshCw,
  Copy,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Store,
  Radio,
  FileText,
  UserCheck,
  LogOut,
  ArrowRight,
  X,
  Mail,
  ArrowUpDown
} from 'lucide-react';
import { trackOrdersByPhone } from '../lib/api.js';
import { LiveDriverTrackerMap } from './LiveDriverTrackerMap.js';

interface OrderHistoryProps {
  onOpenTrackerModal?: (orderId?: string, phone?: string) => void;
  onNavigateToQuote?: () => void;
}

export const OrderHistory: React.FC<OrderHistoryProps> = ({
  onOpenTrackerModal,
  onNavigateToQuote
}) => {
  const [phoneInput, setPhoneInput] = useState<string>('');
  const [authorizedPhone, setAuthorizedPhone] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  
  const [ordersList, setOrdersList] = useState<Array<{ order: Order; events: OrderEvent[] }>>([]);
  const [filterTab, setFilterTab] = useState<'all' | 'active' | 'transit' | 'completed' | 'cancelled'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Initialize from localStorage if phone was saved
  useEffect(() => {
    const savedPhone = localStorage.getItem('oddcoop_seller_phone');
    if (savedPhone) {
      setPhoneInput(savedPhone);
      setAuthorizedPhone(savedPhone);
      loadOrdersForPhone(savedPhone);
    }
  }, []);

  const loadOrdersForPhone = async (phoneToLoad: string) => {
    if (!phoneToLoad.trim()) return;

    setLoading(true);
    setErrorMsg('');

    try {
      const apiRes = await trackOrdersByPhone(phoneToLoad);
      const apiOrders = apiRes.orders || [];
      setOrdersList(apiOrders);

      if (apiOrders.length === 0) {
        setErrorMsg(`No trade-in orders were found for phone number "${phoneToLoad}".`);
      }
    } catch (err: any) {
      console.warn('Backend API trackByPhone returned error:', err);
      setErrorMsg(err.message || 'No trade-in orders were found for this phone number.');
      setOrdersList([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAuthorizePhone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneInput.trim()) {
      setErrorMsg('Please enter a valid cell phone number.');
      return;
    }
    const cleanPhone = phoneInput.trim();
    setAuthorizedPhone(cleanPhone);
    localStorage.setItem('oddcoop_seller_phone', cleanPhone);
    loadOrdersForPhone(cleanPhone);
  };

  const handleClearPhone = () => {
    setAuthorizedPhone('');
    setPhoneInput('');
    setOrdersList([]);
    localStorage.removeItem('oddcoop_seller_phone');
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Filter logic
  const filteredOrders = ordersList.filter(({ order }) => {
    // Status tab filter
    if (filterTab === 'active') {
      if (!['pending', 'assigned', 'en_route', 'arrived', 'verified'].includes(order.status)) return false;
    } else if (filterTab === 'transit') {
      if (order.seller_chose_sameday || order.status === 'paid' || order.status === 'cancelled') return false;
    } else if (filterTab === 'completed') {
      if (order.status !== 'paid') return false;
    } else if (filterTab === 'cancelled') {
      if (order.status !== 'cancelled' && order.status !== 'mismatch') return false;
    }

    // Search query filter (Order ID or Device Model / Brand)
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase().replace(/^#/, '');
      const orderNum = (order.order_number || '').toLowerCase();
      const orderId = (order.id || '').toLowerCase();
      const model = (order.device_model || '').toLowerCase();
      const brand = (order.device_brand || '').toLowerCase();
      const imei = (order.imei || '').toLowerCase();

      const matches =
        orderNum.includes(q) ||
        orderId.includes(q) ||
        model.includes(q) ||
        brand.includes(q) ||
        imei.includes(q);

      if (!matches) return false;
    }

    return true;
  });

  const sortedOrders = [...filteredOrders].sort((a, b) => {
    const timeA = new Date(a.order.created_at).getTime() || 0;
    const timeB = new Date(b.order.created_at).getTime() || 0;
    return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
  });

  const totalEarnings = ordersList
    .filter((i) => i.order.status === 'paid')
    .reduce((sum, i) => sum + (i.order.final_payout || 0), 0);

  const getStatusBadge = (status: string, sameday: boolean) => {
    switch (status) {
      case 'paid':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 font-extrabold text-[11px]">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Paid Out (${sameday ? 'Instant' : 'Bank Direct'})
          </span>
        );
      case 'en_route':
      case 'assigned':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-900 border border-indigo-300 font-extrabold text-[11px] animate-pulse">
            <Truck className="w-3.5 h-3.5 text-indigo-600" />
            Courier En Route
          </span>
        );
      case 'arrived':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-100 text-cyan-900 border border-cyan-300 font-extrabold text-[11px]">
            <MapPin className="w-3.5 h-3.5 text-cyan-600" />
            Arrived at Doorstep
          </span>
        );
      case 'verified':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px]">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Inspection Passed
          </span>
        );
      case 'mismatch':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300 font-extrabold text-[11px]">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            Condition Mismatch
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 border border-rose-300 font-extrabold text-[11px]">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
            Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 border border-slate-300 font-bold text-[11px]">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            Order Confirmed
          </span>
        );
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
      
      {/* HEADER BANNER */}
      <div className="relative rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 sm:p-8 text-white shadow-2xl border border-indigo-900/50 overflow-hidden">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 text-cyan-300 border border-indigo-400/30 font-mono text-xs font-bold uppercase tracking-wider">
              <UserCheck className="w-3.5 h-3.5 text-cyan-400" />
              Firestore Authorized Phone Portal
            </span>

            {authorizedPhone && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => loadOrdersForPhone(authorizedPhone)}
                  disabled={loading}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
                <button
                  onClick={handleClearPhone}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-bold border border-rose-500/30 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Change Phone</span>
                </button>
              </div>
            )}
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              My Trade-In Records & Live Status
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Retrieve and manage all past device sell transactions, same-day doorstep driver dispatches, and standard mail-in tracking records directly from Firestore.
            </p>
          </div>

          {/* PHONE AUTHORIZATION FORM */}
          {!authorizedPhone ? (
            <div className="pt-2 max-w-lg">
              <form onSubmit={handleAuthorizePhone} className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="Enter phone # (e.g. 801-555-0144)"
                    className="w-full pl-10 pr-3.5 py-3 rounded-2xl bg-white/10 border border-white/20 text-white placeholder-slate-400 text-xs font-mono font-bold focus:ring-2 focus:ring-cyan-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-3 rounded-2xl bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-600 hover:to-cyan-600 text-white font-extrabold text-xs tracking-wider uppercase shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Search className="w-4 h-4" />
                  <span>{loading ? 'Authorizing...' : 'Authorize Phone'}</span>
                </button>
              </form>
              <p className="text-[11px] text-slate-400 mt-2 font-medium">
                🔒 No account password needed. Phone number serves as your instant trade-in tracking identity.
              </p>
            </div>
          ) : (
            /* AUTHORIZED PHONE BADGE & STATS OVERVIEW */
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/30 text-cyan-300">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Authorized Cell #</div>
                  <div className="text-sm font-extrabold font-mono text-cyan-300">{authorizedPhone}</div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Trade-Ins</div>
                  <div className="text-sm font-extrabold font-mono text-white">{ordersList.length} Devices</div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Paid Payouts Total</div>
                  <div className="text-sm font-black font-mono text-emerald-400">${totalEarnings}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ERROR MSG IF ANY */}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          {onNavigateToQuote && (
            <button
              onClick={onNavigateToQuote}
              className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-[11px] transition-all cursor-pointer whitespace-nowrap"
            >
              Get Trade-In Quote
            </button>
          )}
        </div>
      )}

      {/* MAIN CONTENT AREA */}
      {authorizedPhone && (
        <div className="space-y-6">

          {/* FILTER TABS & SEARCH BAR */}
          <div className="space-y-3 pb-3 border-b border-slate-200">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              {/* SEARCH INPUT */}
              <div className="relative flex-1 max-w-lg">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by Order ID (e.g. ODD-84101) or Device Model (e.g. iPhone 15)..."
                  className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-xs font-medium focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-none transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                    title="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* QUOTE CTA */}
              {onNavigateToQuote && (
                <button
                  onClick={onNavigateToQuote}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer shrink-0"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Trade In Another Device</span>
                </button>
              )}
            </div>

            {/* TABS & SORT CONTROLS */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {[
                  { id: 'all', label: `All (${ordersList.length})` },
                  { id: 'active', label: 'Doorstep Courier Active' },
                  { id: 'transit', label: 'In-Transit Mail-In' },
                  { id: 'completed', label: 'Completed & Paid' },
                  { id: 'cancelled', label: 'Cancelled / Mismatch' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setFilterTab(tab.id as any)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      filterTab === tab.id
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* SORT TOGGLE BUTTON */}
              <button
                onClick={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer border border-slate-200 whitespace-nowrap shrink-0 self-start sm:self-auto"
                title="Toggle Sort Order"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-indigo-600" />
                <span>Sort: {sortOrder === 'newest' ? 'Most Recent First' : 'Oldest First'}</span>
              </button>
            </div>
          </div>

          {/* ORDERS LIST */}
          {sortedOrders.length > 0 ? (
            <div className="space-y-5">
              {sortedOrders.map(({ order, events }) => {
                const isExpanded = expandedOrderId === order.id;

                return (
                  <div
                    key={order.id}
                    className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs hover:shadow-md transition-all space-y-5"
                  >
                    {/* CARD HEADER */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200">
                            #{order.order_number}
                          </span>
                          
                          {/* TYPE BADGE */}
                          {order.seller_chose_sameday ? (
                            <span className="px-2.5 py-0.5 rounded-lg bg-cyan-50 text-cyan-800 border border-cyan-200 font-extrabold text-[10px] uppercase tracking-wider flex items-center gap-1">
                              <Radio className="w-3 h-3 text-cyan-600" />
                              Same-Day Doorstep Courier
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 font-bold text-[10px] uppercase tracking-wider flex items-center gap-1">
                              <Package className="w-3 h-3 text-slate-500" />
                              Standard Mail-In Box
                            </span>
                          )}

                          {/* STATUS BADGE */}
                          {getStatusBadge(order.status, order.seller_chose_sameday)}
                        </div>

                        <div className="text-[11px] text-slate-400 font-medium">
                          Placed on: {new Date(order.created_at).toLocaleDateString()} at {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                        <button
                          onClick={() => copyToClipboard(order.order_number, order.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                          title="Copy Order #"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>{copiedId === order.id ? 'Copied!' : 'Copy #'}</span >
                        </button>

                        {onOpenTrackerModal && (
                          <button
                            onClick={() => onOpenTrackerModal(order.id, authorizedPhone)}
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Live Tracker</span>
                          </button>
                        )}

                        <a
                          href={`mailto:support@oddcoop.com?subject=${encodeURIComponent(
                            `Support Request - Trade-In Order #${order.order_number}`
                          )}&body=${encodeURIComponent(
                            `Hello OddCoop Support,\n\nI need assistance regarding my trade-in order.\n\nOrder #: ${order.order_number}\nDevice: ${order.device_brand} ${order.device_model}\nStatus: ${order.status}\nPhone #: ${order.seller_phone || authorizedPhone}\n\nDetails of my inquiry:\n`
                          )}`}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                          title="Contact Support via Pre-Filled Email"
                        >
                          <Mail className="w-3.5 h-3.5 text-cyan-400" />
                          <span>Contact Support</span>
                        </a>
                      </div>
                    </div>

                    {/* DEVICE & PAYOUT DETAILS GRID */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                      <div className="sm:col-span-2 space-y-1">
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Device Description</div>
                        <h3 className="text-base font-extrabold text-slate-900">
                          {order.device_brand} {order.device_model} ({order.device_storage})
                        </h3>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 font-medium">
                          <span>Condition: <strong className="text-slate-900">{order.device_condition}</strong></span>
                          <span>Pickup ZIP: <strong className="font-mono text-slate-900">{order.pickup_zip}</strong></span>
                          {order.store_name && <span>Store Hub: <strong className="text-indigo-700">{order.store_name}</strong></span>}
                        </div>
                        {order.imei && (
                          <div className="text-[11px] text-slate-500 font-mono">
                            IMEI / Serial: <span className="font-bold text-slate-700">{order.imei}</span>
                          </div>
                        )}
                      </div>

                      <div className="p-3 rounded-xl bg-white border border-slate-200 flex flex-col justify-center text-left sm:text-right">
                        <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Guaranteed Payout</span>
                        <span className="text-2xl font-black font-mono text-emerald-600">${order.final_payout}</span>
                        <span className="text-[10px] text-slate-400">
                          {order.status === 'paid' ? 'Disbursed to Seller' : 'Locked Offer Price'}
                        </span>
                      </div>
                    </div>

                    {/* REAL-TIME PROGRESSION OR COURIER STATUS */}
                    {order.seller_chose_sameday ? (
                      <div className="space-y-3 pt-1">
                        <div className="p-3.5 rounded-xl bg-indigo-50/80 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-indigo-950">
                          <div className="flex items-center gap-2.5">
                            <Store className="w-5 h-5 text-indigo-600 shrink-0" />
                            <div>
                              <div className="font-extrabold text-slate-900">
                                Dispatching Hub: {order.store_name || 'OddCoop Regional Corridor Hub'}
                              </div>
                              <div className="text-[11px] text-slate-600">
                                Assigned Courier: <strong className="text-slate-900">{order.driver_name || 'Store Courier Fleet Driver'}</strong>
                              </div>
                            </div>
                          </div>
                          
                          {['assigned', 'en_route', 'arrived'].includes(order.status) && (
                            <span className="px-2.5 py-1 rounded-full bg-indigo-600 text-white font-extrabold text-[10px] uppercase tracking-wider self-start sm:self-auto flex items-center gap-1.5">
                              <Radio className="w-3 h-3 text-cyan-300 animate-spin" />
                              Driver Dispatched
                            </span>
                          )}
                        </div>

                        {/* LIVE GPS MAP PREVIEW IF EN ROUTE */}
                        {['assigned', 'en_route', 'arrived'].includes(order.status) && (
                          <div className="space-y-2">
                            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                              <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
                              <span>Live Courier GPS Location</span>
                            </div>
                            <LiveDriverTrackerMap order={order} isConnected={true} />
                          </div>
                        )}
                      </div>
                    ) : (
                      /* STANDARD MAIL-IN TRACKING DETAILS */
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-700 flex items-center gap-1.5">
                            <Package className="w-4 h-4 text-slate-500" />
                            Pre-Paid Box Shipping Kit
                          </span>
                          <span className="font-mono text-[11px] font-bold text-slate-500">Carrier: UPS Ground</span>
                        </div>
                        <div className="flex items-center justify-between bg-white p-2.5 rounded-lg border border-slate-200">
                          <span className="font-mono text-slate-600">Tracking: 1Z9999999999999999</span>
                          <button
                            onClick={() => copyToClipboard('1Z9999999999999999', `track_${order.id}`)}
                            className="text-indigo-600 font-bold text-[11px] hover:underline cursor-pointer"
                          >
                            Copy Tracking
                          </button>
                        </div>
                      </div>
                    )}

                    {/* EXPANDABLE AUDIT LOG ACCORDION */}
                    <div className="pt-2 border-t border-slate-100">
                      <button
                        onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                        className="w-full flex items-center justify-between text-xs font-bold text-slate-500 hover:text-slate-900 py-1 transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-slate-400" />
                          <span>Audit & Status Event History ({events.length || 1} records)</span>
                        </span>
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>

                      {isExpanded && (
                        <div className="mt-2 space-y-1.5 text-[11px] font-mono text-slate-600 bg-slate-50 p-3.5 rounded-xl border border-slate-200 max-h-40 overflow-y-auto">
                          {events.length > 0 ? (
                            events.map((e) => (
                              <div key={e.id} className="flex justify-between py-1 border-b border-slate-200/50 last:border-none">
                                <span>
                                  [{new Date(e.timestamp).toLocaleTimeString()}] <strong className="text-slate-900">{e.actor_name}</strong> ({e.actor_type}): {e.action}
                                </span>
                                <span className="text-indigo-700 font-bold">{e.new_status}</span>
                              </div>
                            ))
                          ) : (
                            <div className="space-y-1 text-slate-500">
                              <div>[{new Date(order.created_at).toLocaleTimeString()}] <strong>Seller</strong>: Placed trade-in order for {order.device_model}</div>
                              <div>Status: <span className="text-emerald-700 font-bold">{order.status.toUpperCase()}</span></div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                  </div>
                );
              })}
            </div>
          ) : (
            /* EMPTY STATE */
            <div className="p-10 text-center rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50 space-y-4">
              <Package className="w-12 h-12 text-slate-300 mx-auto" />
              <div className="space-y-1">
                {searchQuery ? (
                  <>
                    <h3 className="text-base font-extrabold text-slate-800">
                      No trade-in orders match "{searchQuery}"
                    </h3>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      Try searching by a different order ID (e.g. ODD-84101) or device model (e.g. iPhone, Galaxy).
                    </p>
                    <div className="pt-2">
                      <button
                        onClick={() => setSearchQuery('')}
                        className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-extrabold text-xs transition-all cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Clear Search Filter</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <h3 className="text-base font-extrabold text-slate-800">
                      No Trade-In Orders Found for Phone #{authorizedPhone}
                    </h3>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      There are no recorded trade-in requests under this cell phone number yet. Submit an instant device quote to get started!
                    </p>
                  </>
                )}
              </div>

              {!searchQuery && onNavigateToQuote && (
                <button
                  onClick={onNavigateToQuote}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs shadow-md transition-all inline-flex items-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Get Instant Trade-In Offer</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

        </div>
      )}

    </div>
  );
};
