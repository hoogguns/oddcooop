export interface FirestoreUser {
  id: string;
  email: string;
  name?: string;
  role: string;
  phone?: string;
  company?: string;
  coop_id?: string;
  wallet_balance?: number;
  createdAt?: any;
}

export interface FirestoreOrder {
  id: string;
  order_number: string;
  seller_name: string;
  seller_email: string;
  seller_phone?: string;
  coop_id: string;
  device_category?: string;
  model_name?: string;
  quoted_amount?: number;
  final_payout_amount?: number;
  status: string;
  pickup_address?: string;
  pickup_zip?: string;
  pickup_time_slot?: string;
  assigned_driver_id?: string;
  mismatch_flagged?: boolean;
  imei?: string;
  createdAt?: any;
  updatedAt?: any;
}

/**
 * Persists user data directly via Neon PostgreSQL backed backend API
 */
export async function saveUserToFirestore(userData: FirestoreUser): Promise<void> {
  try {
    if (!userData || !userData.id) return;
    await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
  } catch (error) {
    console.warn('[PostgreSQL API Notice] Background user sync notice:', error);
  }
}

/**
 * Persists order data directly via Neon PostgreSQL backed backend API
 */
export async function saveOrderToFirestore(orderData: FirestoreOrder): Promise<void> {
  try {
    if (!orderData || !orderData.id) return;
    await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_number: orderData.order_number,
        seller_name: orderData.seller_name,
        seller_email: orderData.seller_email,
        seller_phone: orderData.seller_phone,
        pickup_address: orderData.pickup_address,
        pickup_zip: orderData.pickup_zip,
        device_brand: orderData.device_category || 'Apple',
        device_model: orderData.model_name || 'Device',
        device_storage: '256GB',
        device_condition: 'good',
        seller_chose_sameday: true,
        coop_id: orderData.coop_id,
        status: orderData.status || 'pending'
      })
    });
  } catch (error) {
    console.warn('[PostgreSQL API Notice] Background order sync notice:', error);
  }
}

/**
 * Fetches orders from Neon PostgreSQL backed API
 */
export async function fetchOrdersFromFirestore(_filters?: { coop_id?: string; status?: string }): Promise<FirestoreOrder[]> {
  try {
    const res = await fetch('/api/orders');
    if (!res.ok) return [];
    const data = await res.json();
    if (Array.isArray(data.orders)) {
      return data.orders.map((o: any) => ({
        id: o.id,
        order_number: o.order_number,
        seller_name: o.seller_name,
        seller_email: o.seller_email,
        seller_phone: o.seller_phone,
        coop_id: o.coop_id || o.partner_id,
        device_category: o.device_brand,
        model_name: o.device_model,
        quoted_amount: o.seller_offer_standard,
        final_payout_amount: o.final_payout,
        status: o.status,
        pickup_address: o.pickup_address,
        pickup_zip: o.pickup_zip,
        imei: o.imei,
        createdAt: o.created_at,
        updatedAt: o.paid_at || o.created_at
      }));
    }
    return [];
  } catch (error) {
    console.warn('[PostgreSQL API Error] Failed to fetch orders:', error);
    return [];
  }
}

/**
 * Fetches trade-in orders matching phone number from Neon PostgreSQL
 */
export async function fetchOrdersByPhoneFromFirestore(phone: string): Promise<FirestoreOrder[]> {
  try {
    const res = await fetch('/api/orders/track-by-phone', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone })
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (Array.isArray(data.orders)) {
      return data.orders.map((item: any) => {
        const o = item.order || item;
        return {
          id: o.id,
          order_number: o.order_number,
          seller_name: o.seller_name,
          seller_email: o.seller_email,
          seller_phone: o.seller_phone,
          coop_id: o.coop_id || o.partner_id,
          device_category: o.device_brand,
          model_name: o.device_model,
          quoted_amount: o.seller_offer_standard,
          final_payout_amount: o.final_payout,
          status: o.status,
          pickup_address: o.pickup_address,
          pickup_zip: o.pickup_zip,
          imei: o.imei,
          createdAt: o.created_at,
          updatedAt: o.paid_at || o.created_at
        };
      });
    }
    return [];
  } catch (error) {
    console.warn('[PostgreSQL API Error] Failed to fetch orders by phone:', error);
    return [];
  }
}

/**
 * Persists a lead document via Neon PostgreSQL
 */
export async function saveLeadToFirestore(leadData: { name?: string; email: string; phone?: string; zip?: string; type: string; notes?: string }): Promise<void> {
  try {
    await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(leadData)
    });
  } catch (error) {
    console.warn('[PostgreSQL API Notice] Background lead sync notice:', error);
  }
}
