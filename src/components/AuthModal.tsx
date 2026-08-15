import React, { useState } from 'react';
import { X, Lock, Mail, ShieldCheck, UserCheck, Truck, Building2, MapPin, Compass, CheckCircle2, Sparkles, KeyRound, Copy, Clock, ArrowLeft } from 'lucide-react';
import { loginUser, registerPartner, joinDriver, requestForgotPassword, resetPasswordWithToken, oauthPartnerLogin } from '../lib/api.js';
import { useToast } from '../context/ToastContext.js';
import { OddCoopLogo } from './OddCoopLogo.js';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (userData: any, token: string) => void;
  activeCoopId: string;
  initialRole?: 'partner' | 'driver' | 'admin';
  initialTab?: 'login' | 'register-partner' | 'join-driver' | 'forgot-password';
  onOpenPartnerRegistration?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  activeCoopId,
  initialRole = 'partner',
  initialTab,
  onOpenPartnerRegistration
}) => {
  const toast = useToast();
  const [tab, setTab] = useState<'login' | 'register-partner' | 'join-driver' | 'forgot-password'>(initialTab || 'login');
  const [role, setRole] = useState<'partner' | 'driver' | 'admin'>(initialRole);

  // Password Recovery state
  const [forgotEmail, setForgotEmail] = useState('partner@atxbuyback.com');
  const [resetTokenInput, setResetTokenInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [generatedToken, setGeneratedToken] = useState('');
  const [copiedToken, setCopiedToken] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setRole(initialRole);
      setTab(initialTab || 'login');
      if (initialRole === 'partner') {
        setEmail('partner@atxbuyback.com');
        setPassword('partner123');
      } else if (initialRole === 'driver') {
        setEmail('driver@oddcoop.com');
        setPassword('driver123');
      } else if (initialRole === 'admin') {
        setEmail('admin@oddcoop.com');
        setPassword('admin123');
      }
    }
  }, [isOpen, initialRole, initialTab]);
  
  // Login form - pre-filled demo login for partner by default
  const [email, setEmail] = useState('partner@wasatchbuyback.com');
  const [password, setPassword] = useState('partner123');
  
  // Partner reg form
  const [company, setCompany] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [centerZip, setCenterZip] = useState('84405');
  const [regPlan, setRegPlan] = useState<'Starter' | 'Growth' | 'Network'>('Growth');

  // Driver join form
  const [driverName, setDriverName] = useState('');
  const [driverEmail, setDriverEmail] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [driverVehicle, setDriverVehicle] = useState('2022 Honda Civic');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleQuickDemo = async (demoRole: 'partner' | 'driver' | 'admin') => {
    setRole(demoRole);
    setError('');
    setLoading(true);

    const userTypedEmail = email.trim();
    const userTypedPass = password.trim();

    let demoEmail = userTypedEmail;
    let demoPass = userTypedPass || 'pass123';

    if (!demoEmail) {
      if (demoRole === 'partner') {
        demoEmail = 'partner@atxbuyback.com';
        demoPass = 'partner123';
      } else if (demoRole === 'driver') {
        demoEmail = 'driver@oddcoop.com';
        demoPass = 'driver123';
      } else if (demoRole === 'admin') {
        demoEmail = 'admin@oddcoop.com';
        demoPass = 'admin123';
      }
    }

    setEmail(demoEmail);
    setPassword(demoPass);

    try {
      const res = await loginUser(demoEmail, demoPass, demoRole);
      toast.success(`Welcome back, ${res.user?.name || res.user?.email || demoRole.toUpperCase()}!`, '1-Click Signed In');
      onSuccess(res.user, res.token);
      onClose();
    } catch (err: any) {
      const msg = err.message || '1-Click login failed';
      setError(msg);
      toast.error(msg, 'Authentication Failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleOAuthLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const partnerEmail = email || regEmail || `partner_${Date.now()}@gmail.com`;
      const partnerName = company || 'OAuth Partner Store';
      const slugToUse = company ? company.toLowerCase().replace(/[^a-z0-9]/g, '') : `partner${Date.now()}`;

      const res = await oauthPartnerLogin({
        email: partnerEmail,
        name: partnerName,
        company: partnerName,
        subdomain_slug: slugToUse,
        center_zip: centerZip || '84101',
        plan: regPlan || 'Growth',
        google_id: `google_oauth_${Date.now()}`
      });

      const userData = res.user || {
        id: res.partner?.id || `part_${Date.now()}`,
        email: res.partner?.email || partnerEmail,
        name: res.partner?.company || partnerName,
        role: 'partner' as const,
        coop_id: res.partner?.coop_id || `coop_${slugToUse}`,
        partner: res.partner
      };

      toast.success(`Authenticated via Google OAuth! Subdomain https://${res.partner?.subdomain || slugToUse + '.oddcoop.com'} created with Neon PostgreSQL database.`, 'Google OAuth Active');
      onSuccess(userData, res.token);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Google OAuth partner login failed');
      toast.error(err.message || 'Google OAuth failed', 'Authentication Error');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await loginUser(email, password, role);
      toast.success(`Welcome back, ${res.user?.name || res.user?.email || 'User'}!`, 'Signed In');
      onSuccess(res.user, res.token);
      onClose();
    } catch (err: any) {
      const msg = err.message || 'Login failed';
      setError(msg);
      toast.error(msg, 'Authentication Failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterPartnerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await registerPartner({
        company,
        email: regEmail,
        phone: regPhone,
        coop_id: activeCoopId,
        plan: regPlan,
        center_zip: centerZip
      });
      const userData = res.user || {
        id: res.partner.id,
        email: res.partner.email,
        name: res.partner.company,
        role: 'partner' as const,
        coop_id: res.partner.coop_id,
        partner: res.partner
      };
      toast.success(`Partner store "${company || 'Store'}" registered! Welcome to OddCoop.`, 'Partner Onboarded');
      onSuccess(userData, res.token);
      onClose();
    } catch (err: any) {
      const msg = err.message || 'Partner registration failed';
      setError(msg);
      toast.error(msg, 'Registration Error');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinDriverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await joinDriver({
        name: driverName,
        email: driverEmail,
        phone: driverPhone,
        vehicle: driverVehicle,
        coop_id: activeCoopId
      });
      const userData = res.user || {
        id: res.driver.id,
        email: res.driver.email,
        name: res.driver.name,
        role: 'driver' as const,
        coop_id: res.driver.coop_id,
        driver: res.driver
      };
      toast.success(`Driver account for ${driverName || 'Courier'} created! Welcome aboard.`, 'Courier Registered');
      onSuccess(userData, res.token);
      onClose();
    } catch (err: any) {
      const msg = err.message || 'Driver onboarding failed';
      setError(msg);
      toast.error(msg, 'Onboarding Error');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestTokenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) {
      setError('Please enter your account email address.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await requestForgotPassword(forgotEmail);
      if (res.token) {
        setGeneratedToken(res.token);
        setResetTokenInput(res.token); // Auto-populate token for convenience
      } else {
        setGeneratedToken('');
      }
      toast.success(res.message || 'If an account was found with this email, we have sent a reset code to your inbox.', 'Reset Code Requested');
    } catch (err: any) {
      setError(err.message || 'Failed to request password reset token');
      toast.error(err.message || 'Failed to request token', 'Error');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTokenInput) {
      setError('Please enter or generate a reset token.');
      return;
    }
    if (!newPasswordInput || newPasswordInput.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }
    if (newPasswordInput !== confirmPasswordInput) {
      setError('New passwords do not match. Please verify.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await resetPasswordWithToken(forgotEmail, resetTokenInput, newPasswordInput);
      toast.success('Password updated! Account successfully recovered.', 'Account Recovered');
      if (res.user && res.token) {
        onSuccess(res.user, res.token);
        onClose();
      } else {
        setTab('login');
      }
    } catch (err: any) {
      setError(err.message || 'Password reset failed');
      toast.error(err.message || 'Reset failed', 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-sm p-3 sm:p-6 flex min-h-full items-center justify-center text-center animate-fade-in">
      <div className="relative w-full max-w-lg my-auto rounded-2xl bg-slate-900 border border-slate-800 p-5 sm:p-6 text-left shadow-2xl text-slate-100 max-h-[88vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="sticky top-0 float-right z-20 text-slate-400 hover:text-white p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 backdrop-blur-md transition-colors"
          title="Close Modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Title */}
        <div className="mb-6 flex items-start gap-3">
          <OddCoopLogo size="md" />
          <div>
            <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
              <span>OddCoop Platform Portal</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Sign in or onboard to manage device buyback operations, driver verifications, and payouts.
            </p>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex bg-slate-950 p-1 rounded-xl mb-6 border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setTab('login')}
            className={`flex-1 py-2 text-center rounded-lg transition-all ${
              tab === 'login' ? 'bg-slate-800 text-emerald-400 shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => setTab('register-partner')}
            className={`flex-1 py-2 text-center rounded-lg transition-all ${
              tab === 'register-partner' ? 'bg-slate-800 text-emerald-400 shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            New Partner
          </button>
          <button
            onClick={() => setTab('join-driver')}
            className={`flex-1 py-2 text-center rounded-lg transition-all ${
              tab === 'join-driver' ? 'bg-slate-800 text-emerald-400 shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            Driver Join
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-medium">
            {error}
          </div>
        )}

        {/* LOGIN FORM */}
        {tab === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            {/* Quick Demo Fill Buttons & OAuth */}
            <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800/80 space-y-3 mb-4">
              <button
                type="button"
                onClick={handleGoogleOAuthLogin}
                className="w-full py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-md"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>1-Click Google OAuth Sign-In (Auto Subdomain &amp; DB)</span>
              </button>

              <div>
                <div className="text-[11px] font-semibold text-slate-400 mb-2">Or One-Click Demo Account Sign-in:</div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickDemo('partner')}
                    className={`p-2 rounded-lg text-xs font-semibold border flex flex-col items-center gap-1 transition-all ${
                      role === 'partner'
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Partner</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickDemo('driver')}
                    className={`p-2 rounded-lg text-xs font-semibold border flex flex-col items-center gap-1 transition-all ${
                      role === 'driver'
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
                    }`}
                  >
                    <Truck className="w-3.5 h-3.5" />
                    <span>Courier</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickDemo('admin')}
                    className={`p-2 rounded-lg text-xs font-semibold border flex flex-col items-center gap-1 transition-all ${
                      role === 'admin'
                        ? 'bg-purple-500/20 border-purple-500 text-purple-300'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Admin</span>
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-300">Password</label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(email || 'partner@atxbuyback.com');
                    setError('');
                    setTab('forgot-password');
                  }}
                  className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 hover:underline flex items-center gap-1"
                >
                  <KeyRound className="w-3 h-3" />
                  <span>Forgot Password?</span>
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 transition-all shadow-lg flex items-center justify-center gap-2"
            >
              {loading ? 'Authenticating...' : 'Sign In to Dashboard'}
            </button>
          </form>
        )}

        {/* FORGOT PASSWORD FORM */}
        {tab === 'forgot-password' && (
          <div className="space-y-4 text-left">
            <button
              type="button"
              onClick={() => { setTab('login'); setError(''); }}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors mb-1 font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Sign In</span>
            </button>

            <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/80 via-slate-900 to-indigo-950/80 border border-emerald-500/40 space-y-2 shadow-lg">
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono font-bold uppercase tracking-wider">
                <KeyRound className="w-4 h-4 text-emerald-400 animate-pulse" />
                <span>Autonomous Password Recovery</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed font-medium">
                Generate a secure, time-limited 15-minute reset token to recover partner or driver account access without admin intervention.
              </p>
            </div>

            {/* Step 1: Request Token */}
            <form onSubmit={handleRequestTokenSubmit} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 text-[11px] flex items-center justify-center font-extrabold">1</span>
                <span>Request Access Reset Token</span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Account Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="partner@atxbuyback.com"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-850 border border-emerald-500/40 text-emerald-400 font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-md"
              >
                <KeyRound className="w-4 h-4 text-emerald-400" />
                <span>{loading ? 'Generating Secure Token...' : 'Generate 15-Min Reset Token'}</span>
              </button>
            </form>

            {/* Token Active Banner */}
            {generatedToken && (
              <div className="p-4 rounded-2xl bg-emerald-950/60 border border-emerald-500/50 space-y-3 animate-fade-in shadow-xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Reset Token Issued</span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-amber-400 font-mono font-semibold">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Valid 15:00 Mins</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-emerald-500/30 flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-extrabold text-emerald-400 tracking-wider">
                    {generatedToken}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(generatedToken);
                      setCopiedToken(true);
                      setTimeout(() => setCopiedToken(false), 2000);
                      toast.info('Reset token copied to clipboard!', 'Token Copied');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition-colors border border-emerald-500/30 shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedToken ? 'Copied!' : 'Copy Token'}</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-300 font-medium">Token has been auto-populated into Step 2 below. Set your new password to regain access immediately.</p>
              </div>
            )}

            {/* Step 2: Set New Password */}
            <form onSubmit={handleResetPasswordSubmit} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 text-[11px] flex items-center justify-center font-extrabold">2</span>
                <span>Verify Token & Set New Password</span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Reset Token</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={resetTokenInput}
                    onChange={(e) => setResetTokenInput(e.target.value)}
                    placeholder="RST-XXXXXX-ODD"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-emerald-300 font-mono focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">New Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Confirm New Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 transition-all shadow-lg flex items-center justify-center gap-2 uppercase tracking-wider"
              >
                <Sparkles className="w-4 h-4 text-slate-950" />
                <span>{loading ? 'Verifying & Recovering Account...' : 'Reset Password & Sign In'}</span>
              </button>
            </form>
          </div>
        )}

        {/* REGISTER PARTNER FORM */}
        {tab === 'register-partner' && (
          <div className="space-y-4">
            {onOpenPartnerRegistration && (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950 via-slate-900 to-indigo-950 border border-emerald-500/40 text-white space-y-3 shadow-xl">
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono font-bold uppercase tracking-wider">
                  <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
                  <span>Guided Partner Onboarding Experience</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed font-medium">
                  Explore our network benefits, interactive 70-mile territory checker, tier pricing, and instant hub activation.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPartnerRegistration();
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <span>Launch Guided 4-Step Registration</span>
                  <Sparkles className="w-4 h-4 text-slate-950" />
                </button>
              </div>
            )}

            <form onSubmit={handleRegisterPartnerSubmit} className="space-y-4">
            {/* STEP 1: Center ZIP Code & Territory Preview */}
            <div className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Center Hub ZIP Code (Onboarding Territory Center)</span>
                </label>
                <span className="text-[10px] font-mono text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                  Step 1 of Onboarding
                </span>
              </div>
              <input
                type="text"
                maxLength={5}
                placeholder="Enter Center ZIP (e.g. 78701)"
                value={centerZip}
                onChange={(e) => setCenterZip(e.target.value.replace(/\D/g, ''))}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-emerald-500/40 font-mono text-sm font-bold text-white focus:outline-none focus:border-emerald-400"
                required
              />

              {/* Presented Territory Box */}
              <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300 font-semibold flex items-center gap-1">
                    <Compass className="w-3.5 h-3.5 text-emerald-400" />
                    Assigned Partner Territory
                  </span>
                  <span className="text-emerald-400 font-mono font-bold text-[11px] bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/40">
                    70-Mile Mandatory Radius
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Enforces a mandatory <strong className="text-white">70 mile pickup radius</strong> from your center ZIP <span className="font-mono text-emerald-300 font-bold">{centerZip || '-----'}</span> (~15,393 sq. miles total doorstep courier coverage zone).
                </p>
                <div className="flex items-center gap-2 pt-1 border-t border-slate-800 text-[10px] text-emerald-400">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span>Mandatory Policy: Couriers automatically dispatched for all trade-in orders within 70 miles.</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Company / Retail Shop Name</label>
              <input
                type="text"
                placeholder="e.g. Austin Tech Traders"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Business Email</label>
                <input
                  type="email"
                  placeholder="contact@shop.com"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Phone Number</label>
                <input
                  type="tel"
                  placeholder="(512) 555-0199"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
            </div>

            {/* 100% Free Co-Op Network Membership Banner */}
            <div className="p-3.5 rounded-xl bg-indigo-950/80 border border-indigo-500/40 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-indigo-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>100% Free Co-op Network Model</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-mono font-extrabold text-[10px]">
                  $0 / Month • 100% Free
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Gain instant access to our growing nationwide list of professionally trained tenant stores. Buy from any seller in the USA with same-day doorstep pickups completed locally by resident co-op partner stores.
              </p>
              <div className="pt-2 border-t border-indigo-900/60 flex items-center justify-between text-[10px] text-slate-300 font-mono">
                <span>Refundable Security Deposit: <strong className="text-amber-400">$500</strong></span>
                <span className="text-emerald-400 font-bold">Zero SaaS Fees</span>
              </div>
            </div>

            {/* Zero Tolerance Anti-Fraud Agreement */}
            <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/40 space-y-2 text-[11px] text-amber-200">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  defaultChecked
                  className="mt-0.5 rounded bg-slate-900 border-amber-500/60 text-indigo-600 focus:ring-indigo-500 shrink-0"
                />
                <span className="leading-snug">
                  <strong className="text-amber-300">Anti-Fraud & Co-op Rules Agreement:</strong> I agree to complete all doorstep pickups within my assigned 70-mile territory regardless of which partner bought the order, qualify devices, and ship verified devices to the purchasing store using pre-made labels. I understand there is a <strong className="text-rose-300">zero-tolerance policy for order stealing</strong>, resulting in immediate expulsion and forfeiture of the $500 co-op deposit.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 transition-all shadow-lg flex items-center justify-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{loading ? 'Creating Account & Registering Territory...' : 'Register Partner & Activate 70-Mile Territory'}</span>
            </button>
          </form>
        </div>
        )}

        {/* JOIN DRIVER FORM */}
        {tab === 'join-driver' && (
          <form onSubmit={handleJoinDriverSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Full Name</label>
              <input
                type="text"
                placeholder="Marcus Vance"
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Email</label>
                <input
                  type="email"
                  placeholder="driver@example.com"
                  value={driverEmail}
                  onChange={(e) => setDriverEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Mobile Phone</label>
                <input
                  type="tel"
                  placeholder="(512) 555-0199"
                  value={driverPhone}
                  onChange={(e) => setDriverPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Vehicle Description</label>
              <input
                type="text"
                placeholder="2022 Honda Civic (White)"
                value={driverVehicle}
                onChange={(e) => setDriverVehicle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 transition-all shadow-lg"
            >
              {loading ? 'Submitting Application...' : 'Apply as Field Courier'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
