import Stripe from 'stripe';
import { db } from './db.js';
import { PartnerPlan, SaasTierConfig } from '../src/types.js';

export interface CreateCheckoutSessionParams {
  partnerId: string;
  planId: string; // 'Starter' | 'Growth' | 'Network' | 'Pro' | 'Enterprise' | 'starter' | 'pro' | 'enterprise'
  billingCycle?: 'monthly' | 'annual';
  successUrl?: string;
  cancelUrl?: string;
  customerEmail?: string;
  storeName?: string;
}

export interface CheckoutSessionResult {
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
}

let stripeInstance: Stripe | null = null;
let currentSecretKey: string | null = null;

/**
 * Lazy initialization helper for Stripe API Client.
 * Uses stripe_secret_key configured in SaaS db config or environment variable process.env.STRIPE_SECRET_KEY.
 */
export async function getStripeClient(): Promise<Stripe | null> {
  const saasConfig = await db.getSaasConfig();
  const secretKey = saasConfig?.stripe_secret_key || process.env.STRIPE_SECRET_KEY;

  if (!secretKey || secretKey.trim() === '') {
    stripeInstance = null;
    currentSecretKey = null;
    return null;
  }

  // If secret key changed or instance not initialized yet, re-create
  if (!stripeInstance || currentSecretKey !== secretKey) {
    try {
      stripeInstance = new Stripe(secretKey, {
        apiVersion: '2025-02-24.acacia' as any,
        typescript: true,
      });
      currentSecretKey = secretKey;
    } catch (err) {
      console.warn('[StripeService] Failed to initialize Stripe client:', err);
      stripeInstance = null;
      currentSecretKey = null;
    }
  }

  return stripeInstance;
}

/**
 * Normalizes input plan strings ('starter', 'Growth', 'pro', etc.) to a matching SaasTierConfig
 */
export async function resolveTierConfig(planId: string): Promise<SaasTierConfig> {
  const config = await db.getSaasConfig();
  const normalizedId = (planId || 'starter').toLowerCase();

  const found = (config?.tiers || []).find((t: any) => {
    const tId = (t.id || '').toLowerCase();
    const tName = (t.name || '').toLowerCase();
    return tId === normalizedId || tName.includes(normalizedId) || normalizedId.includes(tId);
  });

  if (found) return found as SaasTierConfig;

  // Fallback to Pro or Starter tier
  if (normalizedId.includes('growth') || normalizedId.includes('pro')) {
    return ((config?.tiers || []).find((t: any) => t.id === 'pro') || config?.tiers?.[1] || config?.tiers?.[0]) as SaasTierConfig;
  }
  if (normalizedId.includes('network') || normalizedId.includes('enterprise')) {
    return ((config?.tiers || []).find((t: any) => t.id === 'enterprise') || config?.tiers?.[2] || config?.tiers?.[0]) as SaasTierConfig;
  }

  return (config?.tiers?.[0] || {
    id: 'starter',
    name: 'Starter',
    monthly_price: 99,
    price_monthly: 99,
    annual_price: 990,
    price_annual: 990,
    active: true,
    description: 'Starter tier',
    advantages: []
  }) as SaasTierConfig;
}

/**
 * Creates a Stripe Checkout Session for a partner upgrading or subscribing to a SaaS plan.
 * Supports both live Stripe API execution and graceful simulated sandbox fallback when testing.
 */
