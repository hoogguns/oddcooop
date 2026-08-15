import React, { useState, useEffect } from 'react';
import { SaasConfig, WebsiteCmsConfig, CustomPage } from '../types.js';
import { useCentralSaasConfig } from '../services/saasConfigModule.js';
import { useToast } from '../context/ToastContext.js';
import {
  Globe,
  Palette,
  Megaphone,
  Phone,
  Mail,
  MapPin,
  FileCode,
  FileText,
  Plus,
  Trash2,
  Save,
  Eye,
  RefreshCw,
  Sparkles,
  CheckCircle2,
  Sliders,
  ToggleLeft,
  ToggleRight,
  Code,
  Layers,
  ArrowRight,
  ExternalLink,
  X
} from 'lucide-react';

interface WebsiteCmsEditorProps {
  userToken: string;
}

export const WebsiteCmsEditor: React.FC<WebsiteCmsEditorProps> = ({ userToken }) => {
  const toast = useToast();
  const { saasConfig, updateConfig, refreshConfig } = useCentralSaasConfig();

  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [activeSubTab, setActiveSubTab] = useState<'branding' | 'contact' | 'banner' | 'landing_html' | 'custom_pages' | 'toggles'>('branding');

  // Full SaasConfig State
  const [fullConfig, setFullConfig] = useState<SaasConfig | null>(saasConfig);

  // Form Fields
  const [siteTitle, setSiteTitle] = useState<string>('OddCoop Retail BuyBack Co-Op Network');
  const [logoUrl, setLogoUrl] = useState<string>('');
  const [heroHeadline, setHeroHeadline] = useState<string>('Turn Used Electronics Into Instant Same-Day Cash');
  const [heroSubheading, setHeroSubheading] = useState<string>('Local retail stores & doorstep courier network operating across Salt Lake, Wasatch Front, Austin & South Jersey corridors.');
  const [heroCtaPrimary, setHeroCtaPrimary] = useState<string>('Get Instant Phone Quote');
  const [heroCtaSecondary, setHeroCtaSecondary] = useState<string>('Become a Retail Partner Store');

  const [supportPhone, setSupportPhone] = useState<string>('(801) 438-9020');
  const [supportEmail, setSupportEmail] = useState<string>('brandon.peterson@oddcoop.com');
  const [hqAddress, setHqAddress] = useState<string>('400 S Main St, Suite 100, Salt Lake City, UT 84101');

  const [bannerEnabled, setBannerEnabled] = useState<boolean>(true);
  const [bannerText, setBannerText] = useState<string>('⚡ Salt Lake Corridor Pilot Active: Free doorstep courier pickup within 60 minutes across Wasatch Front!');
  const [bannerLink, setBannerLink] = useState<string>('#quote');

  const [brandColor, setBrandColor] = useState<string>('#4F46E5');
  const [customLandingHtml, setCustomLandingHtml] = useState<string>('');
  const [previewLandingHtml, setPreviewLandingHtml] = useState<boolean>(false);

  // Feature Toggles
  const [enableQuote, setEnableQuote] = useState<boolean>(true);
  const [enableCourier, setEnableCourier] = useState<boolean>(true);
  const [enablePartnerReg, setEnablePartnerReg] = useState<boolean>(true);
  const [enableLiveMap, setEnableLiveMap] = useState<boolean>(true);

  // Custom Pages
  const [customPages, setCustomPages] = useState<CustomPage[]>([]);
  const [editingPage, setEditingPage] = useState<CustomPage | null>(null);
  const [showPageModal, setShowPageModal] = useState<boolean>(false);
  const [previewPage, setPreviewPage] = useState<CustomPage | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const cfg = await refreshConfig();
      if (cfg) {
        setFullConfig(cfg);
        const cms = cfg.cms || {};
        
        setSiteTitle(cms.site_title || 'OddCoop Retail BuyBack Co-Op Network');
        setLogoUrl(cms.logo_url || '');
        setHeroHeadline(cms.hero_headline || 'Turn Used Electronics Into Instant Same-Day Cash');
        setHeroSubheading(cms.hero_subheading || 'Local retail stores & doorstep courier network operating across Salt Lake, Wasatch Front, Austin & South Jersey corridors.');
        setHeroCtaPrimary(cms.hero_cta_primary || 'Get Instant Phone Quote');
        setHeroCtaSecondary(cms.hero_cta_secondary || 'Become a Retail Partner Store');

        setSupportPhone(cms.support_phone || '(801) 438-9020');
        setSupportEmail(cms.support_email || 'brandon.peterson@oddcoop.com');
        setHqAddress(cms.headquarters_address || '400 S Main St, Suite 100, Salt Lake City, UT 84101');

        setBannerEnabled(cms.announcement_banner_enabled ?? true);
        setBannerText(cms.announcement_banner_text || '⚡ Salt Lake Corridor Pilot Active: Free doorstep courier pickup within 60 minutes across Wasatch Front!');
        setBannerLink(cms.announcement_banner_link || '#quote');

        setBrandColor(cms.brand_primary_color || '#4F46E5');
        setCustomLandingHtml(cms.custom_landing_html || '');

        setEnableQuote(cms.feature_toggles?.enable_quote_engine ?? true);
        setEnableCourier(cms.feature_toggles?.enable_sameday_courier ?? true);
        setEnablePartnerReg(cms.feature_toggles?.enable_partner_registration ?? true);
        setEnableLiveMap(cms.feature_toggles?.enable_live_gps_map ?? true);

        setCustomPages(cms.custom_pages || []);
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to load CMS configuration', 'Load Error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (saasConfig?.cms) {
      const cms = saasConfig.cms;
      setSiteTitle(cms.site_title || 'OddCoop Retail BuyBack Co-Op Network');
      setLogoUrl(cms.logo_url || '');
      setHeroHeadline(cms.hero_headline || 'Turn Used Electronics Into Instant Same-Day Cash');
      setHeroSubheading(cms.hero_subheading || 'Local retail stores & doorstep courier network operating across Salt Lake, Wasatch Front, Austin & South Jersey corridors.');
      setHeroCtaPrimary(cms.hero_cta_primary || 'Get Instant Phone Quote');
      setHeroCtaSecondary(cms.hero_cta_secondary || 'Become a Retail Partner Store');

      setSupportPhone(cms.support_phone || '(801) 438-9020');
      setSupportEmail(cms.support_email || 'brandon.peterson@oddcoop.com');
      setHqAddress(cms.headquarters_address || '400 S Main St, Suite 100, Salt Lake City, UT 84101');

      setBannerEnabled(cms.announcement_banner_enabled ?? true);
      setBannerText(cms.announcement_banner_text || '⚡ Salt Lake Corridor Pilot Active: Free doorstep courier pickup within 60 minutes across Wasatch Front!');
      setBannerLink(cms.announcement_banner_link || '#quote');

      setBrandColor(cms.brand_primary_color || '#4F46E5');
      setCustomLandingHtml(cms.custom_landing_html || '');

      setEnableQuote(cms.feature_toggles?.enable_quote_engine ?? true);
      setEnableCourier(cms.feature_toggles?.enable_sameday_courier ?? true);
      setEnablePartnerReg(cms.feature_toggles?.enable_partner_registration ?? true);
      setEnableLiveMap(cms.feature_toggles?.enable_live_gps_map ?? true);

      setCustomPages(cms.custom_pages || []);
      setFullConfig(saasConfig);
      setLoading(false);
    }
  }, [saasConfig]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updatedCms: WebsiteCmsConfig = {
        site_title: siteTitle,
        logo_url: logoUrl,
        hero_headline: heroHeadline,
        hero_subheading: heroSubheading,
        hero_cta_primary: heroCtaPrimary,
        hero_cta_secondary: heroCtaSecondary,
        support_phone: supportPhone,
        support_email: supportEmail,
        headquarters_address: hqAddress,
        announcement_banner_enabled: bannerEnabled,
        announcement_banner_text: bannerText,
        announcement_banner_link: bannerLink,
        brand_primary_color: brandColor,
        custom_landing_html: customLandingHtml,
        feature_toggles: {
          enable_quote_engine: enableQuote,
          enable_sameday_courier: enableCourier,
          enable_partner_registration: enablePartnerReg,
          enable_live_gps_map: enableLiveMap
        },
        custom_pages: customPages
      };

      const baseConfig = fullConfig || saasConfig || {
        billing_enabled: false,
        stripe_publishable_key: '',
        stripe_secret_key: '',
        stripe_webhook_secret: '',
        currency: 'USD',
        tiers: []
      };

      const updatedSaasConfig: SaasConfig = {
        ...baseConfig,
        cms: updatedCms
      };

      const res = await updateConfig(updatedSaasConfig, userToken);
      if (res && res.config) {
        setFullConfig(res.config);
      } else {
        setFullConfig(updatedSaasConfig);
      }
      toast.success('Website CMS & Branding configuration published live to central database!', 'Changes Saved');
    } catch (err: any) {
      toast.error(err.message || 'Failed to save CMS configuration', 'Save Error');
    } finally {
      setSaving(false);
    }
  };

  // Custom Page Handlers
  const handleOpenAddPage = () => {
    setEditingPage({
      id: `page_${Date.now()}`,
      slug: '',
      title: '',
      content_html: '<div class="prose max-w-none">\n  <h2>New Custom Page</h2>\n  <p>Add your custom HTML content here.</p>\n</div>',
      published: true
    });
    setShowPageModal(true);
  };

  const handleSaveCustomPage = () => {
    if (!editingPage) return;
    if (!editingPage.title.trim() || !editingPage.slug.trim()) {
      toast.error('Page Title and URL Slug are required.', 'Missing Fields');
      return;
    }

    const cleanSlug = editingPage.slug.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
    const pageToSave = {
      ...editingPage,
      slug: cleanSlug,
      updated_at: new Date().toISOString()
    };

    const exists = customPages.some(p => p.id === pageToSave.id);
    if (exists) {
      setCustomPages(customPages.map(p => p.id === pageToSave.id ? pageToSave : p));
    } else {
      setCustomPages([...customPages, pageToSave]);
    }

    setShowPageModal(false);
    setEditingPage(null);
    toast.success(`Custom Page "${pageToSave.title}" saved. Remember to click "Publish Website Changes" to go live.`, 'Page Staged');
  };

  const handleDeletePage = (id: string) => {
    setCustomPages(customPages.filter(p => p.id !== id));
    toast.info('Custom page removed from staging.', 'Page Removed');
  };

  if (loading) {
    return (
      <div className="p-12 text-center rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
        <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
        <p className="text-xs font-semibold text-slate-500">Loading Global Website CMS Configuration...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* HEADER BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl text-indigo-600">
            <Globe className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span>Website CMS & Global Branding Studio</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] uppercase font-bold tracking-wider">
                Live Dynamic Engine
              </span>
            </h2>
            <p className="text-xs text-slate-500">
              Customize public headlines, global contact details, top banners, custom HTML sections, and custom pages without modifying code.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-all flex items-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-all shadow-md flex items-center gap-2 uppercase tracking-wider disabled:opacity-50"
          >
            {saving ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Publishing...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Publish Website Changes</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* NAVIGATION SUB-TABS */}
      <div className="flex items-center gap-1 overflow-x-auto p-1 bg-slate-100 rounded-xl border border-slate-200">
        <button
          onClick={() => setActiveSubTab('branding')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
            activeSubTab === 'branding'
              ? 'bg-white text-indigo-600 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>Hero & Branding</span>
        </button>

        <button
          onClick={() => setActiveSubTab('contact')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
            activeSubTab === 'contact'
              ? 'bg-white text-indigo-600 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Phone className="w-3.5 h-3.5" />
          <span>Global Contact & HQ</span>
        </button>

        <button
          onClick={() => setActiveSubTab('banner')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
            activeSubTab === 'banner'
              ? 'bg-white text-indigo-600 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Megaphone className="w-3.5 h-3.5" />
          <span>Announcement Banner</span>
        </button>

        <button
          onClick={() => setActiveSubTab('landing_html')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
            activeSubTab === 'landing_html'
              ? 'bg-white text-indigo-600 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileCode className="w-3.5 h-3.5" />
          <span>Landing Custom HTML</span>
        </button>

        <button
          onClick={() => setActiveSubTab('custom_pages')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
            activeSubTab === 'custom_pages'
              ? 'bg-white text-indigo-600 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Custom Pages ({customPages.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('toggles')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
            activeSubTab === 'toggles'
              ? 'bg-white text-indigo-600 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Feature Toggles</span>
        </button>
      </div>

      {/* SECTION 1: HERO & BRANDING */}
      {activeSubTab === 'branding' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-sm">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>Public Website Title, Hero Text & Brand Accent</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Updates the homepage headlines and primary button copy rendered across all visitor sessions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold text-slate-700">Website Name / Title</label>
              <input
                type="text"
                value={siteTitle}
                onChange={(e) => setSiteTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-indigo-600" />
                <span>Custom Website Logo Image URL</span>
              </label>
              <input
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://example.com/logo.png (Leave blank to use standard vector logo)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
              />
              {logoUrl && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-3 mt-1.5">
                  <span className="text-[11px] font-bold text-slate-500">Live Custom Logo Preview:</span>
                  <img src={logoUrl} alt="Custom Logo Preview" className="h-8 max-w-[160px] object-contain" />
                </div>
              )}
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold text-slate-700">Main Hero Headline</label>
              <input
                type="text"
                value={heroHeadline}
                onChange={(e) => setHeroHeadline(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold text-slate-700">Hero Subheading & Market Coverage Description</label>
              <textarea
                rows={3}
                value={heroSubheading}
                onChange={(e) => setHeroSubheading(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Primary CTA Button Label</label>
              <input
                type="text"
                value={heroCtaPrimary}
                onChange={(e) => setHeroCtaPrimary(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Secondary CTA Button Label</label>
              <input
                type="text"
                value={heroCtaSecondary}
                onChange={(e) => setHeroCtaSecondary(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold text-slate-700">Primary Brand Accent Color (HEX)</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={brandColor}
                  onChange={(e) => setBrandColor(e.target.value)}
                  className="w-10 h-10 rounded-xl border border-slate-200 cursor-pointer p-0.5"
                />
                <input
                  type="text"
                  value={brandColor}
                  onChange={(e) => setBrandColor(e.target.value)}
                  className="w-36 px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 font-mono font-bold uppercase"
                />
                <span className="text-xs text-slate-500">Default: #4F46E5 (Indigo)</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: GLOBAL CONTACT & HQ */}
      {activeSubTab === 'contact' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-sm">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Phone className="w-4 h-4 text-indigo-600" />
              <span>Global Support Contact & Headquarters Address</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Maintains central contact phone numbers, support email address, and official physical headquarters.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-indigo-600" />
                <span>Support Phone Number</span>
              </label>
              <input
                type="text"
                value={supportPhone}
                onChange={(e) => setSupportPhone(e.target.value)}
                placeholder="(801) 438-9020"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-indigo-600" />
                <span>Support Email Address</span>
              </label>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                placeholder="brandon.peterson@oddcoop.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                <span>Corporate Headquarters Address</span>
              </label>
              <input
                type="text"
                value={hqAddress}
                onChange={(e) => setHqAddress(e.target.value)}
                placeholder="400 S Main St, Suite 100, Salt Lake City, UT 84101"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: ANNOUNCEMENT BANNER */}
      {activeSubTab === 'banner' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-indigo-600" />
                <span>Top Website Announcement Banner Bar</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Control the top notice banner rendered at the top of the app across desktop and mobile.
              </p>
            </div>

            <button
              onClick={() => setBannerEnabled(!bannerEnabled)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                bannerEnabled
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-500 border border-slate-200'
              }`}
            >
              {bannerEnabled ? <ToggleRight className="w-5 h-5 text-emerald-600" /> : <ToggleLeft className="w-5 h-5 text-slate-400" />}
              <span>{bannerEnabled ? 'Banner Active' : 'Banner Hidden'}</span>
            </button>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Banner Announcement Text</label>
              <textarea
                rows={2}
                value={bannerText}
                onChange={(e) => setBannerText(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Banner Action Target Link / Hash</label>
              <input
                type="text"
                value={bannerLink}
                onChange={(e) => setBannerLink(e.target.value)}
                placeholder="#quote"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* LIVE BANNER PREVIEW BOX */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Live Preview Bar</span>
              {bannerEnabled ? (
                <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white px-4 py-2.5 rounded-xl text-xs flex items-center justify-between gap-3 shadow-sm border border-indigo-500/30">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="font-semibold truncate">{bannerText}</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold text-[10px] uppercase tracking-wider whitespace-nowrap">
                    View
                  </span>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-400">
                  Announcement banner is currently hidden.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: LANDING CUSTOM HTML */}
      {activeSubTab === 'landing_html' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileCode className="w-4 h-4 text-indigo-600" />
                <span>Landing Page Custom HTML Rebuilder</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Insert custom HTML blocks (promotional cards, co-op partner guarantees, trust badges) onto the public landing view.
              </p>
            </div>

            <button
              onClick={() => setPreviewLandingHtml(!previewLandingHtml)}
              className="px-3.5 py-1.5 rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100 border border-indigo-200 text-xs font-bold transition-all flex items-center gap-2"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{previewLandingHtml ? 'Show HTML Code' : 'Preview Live HTML'}</span>
            </button>
          </div>

          {!previewLandingHtml ? (
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                <span>Custom HTML Block Code</span>
                <span className="text-[10px] text-slate-400 font-mono">Supports Tailwind classes & clean HTML tags</span>
              </label>
              <textarea
                rows={12}
                value={customLandingHtml}
                onChange={(e) => setCustomLandingHtml(e.target.value)}
                placeholder={`<div className="p-6 bg-slate-900 text-white rounded-2xl shadow-sm border border-slate-800 space-y-3">
  <h3 className="text-lg font-bold">Salt Lake Co-Op Member Guarantee</h3>
  <p className="text-xs text-slate-300">All doorstep quotes are backed by local Wasatch Front retail stores with guaranteed cash payout.</p>
</div>`}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-xs text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed bg-slate-950 text-emerald-400"
              />
            </div>
          ) : (
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700">Live Custom HTML Block Render</span>
              {customLandingHtml && customLandingHtml.trim() ? (
                <div
                  className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm"
                  dangerouslySetInnerHTML={{ __html: customLandingHtml }}
                />
              ) : (
                <div className="p-8 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-400">
                  No custom HTML code entered yet. Switch back to Code view to add custom sections.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SECTION 5: CUSTOM PAGES CMS */}
      {activeSubTab === 'custom_pages' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-600" />
                <span>Custom Pages Content Management System</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Create and manage dedicated HTML content pages with clean URL slugs (e.g. pilot announcements, terms, FAQs).
              </p>
            </div>

            <button
              onClick={handleOpenAddPage}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-all shadow-sm flex items-center gap-2 uppercase tracking-wider"
            >
              <Plus className="w-4 h-4" />
              <span>Create Custom Page</span>
            </button>
          </div>

          {customPages.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200 space-y-3">
              <FileText className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-600">No Custom Pages Created Yet</p>
              <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                Click "Create Custom Page" above to add dynamic policy pages, landing sub-pages, or regional pilot guides.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {customPages.map((page) => (
                <div key={page.id} className="p-5 rounded-2xl border border-slate-200 bg-white hover:border-indigo-300 transition-all space-y-3 shadow-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2">
                        <span>{page.title}</span>
                        {page.published ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] uppercase font-bold">
                            Published
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200 text-[9px] uppercase font-bold">
                            Draft
                          </span>
                        )}
                      </h4>
                      <p className="text-[11px] font-mono text-indigo-600 font-semibold mt-0.5">
                        /{page.slug}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setPreviewPage(page)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-all"
                        title="Preview Page Modal"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          setEditingPage(page);
                          setShowPageModal(true);
                        }}
                        className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-600 transition-all"
                        title="Edit Page"
                      >
                        <FileCode className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeletePage(page.id)}
                        className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition-all"
                        title="Delete Page"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-500 line-clamp-2 font-mono">
                    {page.content_html.replace(/<[^>]*>?/gm, '')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION 6: FEATURE TOGGLES */}
      {activeSubTab === 'toggles' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-sm">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-600" />
              <span>Platform Feature & Workflow Toggles</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Enable or disable public workflows across the entire co-op platform.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-4">
              <div>
                <h4 className="text-xs font-bold text-slate-900">Instant Phone Quote Engine</h4>
                <p className="text-[11px] text-slate-500">Allow public visitors to run instant MSRP trade-in valuations.</p>
              </div>
              <button
                onClick={() => setEnableQuote(!enableQuote)}
                className={`p-1.5 rounded-xl transition-all ${enableQuote ? 'text-indigo-600' : 'text-slate-400'}`}
              >
                {enableQuote ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
              </button>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-4">
              <div>
                <h4 className="text-xs font-bold text-slate-900">Same-Day Doorstep Courier Dispatch</h4>
                <p className="text-[11px] text-slate-500">Enable same-day driver booking and GPS live tracking.</p>
              </div>
              <button
                onClick={() => setEnableCourier(!enableCourier)}
                className={`p-1.5 rounded-xl transition-all ${enableCourier ? 'text-indigo-600' : 'text-slate-400'}`}
              >
                {enableCourier ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
              </button>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-4">
              <div>
                <h4 className="text-xs font-bold text-slate-900">Retail Partner Registration Gate</h4>
                <p className="text-[11px] text-slate-500">Allow local phone store owners to sign up as retail partners.</p>
              </div>
              <button
                onClick={() => setEnablePartnerReg(!enablePartnerReg)}
                className={`p-1.5 rounded-xl transition-all ${enablePartnerReg ? 'text-indigo-600' : 'text-slate-400'}`}
              >
                {enablePartnerReg ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
              </button>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-4">
              <div>
                <h4 className="text-xs font-bold text-slate-900">Corridor & Live GPS Map View</h4>
                <p className="text-[11px] text-slate-500">Render interactive Leaflet map overview of active co-op hubs.</p>
              </div>
              <button
                onClick={() => setEnableLiveMap(!enableLiveMap)}
                className={`p-1.5 rounded-xl transition-all ${enableLiveMap ? 'text-indigo-600' : 'text-slate-400'}`}
              >
                {enableLiveMap ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: EDIT CUSTOM PAGE MODAL */}
      {showPageModal && editingPage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileCode className="w-4 h-4 text-indigo-600" />
                <span>Custom Page HTML Editor</span>
              </h3>
              <button
                onClick={() => {
                  setShowPageModal(false);
                  setEditingPage(null);
                }}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Page Title</label>
                <input
                  type="text"
                  value={editingPage.title}
                  onChange={(e) => setEditingPage({ ...editingPage, title: e.target.value })}
                  placeholder="e.g. Salt Lake Corridor Pilot Guide"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-900"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">URL Slug (e.g. /salt-lake-pilot)</label>
                <input
                  type="text"
                  value={editingPage.slug}
                  onChange={(e) => setEditingPage({ ...editingPage, slug: e.target.value })}
                  placeholder="salt-lake-pilot"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono font-semibold text-indigo-600"
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">HTML Content</label>
                  <label className="flex items-center gap-2 text-xs text-slate-600 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingPage.published}
                      onChange={(e) => setEditingPage({ ...editingPage, published: e.target.checked })}
                      className="rounded border-slate-300 text-indigo-600"
                    />
                    <span>Publish Page Live</span>
                  </label>
                </div>
                <textarea
                  rows={10}
                  value={editingPage.content_html}
                  onChange={(e) => setEditingPage({ ...editingPage, content_html: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-xs font-mono bg-slate-950 text-emerald-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                onClick={() => {
                  setShowPageModal(false);
                  setEditingPage(null);
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveCustomPage}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm flex items-center gap-2 uppercase tracking-wider"
              >
                <Save className="w-4 h-4" />
                <span>Save Custom Page</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: PREVIEW CUSTOM PAGE MODAL */}
      {previewPage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{previewPage.title}</h3>
                <p className="text-xs font-mono text-indigo-600">URL: /{previewPage.slug}</p>
              </div>
              <button
                onClick={() => setPreviewPage(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div
              className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm"
              dangerouslySetInnerHTML={{ __html: previewPage.content_html }}
            />

            <div className="flex items-center justify-end border-t border-slate-100 pt-4">
              <button
                onClick={() => setPreviewPage(null)}
                className="px-5 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs uppercase tracking-wider"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
