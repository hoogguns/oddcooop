import { useState, useEffect } from 'react';
import { SaasConfig, SaasTierConfig } from '../types.js';
import { fetchSaasFees, fetchSaasConfig, updateSaasConfig } from '../lib/api.js';
import { PartnerTierConfig, mapSaasTiersToPartnerTiers } from './partnerTierService.js';

/**
 * Unified Central Configuration Module for SaaS Fees & Tier Structures
 * 
 * Serves as the single client-side source of truth for:
 * - Admin Dashboard (SaaSAdminPricing, WebsiteCmsEditor)
 * - Public Fees Display Page & Knowledge Base (PartnerFAQ, FAQSection)
 * - Partner Registration & Auth Modals (PartnerRegistrationModal, AuthModal)
 * - Partner Dashboard (Plan Upgrades & Active Fee Badges)
 */

// Default fallback config in case initial network request is pending
const DEFAULT_FALLBACK_CONFIG: SaasConfig = {
  billing_enabled: false,
  stripe_publishable_key: '',
  stripe_secret_key: '',
  stripe_webhook_secret: '',
  currency: 'USD',
  tiers: [
    {
      id: 'starter',
      name: 'Starter',
      monthly_price: 99,
      annual_price: 990,
      active: true,
      badge: 'Starter Hub',
      description: 'Up to 50 buyback orders/mo with 1 courier driver seat',
      advantages: [
        'Up to 50 buyback orders/mo',
        '1 courier driver seat',
        'Subdomain included (yourstore.oddcoop.com)',
        'Quote engine embed',
        'Email support'
      ]
    },
    {
      id: 'pro',
      name: 'Pro',
      monthly_price: 249,
      annual_price: 2490,
      active: true,
      badge: 'Most Popular',
      description: 'Custom subdomain, pricing rule engine, and same-day dispatch tools',
      advantages: [
        'Up to 200 buyback orders/mo',
        '3 courier driver seats',
        'Custom subdomain + domain mapping',
        'Pricing rule engine',
        'Same-day dispatch tools',
        'Priority email & chat support'
      ]
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      monthly_price: 699,
      annual_price: 6990,
      active: true,
      badge: 'Best Value',
      description: 'Unlimited buyback orders and full white-label branding',
      advantages: [
        'Unlimited buyback orders',
        'Unlimited courier driver seats',
        'Full white-label branding',
        'Advanced analytics dashboard',
        'Custom SLA & invoicing'
      ]
    }
  ]
};

class SaasConfigManager {
  private config: SaasConfig = DEFAULT_FALLBACK_CONFIG;
  private isLoaded = false;
  private isLoading = false;
  private listeners: Set<(config: SaasConfig) => void> = new Set();

  constructor() {
    this.refresh();
  }

  /**
   * Synchronously returns current cached config
   */
  public getConfig(): SaasConfig {
    return this.config;
  }

  /**
   * Returns current mapped partner tier list derived directly from central config
   */
  public getPartnerTiers(): PartnerTierConfig[] {
    return mapSaasTiersToPartnerTiers(this.config.tiers);
  }

  /**
   * Finds a specific tier by ID or name
   */
  public getTierById(tierId: string): PartnerTierConfig | undefined {
    const tiers = this.getPartnerTiers();
    const clean = (tierId || '').toLowerCase();
    return tiers.find((t) => 
      t.id.toLowerCase() === clean || 
      t.name.toLowerCase().includes(clean)
    ) || tiers[0];
  }

  /**
   * Returns scannable public fee summary object for display on public pricing/FAQ pages
   */
  public getPublicFeeSummary() {
    const tiers = this.getPartnerTiers();
    return {
      currency: this.config.currency || 'USD',
      billingEnabled: this.config.billing_enabled,
      tiers: tiers.map((t) => ({
        id: t.id,
        name: t.name,
        monthlyPrice: t.monthlyPrice,
        regularPrice: t.regularMonthlyPrice,
        formattedMonthly: t.monthlyPrice === 0 ? 'Free ($0/mo)' : `$${t.monthlyPrice}/mo`,
        depositWaived: t.depositWaived,
        badge: t.badge,
        description: t.description,
        features: t.features,
        pickupFeeCap: t.pickupFeeCap ? `$${t.pickupFeeCap}` : 'Included'
      })),
      updatedAt: this.config.updated_at
    };
  }

