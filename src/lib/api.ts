import {
  Tenant,
  Partner,
  Driver,
  Order,
  OrderEvent,
  ChecklistTemplate,
  QuoteResponse,
  ZipServiceabilityResult,
  AdminStats,
  Lead,
  SaasConfig,
  NetworkHealthStats,
  CustodyInventoryItem,
  PartnerReferral
} from '../types.js';
import { saveUserToFirestore, saveOrderToFirestore, saveLeadToFirestore } from './firebaseService.js';

const API_BASE = '/api';

export async function fetchCoopConfig(code?: string): Promise<{ coop: Tenant; tokens: Record<string, string> }> {
  const url = code ? `${API_BASE}/coop?code=${code}` : `${API_BASE}/coop`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch coop configuration');
  return res.json();
}

export async function fetchAllCoops(): Promise<{ coops: Tenant[] }> {
  const res = await fetch(`${API_BASE}/coops`);
  if (!res.ok) throw new Error('Failed to fetch coops');
  return res.json();
}

export async function loginUser(email: string, password: string, role?: string) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, role })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Login failed');
  if (data.user) {
    saveUserToFirestore({
      id: data.user.id || `user_${Date.now()}`,
      email: data.user.email,
      name: data.user.name,
      role: data.user.role || role || 'user',
      coop_id: data.user.coop_id
    }).catch(() => {});
  }
  return data;
}

export async function requestForgotPassword(email: string) {
  const res = await fetch(`${API_BASE}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to request password reset');
  return data;
}

export async function resetPasswordWithToken(email: string, token: string, newPassword: string) {
  const res = await fetch(`${API_BASE}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, token, newPassword })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Password reset failed');
  return data;
}

export async function fetchMe(token?: string) {
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}/auth/me`, { headers });
  if (!res.ok) return null;
  return res.json();
}

export async function logoutUser() {
  await fetch(`${API_BASE}/auth/logout`, { method: 'POST' });
}

export async function oauthPartnerLogin(payload: any) {
  const res = await fetch(`${API_BASE}/auth/oauth-partner`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'OAuth partner authentication failed');
  if (data.user || data.partner) {
    saveUserToFirestore({
      id: data.user?.id || data.partner?.id || `partner_${Date.now()}`,
      email: data.user?.email || data.partner?.email || payload.email,
      name: data.partner?.company || payload.company || payload.name,
      company: data.partner?.company || payload.company || payload.name,
      role: 'partner',
      coop_id: data.partner?.coop_id || payload.coop_id
    }).catch(() => {});
  }
  return data;
}

export async function checkSubdomainAvailability(slug: string) {
  const res = await fetch(`${API_BASE}/coop/check-subdomain?slug=${encodeURIComponent(slug)}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to check subdomain availability');
  return data;
}

export async function registerPartner(payload: any) {
  const res = await fetch(`${API_BASE}/auth/register-partner`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Registration failed');
  if (data.user || data.partner) {
    saveUserToFirestore({
      id: data.user?.id || data.partner?.id || `partner_${Date.now()}`,
      email: data.user?.email || data.partner?.email || payload.email,
      name: data.partner?.company || payload.company,
      company: data.partner?.company || payload.company,
      role: 'partner',
      coop_id: data.partner?.coop_id || payload.coop_id
    }).catch(() => {});
  }
  return data;
}

export async function updatePartnerSubdomain(subdomainSlug: string, customDomain?: string, token?: string) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}/partner/subdomain`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({ subdomain_slug: subdomainSlug, custom_domain: customDomain })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update subdomain');
  return data;
}

export async function resolveCoopBySubdomain(subdomainOrHost: string) {
  const res = await fetch(`${API_BASE}/coop/resolve?host=${encodeURIComponent(subdomainOrHost)}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to resolve coop');
  return data;
}

export async function fetchPartnerPermissions(token?: string) {
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}/partner/permissions`, { headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch permissions');
  return data;
}

export async function fetchPartnerPricing(token?: string) {
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}/partner/pricing`, { headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch store pricing rules');
  return data;
}

