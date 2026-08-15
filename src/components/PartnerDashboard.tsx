import React, { useState, useEffect, useCallback } from 'react';
import { useToast } from '../context/ToastContext.js';
import { Tenant, Partner, Order, Driver, ChecklistTemplate, OrderEvent, OrderStatus, SaasConfig } from '../types.js';
import {
  LayoutDashboard,
  Clock,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Truck,
  DollarSign,
  Plus,
  RefreshCw,
  Sliders,
  CreditCard,
  FileCheck,
  Send,
  ExternalLink,
  Lock,
  Radio,
  Activity,
  MapPin,
  Compass,
  Sparkles,
  Check,
  Printer,
  Package,
  Globe,
  FileText,
  X,
  ShieldCheck,
  HelpCircle,
  Crown,
  Award,
  Zap,
  UserCheck,
  Share2,
  Gift
} from 'lucide-react';
import { PartnerFAQ } from './PartnerFAQ.js';
import { CustodyInventoryPanel } from './CustodyInventoryPanel.js';
import { PartnerReferralPanel } from './PartnerReferralPanel.js';
import { getPartnerTierInfo, getAllPartnerTiers, mapSaasTiersToPartnerTiers } from '../services/partnerTierService.js';
import { useCentralSaasConfig } from '../services/saasConfigModule.js';
import {
  fetchOrders,
  dispatchOrder,
  releasePayment,
  acceptCrossCoopOrder,
  fetchChecklists,
  createChecklist,
  subscribePlan,
  createStripeCheckoutSession,
  updatePartnerSubdomain,
  updatePartnerPricing,
  fetchPartnerPricing,
  getQuote,
  updatePartnerTierSettings,
  fetchPartnerDrivers,
  createPartnerDriver,
  fetchSaasConfig
} from '../lib/api.js';
import { useOrderTrackingWebSocket } from '../lib/useWebSocket.js';
import { LiveDriverTrackerMap } from './LiveDriverTrackerMap.js';

interface PartnerDashboardProps {
  currentCoop: Tenant;
  userToken: string;
  partnerUser: Partner;
  onRefreshUser: () => void;
  onGoToAdmin?: () => void;
}