  /**
   * Fetches latest config from database API and notifies all subscribers
   */
  public async refresh(): Promise<SaasConfig> {
    if (this.isLoading) return this.config;
    this.isLoading = true;
    try {
      const res = await fetchSaasFees();
      if (res && res.config && res.config.tiers) {
        this.config = res.config;
        this.isLoaded = true;
        this.notify();
      } else if (res && (res as any).tiers) {
        this.config = {
          billing_enabled: res.config?.billing_enabled ?? (res as any).billing_enabled ?? false,
          stripe_publishable_key: res.config?.stripe_publishable_key || '',
          stripe_secret_key: res.config?.stripe_secret_key || '',
          stripe_webhook_secret: res.config?.stripe_webhook_secret || '',
          currency: res.config?.currency || (res as any).currency || 'USD',
          tiers: res.config?.tiers || (res as any).tiers,
          cms: res.config?.cms || (res as any).cms,
          updated_at: res.config?.updated_at || (res as any).updated_at
        };
        this.isLoaded = true;
        this.notify();
      }
    } catch (err) {
      console.warn('⚠️ [SaasConfigModule] Failed to fetch live SaaS config from database:', err);
    } finally {
      this.isLoading = false;
    }
    return this.config;
  }

  /**
   * Saves updated SaaS config to database and notifies all subscribers in real-time
   */
  public async updateConfig(newConfig: SaasConfig, token: string): Promise<{ success: boolean; config: SaasConfig; message: string }> {
    try {
      const res = await updateSaasConfig(newConfig, token);
      if (res && res.success && res.config) {
        this.config = res.config;
        this.isLoaded = true;
        this.notify();
        return res;
      }
      throw new Error(res.message || 'Failed to update SaaS configuration');
    } catch (err: any) {
      console.error('❌ [SaasConfigModule] Error saving SaaS config:', err);
      throw err;
    }
  }

  /**
   * Subscribe to live SaaS config changes
   */
  public subscribe(listener: (config: SaasConfig) => void): () => void {
    this.listeners.add(listener);
    // Call immediately with current cached config
    listener(this.config);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((fn) => {
      try {
        fn(this.config);
      } catch (e) {
        console.error('Error in SaasConfig subscriber:', e);
      }
    });
  }
}

// Singleton Instance for Single Source of Truth
export const saasConfigModule = new SaasConfigManager();

/**
 * Custom React Hook to consume live central SaaS Configuration
 */
export function useCentralSaasConfig() {
  const [config, setConfig] = useState<SaasConfig>(saasConfigModule.getConfig());
  const [tiers, setTiers] = useState<PartnerTierConfig[]>(saasConfigModule.getPartnerTiers());
  const [loading, setLoading] = useState<boolean>(!saasConfigModule.getConfig().updated_at);

  useEffect(() => {
    // Subscribe to central module
    const unsubscribe = saasConfigModule.subscribe((updatedConfig) => {
      setConfig(updatedConfig);
      setTiers(mapSaasTiersToPartnerTiers(updatedConfig.tiers));
      setLoading(false);
    });

    // Ensure initial load from database
    saasConfigModule.refresh().then(() => setLoading(false));

    return unsubscribe;
  }, []);

  const updateConfig = async (newConfig: SaasConfig, token: string) => {
    return saasConfigModule.updateConfig(newConfig, token);
  };

  const refreshConfig = async () => {
    return saasConfigModule.refresh();
  };

  return {
    saasConfig: config,
    tiers,
    loading,
    publicFeeSummary: saasConfigModule.getPublicFeeSummary(),
    updateConfig,
    refreshConfig
  };
}
