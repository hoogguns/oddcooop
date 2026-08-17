import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { useToast } from './context/ToastContext.js';
import { Tenant, AuthUser, Order } from './types.js';
import { Navbar } from './components/Navbar.js';
import { TenantBanner } from './components/TenantBanner.js';
import { AuthModal } from './components/AuthModal.js';
import { SellerLanding } from './components/SellerLanding.js';
import { QuoteEngine } from './components/QuoteEngine.js';
import { OrderTrackerModal } from './components/OrderTrackerModal.js';
import { PartnerRegistrationModal } from './components/PartnerRegistrationModal.js';
import { SaltLakePilotBanner } from './components/SaltLakePilotBanner.js';
import { OddCoopLogo } from './components/OddCoopLogo.js';
import { fetchCoopConfig, fetchAllCoops, fetchMe, logoutUser, fetchAppMode, updateAppMode } from './lib/api.js';
import { useMarket } from './lib/useMarket.js';
import { useCentralSaasConfig } from './services/saasConfigModule.js';
import { verifyNeonConnection } from './services/dbDiagnostic.js';

// Dynamic lazy imports for heavy dashboard/portal tabs to optimize initial page loading time
const PartnerDashboard = lazy(() => import('./components/PartnerDashboard.js').then(m => ({ default: m.PartnerDashboard })));
const DriverPortal = lazy(() => import('./components/DriverPortal.js').then(m => ({ default: m.DriverPortal })));
const AdminPanel = lazy(() => import('./components/AdminPanel.js').then(m => ({ default: m.AdminPanel })));
const CorridorMapOverview = lazy(() => import('./components/CorridorMapOverview.js').then(m => ({ default: m.CorridorMapOverview })));
const OrderHistory = lazy(() => import('./components/OrderHistory.js').then(m => ({ default: m.OrderHistory })));
const PrivacyPolicy = lazy(() => import('./components/PrivacyPolicy.js').then(m => ({ default: m.PrivacyPolicy })));

function ComponentLoadingFallback() {
  return (
    <div className="p-12 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
      <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Loading requested view...</p>
    </div>
  );
}

