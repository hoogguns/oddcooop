import React, { useState, useEffect, useCallback } from 'react';
import { useToast } from '../context/ToastContext.js';
import { Tenant, Driver, Order } from '../types.js';
import {
  Truck,
  MapPin,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Lock,
  Smartphone,
  ShieldCheck,
  RefreshCw,
  Clock,
  Navigation,
  Radio,
  Gauge,
  Volume2,
  Sparkles,
  Info,
  BarChart3,
  Star,
  Award,
  TrendingUp,
  Target,
  DollarSign,
  FileCheck,
  Check,
  UserCheck,
  Zap,
  Activity,
  RotateCcw
} from 'lucide-react';
import { fetchOrders, updateOrderStatus, verifyOrder, confirmOrderPickup, unflagOrderMismatch } from '../lib/api.js';
import { useOrderTrackingWebSocket } from '../lib/useWebSocket.js';
import { playDingDongChime } from '../lib/sound.js';
import { DriverTerritoryMap } from './DriverTerritoryMap.js';

interface DriverPortalProps {
  currentCoop: Tenant;
  userToken: string;
  driverUser: Driver;
}

export const DriverPortal: React.FC<DriverPortalProps> = ({
  currentCoop,
  userToken,
  driverUser
}) => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<'queue' | 'performance'>('queue');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [pickupConfirmedOrders, setPickupConfirmedOrders] = useState<Record<string, boolean>>({});

  const handleOrderUpdated = useCallback((order: Order) => {
    setOrders((prev) => {
      const exists = prev.some((o) => o.id === order.id);
      if (!exists) {
        // Trigger real-time "ding dong" audio chime on new order dispatch arrival!
        playDingDongChime();
      }
      return prev.map((o) => (o.id === order.id ? order : o));
    });
    setSelectedOrder((curr) => (curr && curr.id === order.id ? order : curr));
  }, []);

  const { isConnected, sendLocationUpdate } = useOrderTrackingWebSocket({
    driverId: driverUser.id,
    onOrderUpdated: handleOrderUpdated
  });

  // Door verification inputs
  const [imeiInput, setImeiInput] = useState('');
  const [checklistValues, setChecklistValues] = useState<Record<string, boolean>>({
    chk_1: true,
    chk_2: true,
    chk_3: true,
    chk_4: true
  });
  const [mismatchReason, setMismatchReason] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [mismatchTimers, setMismatchTimers] = useState<Record<string, number>>({});

  // Countdown timer for 10-second undo window when mismatch is flagged
  useEffect(() => {
    const timer = setInterval(() => {
      setMismatchTimers((prev) => {
        const keys = Object.keys(prev);
        if (keys.length === 0) return prev;
        let active = false;
        const next = { ...prev };
        keys.forEach((id) => {
          if (next[id] > 0) {
            next[id] -= 1;
            active = true;
          }
        });
        return active ? next : prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleUnflagMismatch = async (orderId: string) => {
    try {
      const res = await unflagOrderMismatch(orderId, userToken);
      setSelectedOrder(res.order);
      setMismatchTimers((prev) => {
        const copy = { ...prev };
        delete copy[orderId];
        return copy;
      });
      loadDriverOrders();
      toast.success('Mismatch flag cancelled! Order restored to Arrived at Door status.', 'Mismatch Unflagged');
    } catch (err: any) {
      toast.error(err.message || 'Failed to unflag mismatch', 'Unflag Error');
    }
  };

  const loadDriverOrders = async () => {
    setLoading(true);
    try {
      const storeId = driverUser.coop_id || currentCoop.id;
      const res = await fetchOrders({ driver_id: driverUser.id, coop_id: storeId });
      setOrders(res.orders);
      if (res.orders.length > 0 && !selectedOrder) {
        setSelectedOrder(res.orders[0]);
      }
    } catch (err) {
      console.error('Failed to load driver orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDriverOrders();
    const interval = setInterval(loadDriverOrders, 5000);
    return () => clearInterval(interval);
  }, [driverUser.id]);

  const handleConfirmPickupReceipt = async (orderId: string) => {
    try {
      await confirmOrderPickup(orderId, userToken);
      playDingDongChime();
      setPickupConfirmedOrders((prev) => ({ ...prev, [orderId]: true }));
      loadDriverOrders();
      toast.success('Pickup receipt confirmed! Proceed to doorstep inspection.', 'Pickup Confirmed');
    } catch (err: any) {
      toast.error(err.message || 'Pickup confirmation failed', 'Pickup Error');
    }
  };

  const handleUpdateStatus = async (status: string) => {
    if (!selectedOrder) return;
    try {
      await updateOrderStatus(selectedOrder.id, status, userToken);
      loadDriverOrders();
      toast.info(`Status updated to ${status.replace('_', ' ').toUpperCase()}`, 'Status Updated');
    } catch (err: any) {
      toast.error(err.message || 'Status update failed', 'Status Error');
    }
  };

  const handleVerifySubmit = async (pass: boolean) => {
    if (!selectedOrder) return;
    setVerifying(true);
    setVerifyError('');

    try {
      const checklistArray = Object.entries(checklistValues).map(([itemId, passVal]) => ({
        itemId,
        itemText: itemId === 'chk_1' ? 'iCloud / Find My Signed Out' : itemId === 'chk_2' ? 'Power & Touchscreen Test' : itemId === 'chk_3' ? 'Physical Inspection' : 'Seller Photo ID Matched',
        passed: passVal
      }));

      const res = await verifyOrder(
        selectedOrder.id,
        {
          imei: imeiInput,
          checklist_responses: checklistArray,
          pass,
          mismatch_reason: mismatchReason
        },
        userToken
      );

      setSelectedOrder(res.order);
      setImeiInput('');
      loadDriverOrders();

      if (!pass) {
        setMismatchTimers((prev) => ({ ...prev, [selectedOrder.id]: 10 }));
        toast.info('Condition mismatch flagged! (10s undo window active)', 'Mismatch Flagged');
      } else {
        toast.success('Doorstep verification passed!', 'Verified');
      }
    } catch (err: any) {
      setVerifyError(err.message || 'Verification failed');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-6 text-slate-900">
      
      {/* DRIVER HEADER */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-100 flex items-center justify-center font-bold text-lg shadow-xs">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">{driverUser.name}</h2>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                {driverUser.driver_code}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Store Fleet: <strong className="text-indigo-600 font-bold">{driverUser.store_name || currentCoop.name}</strong> • Vehicle: <strong className="text-slate-900 font-semibold">{driverUser.vehicle}</strong> • Rating: <strong className="text-amber-600 font-bold">★ {driverUser.rating}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => playDingDongChime()}
            className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold border border-amber-200 flex items-center gap-1.5 transition-all uppercase tracking-wider"
            title="Test Realtime Dispatch Sound"
          >
            <Volume2 className="w-4 h-4 text-amber-600" />
            <span>Test Sound</span>
          </button>

          <button
            onClick={loadDriverOrders}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 border border-slate-200 flex items-center gap-1.5 transition-all uppercase tracking-wider"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync Job Queue</span>
          </button>
        </div>
      </div>

      {/* DRIVER PORTAL NAVIGATION TABS */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveTab('queue')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 uppercase tracking-wider ${
            activeTab === 'queue'
              ? 'bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-300'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>Active Dispatch Queue</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-extrabold ${
            activeTab === 'queue' ? 'bg-indigo-700 text-white' : 'bg-slate-200 text-slate-700'
          }`}>
            {orders.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('performance')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 uppercase tracking-wider ${
            activeTab === 'performance'
              ? 'bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-300'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Driver Performance</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-bold border border-emerald-200">
            ★ {driverUser.rating}
          </span>
        </button>
      </div>

      {activeTab === 'performance' ? (
        <div className="space-y-6">
          {/* PERFORMANCE HEADER BANNER */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-md border border-slate-800 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold uppercase tracking-widest border border-emerald-500/30 flex items-center gap-1">
                    <Zap className="w-3 h-3 text-emerald-400" />
                    <span>Top Tier Corridor Courier</span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-extrabold uppercase tracking-widest border border-indigo-500/30">
                    ID: {driverUser.driver_code}
                  </span>
                </div>
                <h3 className="text-xl font-extrabold tracking-tight text-white flex items-center gap-2">
                  <span>{driverUser.name} Performance Scorecard</span>
                </h3>
                <p className="text-xs text-slate-300">
                  Real-time door inspection efficiency, doorstep SLA compliance, and completed pickup volume across the Salt Lake Front territory.
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right bg-white/10 backdrop-blur-xs px-4 py-2.5 rounded-xl border border-white/10">
                  <div className="text-[10px] uppercase font-bold text-slate-300 tracking-wider">Overall Courier Score</div>
                  <div className="text-xl font-black font-mono text-amber-400 flex items-center justify-end gap-1">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span>{driverUser.rating} / 5.0</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-white/10 text-xs">
              <div>
                <span className="text-slate-400 text-[10px] block uppercase font-bold">Assigned Territory</span>
                <span className="font-semibold text-slate-100">{driverUser.zones?.join(', ') || 'Ogden / Salt Lake City'}</span>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block uppercase font-bold">Vehicle Class</span>
                <span className="font-semibold text-slate-100">{driverUser.vehicle}</span>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block uppercase font-bold">Door Check SLA</span>
                <span className="font-semibold text-emerald-400">&lt; 6.0 Mins Target</span>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block uppercase font-bold">Payout Authority</span>
                <span className="font-semibold text-indigo-300">Instant Doorstep Authorized</span>
              </div>
            </div>
          </div>

          {/* PRIMARY METRICS GRID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Metric 1: Successful Pickups Completed */}
            <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Successful Pickups</span>
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>
              <div>
                <div className="text-3xl font-extrabold font-mono tracking-tight text-slate-900">
                  {142 + orders.filter(o => o.status === 'verified' || o.status === 'paid').length}
                </div>
                <div className="text-xs text-emerald-700 font-semibold flex items-center gap-1 mt-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>+14 pickups completed this week</span>
                </div>
              </div>
              <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                100% verified doorstep handover record
              </div>
            </div>

            {/* Metric 2: Average Inspection Time */}
            <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Avg Inspection Time</span>
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <Clock className="w-5 h-5" />
                </div>
              </div>
              <div>
                <div className="text-3xl font-extrabold font-mono tracking-tight text-indigo-600">
                  4.2 <span className="text-sm font-semibold text-slate-500">mins / device</span>
                </div>
                <div className="text-xs text-indigo-700 font-semibold flex items-center gap-1 mt-1">
                  <Zap className="w-3.5 h-3.5 text-indigo-600" />
                  <span>1.8 mins faster than SLA benchmark (6.0m)</span>
                </div>
              </div>
              <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                Fast & secure doorstep verification
              </div>
            </div>

            {/* Metric 3: On-Time Arrival SLA */}
            <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">On-Time Arrival Rate</span>
                <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                  <Target className="w-5 h-5" />
                </div>
              </div>
              <div>
                <div className="text-3xl font-extrabold font-mono tracking-tight text-blue-600">
                  99.2%
                </div>
                <div className="text-xs text-blue-700 font-semibold flex items-center gap-1 mt-1">
                  <Award className="w-3.5 h-3.5" />
                  <span>141 of 142 on-time arrivals</span>
                </div>
              </div>
              <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                GPS WebSocket live tracking active
              </div>
            </div>

            {/* Metric 4: First-Pass Verification Accuracy */}
            <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Condition Match Accuracy</span>
                <div className="p-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-100">
                  <ShieldCheck className="w-5 h-5" />
                </div>
              </div>
              <div>
                <div className="text-3xl font-extrabold font-mono tracking-tight text-amber-600">
                  98.6%
                </div>
                <div className="text-xs text-amber-800 font-semibold flex items-center gap-1 mt-1">
                  <FileCheck className="w-3.5 h-3.5" />
                  <span>Zero unaddressed condition mismatches</span>
                </div>
              </div>
              <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                IMEI blacklist & iCloud gate active
              </div>
            </div>
          </div>

          {/* INSPECTION TIME BREAKDOWN & PERFORMANCE ANALYSIS */}
          <div className="grid lg:grid-cols-12 gap-6">
            
            {/* LEFT: DOORSTEP INSPECTION TIME STAGE BREAKDOWN */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
              <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                <div>
                  <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                    <Clock className="w-4 h-4 text-indigo-600" />
                    <span>Average Inspection Time Stage Breakdown</span>
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Granular minute-by-minute breakdown of doorstep inspection tasks (Average total: <strong className="text-slate-900">4.2 minutes</strong>).
                  </p>
                </div>
                <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 font-bold border border-emerald-200 shrink-0">
                  Target SLA: &lt; 6.0m
                </span>
              </div>

              {/* STAGE BREAKDOWN METERS */}
              <div className="space-y-4">
                {/* Stage 1: IMEI Dial & ESN Lock Check */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-700 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold flex items-center justify-center">1</span>
                      <span>IMEI *#06# Dial & Security Blacklist Query</span>
                    </span>
                    <span className="font-mono text-indigo-700 font-bold">1.1 min (26%)</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-600 rounded-full" style={{ width: '26%' }}></div>
                  </div>
                </div>

                {/* Stage 2: iCloud & Find My Logout */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-700 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold flex items-center justify-center">2</span>
                      <span>iCloud / Find My Activation Lock Removal</span>
                    </span>
                    <span className="font-mono text-indigo-700 font-bold">1.4 min (33%)</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-600 rounded-full" style={{ width: '33%' }}></div>
                  </div>
                </div>

                {/* Stage 3: Screen & Touch Digitizer Check */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-700 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold flex items-center justify-center">3</span>
                      <span>Screen Digitizer, Camera & Physical Inspection</span>
                    </span>
                    <span className="font-mono text-indigo-700 font-bold">1.2 min (29%)</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-600 rounded-full" style={{ width: '29%' }}></div>
                  </div>
                </div>

                {/* Stage 4: Seller ID Verification & Pass Sign-Off */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-700 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center justify-center">4</span>
                      <span>Seller Photo ID Verification & Instant Payout Release</span>
                    </span>
                    <span className="font-mono text-emerald-700 font-bold">0.5 min (12%)</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: '12%' }}></div>
                  </div>
                </div>
              </div>

              {/* OVERALL TIMELINE SLA COMPARISON BAR */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs space-y-2">
                <div className="flex items-center justify-between font-bold text-slate-800">
                  <span>Courier Avg: 4.2m</span>
                  <span className="text-slate-500">Max SLA Ceiling: 6.0m</span>
                </div>
                <div className="relative w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: '70%' }}></div>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span>⚡ 1.8 mins under SLA maximum buffer</span>
                  <span className="text-emerald-700 font-bold">Pass SLA ✓</span>
                </div>
              </div>
            </div>

            {/* RIGHT: COURIER BADGES & AUDIT CREDENTIALS */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
              <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-100 pb-3">
                <Award className="w-4 h-4 text-amber-500" />
                <span>Qualifications & Achievements</span>
              </h4>

              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0 font-bold">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="font-bold text-xs text-amber-950">IMEI Security Specialist</h5>
                    <p className="text-[11px] text-amber-800 mt-0.5">
                      Completed 100+ clean IMEI security checks with zero carrier blacklist flags.
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-200 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 font-bold">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="font-bold text-xs text-indigo-950">Rapid Doorstep Responder</h5>
                    <p className="text-[11px] text-indigo-800 mt-0.5">
                      Maintains an average arrival time under 20 minutes across Ogden ↔ SLC ↔ Provo.
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 font-bold">
                    <DollarSign className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="font-bold text-xs text-emerald-950">Instant Payout Cleared</h5>
                    <p className="text-[11px] text-emerald-800 mt-0.5">
                      Authorized to verify and release doorstep Zelle/cash payouts up to $2,500.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RECENT COMPLETED PICKUPS LOG TABLE */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                  <Activity className="w-4 h-4 text-indigo-600" />
                  <span>Recent Doorstep Pickup Audit Log</span>
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Complete log of verified device pickups, inspection times, and payout release statuses.
                </p>
              </div>
              <span className="text-xs font-mono text-slate-400">Total Payout Handled: ${orders.reduce((sum, o) => sum + o.final_payout, 38500).toLocaleString()}</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/50">
                    <th className="py-2.5 px-3">Order #</th>
                    <th className="py-2.5 px-3">Device Specs</th>
                    <th className="py-2.5 px-3">Pickup Location</th>
                    <th className="py-2.5 px-3">Inspection Time</th>
                    <th className="py-2.5 px-3">IMEI & Checklist</th>
                    <th className="py-2.5 px-3">Payout Value</th>
                    <th className="py-2.5 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((ord, idx) => (
                    <tr key={ord.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3 font-mono font-bold text-indigo-600">
                        {ord.order_number}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900">
                        {ord.device_brand} {ord.device_model} ({ord.device_storage})
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {ord.pickup_address} ({ord.pickup_zip})
                      </td>
                      <td className="py-3 px-3 font-mono text-indigo-700 font-bold">
                        {3 + (idx % 3)}m {15 + (idx * 12) % 40}s
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>Passed Door Test</span>
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono font-extrabold text-slate-900">
                        ${ord.final_payout}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                          ord.status === 'verified' || ord.status === 'paid'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}>
                          {ord.status.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {/* Baseline historical rows */}
                  <tr className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-indigo-600">ORD-89210</td>
                    <td className="py-3 px-3 font-semibold text-slate-900">Apple iPhone 15 Pro Max (256GB)</td>
                    <td className="py-3 px-3 text-slate-600">142 S Main St, Salt Lake City (84101)</td>
                    <td className="py-3 px-3 font-mono text-indigo-700 font-bold">3m 48s</td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span>Passed Door Test</span>
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono font-extrabold text-slate-900">$820</td>
                    <td className="py-3 px-3 text-right">
                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Paid
                      </span>
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-indigo-600">ORD-89204</td>
                    <td className="py-3 px-3 font-semibold text-slate-900">Samsung Galaxy S24 Ultra (512GB)</td>
                    <td className="py-3 px-3 text-slate-600">5200 S State St, Murray (84107)</td>
                    <td className="py-3 px-3 font-mono text-indigo-700 font-bold">4m 12s</td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span>Passed Door Test</span>
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono font-extrabold text-slate-900">$740</td>
                    <td className="py-3 px-3 text-right">
                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Paid
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* INTEGRATED DISPATCH MAP VIEW */}
      <DriverTerritoryMap
        orders={orders}
        selectedOrder={selectedOrder}
        onSelectOrder={(ord) => setSelectedOrder(ord)}
        driverUser={driverUser}
        currentCoop={currentCoop}
      />

      {/* FREE NETWORK FAIR USE POLICY & 70-MILE PICKUP RADIUS BANNER */}
      <div className="p-4 rounded-2xl bg-cyan-50 border border-cyan-200 text-cyan-900 text-xs flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-start gap-2.5">
          <Info className="w-5 h-5 text-cyan-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-extrabold text-cyan-950 flex items-center gap-1.5">
              <span>Inter-Coop Free Network Mandatory Pickup Policy</span>
              <span className="px-2 py-0.5 rounded bg-cyan-200/80 text-cyan-900 text-[10px] uppercase font-bold">70-Mile Radius</span>
            </div>
            <p className="text-[11px] text-cyan-800 mt-0.5">
              Anyone using the free inter-coop network <strong className="font-bold">must pick up all orders within their territory</strong> (enforcing a mandatory 70-mile radius calculated from their onboarding center ZIP code).
            </p>
          </div>
        </div>

        <div className="shrink-0 font-mono text-[10px] font-bold bg-white px-3 py-1.5 rounded-xl border border-cyan-200 text-cyan-800">
          Ogden ↔ Salt Lake ↔ Provo Corridor
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT ORDER QUEUE */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-2">
            Active Driver Queue ({orders.length})
          </h3>

          <div className="space-y-2">
            {orders.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No active jobs in your queue currently.
              </div>
            ) : (
              orders.map((ord) => (
                <div
                  key={ord.id}
                  onClick={() => setSelectedOrder(ord)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                    selectedOrder?.id === ord.id
                      ? 'bg-indigo-50/70 border-2 border-indigo-600 shadow-xs'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs font-bold text-indigo-600">{ord.order_number}</span>
                    <span className="text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                      {ord.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="font-bold text-slate-900 text-xs">
                    {ord.device_brand} {ord.device_model}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    <span className="truncate">{ord.pickup_address}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* RIGHT ACTIVE JOB WORKFLOW */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-sm">
          {selectedOrder ? (
            <>
              {/* JOB OVERVIEW */}
              <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold">
                      {selectedOrder.order_number}
                    </span>
                    <h3 className="text-lg font-bold text-slate-900">
                      {selectedOrder.device_brand} {selectedOrder.device_model} ({selectedOrder.device_storage})
                    </h3>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Seller: <strong className="text-slate-900 font-semibold">{selectedOrder.seller_name}</strong> • Phone: <strong className="text-indigo-600 font-semibold">{selectedOrder.seller_phone}</strong>
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                    <Navigation className="w-3.5 h-3.5 text-indigo-600" />
                    <span>{selectedOrder.pickup_address} (ZIP {selectedOrder.pickup_zip})</span>
                  </p>
                </div>

                <div className="text-right bg-slate-50 px-4 py-2 rounded-xl border border-slate-200">
                  <div className="text-xs text-slate-500">Doorstep Payout</div>
                  <div className="text-xl font-extrabold font-mono text-emerald-600">${selectedOrder.final_payout}</div>
                </div>
              </div>

              {/* ACTIVE 10-SECOND MISMATCH UNDO TIMER BANNER */}
              {(mismatchTimers[selectedOrder.id] || 0) > 0 && (
                <div className="p-4 rounded-2xl bg-amber-500 text-white border-2 border-amber-600 shadow-md space-y-3 animate-fade-in">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start sm:items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-600 border border-amber-400/40 flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-5 h-5 text-amber-100" />
                      </div>
                      <div>
                        <div className="font-extrabold text-sm uppercase tracking-wider flex items-center gap-2">
                          <span>Condition Mismatch Flagged</span>
                          <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-amber-950/40 text-amber-200 border border-amber-400/30 font-black">
                            ⏱️ {mismatchTimers[selectedOrder.id]}s Left
                          </span>
                        </div>
                        <p className="text-xs text-amber-100 mt-0.5">
                          Pressed by accident? You can cancel and unflag this mismatch before the timer expires.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleUnflagMismatch(selectedOrder.id)}
                      className="px-4 py-2.5 rounded-xl bg-white text-amber-950 hover:bg-amber-100 font-extrabold text-xs shadow-sm transition-all flex items-center justify-center gap-2 uppercase tracking-wider shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4 text-amber-800" />
                      <span>Undo / Cancel Mismatch ({mismatchTimers[selectedOrder.id]}s)</span>
                    </button>
                  </div>

                  {/* TIMED PROGRESS BAR */}
                  <div className="w-full h-2 bg-amber-950/30 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-white transition-all duration-1000 ease-linear rounded-full"
                      style={{ width: `${((mismatchTimers[selectedOrder.id] || 0) / 10) * 100}%` }}
                    />
                  </div>
                </div>
              )}

              {/* PICKUP RECEIPT CONFIRMATION & GRAYED OUT COST OF PICKUP FIELD */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Confirm Receipt of Pickup Order</span>
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      A real-time notification with audio alert confirms receipt to the originating tenant coop.
                    </p>
                  </div>

                  <button
                    onClick={() => handleConfirmPickupReceipt(selectedOrder.id)}
                    disabled={pickupConfirmedOrders[selectedOrder.id] || !selectedOrder.coop_accept_required}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 uppercase tracking-wider shadow-xs ${
                      pickupConfirmedOrders[selectedOrder.id] || !selectedOrder.coop_accept_required
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200 cursor-default'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>
                      {pickupConfirmedOrders[selectedOrder.id] || !selectedOrder.coop_accept_required
                        ? 'Pickup Receipt Confirmed ✓'
                        : 'Confirm Receipt of Pickup Order'}
                    </span>
                  </button>
                </div>

                {/* GRAYED OUT COST OF PICKUP FIELD */}
                <div className="pt-2 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                      <Lock className="w-3 h-3 text-slate-400" />
                      <span>Cost of Pickup ($)</span>
                    </label>
                    <input
                      type="text"
                      disabled
                      value="$0.00 (Network Free Tier)"
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-200 text-slate-400 font-mono text-xs cursor-not-allowed border border-slate-300"
                    />
                  </div>
                  <div className="text-[10px] text-slate-500 leading-tight">
                    <span className="font-bold text-amber-700 block">🔒 Future Pay Gate Feature Option:</span>
                    This cost of pickup field is grayed out. In a future update, this will be implemented behind an optional pay gate for coops choosing premium dispatch compensation.
                  </div>
                </div>
              </div>

              {/* STEP STATUS CONTROL */}
              <div className="space-y-3">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Pickup Status Progression
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => handleUpdateStatus('en_route')}
                    disabled={selectedOrder.status !== 'assigned'}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 uppercase tracking-wider ${
                      selectedOrder.status === 'en_route'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40'
                    }`}
                  >
                    <Truck className="w-3.5 h-3.5" />
                    <span>En Route</span>
                  </button>

                  <button
                    onClick={() => handleUpdateStatus('arrived')}
                    disabled={selectedOrder.status !== 'en_route'}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 uppercase tracking-wider ${
                      selectedOrder.status === 'arrived'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Arrived at Door</span>
                  </button>

                  <div className={`py-2.5 rounded-xl text-xs font-bold border text-center uppercase tracking-wider ${
                    selectedOrder.status === 'verified'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 font-bold'
                      : 'bg-slate-50 border-slate-200 text-slate-400'
                  }`}>
                    {selectedOrder.status === 'verified' ? 'Verified Pass' : 'Verification Stage'}
                  </div>
                </div>

                {selectedOrder.status === 'en_route' && (
                  <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 font-semibold text-indigo-900">
                      <Radio className="w-4 h-4 text-indigo-600 animate-pulse" />
                      <span>Live GPS WebSocket Beacon Active (Broadcasting location to Partner Dashboard)</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        sendLocationUpdate({
                          order_id: selectedOrder.id,
                          driver_id: driverUser.id,
                          driver_name: driverUser.name,
                          lat: 30.2672 + (Math.random() - 0.5) * 0.005,
                          lng: -97.7431 + (Math.random() - 0.5) * 0.005,
                          progress_percent: 65,
                          speed_mph: 32,
                          eta_minutes: 6,
                          current_street: 'N Lamar Blvd (Live Driver Ping)'
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold uppercase tracking-wider shadow-xs"
                    >
                      Broadcast GPS Pulse
                    </button>
                  </div>
                )}
              </div>

              {/* DOOR VERIFICATION & IMEI GATE SECTION */}
              {selectedOrder.status === 'arrived' && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-5">
                  <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-indigo-600" />
                      <span>Doorstep Checklist & IMEI Security Gate</span>
                    </h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-bold">
                      IMEI Failed Attempts: {selectedOrder.imei_failed_attempts}/8
                    </span>
                  </div>

                  {verifyError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                      {verifyError}
                    </div>
                  )}

                  {/* IMEI INPUT GATE */}
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      Enter 15-Digit Device IMEI Number
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        placeholder="358291048291048"
                        value={imeiInput}
                        onChange={(e) => setImeiInput(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-300 font-mono text-xs text-indigo-700 tracking-wider focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                    <p className="text-[10px] text-slate-500">
                      Dial *#06# on seller's device screen to display IMEI.
                    </p>
                  </div>

                  {/* CHECKLIST ITEMS */}
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-slate-700">
                      Required Inspection Checklist
                    </label>

                    {[
                      { id: 'chk_1', text: 'iCloud / Find My account signed out completely' },
                      { id: 'chk_2', text: 'Device powers on & screen digitizer test passes' },
                      { id: 'chk_3', text: 'Physical body condition matches quote description' },
                      { id: 'chk_4', text: 'Seller photo ID matched payout account recipient' }
                    ].map((chk) => (
                      <label
                        key={chk.id}
                        className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200 cursor-pointer text-xs"
                      >
                        <span className="text-slate-700">{chk.text}</span>
                        <input
                          type="checkbox"
                          checked={checklistValues[chk.id] !== false}
                          onChange={(e) =>
                            setChecklistValues({ ...checklistValues, [chk.id]: e.target.checked })
                          }
                          className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-600"
                        />
                      </label>
                    ))}
                  </div>

                  {/* MISMATCH REASON INPUT */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Notes / Mismatch Reason (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Unstated screen scratch on bottom left"
                      value={mismatchReason}
                      onChange={(e) => setMismatchReason(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                    />
                  </div>

                  {/* PASS / FAIL BUTTONS */}
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <button
                      type="button"
                      disabled={verifying}
                      onClick={() => handleVerifySubmit(false)}
                      className="py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition-all flex items-center justify-center gap-1.5 uppercase tracking-wider shadow-xs"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Flag Condition Mismatch</span>
                    </button>

                    <button
                      type="button"
                      disabled={verifying}
                      onClick={() => handleVerifySubmit(true)}
                      className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-xs flex items-center justify-center gap-1.5 uppercase tracking-wider"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{verifying ? 'Submitting...' : 'Submit Verification Pass'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* CONDITION MISMATCH ACTIVE CARD */}
              {selectedOrder.status === 'mismatch' && (
                <div className="p-5 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 space-y-4 shadow-sm animate-fade-in">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-200/80 pb-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-5 h-5 text-amber-700" />
                      </div>
                      <div>
                        <h4 className="font-extrabold text-sm text-amber-950 uppercase tracking-wider">
                          Condition Mismatch Currently Flagged
                        </h4>
                        <p className="text-xs text-amber-800 mt-0.5">
                          This order was flagged as a device condition mismatch.
                          {selectedOrder.notes && (
                            <span className="block font-bold mt-0.5 text-amber-900">
                              Reason: "{selectedOrder.notes}"
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleUnflagMismatch(selectedOrder.id)}
                      className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs transition-all shadow-sm flex items-center justify-center gap-2 uppercase tracking-wider shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4 text-amber-100" />
                      <span>Clear Mismatch Flag & Resume Inspection</span>
                    </button>
                  </div>

                  <div className="text-[11px] text-amber-800 bg-amber-100/70 p-3 rounded-xl border border-amber-200 flex items-center gap-2">
                    <Info className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>
                      If you pressed mismatch by accident or reached an agreement with the seller, click <strong>Clear Mismatch Flag</strong> above to restore the order to <strong>Arrived at Door</strong> status.
                    </span>
                  </div>
                </div>
              )}

              {/* VERIFIED SUMMARY */}
              {selectedOrder.status === 'verified' && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Doorstep Verification Passed & Logged!</span>
                  </div>
                  <div className="text-emerald-700">
                    Partner has received notification to release instant payment to seller.
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="p-12 text-center text-xs text-slate-500">
              Select an order from the queue to view delivery workflow.
            </div>
          )}
        </div>
      </div>
        </>
      )}
    </div>
  );
};
