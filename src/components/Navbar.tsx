import React from 'react';
import { createPortal } from 'react-dom';
import { Tenant, AuthUser } from '../types.js';
import { OddCoopLogo } from './OddCoopLogo.js';
import { useToast } from '../context/ToastContext.js';
import {
  Smartphone,
  Truck,
  LayoutDashboard,
  ShieldAlert,
  User,
  LogOut,
  ChevronDown,
  Layers,
  Sparkles,
  MapPin,
  Menu,
  X,
  Search,
  Sun,
  Moon,
  Share2,
  Store,
  History
} from 'lucide-react';

interface NavbarProps {
  currentCoop: Tenant;
  coops: Tenant[];
  onSelectCoop: (coop: Tenant) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: AuthUser | null;
  onOpenAuth: () => void;
  onOpenAuthWithRole?: (role: 'partner' | 'driver' | 'admin') => void;
  onOpenPartnerRegistration?: () => void;
  onLogout: () => void;
  sellerZip?: string;
  onPromptZip?: () => void;
  onOpenTracker?: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentCoop,
  coops,
  onSelectCoop,
  activeTab,
  setActiveTab,
  user,
  onOpenAuth,
  onOpenAuthWithRole,
  onOpenPartnerRegistration,
  onLogout,
  sellerZip,
  onPromptZip,
  onOpenTracker,
  theme = 'light',
  onToggleTheme
}) => {
  const toast = useToast();
  const [showCoopDropdown, setShowCoopDropdown] = React.useState(false);
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const headerRef = React.useRef<HTMLElement>(null);
  const [navBottom, setNavBottom] = React.useState(56);

  React.useEffect(() => {
    const update = () => {
      if (headerRef.current) {
        setNavBottom(headerRef.current.getBoundingClientRect().bottom);
      }
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update);
    };
  }, []);

  const handleShareOddCoop = async () => {
    const shareData = {
      title: 'OddCoop — Nationwide Same-Day Device Buyback Cooperative',
      text: `Turn your smartphones, laptops & tablets into instant cash in under 60 minutes with ${currentCoop.name || 'OddCoop'}! Same-day doorstep courier pickup.`,
      url: window.location.href,
    };
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(shareData);
        toast.success('Thanks for sharing OddCoop!', 'Shared Successfully');
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          try {
            await navigator.clipboard.writeText(`${shareData.text}\n${shareData.url}`);
            toast.success('OddCoop invitation link copied to clipboard!', 'Link Copied');
          } catch {
            toast.info(`Share link: ${window.location.href}`, 'Co-op Link');
          }
        }
      }
    } else {
      try {
        await navigator.clipboard.writeText(`${shareData.text}\n${shareData.url}`);
        toast.success('OddCoop invitation link copied to clipboard!', 'Link Copied');
      } catch {
        toast.info(`Share link: ${window.location.href}`, 'Co-op Link');
      }
    }
  };

  const isPartnerUser = user?.role === 'partner' && user.partner;
  const activeTenantName = isPartnerUser ? (user.partner?.company || currentCoop.name) : currentCoop.name;
  const displayDomain = currentCoop.custom_domain || (currentCoop.code === 'oddcoop' ? 'oddcoop.com' : `${currentCoop.code}.oddcoop.com`);
  const canAccessHubZipControl = user && (user.role === 'partner' || user.role === 'admin');
  const hubButtonText = currentCoop.hub_zip ? `Hub ZIP: ${currentCoop.hub_zip}` : `Hub: ${currentCoop.code.toUpperCase()}`;

  const handlePortalNav = (tab: string, requiredRole: 'partner' | 'driver' | 'admin') => {
    setActiveTab(tab);
    if (!user) {
      if (onOpenAuthWithRole) {
        onOpenAuthWithRole(requiredRole);
      } else {
        onOpenAuth();
      }
    }
  };

  const close = () => setIsMenuOpen(false);

  const drawer = isMenuOpen ? createPortal(
    <>
      <div
        className="fixed inset-0 z-[9998] bg-slate-900/40 backdrop-blur-sm"
        style={{ top: navBottom }}
        onClick={close}
        aria-hidden="true"
      />
      <div
        className="fixed left-0 right-0 z-[9999] bg-white border-b-2 border-indigo-600 shadow-2xl overflow-y-auto"
        style={{ top: navBottom, maxHeight: `calc(100dvh - ${navBottom}px)` }}
      >
        <div className="max-w-7xl mx-auto px-4 py-4 space-y-3">
          <div className="text-[10px] font-extrabold text-indigo-600 uppercase tracking-widest flex items-center justify-between pb-2 border-b border-slate-100">
            <span>OddCoop Navigation</span>
            {user && <span className="font-mono text-slate-400 capitalize">{user.role}</span>}
          </div>

          <div className="grid grid-cols-1 gap-1.5">
            <button
              onClick={() => { setActiveTab('sell'); close(); }}
              className={`flex items-center gap-3 p-3 rounded-xl text-left transition-colors min-h-[44px] ${
                activeTab === 'sell' ? 'bg-indigo-50 text-indigo-700 font-bold border border-indigo-200' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
              <div>
                <div className="text-xs font-bold">Platform Overview</div>
                <div className="text-[10px] text-slate-500 font-normal">SaaS model & partner marketing overview</div>
              </div>
            </button>

            <button
              onClick={() => { setActiveTab('quote'); close(); }}
              className={`flex items-center gap-3 p-3 rounded-xl text-left transition-colors min-h-[44px] ${
                activeTab === 'quote' ? 'bg-indigo-50 text-indigo-700 font-bold border border-indigo-200' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Smartphone className="w-4 h-4 text-indigo-600 shrink-0" />
              <div>
                <div className="text-xs font-bold">Instant Device Quote</div>
                <div className="text-[10px] text-slate-500 font-normal">Get doorstep pickup offer in &lt;60s</div>
              </div>
            </button>

            <button
              onClick={() => { setActiveTab('history'); close(); }}
              className={`flex items-center gap-3 p-3 rounded-xl text-left transition-colors min-h-[44px] ${
                activeTab === 'history' ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-200' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <History className="w-4 h-4 text-emerald-600 shrink-0" />
              <div>
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <span>My Trade-In Records</span>
                  <span className="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-1.5 rounded uppercase">Firestore</span>
                </div>
                <div className="text-[10px] text-slate-500 font-normal">Phone-authorized status & courier tracking</div>
              </div>
            </button>

            <button
              onClick={() => { setActiveTab('map'); close(); }}
              className={`flex items-center gap-3 p-3 rounded-xl text-left transition-colors min-h-[44px] ${
                activeTab === 'map' ? 'bg-cyan-50 text-cyan-800 font-bold border border-cyan-200' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Layers className="w-4 h-4 text-cyan-600 shrink-0" />
              <div>
                <div className="text-xs font-bold">USA 70-Mile Coverage Map</div>
                <div className="text-[10px] text-slate-500 font-normal">Interactive delivery corridor lookup</div>
              </div>
            </button>

            <button
              onClick={() => { handlePortalNav('dashboard', 'partner'); close(); }}
              className={`flex items-center gap-3 p-3 rounded-xl text-left transition-colors min-h-[44px] ${
                activeTab === 'dashboard' ? 'bg-indigo-50 text-indigo-700 font-bold border border-indigo-200' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 text-indigo-600 shrink-0" />
              <div>
                <div className="text-xs font-bold">Retail Partner Portal</div>
                <div className="text-[10px] text-slate-500 font-normal">Manage trade-ins & courier dispatch</div>
              </div>
            </button>

            <button
              onClick={() => { handlePortalNav('drivers', 'driver'); close(); }}
              className={`flex items-center gap-3 p-3 rounded-xl text-left transition-colors min-h-[44px] ${
                activeTab === 'drivers' ? 'bg-indigo-50 text-indigo-700 font-bold border border-indigo-200' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Truck className="w-4 h-4 text-indigo-600 shrink-0" />
              <div>
                <div className="text-xs font-bold flex items-center gap-1.5">
                  Courier Driver Portal
                  <span className="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-1.5 rounded uppercase">Courier Login</span>
                </div>
                <div className="text-[10px] text-slate-500 font-normal">Doorstep pickup job queue & IMEI gates</div>
              </div>
            </button>

            <button
              onClick={() => { handlePortalNav('admin', 'admin'); close(); }}
              className={`flex items-center gap-3 p-3 rounded-xl text-left transition-colors min-h-[44px] ${
                activeTab === 'admin' ? 'bg-slate-900 text-white font-bold' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <div className="text-xs font-bold">SaaS Admin Portal</div>
                <div className="text-[10px] text-slate-400 font-normal">Global tenant metrics, network health & Stripe pricing</div>
              </div>
            </button>

            <button
              onClick={() => { setActiveTab('privacy'); close(); }}
              className={`flex items-center gap-3 p-3 rounded-xl text-left transition-colors min-h-[44px] ${
                activeTab === 'privacy' ? 'bg-indigo-50 text-indigo-700 font-bold border border-indigo-200' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <ShieldAlert className="w-4 h-4 text-indigo-600 shrink-0" />
              <div>
                <div className="text-xs font-bold">Privacy Policy & Disclosures</div>
                <div className="text-[10px] text-slate-500 font-normal">Data protection, location gathering & tenant sharing rules</div>
              </div>
            </button>
          </div>

          <hr className="border-slate-100" />

          <div className="flex flex-col gap-2">
            {canAccessHubZipControl && (
              <div className="relative">
                <button
                  onClick={() => setShowCoopDropdown(!showCoopDropdown)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors min-h-[44px]"
                >
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                    <span className="font-mono font-bold text-indigo-900">{hubButtonText}</span>
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>
                {showCoopDropdown && (
                  <div className="mt-1 rounded-xl bg-white border border-slate-200 shadow-xl py-2">
                    <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Partner Hub Configuration</div>
                    {coops.map((coop) => (
                      <button
                        key={coop.id}
                        onClick={() => { onSelectCoop(coop); setShowCoopDropdown(false); }}
                        className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-50 transition-colors ${
                          coop.id === currentCoop.id ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-700'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: coop.brand_color }} />
                          {coop.name}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono uppercase ml-2">{coop.hub_zip || coop.code}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {!canAccessHubZipControl && onPromptZip && (
              <button
                onClick={() => { onPromptZip(); close(); }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold min-h-[44px]"
              >
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                  Pickup ZIP Code
                </span>
                <span className="font-mono font-bold text-indigo-700">{sellerZip || '84101'}</span>
              </button>
            )}

            {onOpenTracker && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => { onOpenTracker(); close(); }}
                  className="py-3 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 text-xs font-extrabold uppercase tracking-wider flex items-center justify-between border border-indigo-200 min-h-[44px]"
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <Search className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span>Track Order</span>
                  </span>
                  <span className="text-[9px] bg-indigo-600 text-white font-mono px-1.5 py-0.5 rounded font-bold shrink-0">Lookup</span>
                </button>

                <button
                  onClick={() => { setActiveTab('history'); close(); }}
                  className="py-3 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-extrabold uppercase tracking-wider flex items-center justify-between border border-emerald-200 min-h-[44px]"
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <History className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Order History</span>
                  </span>
                  <span className="text-[9px] bg-emerald-600 text-white font-mono px-1.5 py-0.5 rounded font-bold shrink-0">Records</span>
                </button>
              </div>
            )}

            {user ? (
              <div className="w-full p-3 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-900">{user.name}</div>
                  <div className="text-[10px] text-indigo-600 font-mono capitalize">{user.role} Account</div>
                </div>
                <button
                  onClick={() => { onLogout(); close(); }}
                  className="px-3 py-1.5 rounded-lg bg-rose-100 text-rose-700 hover:bg-rose-200 font-bold text-xs flex items-center gap-1"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <>
                <button
                  onClick={() => { onOpenAuth(); close(); }}
                  className="w-full py-3 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 shadow-xs transition-all active:scale-98 min-h-[44px]"
                >
                  <User className="w-4 h-4" />
                  Account Sign In
                </button>

                {onOpenPartnerRegistration && (
                  <button
                    onClick={() => { onOpenPartnerRegistration(); close(); }}
                    className="w-full py-3 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 shadow-xs transition-all active:scale-98 min-h-[44px]"
                  >
                    <Store className="w-4 h-4" />
                    Become a Partner — Open a Hub
                  </button>
                )}
              </>
            )}

            {!user && (
              <button
                onClick={() => { handlePortalNav('drivers', 'driver'); close(); }}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-slate-800 to-slate-900 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-xs min-h-[44px]"
              >
                <Truck className="w-4 h-4 text-indigo-400" />
                Courier Driver Portal Sign In
              </button>
            )}

            <button
              onClick={() => { handleShareOddCoop(); close(); }}
              className="w-full py-2.5 px-3 rounded-xl bg-indigo-50 text-indigo-800 text-xs font-semibold flex items-center justify-between min-h-[44px] border border-indigo-200"
            >
              <span className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-indigo-600" />
                Share OddCoop Invitation
              </span>
              <span className="font-mono font-bold text-indigo-600 uppercase text-[10px] bg-indigo-100 px-2 py-0.5 rounded-md">Spread Word</span>
            </button>

            {onToggleTheme && (
              <button
                onClick={() => { onToggleTheme(); close(); }}
                className="w-full py-2.5 px-3 rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold flex items-center justify-between min-h-[44px] border border-slate-200"
              >
                <span className="flex items-center gap-2">
                  {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
                  Appearance Theme
                </span>
                <span className="font-mono font-bold text-indigo-600 uppercase text-[10px] bg-indigo-50 px-2 py-0.5 rounded-md">
                  {theme === 'dark' ? '🌙 Dark Mode' : '☀️ Light Mode'}
                </span>
              </button>
            )}

            <div className="pb-2" />
          </div>
        </div>
      </div>
    </>,
    document.body
  ) : null;

  return (
    <>
      <header ref={headerRef} className="sticky top-0 z-[9997] bg-white/95 backdrop-blur border-b border-slate-200 text-slate-900 shadow-xs w-full">
        <div className="max-w-7xl mx-auto px-3 sm:px-6">
          <div className="flex items-center justify-between h-14 gap-3">

            {/* Logo */}
            <div
              onClick={() => { setActiveTab('sell'); close(); }}
              className="flex items-center gap-2 cursor-pointer group shrink-0"
            >
              <OddCoopLogo size="md" className="transition-transform group-hover:scale-105" />
              <span className="text-sm font-extrabold tracking-tight text-slate-900">
                OddCoop<span className="text-indigo-600">.com</span>
              </span>

              {currentCoop.code !== 'oddcoop' && (
                <div className="flex items-center gap-1.5 border-l border-slate-200 pl-2 min-w-0">
                  <div
                    className="w-6 h-6 rounded-lg flex items-center justify-center text-white font-bold text-[11px] shadow-xs shrink-0"
                    style={{ backgroundColor: currentCoop.brand_color || '#4F46E5' }}
                  >
                    {currentCoop.logo_letter || activeTenantName.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-extrabold text-slate-900 truncate max-w-[120px] leading-tight">{activeTenantName}</span>
                    <span className="text-[9px] text-indigo-600 font-mono truncate max-w-[120px]">{displayDomain}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Right side: desktop CTA + user chip + hamburger */}
            <div className="flex items-center gap-2 shrink-0">

              {/* Desktop-only "Become a Partner" CTA — hidden on mobile */}
              {!user && onOpenPartnerRegistration && (
                <button
                  onClick={onOpenPartnerRegistration}
                  className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-extrabold uppercase tracking-wide shadow-xs transition-all"
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>Become a Partner</span>
                </button>
              )}

              {user && (
                <div className="flex items-center gap-1.5 bg-slate-100 px-2.5 py-1 rounded-xl border border-slate-200">
                  <div className="text-right">
                    <div className="text-xs font-bold text-slate-900 truncate max-w-[100px]">{user.name}</div>
                    <div className="text-[9px] text-indigo-600 font-mono capitalize">{user.role}</div>
                  </div>
                  <button
                    onClick={onLogout}
                    title="Logout"
                    className="p-1 text-slate-400 hover:text-rose-600 hover:bg-slate-200 rounded-lg transition-colors active:scale-95"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 transition-colors flex items-center justify-center min-h-[40px] min-w-[40px] active:scale-95"
                aria-label="Toggle Navigation Menu"
              >
                {isMenuOpen ? <X className="w-5 h-5 text-indigo-600" /> : <Menu className="w-5 h-5 text-slate-900" />}
              </button>
            </div>

          </div>
        </div>
      </header>

      {drawer}
    </>
  );
};