export async function updatePartnerPricing(payload: any, token?: string) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}/partner/pricing`, {
    method: 'PUT',
    headers,
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update store pricing rules');
  return data;
}

export async function fetchPartnerDrivers(token?: string): Promise<{ drivers: Driver[] }> {
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}/partner/drivers`, { headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch store drivers');
  return data;
}

export async function createPartnerDriver(payload: any, token?: string): Promise<{ driver: Driver }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}/partner/drivers`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create store courier');
  return data;
}

export async function trackOrdersByPhone(phone: string): Promise<{ phone: string; matchCount: number; orders: { order: Order; events: OrderEvent[] }[] }> {
  const res = await fetch(`${API_BASE}/orders/track-by-phone`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to track orders by phone number');
  return data;
}

export async function joinDriver(payload: any) {
  const res = await fetch(`${API_BASE}/auth/join-driver`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Driver onboarding failed');
  return data;
}

export async function getQuote(payload: {
  brand: string;
  model: string;
  storage: string;
  condition: string;
  zip_code?: string;
  is_locked?: boolean;
  screen_cracked?: boolean;
  battery_subpar?: boolean;
  functional_issue?: boolean;
}): Promise<{ quote: QuoteResponse }> {
  const res = await fetch(`${API_BASE}/v1/quote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to calculate quote');
  return data;
}

export async function fetchAppMode(): Promise<{ mode: 'live' | 'demo' }> {
  const res = await fetch(`${API_BASE}/app-mode`);
  if (!res.ok) return { mode: 'live' };
  return res.json();
}