export async function createPartnerCheckoutSession(
  params: CreateCheckoutSessionParams
): Promise<CheckoutSessionResult> {
  const {
    partnerId,
    planId,
    billingCycle = 'monthly',
    successUrl,
    cancelUrl,
    customerEmail,
    storeName
  } = params;

  // 1. Verify Partner Existence if partnerId provided
  const partner = await db.getPartnerById(partnerId);
  const partnerStoreName = storeName || partner?.company || 'OddCoop Partner Store';
  const partnerEmail = customerEmail || partner?.email || 'partner@oddcoop.com';

  // 2. Resolve Tier Config
  const tierConfig = await resolveTierConfig(planId);
  const monthlyPrice = (tierConfig as any).monthly_price ?? (tierConfig as any).price_monthly ?? 99;
  const annualPrice = (tierConfig as any).annual_price ?? (tierConfig as any).price_annual ?? 990;

  const totalChargeDollars = billingCycle === 'annual' ? annualPrice * 12 : monthlyPrice;
  const amountCents = Math.round(totalChargeDollars * 100);

  const saasConfig = await db.getSaasConfig();
  const stripe = await getStripeClient();

  const defaultSuccess = successUrl || `${process.env.APP_URL || 'http://localhost:3000'}/partner/dashboard?upgrade=success&session_id={CHECKOUT_SESSION_ID}&plan=${tierConfig.id}`;
  const defaultCancel = cancelUrl || `${process.env.APP_URL || 'http://localhost:3000'}/partner/dashboard?upgrade=cancelled`;

  // 3. Attempt Live Stripe API Session Creation
  const isRealStripeKey =
    stripe &&
    saasConfig?.stripe_secret_key &&
    !saasConfig.stripe_secret_key.includes('DemoSecretKey') &&
    saasConfig.stripe_secret_key.startsWith('sk_');

  if (isRealStripeKey && stripe) {
    try {
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        mode: 'subscription',
        customer_email: partnerEmail,
        line_items: [
          {
            price_data: {
              currency: (saasConfig?.currency || 'USD').toLowerCase(),
              product_data: {
                name: `OddCoop SaaS Plan: ${tierConfig.name}`,
                description: `${tierConfig.description || tierConfig.name} (${billingCycle.toUpperCase()} Billing)`,
                metadata: {
                  tier_id: tierConfig.id,
                  partner_id: partnerId,
                }
              },
              unit_amount: amountCents,
              recurring: {
                interval: billingCycle === 'annual' ? 'year' : 'month',
              },
            },
            quantity: 1,
          },
        ],
        metadata: {
          partner_id: partnerId,
          partner_store: partnerStoreName,
          tier_id: tierConfig.id,
          tier_name: tierConfig.name,
          billing_cycle: billingCycle,
          action: 'partner_plan_upgrade',
        },
        success_url: defaultSuccess,
        cancel_url: defaultCancel,
      });

      if (session && session.url) {
        return {
          success: true,
          sessionId: session.id,
          url: session.url,
          partnerId,
          planName: tierConfig.name,
          amountCents,
          currency: saasConfig?.currency || 'USD',
          billingCycle,
          isSimulated: false,
          message: `Stripe Checkout session successfully generated for ${tierConfig.name}!`
        };
      }
    } catch (err: any) {
      console.warn('[StripeService] Live Stripe checkout session creation failed, falling back to instant sandbox response:', err.message);
    }
  }

  // 4. Graceful Sandbox / Beta Mode Fallback
  const newPartnerPlan: PartnerPlan =
    tierConfig.id === 'pro'
      ? 'Growth'
      : tierConfig.id === 'enterprise'
      ? 'Network'
      : 'Starter';

  if (partner) {
    partner.plan = newPartnerPlan;
    await db.savePartner(partner);
  }

  const simulatedSessionId = `cs_sandbox_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  const simulatedRedirectUrl = defaultSuccess.replace('{CHECKOUT_SESSION_ID}', simulatedSessionId);

  return {
    success: true,
    sessionId: simulatedSessionId,
    url: simulatedRedirectUrl,
    partnerId,
    planName: tierConfig.name,
    amountCents,
    currency: saasConfig?.currency || 'USD',
    billingCycle,
    isSimulated: true,
    message: `[Sandbox Mode] Partner plan updated to ${tierConfig.name}. Redirecting to checkout completion!`
  };
}

/**
 * Webhook handler to process completed Stripe Checkout events
 */
export async function handleStripeWebhookEvent(rawBody: string | Buffer, signature: string) {
  const saasConfig = await db.getSaasConfig();
  const stripe = await getStripeClient();

  let event: Stripe.Event;

  if (stripe && saasConfig?.stripe_webhook_secret && !saasConfig.stripe_webhook_secret.includes('DemoWebhookSecret')) {
    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, saasConfig.stripe_webhook_secret);
    } catch (err: any) {
      throw new Error(`Webhook Signature Verification Failed: ${err.message}`);
    }
  } else {
    // Fallback parsing for sandbox / test webhooks
    event = typeof rawBody === 'string' ? JSON.parse(rawBody) : JSON.parse(rawBody.toString('utf-8'));
  }

  // Handle Event Types
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const partnerId = session.metadata?.partner_id;
    const tierId = session.metadata?.tier_id;

    if (partnerId) {
      const partner = await db.getPartnerById(partnerId);
      if (partner) {
        const planName: PartnerPlan =
          tierId === 'pro'
            ? 'Growth'
            : tierId === 'enterprise'
            ? 'Network'
            : 'Starter';
        partner.plan = planName;
        partner.standing = 'good';
        await db.savePartner(partner);
        return { processed: true, partnerId, newPlan: planName, eventType: event.type };
      }
    }
  }

  return { processed: true, eventType: event.type };
}

/**
 * Validates Stripe credentials against the Stripe API
 */
export async function verifyStripeCredentials(secretKey: string): Promise<{ valid: boolean; accountName?: string; error?: string }> {
  if (!secretKey || secretKey.trim() === '' || secretKey.includes('DemoSecretKey')) {
    return { valid: false, error: 'Demo key provided. Operating in Sandbox Beta mode.' };
  }

  try {
    const tempStripe = new Stripe(secretKey, {
      apiVersion: '2025-02-24.acacia' as any,
    });
    const balance = await tempStripe.balance.retrieve();
    return {
      valid: true,
      accountName: `Stripe Verified Account (${balance.object || 'Active'})`
    };
  } catch (err: any) {
    return { valid: false, error: err.message || 'Invalid Stripe Secret Key' };
  }
}