export const PartnerDashboard: React.FC<PartnerDashboardProps> = ({
  currentCoop,
  userToken,
  partnerUser,
  onRefreshUser,
  onGoToAdmin
}) => {
  const toast = useToast();
  const [tab, setTab] = useState<'pipeline' | 'couriers' | 'pricing' | 'custody' | 'crosscoop' | 'checklists' | 'billing' | 'branding' | 'referrals' | 'faq'>('pipeline');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);

  // STORE-BOUND COURIERS STATE
  const [storeDrivers, setStoreDrivers] = useState<Driver[]>([]);
  const [showAddDriverModal, setShowAddDriverModal] = useState(false);
  const [newDriverName, setNewDriverName] = useState('');
  const [newDriverEmail, setNewDriverEmail] = useState('');
  const [newDriverPhone, setNewDriverPhone] = useState('');
  const [newDriverVehicle, setNewDriverVehicle] = useState('');
  const [creatingDriver, setCreatingDriver] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [shippingLabelOrder, setShippingLabelOrder] = useState<Order | null>(null);
  const [latestWsToast, setLatestWsToast] = useState<{ message: string; type: string } | null>(null);
  const [showTierModal, setShowTierModal] = useState<boolean>(false);
  const { saasConfig, tiers } = useCentralSaasConfig();

  const tierInfo = getPartnerTierInfo(partnerUser.plan, tiers);

  // Subdomain & Scoped Permissions State
  const [editSubdomainSlug, setEditSubdomainSlug] = useState<string>(
    partnerUser.subdomain_slug || currentCoop.subdomain_slug || currentCoop.code || ''
  );
  const [editCustomDomain, setEditCustomDomain] = useState<string>(
    partnerUser.custom_domain || currentCoop.custom_domain || ''
  );
  const [updatingSubdomain, setUpdatingSubdomain] = useState<boolean>(false);

  // Tier 2 & Tier 4 Capability Settings
  const [restrict10MileRadius, setRestrict10MileRadius] = useState<boolean>(
    partnerUser.restrict_10_mile_radius ?? currentCoop.restrict_10_mile_radius ?? false
  );
  const [pickupServiceFee, setPickupServiceFee] = useState<number>(
    partnerUser.pickup_service_fee ?? currentCoop.pickup_service_fee ?? 0
  );

  // Multi-tenant Database & Accepted Devices State
  const [tenantDatabaseUrl, setTenantDatabaseUrl] = useState<string>(
    (partnerUser as any).database_url || (currentCoop as any).database_url || ''
  );
  const [acceptedDevices, setAcceptedDevices] = useState<string[]>(
    (partnerUser as any).accepted_devices || (currentCoop as any).accepted_devices || ['smartphones', 'tablets', 'smartwatches', 'laptops', 'gaming_consoles']
  );

  // Tenant Custom Pricing & Online Match State
  const [pricingMode, setPricingMode] = useState<'network_default' | 'percentage_adjustment' | 'dollar_adjustment' | 'custom_override'>(
    partnerUser.pricing_mode || currentCoop.pricing_mode || 'network_default'
  );
  const [percentageAdj, setPercentageAdj] = useState<number>(
    partnerUser.percentage_adjustment ?? currentCoop.percentage_adjustment ?? 0
  );
  const [dollarAdj, setDollarAdj] = useState<number>(
    partnerUser.dollar_adjustment ?? currentCoop.dollar_adjustment ?? 0
  );
  const [samedayDiscount, setSamedayDiscount] = useState<number>(
    partnerUser.sameday_discount_percent ?? currentCoop.sameday_discount_percent ?? 20
  );
  const [onlineBrandName, setOnlineBrandName] = useState<string>(
    partnerUser.match_online_presence_name || currentCoop.match_online_presence_name || `${currentCoop.name} Online Rates`
  );
  const [customPriceMatrix, setCustomPriceMatrix] = useState<Record<string, number>>(
    partnerUser.custom_price_matrix || currentCoop.custom_price_matrix || {
      'Apple:iPhone 15 Pro Max:256GB': 480,
      'Apple:iPhone 15 Pro:128GB': 400,
      'Samsung:Galaxy S24 Ultra:256GB': 460
    }
  );

  // Custom MSRP Matrix (Brand New MSRP per Model)
  const [customMsrpMatrix, setCustomMsrpMatrix] = useState<Record<string, number>>(
    partnerUser.custom_msrp_matrix || currentCoop.custom_msrp_matrix || {
      'Apple:iPhone 16 Pro Max:256GB': 1199,
      'Apple:iPhone 16 Pro:128GB': 999,
      'Apple:iPhone 15 Pro Max:256GB': 1099,
      'Apple:iPhone 15 Pro:128GB': 899,
      'Apple:iPhone 15:128GB': 699,
      'Samsung:Galaxy S24 Ultra:256GB': 1299,
      'Google:Pixel 8 Pro:128GB': 899
    }
  );

  // Locked Device Policy Settings
  const [buyLockedDevices, setBuyLockedDevices] = useState<boolean>(
    partnerUser.buy_locked_devices ?? currentCoop.buy_locked_devices ?? true
  );
  const [lockedDevicePayPercent, setLockedDevicePayPercent] = useState<number>(
    partnerUser.locked_device_pay_percent ?? currentCoop.locked_device_pay_percent ?? 5
  );

  // Condition Multipliers
  const [conditionMultipliers, setConditionMultipliers] = useState<{
    like_new: number;
    good: number;
    fair: number;
    broken: number;
  }>(
    partnerUser.condition_multipliers || currentCoop.condition_multipliers || {
      like_new: 1.0,
      good: 0.85,
      fair: 0.65,
      broken: 0.40
    }
  );

  // Physical Characteristic Deductions
  const [characteristicDeductions, setCharacteristicDeductions] = useState<{
    screen_cracked_pct: number;
    battery_subpar_pct: number;
    functional_issue_pct: number;
  }>(
    partnerUser.characteristic_deductions || currentCoop.characteristic_deductions || {
      screen_cracked_pct: 15,
      battery_subpar_pct: 10,
      functional_issue_pct: 20
    }
  );

  const [savingPricing, setSavingPricing] = useState<boolean>(false);

  // Live Simulator State
  const [simBrand, setSimBrand] = useState<string>('Apple');
  const [simModel, setSimModel] = useState<string>('iPhone 15 Pro');
  const [simStorage, setSimStorage] = useState<string>('128GB');
  const [simCondition, setSimCondition] = useState<'like_new' | 'good' | 'fair' | 'broken'>('good');
  const [simZip, setSimZip] = useState<string>(partnerUser.territory_zips?.[0] || currentCoop.hub_zip || '84101');
  const [simIsLocked, setSimIsLocked] = useState<boolean>(false);
  const [simScreenCracked, setSimScreenCracked] = useState<boolean>(false);
  const [simBatterySubpar, setSimBatterySubpar] = useState<boolean>(false);
  const [simFunctionalIssue, setSimFunctionalIssue] = useState<boolean>(false);
  const [simQuote, setSimQuote] = useState<any>(null);
  const [simLoading, setSimLoading] = useState<boolean>(false);

  const handleSavePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPricing(true);
    try {
      const res = await updatePartnerPricing(
        {
          pricing_mode: pricingMode,
          percentage_adjustment: Number(percentageAdj),
          dollar_adjustment: Number(dollarAdj),
          sameday_discount_percent: Number(samedayDiscount),
          match_online_presence_name: onlineBrandName,
          custom_price_matrix: customPriceMatrix,
          custom_msrp_matrix: customMsrpMatrix,
          buy_locked_devices: buyLockedDevices,
          locked_device_pay_percent: Number(lockedDevicePayPercent),
          condition_multipliers: conditionMultipliers,
          characteristic_deductions: characteristicDeductions,
          database_url: tenantDatabaseUrl,
          accepted_devices: acceptedDevices
        },
        userToken
      );

      // Save Tier Settings (10-mile radius restriction & pickup fee cap)
      await updatePartnerTierSettings(
        {
          restrict_10_mile_radius: restrict10MileRadius,
          pickup_service_fee: Number(pickupServiceFee)
        },
        userToken
      );

      toast.success(res.message || 'Store pricing & MSRP rules updated successfully!', 'Pricing Updated');
      onRefreshUser();
      // Auto re-run simulation quote
      runSimQuote();
    } catch (err: any) {
      toast.error(err.message || 'Failed to update store pricing', 'Error');
    } finally {
      setSavingPricing(false);
    }
  };

  const runSimQuote = async () => {
    setSimLoading(true);
    try {
      const quote = await getQuote({
        brand: simBrand,
        model: simModel,
        storage: simStorage,
        condition: simCondition,
        zip_code: simZip,
        is_locked: simIsLocked,
        screen_cracked: simScreenCracked,
        battery_subpar: simBatterySubpar,
        functional_issue: simFunctionalIssue
      });
      setSimQuote(quote);
    } catch (err: any) {
      console.error('Simulator quote error:', err);
    } finally {
      setSimLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'pricing') {
      runSimQuote();
    }
  }, [
    tab, simBrand, simModel, simStorage, simCondition, simZip,
    simIsLocked, simScreenCracked, simBatterySubpar, simFunctionalIssue,
    pricingMode, percentageAdj, dollarAdj, samedayDiscount,
    buyLockedDevices, lockedDevicePayPercent, conditionMultipliers, characteristicDeductions
  ]);

  const handleSaveSubdomain = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdatingSubdomain(true);
    try {
      const res = await updatePartnerSubdomain(editSubdomainSlug, editCustomDomain, userToken);
      toast.success(res.message || 'Subdomain & DNS routing updated successfully!', 'Subdomain Updated');
      onRefreshUser();
    } catch (err: any) {
      toast.error(err.message || 'Failed to update subdomain', 'Error');
    } finally {
      setUpdatingSubdomain(false);
    }
  };

  const handleRealtimeOrderUpdate = useCallback((updatedOrder: Order, event?: OrderEvent) => {
    setOrders((prev) => {
      const idx = prev.findIndex((o) => o.id === updatedOrder.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = updatedOrder;
        return next;
      } else {
        return [updatedOrder, ...prev];
      }
    });

    // Update tracked order if it's currently open
    setTrackedOrder((curr) => (curr && curr.id === updatedOrder.id ? updatedOrder : curr));

    setLatestWsToast({
      message: `⚡ Realtime WebSocket Push: Order #${updatedOrder.order_number} status updated to ${updatedOrder.status.replace('_', ' ').toUpperCase()}`,
      type: updatedOrder.status
    });

    setTimeout(() => {
      setLatestWsToast(null);
    }, 6000);
  }, []);

  const { isConnected, activeLocations, recentEvents, sendLocationUpdate } = useOrderTrackingWebSocket({
    partnerId: partnerUser.id,
    onOrderUpdated: handleRealtimeOrderUpdate
  });

  // Dispatch modal
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [dispatchProvider, setDispatchProvider] = useState<'manual' | 'buyback_network'>('manual');
  const [manualDriverId, setManualDriverId] = useState<string>('driver_1');

  // Checklist builder state
  const [checklists, setChecklists] = useState<ChecklistTemplate[]>([]);
  const [newChecklistName, setNewChecklistName] = useState('');
  const [checklistItems, setChecklistItems] = useState<Array<{ id: string; text: string; required: boolean; type: 'boolean' | 'photo' }>>([
    { id: 'item_1', text: 'iCloud / Google Find My Account Signed Out', required: true, type: 'boolean' },
    { id: 'item_2', text: 'Power on & touch digitizer test pass', required: true, type: 'boolean' },
    { id: 'item_3', text: 'Physical body matches quoted condition', required: true, type: 'boolean' },
    { id: 'item_4', text: 'Seller photo ID matched account recipient', required: true, type: 'boolean' }
  ]);

  const loadStoreDrivers = async () => {
    try {
      const res = await fetchPartnerDrivers(userToken);
      setStoreDrivers(res.drivers);
    } catch (err) {
      console.error('Failed to load store drivers:', err);
    }
  };

  const handleCreateDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDriverName || !newDriverEmail) {
      toast.error('Courier name and email are required', 'Missing Information');
      return;
    }
    setCreatingDriver(true);
    try {
      const res = await createPartnerDriver(
        {
          name: newDriverName,
          email: newDriverEmail,
          phone: newDriverPhone || '(801) 555-0199',
          vehicle: newDriverVehicle || '2023 Delivery Vehicle',
          zones: partnerUser.territory_zips || ['84101']
        },
        userToken
      );
      toast.success(`Courier ${res.driver.name} created and bound to ${partnerUser.company}!`, 'Courier Created');
      setShowAddDriverModal(false);
      setNewDriverName('');
      setNewDriverEmail('');
      setNewDriverPhone('');
      setNewDriverVehicle('');
      loadStoreDrivers();
    } catch (err: any) {
      toast.error(err.message || 'Failed to create courier', 'Creation Error');
    } finally {
      setCreatingDriver(false);
    }
  };

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const orderRes = await fetchOrders({ partner_id: partnerUser.id });
      setOrders(orderRes.orders);

      const chkRes = await fetchChecklists(currentCoop.id);
      setChecklists(chkRes.checklists);

      await loadStoreDrivers();
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
    const interval = setInterval(loadDashboardData, 8000); // Live poll
    return () => clearInterval(interval);
  }, [partnerUser.id, currentCoop.id]);

  const handleSimulateStep = async (orderId: string) => {
    try {
      await fetch(`/api/orders/${orderId}/location`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat: 30.2672 + (Math.random() - 0.5) * 0.008,
          lng: -97.7431 + (Math.random() - 0.5) * 0.008,
          progress_percent: Math.floor(Math.random() * 60 + 20),
          speed_mph: Math.floor(Math.random() * 15 + 20),
          eta_minutes: Math.floor(Math.random() * 8 + 3),
          current_street: 'Live GPS Pulse (' + new Date().toLocaleTimeString() + ')'
        })
      });
    } catch (err) {
      console.error('Failed to send simulated location tick:', err);
    }
  };

  // Visual Status Category Helper
  const getStatusCategoryInfo = (status: OrderStatus) => {
    switch (status) {
      case 'pending':
      case 'assigned':
      case 'en_route':
        return {
          stageKey: 'pending_pickup',
          badgeTitle: 'Pending Pickup',
          subLabel: status === 'pending' ? 'Unassigned' : status === 'assigned' ? 'Courier Assigned' : 'En Route to Door',
          badgeStyle: 'bg-amber-500 text-white shadow-xs',
          chipStyle: 'bg-amber-50 text-amber-800 border-amber-200',
          cardBorder: 'border-l-4 border-l-amber-500 border-slate-200',
          stepIndex: 1,
          icon: Truck,
          bgGlow: 'bg-amber-500/10'
        };
      case 'arrived':
      case 'verified':
      case 'mismatch':
        return {
          stageKey: 'verification',
          badgeTitle: 'Verification In-Progress',
          subLabel: status === 'arrived' ? 'Arrived at Doorstep' : status === 'verified' ? 'Verified (Awaiting Pay Release)' : 'Mismatch Review',
          badgeStyle: status === 'mismatch' ? 'bg-amber-600 text-white shadow-xs' : 'bg-indigo-600 text-white shadow-xs',
          chipStyle: status === 'mismatch' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-indigo-50 text-indigo-800 border-indigo-200',
          cardBorder: status === 'mismatch' ? 'border-l-4 border-l-amber-500 border-slate-200' : 'border-l-4 border-l-indigo-600 border-slate-200',
          stepIndex: 2,
          icon: FileCheck,
          bgGlow: 'bg-indigo-500/10'
        };
      case 'paid':
        return {
          stageKey: 'payment_released',
          badgeTitle: 'Payment Released',
          subLabel: 'Instant Payout Completed',
          badgeStyle: 'bg-emerald-600 text-white shadow-xs',
          chipStyle: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          cardBorder: 'border-l-4 border-l-emerald-500 border-slate-200',
          stepIndex: 3,
          icon: CheckCircle2,
          bgGlow: 'bg-emerald-500/10'
        };
      case 'cancelled':
      default:
        return {
          stageKey: 'cancelled',
          badgeTitle: 'Cancelled',
          subLabel: 'Order Voided',
          badgeStyle: 'bg-slate-600 text-white',
          chipStyle: 'bg-slate-100 text-slate-700 border-slate-200',
          cardBorder: 'border-l-4 border-l-slate-400 border-slate-200',
          stepIndex: 0,
          icon: AlertTriangle,
          bgGlow: 'bg-slate-200/50'
        };
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'pending_pickup') return o.status === 'pending' || o.status === 'assigned' || o.status === 'en_route';
    if (statusFilter === 'verification') return o.status === 'arrived' || o.status === 'verified' || o.status === 'mismatch';
    if (statusFilter === 'payment_released') return o.status === 'paid';
    return o.status === statusFilter;
  });

  const handleDispatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    try {
      await dispatchOrder(selectedOrder.id, dispatchProvider, manualDriverId, userToken);
      setShowDispatchModal(false);
      setSelectedOrder(null);
      loadDashboardData();
      toast.success(`Courier dispatched for Order ${selectedOrder.order_number}`, 'Dispatch Confirmed');
    } catch (err: any) {
      toast.error(err.message || 'Dispatch failed', 'Dispatch Error');
    }
  };

  const handleReleasePaymentClick = async (orderId: string) => {
    try {
      await releasePayment(orderId, userToken);
      loadDashboardData();
      onRefreshUser();
      toast.success('Funds released directly to seller wallet.', 'Payment Released');
    } catch (err: any) {
      toast.error(err.message || 'Payment release failed', 'Payment Error');
    }
  };

  const handleAcceptCrossCoop = async (orderId: string) => {
    try {
      await acceptCrossCoopOrder(orderId, userToken);
      loadDashboardData();
      toast.success('Cross-coop order accepted into your store hub inventory.', 'Order Accepted');
    } catch (err: any) {
      toast.error(err.message || 'Cross-coop acceptance failed', 'Acceptance Error');
    }
  };

  const handleCreateChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChecklistName) return;
    try {
      await createChecklist(
        {
          name: newChecklistName,
          items: checklistItems,
          coop_id: currentCoop.id,
          partner_id: partnerUser.id
        },
        userToken
      );
      setNewChecklistName('');
      loadDashboardData();
      toast.success('Custom door inspection checklist template saved!', 'Checklist Saved');
    } catch (err: any) {
      toast.error(err.message || 'Failed to save checklist', 'Checklist Error');
    }
  };

  const handleUpgradePlan = async (planName: string) => {
    try {
      const checkoutRes = await createStripeCheckoutSession({
        partnerId: partnerUser.id,
        planId: planName,
        billingCycle: 'monthly',
        customerEmail: partnerUser.email,
        storeName: partnerUser.company,
        successUrl: `${window.location.origin}/partner/dashboard?upgrade=success&plan=${planName}`,
        cancelUrl: `${window.location.origin}/partner/dashboard?upgrade=cancelled`
      });

      if (checkoutRes.url) {
        if (checkoutRes.isSimulated) {
          toast.success(`[Sandbox Stripe Engine] Upgraded plan to ${checkoutRes.planName}!`, 'Stripe Checkout Complete');
          onRefreshUser();
        } else {
          toast.info(`Redirecting to official Stripe Checkout Session...`, 'Stripe Checkout');
          window.location.href = checkoutRes.url;
        }
      } else {
        await subscribePlan(planName, userToken);
        onRefreshUser();
        toast.success(`Upgraded subscription to ${planName} Plan!`, 'Plan Upgraded');
      }
    } catch (err: any) {
      toast.error(err.message || 'Subscription upgrade checkout failed', 'Checkout Error');
    }
  };

  // Remaining minutes helper for 1-hour deadline
  const getRemainingDeadlineMinutes = (deadlineIso?: string) => {
    if (!deadlineIso) return null;
    const diffMs = new Date(deadlineIso).getTime() - Date.now();
    const mins = Math.floor(diffMs / (60 * 1000));
    return mins;
  };

  return (
    <div className="space-y-6 text-slate-900">
      
      {/* PARTNER HEADER BAR */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">{partnerUser.company}</h2>
            {/* Standing badge */}
            <span
              className={`text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest flex items-center gap-1.5 ${
                partnerUser.standing === 'good'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : partnerUser.standing === 'probation'
                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Standing: {partnerUser.standing}</span>
            </span>

            {/* VISUAL TIER STATUS INDICATOR BADGE */}
            <button
              type="button"
              onClick={() => setShowTierModal(true)}
              className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-2 hover:opacity-90 hover:shadow-xs transition-all cursor-pointer ${tierInfo.badgeBg} ${tierInfo.badgeBorder} ${tierInfo.badgeText}`}
              title="Click to view subscription tier capabilities & perks"
            >
              <Crown className={`w-4 h-4 ${tierInfo.iconColor}`} />
              <div className="flex flex-col text-left leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-[11px] uppercase tracking-wider">{tierInfo.tierNumber}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-black/5 font-bold">
                    ${tierInfo.config.monthlyPrice}/mo
                  </span>
                </div>
                <span className="text-[10px] font-medium opacity-90 truncate max-w-[160px] sm:max-w-[210px]">
                  {tierInfo.config.name}
                </span>
              </div>
            </button>
          </div>

          <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
            <span>SaaS Plan: <strong className="text-indigo-600 font-semibold">{partnerUser.plan}</strong></span>
            <span className="text-slate-300">•</span>
            <span>Late Payment Strikes: <strong className="text-slate-900 font-semibold">{partnerUser.late_payment_strikes}/3</strong></span>
            <span className="text-slate-300">•</span>
            <span>Dispatch Connector: <strong className="text-slate-900 font-mono uppercase">{partnerUser.dispatch_provider}</strong></span>
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {/* WEBSOCKET REALTIME CONNECTION BADGE */}
          <span
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
              isConnected
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            <Radio className={`w-3.5 h-3.5 ${isConnected ? 'text-emerald-600 animate-pulse' : 'text-amber-600'}`} />
            <span>{isConnected ? 'WebSocket Live' : 'Connecting WS...'}</span>
          </span>

          {onGoToAdmin && (
            <button
              onClick={onGoToAdmin}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-cyan-300 text-xs font-bold border border-slate-700 flex items-center gap-1.5 transition-all shadow-sm uppercase tracking-wider"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-cyan-400" />
              <span>Global Admin Panel</span>
            </button>
          )}

          <button
            onClick={loadDashboardData}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5 transition-all uppercase tracking-wider"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync Pipeline</span>
          </button>
        </div>
      </div>

      {/* REAL-TIME WEBSOCKET PUSH NOTIFICATION TOAST */}
      {latestWsToast && (
        <div className="p-4 rounded-2xl bg-indigo-600 text-white shadow-lg border border-indigo-500 flex items-center justify-between text-xs animate-bounce">
          <div className="flex items-center gap-2 font-bold">
            <Radio className="w-4 h-4 text-emerald-300 animate-ping" />
            <span>{latestWsToast.message}</span>
          </div>
          <span className="text-[10px] bg-indigo-700 px-2 py-1 rounded font-mono uppercase tracking-widest">
            Live Stream
          </span>
        </div>
      )}

      {/* DASHBOARD STATS OVERVIEW BAR WITH COLOR-CODED LIFECYCLE INDICATORS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Total Pipeline Orders</span>
          <span className="text-2xl font-bold font-mono tracking-tight text-slate-900">{orders.length}</span>
        </div>

        <div className="bg-amber-50/50 border border-amber-200 p-4 rounded-xl shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-amber-700 uppercase tracking-widest block flex items-center gap-1">
            <Truck className="w-3 h-3 text-amber-600" />
            <span>Pending Pickup</span>
          </span>
          <span className="text-2xl font-bold font-mono tracking-tight text-amber-900">
            {orders.filter(o => o.status === 'pending' || o.status === 'assigned' || o.status === 'en_route').length}
          </span>
        </div>

        <div className="bg-indigo-50/50 border border-indigo-200 p-4 rounded-xl shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-widest block flex items-center gap-1">
            <FileCheck className="w-3 h-3 text-indigo-600" />
            <span>Verification In-Progress</span>
          </span>
          <span className="text-2xl font-bold font-mono tracking-tight text-indigo-900">
            {orders.filter(o => o.status === 'arrived' || o.status === 'verified' || o.status === 'mismatch').length}
          </span>
        </div>

        <div className="bg-emerald-50/50 border border-emerald-200 p-4 rounded-xl shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-widest block flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>Payment Released</span>
          </span>
          <span className="text-2xl font-bold font-mono tracking-tight text-emerald-700">
            ${orders.filter(o => o.status === 'paid').reduce((sum, o) => sum + o.final_payout, 0)}
          </span>
        </div>
      </div>

      {/* DASHBOARD TABS */}
      <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200 text-xs font-semibold gap-1 overflow-x-auto shadow-xs">
        <button
          onClick={() => setTab('pipeline')}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap uppercase tracking-wider font-bold ${
            tab === 'pipeline' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Order Pipeline ({orders.length})</span>
        </button>

        <button
          onClick={() => setTab('couriers')}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap uppercase tracking-wider font-bold ${
            tab === 'couriers' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Truck className="w-4 h-4 text-emerald-400" />
          <span>Store Couriers ({storeDrivers.length})</span>
        </button>

        <button
          onClick={() => setTab('pricing')}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap uppercase tracking-wider font-bold ${
            tab === 'pricing' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <DollarSign className="w-4 h-4 text-emerald-400" />
          <span>Store Pricing & Radius</span>
        </button>

        <button
          onClick={() => setTab('custody')}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap uppercase tracking-wider font-bold ${
            tab === 'custody' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Package className="w-4 h-4 text-amber-400" />
          <span>Custody Vault Storage</span>
        </button>

        <button
          onClick={() => setTab('crosscoop')}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap uppercase tracking-wider font-bold ${
            tab === 'crosscoop' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Truck className="w-4 h-4 text-amber-500" />
          <span>Cross-Coop Approvals ({orders.filter(o => o.cross_coop && o.coop_accept_required).length})</span>
        </button>

        <button
          onClick={() => setTab('checklists')}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap uppercase tracking-wider font-bold ${
            tab === 'checklists' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <FileCheck className="w-4 h-4" />
          <span>Checklist Builder</span>
        </button>

        <button
          onClick={() => setTab('billing')}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap uppercase tracking-wider font-bold ${
            tab === 'billing' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>SaaS Billing & Plan</span>
        </button>

        <button
          onClick={() => setTab('branding')}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap uppercase tracking-wider font-bold ${
            tab === 'branding' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Globe className="w-4 h-4 text-cyan-400" />
          <span>Subdomain, Logo & Permissions</span>
        </button>

        <button
          onClick={() => setTab('referrals')}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap uppercase tracking-wider font-bold ${
            tab === 'referrals' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Share2 className="w-4 h-4 text-purple-400" />
          <span>Invite Shops & Earn Rewards</span>
        </button>

        <button
          onClick={() => setTab('faq')}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap uppercase tracking-wider font-bold ${
            tab === 'faq' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <HelpCircle className="w-4 h-4 text-indigo-400" />
          <span>Partner FAQ & Model</span>
        </button>
      </div>

      {/* TAB: STORE COURIERS */}
      {tab === 'couriers' && (
        <div className="space-y-6">
          {/* HEADER BANNER */}
          <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 shadow-xl space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 font-mono text-[10px] font-bold border border-emerald-500/30 uppercase tracking-widest inline-flex items-center gap-1 mb-2">
                  <Truck className="w-3.5 h-3.5" />
                  <span>Exclusive Store Courier Fleet</span>
                </span>
                <h3 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
                  <span>Store-Bound Couriers ({storeDrivers.length})</span>
                </h3>
                <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                  As a partner store, you are the exclusive manager of courier accounts for your territory. All couriers created here are bound to <strong className="text-white font-bold">{partnerUser.company}</strong> and automatically fulfill customer doorstep pickups within your zip code territory.
                </p>
              </div>

              <button
                onClick={() => setShowAddDriverModal(true)}
                className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
              >
                <UserCheck className="w-4 h-4" />
                <span>+ Create Store Courier</span>
              </button>
            </div>

            <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-6 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Exclusive Store Territory Binding</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-indigo-400" />
                <span>Active ZIPs: <strong className="font-mono text-white">{partnerUser.territory_zips?.join(', ') || '84101'}</strong></span>
              </div>
            </div>
          </div>

          {/* STORE COURIERS LIST */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Truck className="w-5 h-5 text-indigo-600" />
                <span>Active Store Delivery Fleet</span>
              </h4>
              <span className="text-xs font-mono font-bold text-slate-500">
                {storeDrivers.length} {storeDrivers.length === 1 ? 'Courier' : 'Couriers'} Assigned
              </span>
            </div>

            {storeDrivers.length === 0 ? (
              <div className="p-12 text-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 space-y-3">
                <Truck className="w-10 h-10 text-slate-300 mx-auto" />
                <h5 className="text-sm font-bold text-slate-700">No Store Couriers Registered Yet</h5>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Click "+ Create Store Courier" above to add delivery drivers to your store. They will receive login credentials to fulfill doorstep pickups in your territory.
                </p>
                <button
                  onClick={() => setShowAddDriverModal(true)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl transition-all shadow-xs"
                >
                  Create First Courier
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="p-3">Courier</th>
                      <th className="p-3">Contact Email</th>
                      <th className="p-3">Phone</th>
                      <th className="p-3">Vehicle</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Territory Zips</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {storeDrivers.map((drv) => (
                      <tr key={drv.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3">
                          <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                            <span>{drv.name}</span>
                            <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold border border-indigo-200">
                              {drv.driver_code}
                            </span>
                          </div>
                          <div className="text-[11px] text-emerald-600 font-semibold mt-0.5">
                            Bound to {drv.store_name || partnerUser.company}
                          </div>
                        </td>
                        <td className="p-3 text-slate-600 font-mono">{drv.email}</td>
                        <td className="p-3 text-slate-700 font-mono font-semibold">{drv.phone}</td>
                        <td className="p-3 text-slate-700">{drv.vehicle}</td>
                        <td className="p-3">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1 ${
                            drv.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${drv.status === 'active' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                            {drv.status}
                          </span>
                        </td>
                        <td className="p-3 text-slate-500 font-mono text-[11px]">
                          {drv.zones?.slice(0, 4).join(', ')}{drv.zones?.length > 4 ? ` +${drv.zones.length - 4} more` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* ADD COURIER MODAL */}
          {showAddDriverModal && (
            <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-sm p-4 flex min-h-full items-center justify-center animate-fade-in">
              <div className="relative w-full max-w-lg my-auto rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-5 text-slate-900">
                <button
                  onClick={() => setShowAddDriverModal(false)}
                  className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 rounded-xl bg-slate-100 hover:bg-slate-200"
                >
                  <X className="w-5 h-5" />
                </button>

                <div>
                  <span className="px-2.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono text-[10px] font-bold border border-indigo-200 uppercase tracking-wider">
                    {partnerUser.company} Fleet
                  </span>
                  <h3 className="text-xl font-extrabold text-slate-900 mt-1 flex items-center gap-2">
                    <Truck className="w-5 h-5 text-indigo-600" />
                    <span>Create Store Courier Account</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Register a new courier bound exclusively to your store. They can take care of all customer pickups in your territory.
                  </p>
                </div>

                <form onSubmit={handleCreateDriver} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Courier Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Tyler Johnson"
                      value={newDriverName}
                      onChange={(e) => setNewDriverName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Courier Login Email *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. tyler.j@wasatchbuybacks.com"
                      value={newDriverEmail}
                      onChange={(e) => setNewDriverEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-600 focus:outline-none font-mono"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Phone Number
                      </label>
                      <input
                        type="text"
                        placeholder="(801) 555-0199"
                        value={newDriverPhone}
                        onChange={(e) => setNewDriverPhone(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-600 focus:outline-none font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Vehicle Description
                      </label>
                      <input
                        type="text"
                        placeholder="2023 Honda Civic (Black)"
                        value={newDriverVehicle}
                        onChange={(e) => setNewDriverVehicle(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                      Bound Store & ZIP Territory
                    </span>
                    <div className="text-xs font-bold text-slate-900">{partnerUser.company}</div>
                    <div className="text-[11px] font-mono text-indigo-700">
                      Territory: {partnerUser.territory_zips?.join(', ') || '84101'}
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setShowAddDriverModal(false)}
                      className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={creatingDriver}
                      className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                      <UserCheck className="w-4 h-4 text-emerald-300" />
                      <span>{creatingDriver ? 'Creating Courier...' : 'Create & Bind Courier'}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: STORE PRICING RULES & ONLINE RATE MATCHING */}
      {tab === 'pricing' && (
        <div className="space-y-6">
          {/* TOP EXPLANATORY BANNER */}
          <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 shadow-xl space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 font-mono text-[10px] font-bold border border-emerald-500/30 uppercase tracking-widest inline-flex items-center gap-1 mb-2">
                  <DollarSign className="w-3.5 h-3.5" />
                  <span>Tenant Pricing Override Engine</span>
                </span>
                <h3 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
                  <span>Store Custom Pricing & Online Rate Matching</span>
                </h3>
                <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                  Every store tenant can set custom pricing rules that automatically apply to all seller quotes requested within their territory ZIP codes. Match your existing online presence or adjust margin multipliers seamlessly.
                </p>
              </div>

              <div className="flex items-center gap-3 bg-slate-950/80 px-4 py-3 rounded-xl border border-slate-800 shrink-0">
                <Sliders className="w-5 h-5 text-indigo-400 shrink-0" />
                <div>
                  <div className="text-[10px] uppercase font-mono font-extrabold text-slate-400">Active Pricing Mode</div>
                  <div className="text-xs font-mono font-bold text-cyan-300 uppercase">
                    {pricingMode === 'network_default' && 'Co-Op Network Default'}
                    {pricingMode === 'percentage_adjustment' && `${percentageAdj >= 0 ? '+' : ''}${percentageAdj}% Rate Adjustment`}
                    {pricingMode === 'dollar_adjustment' && `${dollarAdj >= 0 ? '+' : ''}$${dollarAdj} Flat Adjustment`}
                    {pricingMode === 'custom_override' && 'Custom Online Matrix Match'}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-xs">
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                <div className="font-bold text-indigo-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>ZIP Code Store Dispatch</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  When a seller inputs their ZIP, our system determines your store as the local servicing hub and applies your exact store rates.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                <div className="font-bold text-indigo-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Online Store Match</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Easily align payout rates with your existing website pricing using percentage multipliers, flat offsets, or direct device price matrix overrides.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                <div className="font-bold text-indigo-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Same-Day Payout Speed Factor</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Control the doorstep courier convenience discount factor (default 20%) to incentivize instant 60-minute pickup transactions.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* PRICING CONFIGURATION FORM (8 COLS) */}
            <div className="lg:col-span-7 space-y-6">
              <form onSubmit={handleSavePricing} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
                <div className="border-b border-slate-100 pb-4">
                  <h4 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-indigo-600" />
                    <span>Configure Store Pricing Strategy</span>
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Select how your store tenant calculates buyback quotes for sellers in your 70-mile territory.
                  </p>
                </div>

                {/* PRICING MODE RADIO SELECTOR */}
                <div className="space-y-3">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">Pricing Calculation Mode</label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className={`p-4 rounded-xl border-2 cursor-pointer transition-all space-y-1.5 ${
                      pricingMode === 'network_default'
                        ? 'border-indigo-600 bg-indigo-50/50 shadow-xs'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100/80'
                    }`}>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-slate-900">Co-Op Network Default</span>
                        <input
                          type="radio"
                          name="pricingMode"
                          value="network_default"
                          checked={pricingMode === 'network_default'}
                          onChange={() => setPricingMode('network_default')}
                          className="accent-indigo-600"
                        />
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Use standard baseline Co-Op network buyback pricing across all catalog items.
                      </p>
                    </label>

                    <label className={`p-4 rounded-xl border-2 cursor-pointer transition-all space-y-1.5 ${
                      pricingMode === 'percentage_adjustment'
                        ? 'border-indigo-600 bg-indigo-50/50 shadow-xs'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100/80'
                    }`}>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-slate-900">Percentage Rate (+/-%)</span>
                        <input
                          type="radio"
                          name="pricingMode"
                          value="percentage_adjustment"
                          checked={pricingMode === 'percentage_adjustment'}
                          onChange={() => setPricingMode('percentage_adjustment')}
                          className="accent-indigo-600"
                        />
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Adjust base Co-Op prices by a custom percentage markup or margin discount.
                      </p>
                    </label>

                    <label className={`p-4 rounded-xl border-2 cursor-pointer transition-all space-y-1.5 ${
                      pricingMode === 'dollar_adjustment'
                        ? 'border-indigo-600 bg-indigo-50/50 shadow-xs'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100/80'
                    }`}>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-slate-900">Flat Dollar Offset (+/-$)</span>
                        <input
                          type="radio"
                          name="pricingMode"
                          value="dollar_adjustment"
                          checked={pricingMode === 'dollar_adjustment'}
                          onChange={() => setPricingMode('dollar_adjustment')}
                          className="accent-indigo-600"
                        />
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Add or subtract a fixed dollar amount to every catalog device quote.
                      </p>
                    </label>

                    <label className={`p-4 rounded-xl border-2 cursor-pointer transition-all space-y-1.5 ${
                      pricingMode === 'custom_override'
                        ? 'border-indigo-600 bg-indigo-50/50 shadow-xs'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100/80'
                    }`}>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-slate-900">Custom Online Matrix Match</span>
                        <input
                          type="radio"
                          name="pricingMode"
                          value="custom_override"
                          checked={pricingMode === 'custom_override'}
                          onChange={() => setPricingMode('custom_override')}
                          className="accent-indigo-600"
                        />
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Specify exact base price overrides per device to mirror your existing online store rates.
                      </p>
                    </label>
                  </div>
                </div>

                {/* MODE SPECIFIC CONTROLS */}
                {pricingMode === 'percentage_adjustment' && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <label className="block text-xs font-bold text-slate-800">Percentage Adjustment (+ or - %)</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        step="1"
                        value={percentageAdj}
                        onChange={(e) => setPercentageAdj(Number(e.target.value))}
                        className="w-32 px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono font-extrabold text-slate-900 text-sm focus:outline-none focus:border-indigo-600"
                        placeholder="e.g. 10 or -15"
                      />
                      <span className="text-xs text-slate-600 font-medium">
                        {percentageAdj > 0 && `Adds +${percentageAdj}% above Co-Op rates`}
                        {percentageAdj < 0 && `Reduces rates by ${percentageAdj}% for store margin`}
                        {percentageAdj === 0 && 'No percentage adjustment active'}
                      </span>
                    </div>
                  </div>
                )}

                {pricingMode === 'dollar_adjustment' && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <label className="block text-xs font-bold text-slate-800">Flat Dollar Offset ($)</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        step="5"
                        value={dollarAdj}
                        onChange={(e) => setDollarAdj(Number(e.target.value))}
                        className="w-32 px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono font-extrabold text-slate-900 text-sm focus:outline-none focus:border-indigo-600"
                        placeholder="e.g. 25 or -30"
                      />
                      <span className="text-xs text-slate-600 font-medium">
                        {dollarAdj > 0 && `Adds +$${dollarAdj} to every device payout`}
                        {dollarAdj < 0 && `Subtracts -$${Math.abs(dollarAdj)} from every payout`}
                        {dollarAdj === 0 && 'No flat dollar adjustment active'}
                      </span>
                    </div>
                  </div>
                )}

                {/* ONLINE PRESENCE NAME BRANDING */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-800">Store / Online Rates Display Label</label>
                  <input
                    type="text"
                    value={onlineBrandName}
                    onChange={(e) => setOnlineBrandName(e.target.value)}
                    placeholder="e.g. Wasatch Tech Buyback Online Pricing"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 text-xs focus:outline-none focus:border-indigo-600"
                  />
                  <p className="text-[11px] text-slate-500">
                    Displayed to retail sellers when their ZIP resolves to your store tenant (e.g. "Matching Wasatch Tech Rates").
                  </p>
                </div>

                {/* SAME-DAY DOORSTEP CONVENIENCE DISCOUNT % */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-800">Same-Day Doorstep Courier Payout Speed Factor (%)</label>
                    <span className="font-mono font-extrabold text-xs text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                      {samedayDiscount}% Courier Discount
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="40"
                    step="5"
                    value={samedayDiscount}
                    onChange={(e) => setSamedayDiscount(Number(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                    <span>0% (No same-day discount)</span>
                    <span>20% (Recommended default)</span>
                    <span>40% (Maximum doorstep fee)</span>
                  </div>
                </div>

                {/* CUSTOM PRICE MATRIX OVERRIDE LIST */}
                {pricingMode === 'custom_override' && (
                  <div className="p-4 rounded-xl bg-slate-900 text-white border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-cyan-400">
                        Custom Device Base Price Matrix
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        Direct Base Price Matches
                      </span>
                    </div>

                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1 text-xs">
                      {[
                        { key: 'Apple:iPhone 15 Pro Max:256GB', name: 'iPhone 15 Pro Max 256GB' },
                        { key: 'Apple:iPhone 15 Pro:128GB', name: 'iPhone 15 Pro 128GB' },
                        { key: 'Apple:iPhone 15:128GB', name: 'iPhone 15 128GB' },
                        { key: 'Samsung:Galaxy S24 Ultra:256GB', name: 'Galaxy S24 Ultra 256GB' },
                        { key: 'Google:Pixel 8 Pro:128GB', name: 'Pixel 8 Pro 128GB' }
                      ].map((item) => (
                        <div key={item.key} className="flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
                          <span className="font-bold text-slate-200 text-xs">{item.name}</span>
                          <div className="flex items-center gap-1">
                            <span className="text-slate-400 font-mono text-xs">$</span>
                            <input
                              type="number"
                              value={customPriceMatrix[item.key] || 350}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setCustomPriceMatrix(prev => ({ ...prev, [item.key]: val }));
                              }}
                              className="w-20 px-2 py-1 rounded bg-slate-900 text-white font-mono font-bold text-xs border border-slate-700 focus:outline-none focus:border-cyan-400"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ZONE: BRAND NEW DEVICE MSRP BASE MATRIX */}
                <div className="p-4 rounded-xl bg-indigo-950/40 border border-indigo-800/60 text-white space-y-3">
                  <div className="flex items-center justify-between border-b border-indigo-800/80 pb-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-300">Brand New Device MSRP Matrix</span>
                        <span className="px-2 py-0.5 rounded bg-indigo-800/80 text-indigo-200 text-[10px] font-mono font-bold uppercase">Base Reference</span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        Set the retail MSRP for brand-new models used as the starting anchor before condition & characteristic deductions.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {[
                      { key: 'Apple:iPhone 16 Pro Max:256GB', name: 'iPhone 16 Pro Max 256GB' },
                      { key: 'Apple:iPhone 16 Pro:128GB', name: 'iPhone 16 Pro 128GB' },
                      { key: 'Apple:iPhone 15 Pro Max:256GB', name: 'iPhone 15 Pro Max 256GB' },
                      { key: 'Apple:iPhone 15 Pro:128GB', name: 'iPhone 15 Pro 128GB' },
                      { key: 'Apple:iPhone 15:128GB', name: 'iPhone 15 128GB' },
                      { key: 'Samsung:Galaxy S24 Ultra:256GB', name: 'Galaxy S24 Ultra 256GB' },
                      { key: 'Google:Pixel 8 Pro:128GB', name: 'Pixel 8 Pro 128GB' }
                    ].map((item) => (
                      <div key={item.key} className="flex items-center justify-between p-2 rounded-lg bg-slate-900/90 border border-indigo-900/60">
                        <span className="font-bold text-slate-200 text-[11px] truncate max-w-[140px]">{item.name}</span>
                        <div className="flex items-center gap-1">
                          <span className="text-indigo-400 font-mono text-xs">$</span>
                          <input
                            type="number"
                            value={customMsrpMatrix[item.key] ?? 999}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setCustomMsrpMatrix(prev => ({ ...prev, [item.key]: val }));
                            }}
                            className="w-20 px-2 py-1 rounded bg-slate-950 text-emerald-400 font-mono font-bold text-xs border border-indigo-700/80 focus:outline-none focus:border-emerald-400"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* ZONE: LOCKED DEVICE ACCEPTANCE POLICY */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">Locked Devices Policy (iCloud / Carrier / Activation Lock)</span>
                      <p className="text-[11px] text-slate-500">
                        Choose whether your store buys locked devices and configure the payout percentage rate (default &le; 5% of actual value).
                      </p>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer font-bold text-xs">
                      <input
                        type="checkbox"
                        checked={buyLockedDevices}
                        onChange={(e) => setBuyLockedDevices(e.target.checked)}
                        className="w-4 h-4 accent-indigo-600 rounded"
                      />
                      <span>Accept Locked Devices</span>
                    </label>
                  </div>

                  {buyLockedDevices && (
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-medium text-slate-700">Locked Device Payout Rate (% of MSRP/Market Value):</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min="1"
                          max="20"
                          value={lockedDevicePayPercent}
                          onChange={(e) => setLockedDevicePayPercent(Math.max(1, Math.min(20, Number(e.target.value))))}
                          className="w-16 px-2 py-1 rounded-lg border border-slate-300 font-mono font-bold text-xs focus:outline-none focus:border-indigo-600 text-right"
                        />
                        <span className="text-xs font-bold font-mono text-slate-600">%</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* ZONE: PHYSICAL & FUNCTIONAL DEDUCTION CONFIGURATION */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <span className="text-xs font-bold text-slate-900 block border-b border-slate-200 pb-2">
                    Device Characteristic Deduction Rates (% off Value)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1">
                      <label className="block text-[11px] font-bold text-slate-800">Cracked Screen/Glass</label>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="0"
                          max="50"
                          value={characteristicDeductions.screen_cracked_pct}
                          onChange={(e) => setCharacteristicDeductions(prev => ({ ...prev, screen_cracked_pct: Number(e.target.value) }))}
                          className="w-16 px-2 py-1 rounded border border-slate-300 font-mono font-bold text-xs focus:outline-none"
                        />
                        <span className="text-slate-500 font-mono">% Deduction</span>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1">
                      <label className="block text-[11px] font-bold text-slate-800">Battery &lt;80% Health</label>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="0"
                          max="50"
                          value={characteristicDeductions.battery_subpar_pct}
                          onChange={(e) => setCharacteristicDeductions(prev => ({ ...prev, battery_subpar_pct: Number(e.target.value) }))}
                          className="w-16 px-2 py-1 rounded border border-slate-300 font-mono font-bold text-xs focus:outline-none"
                        />
                        <span className="text-slate-500 font-mono">% Deduction</span>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1">
                      <label className="block text-[11px] font-bold text-slate-800">Camera/Functional Defect</label>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="0"
                          max="50"
                          value={characteristicDeductions.functional_issue_pct}
                          onChange={(e) => setCharacteristicDeductions(prev => ({ ...prev, functional_issue_pct: Number(e.target.value) }))}
                          className="w-16 px-2 py-1 rounded border border-slate-300 font-mono font-bold text-xs focus:outline-none"
                        />
                        <span className="text-slate-500 font-mono">% Deduction</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* TIER 4: 10-MILE RADIUS RESTRICTION TOGGLE */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-800">10-Mile Radius Service Restriction</span>
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-mono font-bold uppercase">Tier 4 Feature</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Opt out of servicing pickups located more than 10 miles from your store. Out-of-radius orders will automatically forward to the next nearest Co-Op partner.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={restrict10MileRadius}
                      onChange={(e) => setRestrict10MileRadius(e.target.checked)}
                      className="w-5 h-5 accent-indigo-600 rounded cursor-pointer shrink-0"
                    />
                  </div>
                </div>

                {/* TIER 2: NOMINAL PICKUP SERVICE FEE ($0 - $25) */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-800">Nominal Pickup Convenience Fee</span>
                        <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-mono font-bold uppercase">Tier 2+ API Feature</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Add a small custom service fee (up to $25) charged per pickup order dispatched through your API integration.
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-mono font-bold text-slate-500">$</span>
                      <input
                        type="number"
                        min="0"
                        max="25"
                        value={pickupServiceFee}
                        onChange={(e) => setPickupServiceFee(Math.min(25, Math.max(0, Number(e.target.value))))}
                        className="w-16 px-2 py-1 rounded-lg border border-slate-300 font-mono font-bold text-xs focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                  </div>
                </div>

                {/* SUBMIT SAVE BUTTON */}
                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={savingPricing}
                    className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4 text-cyan-300" />
                    <span>{savingPricing ? 'Updating Pricing & Radius Rules...' : 'Save & Publish Store Rules'}</span>
                  </button>
                </div>
              </form>
            </div>

            {/* INTERACTIVE LIVE QUOTE SIMULATOR (5 COLS) */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl p-6 shadow-xl space-y-5 sticky top-6">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-400 block mb-0.5">
                      Territory Quote Tester
                    </span>
                    <h4 className="text-lg font-black text-white flex items-center gap-2">
                      <DollarSign className="w-5 h-5 text-emerald-400" />
                      <span>Live Customer Quote Preview</span>
                    </h4>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 font-mono text-[10px]">
                    ZIP: {simZip}
                  </span>
                </div>

                {/* SIMULATOR CONTROLS */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">Device Brand</label>
                    <select
                      value={simBrand}
                      onChange={(e) => {
                        setSimBrand(e.target.value);
                        if (e.target.value === 'Apple') setSimModel('iPhone 15 Pro');
                        else if (e.target.value === 'Samsung') setSimModel('Galaxy S24 Ultra');
                        else setSimModel('Pixel 8 Pro');
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-bold text-xs focus:outline-none"
                    >
                      <option value="Apple">Apple</option>
                      <option value="Samsung">Samsung</option>
                      <option value="Google">Google</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">Model</label>
                    <select
                      value={simModel}
                      onChange={(e) => setSimModel(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-bold text-xs focus:outline-none"
                    >
                      {simBrand === 'Apple' && (
                        <>
                          <option value="iPhone 15 Pro Max">iPhone 15 Pro Max</option>
                          <option value="iPhone 15 Pro">iPhone 15 Pro</option>
                          <option value="iPhone 15 Plus">iPhone 15 Plus</option>
                          <option value="iPhone 15">iPhone 15</option>
                          <option value="iPhone 14 Pro Max">iPhone 14 Pro Max</option>
                        </>
                      )}
                      {simBrand === 'Samsung' && (
                        <>
                          <option value="Galaxy S24 Ultra">Galaxy S24 Ultra</option>
                          <option value="Galaxy S24+">Galaxy S24+</option>
                        </>
                      )}
                      {simBrand === 'Google' && (
                        <option value="Pixel 8 Pro">Pixel 8 Pro</option>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">Storage</label>
                    <select
                      value={simStorage}
                      onChange={(e) => setSimStorage(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-bold text-xs focus:outline-none"
                    >
                      <option value="128GB">128GB</option>
                      <option value="256GB">256GB</option>
                      <option value="512GB">512GB</option>
                      <option value="1TB">1TB</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">Condition</label>
                    <select
                      value={simCondition}
                      onChange={(e) => setSimCondition(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-bold text-xs focus:outline-none"
                    >
                      <option value="like_new">Like New (100%)</option>
                      <option value="good">Good Condition (85%)</option>
                      <option value="fair">Fair (65%)</option>
                      <option value="broken">Broken / Cracked (40%)</option>
                    </select>
                  </div>

                  <div className="col-span-2 space-y-2">
                    <div className="flex items-center justify-between bg-slate-950 p-2 rounded-xl border border-slate-800">
                      <span className="text-[11px] font-bold text-slate-300">Device Lock Status:</span>
                      <button
                        type="button"
                        onClick={() => setSimIsLocked(!simIsLocked)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase font-mono transition-all ${
                          simIsLocked ? 'bg-red-600 text-white' : 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                        }`}
                      >
                        {simIsLocked ? 'Locked / iCloud' : 'Unlocked'}
                      </button>
                    </div>

                    {!simIsLocked && (
                      <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                        <label className="flex items-center gap-1.5 p-1.5 rounded-lg bg-slate-950 border border-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={simScreenCracked}
                            onChange={(e) => setSimScreenCracked(e.target.checked)}
                            className="accent-indigo-500 rounded"
                          />
                          <span className="text-slate-300 font-medium">Cracked</span>
                        </label>
                        <label className="flex items-center gap-1.5 p-1.5 rounded-lg bg-slate-950 border border-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={simBatterySubpar}
                            onChange={(e) => setSimBatterySubpar(e.target.checked)}
                            className="accent-indigo-500 rounded"
                          />
                          <span className="text-slate-300 font-medium">Subpar Batt</span>
                        </label>
                        <label className="flex items-center gap-1.5 p-1.5 rounded-lg bg-slate-950 border border-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={simFunctionalIssue}
                            onChange={(e) => setSimFunctionalIssue(e.target.checked)}
                            className="accent-indigo-500 rounded"
                          />
                          <span className="text-slate-300 font-medium">Defective</span>
                        </label>
                      </div>
                    )}

                    <label className="block text-[11px] font-bold text-slate-400 mb-1">Test Seller ZIP Code</label>
                    <input
                      type="text"
                      value={simZip}
                      onChange={(e) => setSimZip(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono font-bold text-xs focus:outline-none"
                      placeholder="e.g. 84101"
                    />
                  </div>
                </div>

                {/* SIMULATED QUOTE DISPLAY */}
                {simQuote ? (
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400 font-mono">Servicing Hub</span>
                        <div className="text-xs font-bold text-cyan-300 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          <span>{simQuote.pickup_coop_name}</span>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                        {simQuote.tenant_adjustment_summary || 'Custom Rules Active'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-center">
                      <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                          Standard Dropoff Offer
                        </span>
                        <span className="text-2xl font-black font-mono text-white">
                          ${simQuote.standard_offer}
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-1">Full Store Value</span>
                      </div>

                      <div className="p-3 rounded-lg bg-indigo-950/80 border border-indigo-800">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block mb-0.5">
                          Same-Day Doorstep Offer
                        </span>
                        <span className="text-2xl font-black font-mono text-emerald-400">
                          ${simQuote.sameday_offer}
                        </span>
                        <span className="text-[10px] text-indigo-300 block mt-1">
                          {simQuote.sameday_discount_percent || 20}% Speed Discount
                        </span>
                      </div>
                    </div>

                    {simQuote.base_network_offer !== undefined && (
                      <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800/80 text-[11px] flex items-center justify-between text-slate-400">
                        <span>Co-Op Base Network Quote:</span>
                        <span className="font-mono font-bold text-slate-300">${simQuote.base_network_offer}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-6 text-center text-slate-500 text-xs font-mono">
                    {simLoading ? 'Calculating live store quote...' : 'Adjust device parameters above to view quote'}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: CUSTODY VAULT INVENTORY */}
      {tab === 'custody' && (
        <CustodyInventoryPanel userToken={userToken} partnerUser={partnerUser} coopId={currentCoop.id} />
      )}

      {/* TAB 1: ORDER PIPELINE */}
      {tab === 'pipeline' && (
        <div className="space-y-6">
          
          {/* PRIMARY LIFECYCLE STAGE STACK & GRANULAR FILTERS */}
          <div className="space-y-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 flex items-center justify-between">
              <span>Filter Pipeline by Order Lifecycle Stage</span>
              <span className="text-slate-400 font-mono">Stage Indicators Active</span>
            </div>

            {/* 3 Main Color-Coded Stage Category Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                onClick={() => setStatusFilter('all')}
                className={`p-2.5 rounded-xl border text-xs font-bold transition-all flex items-center justify-between ${
                  statusFilter === 'all'
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>All Pipeline Orders</span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-200/50 text-slate-800">{orders.length}</span>
              </button>

              <button
                onClick={() => setStatusFilter('pending_pickup')}
                className={`p-2.5 rounded-xl border text-xs font-bold transition-all flex items-center justify-between ${
                  statusFilter === 'pending_pickup'
                    ? 'bg-amber-500 text-white border-amber-500 shadow-xs ring-2 ring-amber-300'
                    : 'bg-amber-50/60 border-amber-200 text-amber-900 hover:bg-amber-100/80'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Truck className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                  <span className="truncate">Pending Pickup</span>
                </div>
                <span className={`font-mono text-[10px] px-2 py-0.5 rounded ${
                  statusFilter === 'pending_pickup' ? 'bg-amber-600 text-white' : 'bg-amber-200/80 text-amber-900'
                }`}>
                  {orders.filter(o => o.status === 'pending' || o.status === 'assigned' || o.status === 'en_route').length}
                </span>
              </button>

              <button
                onClick={() => setStatusFilter('verification')}
                className={`p-2.5 rounded-xl border text-xs font-bold transition-all flex items-center justify-between ${
                  statusFilter === 'verification'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs ring-2 ring-indigo-300'
                    : 'bg-indigo-50/60 border-indigo-200 text-indigo-900 hover:bg-indigo-100/80'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <FileCheck className="w-3.5 h-3.5 shrink-0 text-indigo-600" />
                  <span className="truncate">Verification In-Progress</span>
                </div>
                <span className={`font-mono text-[10px] px-2 py-0.5 rounded ${
                  statusFilter === 'verification' ? 'bg-indigo-700 text-white' : 'bg-indigo-200/80 text-indigo-900'
                }`}>
                  {orders.filter(o => o.status === 'arrived' || o.status === 'verified' || o.status === 'mismatch').length}
                </span>
              </button>

              <button
                onClick={() => setStatusFilter('payment_released')}
                className={`p-2.5 rounded-xl border text-xs font-bold transition-all flex items-center justify-between ${
                  statusFilter === 'payment_released'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs ring-2 ring-emerald-300'
                    : 'bg-emerald-50/60 border-emerald-200 text-emerald-900 hover:bg-emerald-100/80'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                  <span className="truncate">Payment Released</span>
                </div>
                <span className={`font-mono text-[10px] px-2 py-0.5 rounded ${
                  statusFilter === 'payment_released' ? 'bg-emerald-700 text-white' : 'bg-emerald-200/80 text-emerald-900'
                }`}>
                  {orders.filter(o => o.status === 'paid').length}
                </span>
              </button>
            </div>

            {/* Granular status filters row */}
            <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-slate-100 text-[11px] font-semibold">
              <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider shrink-0 pr-1">Sub-Status:</span>
              {[
                { id: 'all', label: 'All' },
                { id: 'pending', label: 'Pending Dispatch' },
                { id: 'assigned', label: 'Assigned Courier' },
                { id: 'en_route', label: 'En Route' },
                { id: 'arrived', label: 'Arrived at Door' },
                { id: 'verified', label: 'Verified (Release Pay)' },
                { id: 'mismatch', label: 'Mismatch Review' },
                { id: 'paid', label: 'Completed Paid' }
              ].map((st) => (
                <button
                  key={st.id}
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-2.5 py-1 rounded-lg border transition-all whitespace-nowrap ${
                    statusFilter === st.id
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-700 font-bold'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* ORDERS LIST GRID */}
          <div className="grid gap-4">
            {filteredOrders.length === 0 ? (
              <div className="p-12 text-center rounded-2xl bg-white border border-slate-200 text-slate-500 text-xs shadow-xs">
                No orders found matching status filter "{statusFilter}".
              </div>
            ) : (
              filteredOrders.map((order) => {
                const deadlineMins = getRemainingDeadlineMinutes(order.payment_deadline_at);
                const isOverdue = deadlineMins !== null && deadlineMins <= 0;
                const info = getStatusCategoryInfo(order.status);
                const IconComponent = info.icon;

                return (
                  <div
                    key={order.id}
                    className={`p-5 rounded-2xl bg-white border transition-all space-y-4 shadow-xs ${info.cardBorder} ${
                      order.status === 'verified'
                        ? 'ring-1 ring-emerald-200'
                        : order.status === 'mismatch'
                        ? 'ring-1 ring-amber-300'
                        : ''
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                      <div className="flex items-center space-x-3 min-w-0">
                        <span className="font-mono text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 shrink-0">
                          {order.order_number}
                        </span>
                        <div className="min-w-0">
                          <h4 className="font-bold text-slate-900 text-sm truncate">
                            {order.device_brand} {order.device_model} ({order.device_storage})
                          </h4>
                          <span className="text-[11px] text-slate-500 truncate block">
                            Seller: {order.seller_name} ({order.seller_phone}) • {order.pickup_address}
                          </span>
                        </div>
                      </div>

                      {/* STAGE & STATUS BADGES */}
                      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
                        <div className="flex items-center gap-1.5">
                          {/* COLOR-CODED MAIN STAGE BADGE */}
                          <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider ${info.badgeStyle}`}>
                            <IconComponent className="w-3.5 h-3.5" />
                            <span>{info.badgeTitle}</span>
                          </div>

                          {/* GRANULAR SUB-STATUS CHIP */}
                          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider border ${info.chipStyle}`}>
                            {info.subLabel}
                          </span>
                        </div>

                        <div className="text-right pl-2 border-l border-slate-100">
                          <div className="text-sm font-extrabold font-mono text-slate-900">${order.final_payout}</div>
                          <div className="text-[10px] text-slate-400">
                            {order.seller_chose_sameday ? 'Same-Day Cash' : 'Mail-in Value'}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 3-STEP ORDER LIFECYCLE PROGRESSION BAR */}
                    <div className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-3">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2 flex items-center justify-between">
                        <span>Doorstep Order Progression</span>
                        <span className="font-mono text-slate-500">Stage {info.stepIndex} / 3</span>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {/* Step 1: Pending Pickup */}
                        <div className={`flex items-center gap-2 p-2 rounded-lg border text-xs transition-all ${
                          info.stepIndex === 1
                            ? 'bg-amber-500/10 border-amber-300 text-amber-950 font-bold ring-2 ring-amber-400/30'
                            : info.stepIndex > 1
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-semibold'
                            : 'bg-white border-slate-200 text-slate-400'
                        }`}>
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                            info.stepIndex === 1
                              ? 'bg-amber-500 text-white font-bold'
                              : info.stepIndex > 1
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200 text-slate-500'
                          }`}>
                            {info.stepIndex > 1 ? <Check className="w-3.5 h-3.5" /> : <Truck className="w-3.5 h-3.5" />}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold leading-tight truncate">1. Pending Pickup</div>
                            <div className="text-[9px] opacity-75 truncate">
                              {info.stepIndex === 1 ? info.subLabel : info.stepIndex > 1 ? 'Pickup Completed' : 'Awaiting Courier'}
                            </div>
                          </div>
                        </div>

                        {/* Step 2: Verification In-Progress */}
                        <div className={`flex items-center gap-2 p-2 rounded-lg border text-xs transition-all ${
                          info.stepIndex === 2
                            ? 'bg-indigo-500/10 border-indigo-300 text-indigo-950 font-bold ring-2 ring-indigo-400/30'
                            : info.stepIndex > 2
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-semibold'
                            : 'bg-white border-slate-200 text-slate-400'
                        }`}>
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                            info.stepIndex === 2
                              ? 'bg-indigo-600 text-white font-bold'
                              : info.stepIndex > 2
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200 text-slate-500'
                          }`}>
                            {info.stepIndex > 2 ? <Check className="w-3.5 h-3.5" /> : <FileCheck className="w-3.5 h-3.5" />}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold leading-tight truncate">2. Verification In-Progress</div>
                            <div className="text-[9px] opacity-75 truncate">
                              {info.stepIndex === 2 ? info.subLabel : info.stepIndex > 2 ? 'Passed Door Test' : 'Door Checklist'}
                            </div>
                          </div>
                        </div>

                        {/* Step 3: Payment Released */}
                        <div className={`flex items-center gap-2 p-2 rounded-lg border text-xs transition-all ${
                          info.stepIndex === 3
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-bold ring-2 ring-emerald-500/30'
                            : 'bg-white border-slate-200 text-slate-400'
                        }`}>
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                            info.stepIndex === 3
                              ? 'bg-emerald-600 text-white font-bold'
                              : 'bg-slate-200 text-slate-500'
                          }`}>
                            <DollarSign className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold leading-tight truncate">3. Payment Released</div>
                            <div className="text-[9px] opacity-75 truncate">
                              {info.stepIndex === 3 ? 'Paid via Instant Transfer' : 'Awaiting Release'}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 1-HOUR PAYMENT DEADLINE COUNTDOWN BANNER (FOR VERIFIED ORDERS) */}
                    {order.status === 'verified' && (
                      <div className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                        isOverdue
                          ? 'bg-rose-50 border-rose-200 text-rose-700'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      }`}>
                        <div className="flex items-center gap-2 font-semibold">
                          <Clock className={`w-4 h-4 ${isOverdue ? 'animate-pulse text-rose-600' : 'text-emerald-600'}`} />
                          <span>
                            {isOverdue
                              ? '1-HOUR PAYMENT DEADLINE EXPIRED! Late strike will apply if unpaid.'
                              : `1-Hour Payment Deadline Window: ${deadlineMins} minutes remaining.`}
                          </span>
                        </div>
                        <button
                          onClick={() => handleReleasePaymentClick(order.id)}
                          className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 uppercase tracking-wider"
                        >
                          <DollarSign className="w-4 h-4" />
                          <span>Release ${order.final_payout} Instant Pay</span>
                        </button>
                      </div>
                    )}

                    {/* LIVE DRIVER GPS TRACKER MAP EXPANSION */}
                    {(trackedOrder?.id === order.id || order.status === 'en_route' || order.status === 'arrived') && (
                      <LiveDriverTrackerMap
                        order={order}
                        location={activeLocations[order.id]}
                        isConnected={isConnected}
                        onSimulateStep={handleSimulateStep}
                      />
                    )}

                    {/* ACTIONS ROW */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                      <div className="text-slate-500 flex items-center gap-3">
                        {order.driver_name ? (
                          <span>Assigned Courier: <strong className="text-slate-900 font-semibold">{order.driver_name}</strong></span>
                        ) : (
                          <span className="text-amber-600 font-semibold">Unassigned Courier</span>
                        )}

                        {activeLocations[order.id] && (
                          <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                            <Compass className="w-3 h-3 text-emerald-600 animate-spin" />
                            <span>GPS Active ({activeLocations[order.id].speed_mph} mph)</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center space-x-2">
                        {/* Pre-Made Shipping Label Button */}
                        {(order.status === 'verified' || order.status === 'paid' || order.cross_coop) && (
                          <button
                            onClick={() => setShippingLabelOrder(order)}
                            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-all flex items-center gap-1.5 uppercase tracking-wider shadow-xs border border-slate-700"
                          >
                            <Printer className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Pre-Made Shipping Label</span>
                          </button>
                        )}

                        {(order.driver_id || order.status === 'en_route' || order.status === 'arrived') && (
                          <button
                            onClick={() => setTrackedOrder((curr) => (curr?.id === order.id ? null : order))}
                            className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 uppercase tracking-wider ${
                              trackedOrder?.id === order.id
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            <Radio className={`w-3.5 h-3.5 ${trackedOrder?.id === order.id ? 'animate-pulse text-white' : 'text-indigo-600'}`} />
                            <span>{trackedOrder?.id === order.id ? 'Hide GPS Map' : 'Track Live GPS'}</span>
                          </button>
                        )}

                        {order.status === 'pending' && (
                          <button
                            onClick={() => {
                              setSelectedOrder(order);
                              setShowDispatchModal(true);
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-all flex items-center gap-1 uppercase tracking-wider shadow-xs"
                          >
                            <Truck className="w-3.5 h-3.5" />
                            <span>Dispatch Driver</span>
                          </button>
                        )}

                        {order.status === 'mismatch' && (
                          <button
                            onClick={() => handleReleasePaymentClick(order.id)}
                            className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition-all uppercase tracking-wider shadow-xs"
                          >
                            Approve Adjusted Mismatch Payout
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CROSS-COOP APPROVALS */}
      {tab === 'crosscoop' && (
        <div className="space-y-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Truck className="w-5 h-5 text-amber-600" />
            <span>Cross-Coop Multi-Region Routing Approvals</span>
          </h3>
          <p className="text-xs text-slate-500">
            Orders placed in your territory by external partner coops require pickup acceptance before courier dispatch.
          </p>

          <div className="space-y-3 pt-2">
            {orders.filter((o) => o.cross_coop && o.coop_accept_required).length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                No pending cross-coop fulfillment requests.
              </div>
            ) : (
              orders
                .filter((o) => o.cross_coop && o.coop_accept_required)
                .map((ord) => (
                  <div
                    key={ord.id}
                    className="p-4 rounded-xl bg-slate-50 border border-amber-300 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-slate-900 text-sm">
                        {ord.order_number} • {ord.device_brand} {ord.device_model}
                      </div>
                      <div className="text-xs text-slate-500">
                        Pickup ZIP {ord.pickup_zip} ({ord.pickup_address})
                      </div>
                    </div>

                    <button
                      onClick={() => handleAcceptCrossCoop(ord.id)}
                      className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold text-xs hover:bg-amber-700 transition-all shadow-xs uppercase tracking-wider"
                    >
                      Accept Cross-Coop Dispatch
                    </button>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: CHECKLIST BUILDER */}
      {tab === 'checklists' && (
        <div className="grid lg:grid-cols-2 gap-6">
          
          {/* BUILDER FORM */}
          <form onSubmit={handleCreateChecklist} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-3">
              <FileCheck className="w-4 h-4 text-indigo-600" />
              <span>Create Door Inspection Checklist</span>
            </h3>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Checklist Template Title</label>
              <input
                type="text"
                required
                placeholder="e.g. Premium Smartphone Door Inspection"
                value={newChecklistName}
                onChange={(e) => setNewChecklistName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Inspection Items</span>
                <button
                  type="button"
                  onClick={() =>
                    setChecklistItems([
                      ...checklistItems,
                      { id: 'item_' + Date.now(), text: 'New Verification Check Item', required: true, type: 'boolean' }
                    ])
                  }
                  className="text-indigo-600 hover:underline flex items-center gap-1 font-bold"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Check Item
                </button>
              </div>

              {checklistItems.map((item, idx) => (
                <div key={item.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <input
                    type="text"
                    value={item.text}
                    onChange={(e) => {
                      const updated = [...checklistItems];
                      updated[idx].text = e.target.value;
                      setChecklistItems(updated);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                  />
                </div>
              ))}
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-all shadow-xs uppercase tracking-wider"
            >
              Save Checklist Template
            </button>
          </form>

          {/* ACTIVE TEMPLATES */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-3">Active Coop Templates</h3>
            <div className="space-y-3">
              {checklists.map((chk) => (
                <div key={chk.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="font-bold text-slate-900 text-xs">{chk.name}</div>
                  <ul className="space-y-1 text-[11px] text-slate-600">
                    {chk.items.map((it) => (
                      <li key={it.id} className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{it.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SAAS BILLING & PLAN */}
      {tab === 'billing' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-sm">
          <div className="border-b border-slate-200 pb-4">
            <h3 className="text-lg font-bold text-slate-900">SaaS Subscription & Overages</h3>
            <p className="text-xs text-slate-500">
              Manage your buyback operating tier and Stripe billing preferences.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {tiers.map((tier) => {
              const isCurrent = partnerUser.plan === tier.name || partnerUser.plan === tier.id;
              return (
                <div
                  key={tier.id}
                  className={`p-5 rounded-2xl border space-y-4 flex flex-col justify-between ${
                    isCurrent
                      ? 'bg-indigo-50/70 border-2 border-indigo-600 shadow-sm'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-slate-900 text-base">{tier.name} Plan</div>
                      {tier.badge && (
                        <span className="bg-indigo-100 text-indigo-700 text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase">
                          {tier.badge}
                        </span>
                      )}
                    </div>
                    <div className="text-2xl font-extrabold font-mono text-slate-900">
                      ${tier.monthlyPrice}
                      <span className="text-xs font-normal text-slate-500 font-sans"> /mo</span>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">{tier.description}</p>
                    {tier.features && tier.features.length > 0 && (
                      <ul className="space-y-1.5 pt-2 border-t border-slate-200 text-xs text-slate-600">
                        {tier.features.slice(0, 4).map((feat, idx) => (
                          <li key={idx} className="flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="pt-3">
                    {isCurrent ? (
                      <div className="p-2 rounded-xl bg-indigo-600 text-white text-xs font-bold text-center uppercase tracking-wider shadow-xs">
                        Current Active Plan
                      </div>
                    ) : (
                      <button
                        onClick={() => handleUpgradePlan(tier.name)}
                        className="w-full py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs border border-slate-300 transition-all uppercase tracking-wider shadow-xs cursor-pointer"
                      >
                        Switch to {tier.name}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: TENANT SUBDOMAIN, PERMISSIONS & BRANDING */}
      {tab === 'branding' && (
        <div className="space-y-6">
          {/* SUBDOMAIN ALLOCATION & CNAME ROUTING CARD */}
          <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl p-6 shadow-md space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-400 block mb-1">
                  Tenant Subdomain Provisioning Engine
                </span>
                <h3 className="text-xl font-black text-white flex items-center gap-2">
                  <Globe className="w-5 h-5 text-indigo-400" />
                  <span>Subdomain & Custom CNAME Routing</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Every new partner store automatically receives a dedicated subdomain and verified tenant permissions upon onboarding.
                </p>
              </div>

              <div className="flex items-center gap-3 bg-slate-950 px-4 py-3 rounded-xl border border-slate-800 shrink-0">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-[10px] uppercase font-mono font-extrabold text-slate-400">Live DNS Status</div>
                  <div className="text-xs font-mono font-bold text-emerald-400">
                    {partnerUser.subdomain || `${editSubdomainSlug}.oddcoop.com`} (ACTIVE)
                  </div>
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveSubdomain} className="grid md:grid-cols-2 gap-5 pt-1">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-300">Partner Subdomain Slug</label>
                <div className="flex items-center rounded-xl bg-slate-950 border border-slate-700 overflow-hidden focus-within:border-indigo-500">
                  <span className="px-3 text-xs font-mono text-slate-500 bg-slate-900 py-2.5 border-r border-slate-800">https://</span>
                  <input
                    type="text"
                    required
                    value={editSubdomainSlug}
                    onChange={(e) => setEditSubdomainSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    className="w-full px-3 py-2 bg-transparent text-white font-mono font-bold text-xs focus:outline-none"
                    placeholder="mypartner"
                  />
                  <span className="px-3 text-xs font-mono text-indigo-300 font-bold bg-slate-900 py-2.5 border-l border-slate-800">.oddcoop.com</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Routes all customer traffic directly to your dedicated partner store tenant.
                </p>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-300">Custom Domain CNAME (Optional)</label>
                <div className="flex items-center rounded-xl bg-slate-950 border border-slate-700 overflow-hidden focus-within:border-indigo-500">
                  <input
                    type="text"
                    value={editCustomDomain}
                    onChange={(e) => setEditCustomDomain(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-transparent text-white font-mono font-bold text-xs focus:outline-none"
                    placeholder="e.g. buyback.mytechstore.com"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(`https://${editSubdomainSlug}.oddcoop.com`);
                      toast.success('Subdomain URL copied to clipboard!', 'Copied');
                    }}
                    className="px-3 py-2.5 text-xs font-bold text-indigo-400 hover:text-white bg-slate-900 hover:bg-slate-800 border-l border-slate-800 transition-colors flex items-center gap-1 shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Copy Link</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-400">
                  Point your domain CNAME record to <code className="font-mono text-indigo-300 bg-slate-800 px-1 rounded">cname.oddcoop.com</code> for automatic SSL.
                </p>
              </div>

              <div className="md:col-span-2 flex justify-end pt-2 border-t border-slate-800/80">
                <button
                  type="submit"
                  disabled={updatingSubdomain}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  <ShieldCheck className="w-4 h-4 text-cyan-300" />
                  <span>{updatingSubdomain ? 'Provisioning Subdomain...' : 'Update & Provision Subdomain'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* DEDICATED NEON POSTGRESQL INSTANCE & ACCEPTED DEVICES CARD */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl text-white space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-400 block mb-1">
                  Multi-Tenant Database Architecture
                </span>
                <h3 className="text-xl font-black text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  <span>Dedicated Neon PostgreSQL Connection &amp; Device Matrix</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Each partner gets a dedicated database schema connection string for complete multi-tenant data isolation.
                </p>
              </div>

              <div className="px-3.5 py-1.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-mono text-xs font-bold shrink-0">
                ✓ Active Schema: tenant_{editSubdomainSlug || 'partner'}
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {/* DATABASE URL CONFIGURATION */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-300">
                  Tenant Connection String (<code className="text-indigo-400 font-mono">DATABASE_URL</code>)
                </label>
                <div className="space-y-2">
                  <input
                    type="text"
                    value={tenantDatabaseUrl}
                    onChange={(e) => setTenantDatabaseUrl(e.target.value)}
                    placeholder="postgresql://user:pass@ep-cool.neon.tech/neondb?search_path=tenant_slug,public"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 font-mono font-bold text-xs text-emerald-300 focus:outline-none focus:border-indigo-500"
                  />
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Automatically appended with <code className="text-indigo-300 font-mono font-bold">search_path=tenant_{editSubdomainSlug || 'slug'},public</code> for secure tenant schema isolation on Neon PostgreSQL.
                  </p>
                </div>
              </div>

              {/* ACCEPTED DEVICE TYPES SELECTION */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-300">
                  Accepted Trade-In Device Categories
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { id: 'smartphones', label: 'Smartphones & iPhones' },
                    { id: 'tablets', label: 'Tablets & iPads' },
                    { id: 'smartwatches', label: 'Smartwatches' },
                    { id: 'laptops', label: 'MacBooks & Laptops' },
                    { id: 'gaming_consoles', label: 'Gaming Consoles' }
                  ].map((dev) => {
                    const isChecked = acceptedDevices.includes(dev.id);
                    return (
                      <button
                        key={dev.id}
                        type="button"
                        onClick={() => {
                          setAcceptedDevices(prev =>
                            prev.includes(dev.id) ? prev.filter(d => d !== dev.id) : [...prev, dev.id]
                          );
                        }}
                        className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                          isChecked
                            ? 'bg-indigo-600/30 border-indigo-500 text-white font-bold'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        <span className="text-xs truncate">{dev.label}</span>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="w-3.5 h-3.5 accent-indigo-500 rounded cursor-pointer"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={handleSavePricing}
                disabled={savingPricing}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-white" />
                <span>Save Multi-Tenant Database &amp; Device Settings</span>
              </button>
            </div>
          </div>

          {/* SCOPED PERMISSIONS MATRIX CARD */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-600" />
                  <span>Assigned Partner Permissions & Scoped Role Policies</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Permissions automatically granted to your store tenant upon partner registration.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-mono font-bold border border-indigo-200">
                7 Active Scoped Policies
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                { perm: 'orders.manage', label: 'Order Lifecycle Management', desc: 'Accept, inspect, process, and release seller orders across your territory.' },
                { perm: 'drivers.dispatch', label: 'Local Courier Dispatch', desc: 'Assign doorstep drivers and push WebSocket real-time GPS tracking.' },
                { perm: 'inventory.tradein', label: 'Regional Vault Trade-Ins', desc: 'Hold, log, and process trade-in device inventory.' },
                { perm: 'quotes.generate', label: 'Dynamic Valuation Matrix', desc: 'Issue instant guaranteed buyback quotes for retail customers.' },
                { perm: 'payouts.release', label: 'Instant Digital Payouts', desc: 'Execute 60-minute digital payouts upon 4-point doorstep pass.' },
                { perm: 'settings.domain', label: 'Custom CNAME Binding', desc: 'Configure custom domains and automated SSL certificates.' },
                { perm: 'subdomain.manage', label: 'Subdomain Slug Control', desc: 'Allocate, update, and manage your custom .oddcoop.com subdomain.' }
              ].map(({ perm, label, desc }) => (
                <div key={perm} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">{label}</span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded">
                      ACTIVE
                    </span>
                  </div>
                  <code className="text-[10px] font-mono text-indigo-600 font-bold block">{perm}</code>
                  <p className="text-[11px] text-slate-500">{desc}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-600" />
                  <span>Tenant Logo & Brand Rules Engine</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure custom logo assets and review mandatory size enforcement policies for OddCoop.com corridor tenants.
                </p>
              </div>

              {/* Current Rendered Logo Enforced Preview */}
              <div className="flex items-center space-x-3 bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-200">
                <div
                  className="w-10 h-10 rounded-xl aspect-square object-contain overflow-hidden bg-slate-900 border border-slate-200 flex items-center justify-center text-white font-bold text-base shadow-xs shrink-0"
                  style={{ backgroundColor: currentCoop.brand_color || '#4F46E5' }}
                >
                  {currentCoop.logo_letter || partnerUser.company.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">{partnerUser.company}</div>
                  <div className="text-[10px] text-emerald-600 font-mono font-bold uppercase tracking-wider">
                    Ratio Enforced (1:1 Square)
                  </div>
                </div>
              </div>
            </div>

            {/* EXPLICIT LOGO DIRECTIONS & ENFORCEMENT RULES */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-indigo-50/50 border border-indigo-100 p-4 rounded-xl space-y-2">
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest block">1. Recommended Resolution</span>
                <p className="text-xs font-bold text-slate-900">256 x 256 Pixels (Square)</p>
                <p className="text-[11px] text-slate-500">
                  Logos must be rendered at a 1:1 aspect ratio for optimal clarity in header bars, courier door checklists, and payout receipts.
                </p>
              </div>

              <div className="bg-indigo-50/50 border border-indigo-100 p-4 rounded-xl space-y-2">
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest block">2. Supported Formats</span>
                <p className="text-xs font-bold text-slate-900">PNG, SVG, or WebP (&lt; 500 KB)</p>
                <p className="text-[11px] text-slate-500">
                  Vector SVGs or high-resolution PNGs with transparent backgrounds are strongly recommended for high-DPI retina displays.
                </p>
              </div>

              <div className="bg-indigo-50/50 border border-indigo-100 p-4 rounded-xl space-y-2">
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest block">3. Strict Container Enforcement</span>
                <p className="text-xs font-bold text-slate-900">Fixed Bounding Box Discipline</p>
                <p className="text-[11px] text-slate-500">
                  All logos are strictly clamped inside a fixed <code className="font-mono text-[10px] bg-indigo-100 text-indigo-800 px-1 rounded">w-10 h-10 aspect-square object-contain</code> container to prevent layout shifts—even if non-conforming images look letterboxed.
                </p>
              </div>
            </div>

            {/* LIVE PREVIEW OF VARIOUS LOGO ASPECT RATIOS */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Boundary Discipline & Letterboxing Test Cases:
              </h4>

              <div className="flex flex-wrap items-center gap-6">
                <div className="flex items-center space-x-2">
                  <div className="w-10 h-10 rounded-xl aspect-square bg-white border border-slate-300 flex items-center justify-center overflow-hidden p-1 shadow-xs">
                    <span className="text-[9px] font-bold text-indigo-600 uppercase font-mono">1:1 Square</span>
                  </div>
                  <span className="text-xs text-slate-600 font-medium">Standard Square Logo (Ideal)</span>
                </div>

                <div className="flex items-center space-x-2">
                  <div className="w-10 h-10 rounded-xl aspect-square bg-white border border-slate-300 flex items-center justify-center overflow-hidden p-0.5 shadow-xs">
                    <span className="text-[8px] font-bold text-amber-600 uppercase font-mono text-center leading-tight">16:9 Wide</span>
                  </div>
                  <span className="text-xs text-slate-600 font-medium">Wide Logo (Strictly Contained)</span>
                </div>

                <div className="flex items-center space-x-2">
                  <div className="w-10 h-10 rounded-xl aspect-square bg-slate-900 border border-slate-300 flex items-center justify-center text-white font-bold text-sm shadow-xs">
                    {partnerUser.company.charAt(0)}
                  </div>
                  <span className="text-xs text-slate-600 font-medium">Letter Mark Fallback (Default)</span>
                </div>
              </div>
            </div>
          </div>

          {/* INSTANT SAME-DAY COURIER PRICING & LEAD MARKET LAUNCH FEE CONTROLS */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-emerald-600" />
                  <span>Instant Same-Day Courier Pricing & Fee Adjustments</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Set doorstep courier dispatch fees and activate promotional launch rates for inter-coop network trades.
                </p>
              </div>

              <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono font-bold flex items-center gap-1.5 self-start md:self-auto">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>Lead Launch Active: 0% Pickup Fee</span>
              </span>
            </div>

            {/* ODDCOOP.COM LEAD MARKET LAUNCH PROMO BANNER */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-950 to-slate-900 border border-emerald-500/40 text-white space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-emerald-400 uppercase tracking-widest font-mono flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  oddcoop.com Lead Market Launch Special
                </span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/30 font-mono">
                  0% Fee Active
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                As part of our nationwide network expansion, doorstep courier pickups in your assigned territory are configured with <strong className="text-emerald-300 font-bold">0% fulfillment fee</strong> for all other network tenants and sellers.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border-2 border-emerald-600 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">0% Launch Promo</span>
                  <span className="text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">Active</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Zero courier surcharge for sellers & partner tenants in your 70-mile territory.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 opacity-80">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700">Standard 5% Fee</span>
                  <span className="text-[10px] font-mono text-slate-400">Standard</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  5% platform logistics fee split between buying tenant and courier driver.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 opacity-80">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700">$15 Flat Pickup Surcharge</span>
                  <span className="text-[10px] font-mono text-slate-400">Custom</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Fixed $15 delivery fee added to doorstep quote total.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: STORE REFERRALS & NETWORK EXPANSION */}
      {tab === 'referrals' && (
        <PartnerReferralPanel
          partnerUser={partnerUser}
          userToken={userToken}
          currentCoop={currentCoop}
        />
      )}

      {/* TAB 6: PARTNER FAQ & CO-OP MODEL GUIDELINES */}
      {tab === 'faq' && <PartnerFAQ />}

      {/* PRE-MADE SHIPPING LABEL MODAL */}
      {shippingLabelOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-xl rounded-3xl bg-white border-2 border-slate-900 p-6 sm:p-8 text-slate-900 shadow-2xl space-y-6 relative">
            <button
              onClick={() => setShippingLabelOrder(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all"
            >
              <X className="w-5 h-5" />
            </button>

            {/* LABEL HEADER */}
            <div className="border-b-4 border-slate-900 pb-4 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-slate-900 text-white font-extrabold text-xl rounded-2xl flex items-center justify-center font-mono">
                  ODD
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-lg uppercase tracking-tight font-mono">
                    OddCoop Logistics Network
                  </h3>
                  <p className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Pre-Paid Inter-Store Transit Label • BaaS Model</span>
                  </p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs font-mono font-bold bg-slate-100 text-slate-900 px-3 py-1 rounded-lg border border-slate-300">
                  UPS GROUND PRIORITY
                </div>
                <div className="text-[10px] text-slate-500 font-bold mt-1">WEIGHT: 1.2 LBS</div>
              </div>
            </div>

            {/* TRACKING & BARCODE BOX */}
            <div className="p-4 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-400 text-center space-y-3">
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                Official Network Tracking Number
              </div>
              <div className="font-mono text-xl sm:text-2xl font-black text-slate-900 tracking-wider">
                1Z-ODD-{shippingLabelOrder.order_number.replace('#', '')}-USA
              </div>

              {/* SIMULATED BARCODE */}
              <div className="py-2 px-4 bg-white border border-slate-300 rounded-xl flex items-center justify-center gap-1">
                <div className="h-12 w-full flex items-center justify-center space-x-0.5 overflow-hidden">
                  {[4,2,6,1,3,5,2,4,1,6,3,2,5,1,4,3,2,6,1,4,2,5,1,3,6,2,4,1,5,3,2,6,4,1,3,5,2,4].map((w, i) => (
                    <div
                      key={i}
                      className={`h-10 ${i % 3 === 0 ? 'bg-slate-900' : i % 2 === 0 ? 'bg-slate-800' : 'bg-slate-950'}`}
                      style={{ width: `${w * 2.2}px` }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* ADDRESS SHIP FROM & SHIP TO GRID */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* SHIP FROM */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-amber-600" />
                  <span>SHIP FROM (Local Servicing Store)</span>
                </div>
                <div className="font-bold text-slate-900 text-sm">{currentCoop.name}</div>
                <div className="text-slate-600">Hub #{currentCoop.code.toUpperCase()} • 70-Mile Territory</div>
                <div className="text-slate-500 font-mono text-[11px] truncate">
                  Pickup: {shippingLabelOrder.pickup_address || '70-Mile Corridor Central Depot'}
                </div>
                <div className="pt-1 flex items-center gap-1 text-[10px] text-emerald-700 font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Doorstep Inspection Verified</span>
                </div>
              </div>

              {/* SHIP TO */}
              <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200 space-y-2">
                <div className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-indigo-600" />
                  <span>SHIP TO (Purchasing Partner Store)</span>
                </div>
                <div className="font-bold text-slate-900 text-sm">
                  {partnerUser.company}
                </div>
                <div className="text-slate-600">Receiving & Inventory Department</div>
                <div className="text-slate-500 font-mono text-[11px]">
                  Order #{shippingLabelOrder.order_number}
                </div>
                <div className="pt-1 flex items-center gap-1 text-[10px] text-indigo-700 font-bold">
                  <Package className="w-3.5 h-3.5 text-indigo-600" />
                  <span>USA Co-Op Direct Delivery</span>
                </div>
              </div>
            </div>

            {/* VERIFIED DEVICE MANIFEST */}
            <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-2 text-xs">
              <div className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest flex items-center justify-between">
                <span>Verified Package Manifest</span>
                <span className="text-slate-400">Doorstep Checklist Certified</span>
              </div>
              <div className="flex justify-between items-center pt-1 border-t border-slate-800">
                <span className="font-bold text-sm">
                  {shippingLabelOrder.device_brand} {shippingLabelOrder.device_model} ({shippingLabelOrder.device_storage})
                </span>
                <span className="font-mono text-emerald-300 font-extrabold text-sm">${shippingLabelOrder.final_payout}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 text-[11px] text-slate-300 font-mono">
                <div>IMEI Verification: PASS</div>
                <div>Find My Lock: UNLOCKED</div>
                <div>Condition: {shippingLabelOrder.device_condition}</div>
                <div>Seller ID Validated: YES</div>
              </div>
            </div>

            {/* ACTION BUTTONS */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(`1Z-ODD-${shippingLabelOrder.order_number.replace('#', '')}-USA`);
                  toast.info('Tracking number copied to clipboard!', 'Copied');
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-all uppercase tracking-wider flex items-center gap-1.5"
              >
                <FileText className="w-4 h-4 text-slate-600" />
                <span>Copy Tracking Code</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-all uppercase tracking-wider shadow-md flex items-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Pre-Made Label</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TIER STATUS & FEATURE CAPABILITY MODAL */}
      {showTierModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full p-6 sm:p-8 space-y-6 border border-slate-200 animate-fade-in my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Crown className="w-6 h-6 text-indigo-600" />
                  <h3 className="font-extrabold text-slate-900 text-xl tracking-tight">
                    Subscription Tier Status & Capabilities
                  </h3>
                </div>
                <p className="text-xs text-slate-500">
                  Manage your store's membership tier, unlocked feature perks, and network privileges.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTierModal(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 font-bold transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* CURRENT ACTIVE TIER HERO CARD */}
            <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white space-y-3 border border-slate-800 shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold uppercase tracking-wider border border-emerald-500/30">
                    Active Store Tier
                  </span>
                  <span className="text-xs font-bold text-slate-300">
                    {tierInfo.tierNumber}: {tierInfo.config.name}
                  </span>
                </div>
                <span className="text-lg font-black font-mono text-emerald-400">
                  ${tierInfo.config.monthlyPrice} <span className="text-xs font-normal text-slate-400">/ mo</span>
                </span>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                {tierInfo.config.description}
              </p>

              {/* ACTIVE PERKS CHECKLIST */}
              <div className="grid sm:grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 text-xs">
                {tierInfo.config.features.map((feat, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span className="text-slate-200 text-[11px] font-medium">{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* ALL 5 TIERS COMPARISON */}
            <div className="space-y-3">
              <h4 className="font-extrabold text-slate-900 text-sm tracking-tight flex items-center justify-between">
                <span>Co-Op Membership Tier Hierarchy</span>
                <span className="text-xs text-indigo-600 font-semibold">5 Tiers Available</span>
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {getAllPartnerTiers().map((t) => {
                  const isActive = t.id === tierInfo.config.id;

                  return (
                    <div
                      key={t.id}
                      className={`p-4 rounded-2xl border transition-all ${
                        isActive
                          ? 'bg-indigo-50/60 border-indigo-400 shadow-xs ring-2 ring-indigo-500/20'
                          : 'bg-slate-50/50 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-xs text-slate-900">{t.name}</span>
                          </div>
                          <span className="text-[10px] font-mono text-slate-500">{t.badge}</span>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-extrabold text-sm font-mono text-slate-900">${t.monthlyPrice}</span>
                          <span className="text-[10px] text-slate-500">/mo</span>
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-600 mt-2 line-clamp-2">
                        {t.description}
                      </p>

                      <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold font-mono text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200 uppercase">
                            <Check className="w-3 h-3" /> Current Tier
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400 font-medium">
                            {t.monthlyPrice > tierInfo.config.monthlyPrice ? 'Higher Capability Tier' : 'Lower Tier'}
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setShowTierModal(false);
                            setTab('billing');
                          }}
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-lg transition-colors ${
                            isActive
                              ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                              : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                          }`}
                        >
                          {isActive ? 'Manage Billing' : 'Switch Tier'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ACTION FOOTER */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-medium">
                Need custom API or enterprise SLA terms? Contact Co-Op Support.
              </span>
              <button
                type="button"
                onClick={() => {
                  setShowTierModal(false);
                  setTab('billing');
                }}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-md flex items-center gap-2"
              >
                <CreditCard className="w-4 h-4" />
                <span>Go to Billing & Subscriptions</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