export default function App() {
  const toast = useToast();
  const { saasConfig } = useCentralSaasConfig();

  const [currentCoop, setCurrentCoop] = useState<Tenant>({
    id: 'coop_master',
    code: 'oddcoop',
    name: 'OddCoop (Odd Cooperative)',
    market: 'Ogden Hub & Wasatch Corridor',
    corridor: 'Wasatch Front Logistics Network',
    brand_color: '#4F46E5',
    logo_letter: 'O',
    contact_email: 'support@oddcoop.com',
    phone: '(800) 555-ODDCOOP',
    status: 'active'
  });

  // Sync currentCoop phone and email with CMS configuration for OddCoop
  useEffect(() => {
    if (saasConfig?.cms && (currentCoop.code === 'oddcoop' || currentCoop.id === 'coop_master')) {
      const updatedPhone = saasConfig.cms.support_phone || currentCoop.phone;
      const updatedEmail = saasConfig.cms.support_email || currentCoop.contact_email;
      if (updatedPhone !== currentCoop.phone || updatedEmail !== currentCoop.contact_email) {
        setCurrentCoop((prev) => ({
          ...prev,
          phone: updatedPhone,
          contact_email: updatedEmail,
          email: updatedEmail
        }));
      }
    }
  }, [saasConfig]);

  const [coops, setCoops] = useState<Tenant[]>([]);
  const [appMode, setAppMode] = useState<'live' | 'demo'>('live');
  const [claimZip, setClaimZip] = useState<string>('84405');
  const [activeTab, setActiveTab] = useState<string>('sell');
  
  // Auth state
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('oddcoop_token'));
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [isPartnerRegOpen, setIsPartnerRegOpen] = useState<boolean>(false);
  const [authInitialRole, setAuthInitialRole] = useState<'partner' | 'driver' | 'admin'>('partner');
  const [authInitialTab, setAuthInitialTab] = useState<'login' | 'register-partner' | 'join-driver'>('login');

  const handleOpenAuthWithRole = (role: 'partner' | 'driver' | 'admin', tab: 'login' | 'register-partner' | 'join-driver' = 'login') => {
    if (role === 'partner' && tab === 'register-partner') {
      setIsPartnerRegOpen(true);
      return;
    }
    setAuthInitialRole(role);
    setAuthInitialTab(tab);
    setIsAuthOpen(true);
  };

  // Order tracking modal
  const [trackedOrderId, setTrackedOrderId] = useState<string | null>(null);
  const [isTrackerOpen, setIsTrackerOpen] = useState<boolean>(false);

  // Seller ZIP code state
  const [sellerZip, setSellerZip] = useState<string>('84101');
  const [isZipModalOpen, setIsZipModalOpen] = useState<boolean>(false);
  const [tempZipInput, setTempZipInput] = useState<string>('84101');

  // Dynamic market detection from seller ZIP
  const market = useMarket(sellerZip);

  // Global theme switcher state
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('oddcoop_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('oddcoop_theme', theme);
  }, [theme]);

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    toast.info(`Switched to ${next === 'dark' ? 'Dark Mode 🌙' : 'Light Mode ☀️'}`, 'Appearance Saved');
  };

  // Load initial coop, app mode, user session, and run Neon DB diagnostic check
  useEffect(() => {
    const init = async () => {
      try {
        // Run Neon database connection diagnostic (SELECT 1 check)
        verifyNeonConnection().catch(err => console.error('Database diagnostic trigger error:', err));

        const coopData = await fetchCoopConfig();
        setCurrentCoop(coopData.coop);

        const modeData = await fetchAppMode();
        setAppMode(modeData.mode);

        const allCoops = await fetchAllCoops();
        setCoops(allCoops.coops);

        if (token) {
          const meData = await fetchMe(token);
          if (meData?.user) {
            setUser(meData.user);
          } else {
            setToken(null);
            localStorage.removeItem('oddcoop_token');
          }
        }
      } catch (err) {
        console.error('Initialization error:', err);
      }
    };
    init();
  }, [token]);

  const handleToggleAppMode = async (newMode: 'live' | 'demo') => {
    try {
      const result = await updateAppMode(newMode);
      setAppMode(result.mode);
      setCoops(result.coops);
      toast.info(`Environment switched to ${result.mode.toUpperCase()} mode`, 'App Mode Updated');
    } catch (err: any) {
      toast.error(err.message || 'Failed to toggle app mode', 'Error');
    }
  };

  const handleSelectCoop = async (coop: Tenant) => {
    setCurrentCoop(coop);
    toast.info(`Active corridor hub updated to ${coop.name}`, 'Hub Changed');
    try {
      const coopData = await fetchCoopConfig(coop.code);
      setCurrentCoop(coopData.coop);
    } catch (err) {
      console.error('Coop switch error:', err);
    }
  };

  const handleAuthSuccess = (userData: any, newToken: string) => {
    setUser(userData);
    setToken(newToken);
    localStorage.setItem('oddcoop_token', newToken);

    toast.success(`Welcome, ${userData.name || userData.email}!`, 'Authentication Successful');

    if (userData.role === 'partner') {
      setActiveTab('dashboard');
    } else if (userData.role === 'driver') {
      setActiveTab('drivers');
    } else if (userData.role === 'admin') {
      setActiveTab('admin');
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
    setToken(null);
    localStorage.removeItem('oddcoop_token');
    setActiveTab('sell');
    toast.info('You have logged out of your account', 'Signed Out');
  };

  const handleOrderCreated = (order: Order) => {
    setTrackedOrderId(order.id);
    toast.success(`Trade-in order #${order.order_number || order.id.substring(0, 8)} created! Tracking active.`, 'Order Placed');
  };

  const refreshUser = async () => {
    if (token) {
      const meData = await fetchMe(token);
      if (meData?.user) setUser(meData.user);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-indigo-600 selection:text-white overflow-x-hidden w-full max-w-full">
      
      {/* HEADER NAV */}
      <Navbar
        currentCoop={currentCoop}
        coops={coops}
        onSelectCoop={handleSelectCoop}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        onOpenAuth={() => handleOpenAuthWithRole('partner', 'login')}
        onOpenAuthWithRole={(role) => handleOpenAuthWithRole(role, 'login')}
        onOpenPartnerRegistration={() => setIsPartnerRegOpen(true)}
        onLogout={handleLogout}
        sellerZip={sellerZip}
        onPromptZip={() => {
          setTempZipInput(sellerZip || '84101');
          setIsZipModalOpen(true);
        }}
        onOpenTracker={() => setIsTrackerOpen(true)}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-20 xl:pb-8 space-y-6 sm:space-y-8 overflow-x-hidden">
        
        {/* SALT LAKE CITY METRO PILOT PROMOTIONAL BANNER - LANDING PAGE ONLY */}
        {activeTab === 'sell' && (
          <SaltLakePilotBanner
            currentCoop={currentCoop}
            sellerZip={sellerZip}
            market={market}
            onGoToQuote={() => setActiveTab('quote')}
            onSelectSLC={() => {
              const slc = coops.find((c) => c.code === 'saltlake');
              if (slc) handleSelectCoop(slc);
            }}
          />
        )}

        {/* DYNAMIC TENANT BANNER */}
        <TenantBanner tenant={currentCoop} />

        {/* PAGE VIEWS WITH SUSPENSE FOR DYNAMIC LAZY CHUNKS */}
        <Suspense fallback={<ComponentLoadingFallback />}>
          {activeTab === 'sell' && (
            <SellerLanding
              currentCoop={currentCoop}
              coops={coops}
              onSelectCoop={handleSelectCoop}
              onGoToQuote={() => setActiveTab('quote')}
              onGoToPartnerReg={() => handleOpenAuthWithRole('partner', 'register-partner')}
              market={market}
            />
          )}

          {activeTab === 'quote' && (
            <QuoteEngine
              currentCoop={currentCoop}
              onOrderCreated={handleOrderCreated}
            />
          )}

          {activeTab === 'history' && (
            <OrderHistory
              onOpenTrackerModal={(id, phone) => {
                if (id) setTrackedOrderId(id);
                setIsTrackerOpen(true);
              }}
              onNavigateToQuote={() => setActiveTab('quote')}
            />
          )}

          {activeTab === 'map' && (
            <CorridorMapOverview
              coops={coops}
              currentCoop={currentCoop}
              appMode={appMode}
              onToggleMode={handleToggleAppMode}
              onSelectCoop={handleSelectCoop}
              onClaimTerritory={(zip) => {
                setClaimZip(zip);
                setIsPartnerRegOpen(true);
              }}
            />
          )}

          {activeTab === 'dashboard' && (
            user && token && (user.role === 'partner' || user.role === 'admin') && user.partner ? (
              <PartnerDashboard
                currentCoop={currentCoop}
                userToken={token}
                partnerUser={user.partner}
                onRefreshUser={refreshUser}
                onGoToAdmin={user.role === 'admin' ? () => setActiveTab('admin') : undefined}
              />
            ) : (
              <div className="p-12 text-center rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                <h3 className="text-xl font-bold text-slate-900">Partner Authentication Required</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Please sign in to your retail buyback partner account to view the order pipeline, dispatch drivers, and release payments.
                </p>
                <button
                  onClick={() => handleOpenAuthWithRole('partner', 'login')}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-xs shadow-sm hover:bg-indigo-700 transition-all uppercase tracking-wider"
                >
                  Sign In to Partner Portal
                </button>
              </div>
            )
          )}

          {activeTab === 'drivers' && (
            user && token && user.role === 'driver' && user.driver ? (
              <DriverPortal
                currentCoop={currentCoop}
                userToken={token}
                driverUser={user.driver}
              />
            ) : (
              <div className="p-12 text-center rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                <h3 className="text-xl font-bold text-slate-900">Field Courier Portal Sign In</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Sign in to your driver account to access doorstep job queues, IMEI security verification gates, and door checklists.
                </p>
                <button
                  onClick={() => handleOpenAuthWithRole('driver', 'login')}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-xs shadow-sm hover:bg-indigo-700 transition-all uppercase tracking-wider"
                >
                  Sign In as Courier Driver
                </button>
              </div>
            )
          )}

          {activeTab === 'admin' && (
            user && token && user.role === 'admin' ? (
              <AdminPanel userToken={token} />
            ) : (
              <div className="p-12 text-center rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                <h3 className="text-xl font-bold text-slate-900">Internal Admin Access</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Sign in with administrative credentials to access global SaaS metrics, tenant coop management, and standing risk overrides.
                </p>
                <button
                  onClick={() => handleOpenAuthWithRole('admin', 'login')}
                  className="px-6 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs shadow-sm hover:bg-slate-800 transition-all uppercase tracking-wider"
                >
                  Sign In as Admin
                </button>
              </div>
            )
          )}

          {activeTab === 'privacy' && (
            <PrivacyPolicy onBackToApp={() => setActiveTab('sell')} />
          )}
        </Suspense>
      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-slate-200 py-8 text-xs text-slate-500 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
            {/* Logo & Copyright Notice */}
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="flex items-center gap-2">
                <OddCoopLogo size="md" />
                <span className="text-base font-extrabold tracking-tight text-slate-900 font-sans">
                  OddCoop<span className="text-indigo-600">.com</span>
                </span>
              </div>
              <span className="hidden sm:inline text-slate-300">|</span>
              <p className="text-xs text-slate-500 font-medium">
                © {new Date().getFullYear()} OddCoop. All rights reserved.
              </p>
              <button
                onClick={() => setActiveTab('privacy')}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 underline transition-colors cursor-pointer"
              >
                Privacy Policy
              </button>
            </div>

            {/* Active Hub Cities */}
            <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-slate-600 text-[11px] sm:text-xs uppercase tracking-wider font-bold">
              <span>San Francisco</span>
              <span className="text-slate-300">•</span>
              <span>Salt Lake City</span>
              <span className="text-slate-300">•</span>
              <span>Seattle</span>
              <span className="text-slate-300">•</span>
              <span>Chicago</span>
              <span className="text-slate-300">•</span>
              <span>New York</span>
              <span className="text-slate-300">•</span>
              <span>Miami</span>
            </div>
          </div>
        </div>
      </footer>

      {/* AUTH MODAL */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={handleAuthSuccess}
        activeCoopId={currentCoop.id}
        initialRole={authInitialRole}
        initialTab={authInitialTab}
        onOpenPartnerRegistration={() => {
          setIsAuthOpen(false);
          setIsPartnerRegOpen(true);
        }}
      />

      {/* DEDICATED NEW PARTNER REGISTRATION WORKFLOW */}
      <PartnerRegistrationModal
        isOpen={isPartnerRegOpen}
        onClose={() => setIsPartnerRegOpen(false)}
        onSuccess={handleAuthSuccess}
        activeCoopId={currentCoop.id}
        initialZip={claimZip}
      />

      {/* ORDER TRACKER MODAL */}
      {(trackedOrderId || isTrackerOpen) && (
        <OrderTrackerModal
          orderId={trackedOrderId}
          onClose={() => {
            setTrackedOrderId(null);
            setIsTrackerOpen(false);
          }}
        />
      )}

      {/* SELLER ZIP CODE SELECTION MODAL */}
      {isZipModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-sm p-3 sm:p-6 flex min-h-full items-center justify-center text-center">
          <div className="w-full max-w-sm my-auto rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 text-slate-900 shadow-2xl text-left max-h-[88vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-slate-900">Enter Seller Pickup ZIP Code</h3>
            <p className="text-xs text-slate-500">
              OddCoop automatically detects your local buyback corridor hub and checks same-day courier serviceability based on your 5-digit ZIP code.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (tempZipInput.trim()) {
                  const zipVal = tempZipInput.trim();
                  setSellerZip(zipVal);
                  toast.success(`Pickup location set to ZIP ${zipVal}`, 'Location Preference Saved');
                  setIsZipModalOpen(false);
                }
              }}
              className="space-y-4 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 mb-1">5-Digit Pickup ZIP Code</label>
                <input
                  type="text"
                  maxLength={5}
                  required
                  placeholder="e.g. 84101"
                  value={tempZipInput}
                  onChange={(e) => setTempZipInput(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-mono text-base font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 tracking-wider"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsZipModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-xs uppercase tracking-wider"
                >
                  Set Hub ZIP
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <Analytics />
    </div>
  );
}