export async function updateAppMode(mode: 'live' | 'demo'): Promise<{ mode: 'live' | 'demo'; coops: Tenant[] }> {
  const res = await fetch(`${API_BASE}/app-mode`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update app mode');
  return data;
}

export async function checkZipServiceability(zip: string): Promise<{ result: ZipServiceabilityResult }> {
  const res = await fetch(`${API_BASE}/public/check-zip?zip=${encodeURIComponent(zip)}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to check zip code serviceability');
  return data;
}

export async function sendSmsVerificationCode(phone: string) {
  const res = await fetch(`${API_BASE}/sms/send-verification`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to send SMS verification code');
  return data;
}

export async function verifySmsCode(phone: string, code: string) {
  const res = await fetch(`${API_BASE}/sms/verify-code`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, code })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to verify SMS code');
  return data;
}

export async function createOrder(payload: any): Promise<{ order: Order }> {
  const res = await fetch(`${API_BASE}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create order');
  if (data.order) {
    const o = data.order;
    saveOrderToFirestore({
      id: o.id,
      order_number: o.order_number || '',
      seller_name: o.seller_name || '',
      seller_email: o.seller_email || '',
      seller_phone: o.seller_phone || '',
      coop_id: o.partner_id || o.coop_id || '',
      device_category: o.device_brand || 'Smartphone',
      model_name: `${o.device_brand || ''} ${o.device_model || ''} ${o.device_storage || ''}`.trim(),
      quoted_amount: o.seller_chose_sameday ? o.seller_offer_sameday : o.seller_offer_standard,
      final_payout_amount: o.final_payout || 0,
      status: o.status || 'pending',
      pickup_address: o.pickup_address || '',
      pickup_zip: o.pickup_zip || ''
    }).catch(() => {});
  }
  return data;
}

export async function fetchOrders(params?: {
  coop_id?: string;
  partner_id?: string;
  driver_id?: string;
  status?: string;
}): Promise<{ orders: Order[] }> {
  const query = new URLSearchParams(params as any).toString();
  const url = query ? `${API_BASE}/orders?${query}` : `${API_BASE}/orders`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch orders');
  return res.json();
}

export async function fetchOrderDetail(id: string): Promise<{ order: Order; events: OrderEvent[] }> {
  const res = await fetch(`${API_BASE}/orders/${id}`);
  if (!res.ok) throw new Error('Failed to fetch order detail');
  return res.json();
}

export async function updateOrderStatus(id: string, status: string, token: string, extra?: any) {
  const res = await fetch(`${API_BASE}/orders/${id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ status, ...extra })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update order status');
  return data;
}

export async function dispatchOrder(id: string, provider: string, driver_id: string | undefined, token: string) {
  const res = await fetch(`${API_BASE}/orders/${id}/dispatch`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ provider, driver_id })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to dispatch courier');
  return data;
}

export async function verifyOrder(
  id: string,
  payload: { imei?: string; checklist_responses?: any[]; pass: boolean; mismatch_reason?: string },
  token: string
) {
  const res = await fetch(`${API_BASE}/orders/${id}/verify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed verification');
  return data;
}

export async function unflagOrderMismatch(id: string, token: string) {
  const res = await fetch(`${API_BASE}/orders/${id}/unflag-mismatch`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to unflag mismatch');
  return data;
}

export async function releasePayment(id: string, token: string) {
  const res = await fetch(`${API_BASE}/orders/${id}/pay`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to release payment');
  return data;
}

export async function acceptCrossCoopOrder(id: string, token: string) {
  const res = await fetch(`${API_BASE}/orders/${id}/accept-cross-coop`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to accept cross-coop order');
  return data;
}

export async function fetchCoverageCities() {
  const res = await fetch(`${API_BASE}/public/coverage`);
  if (!res.ok) throw new Error('Failed to fetch coverage cities');
  return res.json();
}

export async function submitLead(payload: any) {
  const res = await fetch(`${API_BASE}/public/leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to submit lead');
  saveLeadToFirestore({
    name: payload.name || payload.seller_name,
    email: payload.email || payload.seller_email,
    phone: payload.phone,
    zip: payload.zip || payload.zip_code,
    type: payload.type || 'seller_inquiry',
    notes: payload.notes
  }).catch(() => {});
  return data;
}

export async function fetchChecklists(coopId?: string): Promise<{ checklists: ChecklistTemplate[] }> {
  const url = coopId ? `${API_BASE}/checklists?coop_id=${coopId}` : `${API_BASE}/checklists`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch checklists');
  return res.json();
}

export async function createChecklist(payload: any, token: string) {
  const res = await fetch(`${API_BASE}/checklists`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create checklist');
  return data;
}

export async function subscribePlan(plan: string, token: string) {
  const res = await fetch(`${API_BASE}/billing/subscribe`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ plan })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update subscription');
  return data;
}

export async function fetchAdminStats(token: string): Promise<{ stats: AdminStats }> {
  const res = await fetch(`${API_BASE}/admin/stats`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch admin stats');
  return data;
}

export async function fetchAdminPartners(token: string): Promise<{ partners: Partner[] }> {
  const res = await fetch(`${API_BASE}/admin/partners`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch admin partners');
  return data;
}

export async function updatePartnerStanding(id: string, payload: any, token: string) {
  const res = await fetch(`${API_BASE}/admin/partners/${id}/standing`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update partner standing');
  return data;
}

export async function fetchAdminCoops(token: string): Promise<{ coops: Tenant[] }> {
  const res = await fetch(`${API_BASE}/admin/coops`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch admin coops');
  return data;
}

export async function createAdminCoop(payload: Partial<Tenant>, token: string): Promise<{ success: boolean; coop: Tenant; message: string }> {
  const res = await fetch(`${API_BASE}/admin/coops`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create coop');
  return data;
}

export async function updateCoopStatus(id: string, status: Tenant['status'], token: string): Promise<{ success: boolean; coop: Tenant; message: string }> {
  const res = await fetch(`${API_BASE}/admin/coops/${id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ status })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update coop status');
  return data;
}

export async function fetchGlobalStoreMetrics(token: string): Promise<{ success: boolean; read_only: boolean; metrics: any }> {
  const res = await fetch(`${API_BASE}/admin/global-store-metrics`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch global store metrics');
  return data;
}

export async function connectTenantCustomDomain(coopId: string, customDomain: string, token: string): Promise<{ success: boolean; coop: Tenant; message: string }> {
  const res = await fetch(`${API_BASE}/admin/coops/${coopId}/domain`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ custom_domain: customDomain })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to connect custom domain');
  return data;
}

export async function confirmOrderPickup(orderId: string, token: string): Promise<{ success: boolean; order: Order; message: string }> {
  const res = await fetch(`${API_BASE}/orders/${orderId}/confirm-pickup`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to confirm order pickup');
  return data;
}

export async function fetchSaasFees(): Promise<{ success: boolean; config: SaasConfig; tiers?: any[] }> {
  const res = await fetch(`${API_BASE}/api/saas-fees`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch SaaS fees from gateway');
  return data;
}

export async function fetchSaasConfig(): Promise<{ success: boolean; config: SaasConfig }> {
  const data = await fetchSaasFees();
  return {
    success: data.success,
    config: data.config || (data as any)
  };
}

export async function updateSaasConfig(config: SaasConfig, token: string): Promise<{ success: boolean; config: SaasConfig; message: string }> {
  const res = await fetch(`${API_BASE}/admin/saas-config`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(config)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update SaaS configuration');
  return data;
}

export async function createStripeCheckoutSession(params: {
  partnerId: string;
  planId: string;
  billingCycle?: 'monthly' | 'annual';
  successUrl?: string;
  cancelUrl?: string;
  customerEmail?: string;
  storeName?: string;
}): Promise<{
  success: boolean;
  sessionId: string;
  url: string;
  partnerId: string;
  planName: string;
  amountCents: number;
  currency: string;
  billingCycle: 'monthly' | 'annual';
  isSimulated: boolean;
  message: string;
}> {
  const res = await fetch(`${API_BASE}/stripe/checkout-session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create Stripe Checkout Session');
  return data;
}

export async function verifyStripeKey(secretKey: string, token: string): Promise<{ valid: boolean; accountName?: string; error?: string }> {
  const res = await fetch(`${API_BASE}/admin/verify-stripe`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ secretKey })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to verify Stripe key');
  return data;
}

export async function fetchNetworkHealthStats(token: string): Promise<{ success: boolean; health: NetworkHealthStats }> {
  const res = await fetch(`${API_BASE}/admin/network-health`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch network health statistics');
  return data;
}

export async function fetchCustodyInventory(token: string, coopId?: string): Promise<{ items: CustodyInventoryItem[] }> {
  const url = coopId ? `${API_BASE}/custody-inventory?coop_id=${coopId}` : `${API_BASE}/custody-inventory`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch custody inventory');
  return data;
}

export async function addCustodyInventoryItem(item: any, token: string): Promise<{ item: CustodyInventoryItem; message: string }> {
  const res = await fetch(`${API_BASE}/custody-inventory`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(item)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to add custody inventory item');
  return data;
}

export async function updateCustodyInventoryStatus(id: string, status: string, token: string): Promise<{ item: CustodyInventoryItem; message: string }> {
  const res = await fetch(`${API_BASE}/custody-inventory/${id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ status })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update custody status');
  return data;
}

export async function updatePartnerTierSettings(settings: any, token: string): Promise<{ success: boolean; partner: Partner; tenant: Tenant; message: string }> {
  const res = await fetch(`${API_BASE}/partner/tier-settings`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(settings)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update tier settings');
  return data;
}

export async function fetchPartnerReferrals(token: string, partnerId?: string): Promise<{
  success: boolean;
  referral_code: string;
  referral_link: string;
  referrals: PartnerReferral[];
  stats: {
    totalInvited: number;
    registeredCount: number;
    activeCoopsCount: number;
    totalEarned: number;
    pendingEarned: number;
  };
}> {
  const url = partnerId ? `${API_BASE}/partner/referrals?partner_id=${encodeURIComponent(partnerId)}` : `${API_BASE}/partner/referrals`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch partner referrals');
  return data;
}

export async function sendPartnerReferralInvite(payload: { shop_name: string; email: string; phone?: string; notes?: string }, token: string): Promise<{
  success: boolean;
  referral: PartnerReferral;
  message: string;
}> {
  const res = await fetch(`${API_BASE}/partner/referrals/invite`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to send referral invite');
  return data;
}

export async function validateReferralCode(code: string): Promise<{ valid: boolean; code?: string; referrer_company?: string; reward_bonus?: string; error?: string }> {
  const res = await fetch(`${API_BASE}/referrals/validate/${encodeURIComponent(code)}`);
  return res.json();
}

