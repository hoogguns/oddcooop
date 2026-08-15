import React, { useState, useEffect, useCallback } from 'react';
import { useToast } from '../context/ToastContext.js';
import { Partner, Tenant, PartnerReferral } from '../types.js';
import {
  Share2,
  Copy,
  Check,
  Send,
  Sparkles,
  Users,
  Award,
  DollarSign,
  Gift,
  Building2,
  Mail,
  Phone,
  Clock,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
  Filter,
  TrendingUp,
  Zap
} from 'lucide-react';
import { fetchPartnerReferrals, sendPartnerReferralInvite } from '../lib/api.js';

interface PartnerReferralPanelProps {
  partnerUser: Partner;
  userToken: string;
  currentCoop: Tenant;
}

export const PartnerReferralPanel: React.FC<PartnerReferralPanelProps> = ({
  partnerUser,
  userToken,
  currentCoop
}) => {
  const toast = useToast();
  const [loading, setLoading] = useState<boolean>(true);
  const [referralCode, setReferralCode] = useState<string>(
    partnerUser.referral_code || `REF-${(partnerUser.subdomain_slug || partnerUser.code || partnerUser.id.slice(-6)).toUpperCase()}`
  );
  const [referralLink, setReferralLink] = useState<string>('');
  const [referrals, setReferrals] = useState<PartnerReferral[]>([]);
  const [stats, setStats] = useState({
    totalInvited: 0,
    registeredCount: 0,
    activeCoopsCount: 0,
    totalEarned: 0,
    pendingEarned: 0
  });

  // Copy Feedback State
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  // Filter & Search State
  const [filterStatus, setFilterStatus] = useState<'all' | 'invited' | 'registered' | 'active_coop' | 'rewarded'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Invite Modal State
  const [showInviteModal, setShowInviteModal] = useState<boolean>(false);
  const [inviteShopName, setInviteShopName] = useState<string>('');
  const [inviteEmail, setInviteEmail] = useState<string>('');
  const [invitePhone, setInvitePhone] = useState<string>('');
  const [inviteNotes, setInviteNotes] = useState<string>('');
  const [sendingInvite, setSendingInvite] = useState<boolean>(false);

  // Load Referrals Data
  const loadReferralData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchPartnerReferrals(userToken, partnerUser.id);
      if (data.success) {
        setReferralCode(data.referral_code);
        setReferralLink(data.referral_link);
        setReferrals(data.referrals || []);
        setStats(data.stats);
      }
    } catch (err: any) {
      console.error('Failed to load referral data:', err);
      // Fallback referral link calculation
      const currentHost = window.location.origin;
      const fallbackCode = partnerUser.referral_code || `REF-${(partnerUser.subdomain_slug || partnerUser.code || 'SLCHUB').toUpperCase()}`;
      setReferralCode(fallbackCode);
      setReferralLink(`${currentHost}/?ref=${fallbackCode}`);
    } finally {
      setLoading(false);
    }
  }, [userToken, partnerUser]);

  useEffect(() => {
    loadReferralData();
  }, [loadReferralData]);

  // Copy Link Handler
  const handleCopyLink = () => {
    const linkToCopy = referralLink || `${window.location.origin}/?ref=${referralCode}`;
    navigator.clipboard.writeText(linkToCopy);
    setCopiedLink(true);
    toast.success('Unique referral link copied to clipboard!');
    setTimeout(() => setCopiedLink(false), 2500);
  };

  // Copy Code Handler
  const handleCopyCode = () => {
    navigator.clipboard.writeText(referralCode);
    setCopiedCode(true);
    toast.success(`Referral code ${referralCode} copied to clipboard!`);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  // Handle Send Referral Invitation
  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteShopName.trim() || !inviteEmail.trim()) {
      toast.error('Retail shop name and contact email are required.');
      return;
    }

    setSendingInvite(true);
    try {
      const res = await sendPartnerReferralInvite(
        {
          shop_name: inviteShopName.trim(),
          email: inviteEmail.trim(),
          phone: invitePhone.trim() || undefined,
          notes: inviteNotes.trim() || undefined
        },
        userToken
      );

      if (res.success) {
        toast.success(res.message || 'Invitation sent successfully!');
        setInviteShopName('');
        setInviteEmail('');
        setInvitePhone('');
        setInviteNotes('');
        setShowInviteModal(false);
        loadReferralData();
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to send referral invite.');
    } finally {
      setSendingInvite(false);
    }
  };

  // Filtered referrals list
  const filteredReferrals = referrals.filter(r => {
    const matchesStatus = filterStatus === 'all' || r.status === filterStatus;
    const matchesSearch =
      r.referred_shop_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.referred_email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.referred_phone && r.referred_phone.includes(searchQuery));
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* HERO BANNER & REWARD VALUE PROP */}
      <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 font-mono text-[11px] font-bold uppercase tracking-widest">
              <Gift className="w-3.5 h-3.5 text-purple-400" />
              <span>OddCoop Partner Network Referral Program</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              Invite Local Retail Shops & Earn <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-300">$100 Activation Bounty</span>
            </h2>
            <p className="text-slate-300 text-sm leading-relaxed">
              Help expand the OddCoop buyback ecosystem across Utah & national corridors. Invite local phone repair shops, computer stores, and retail centers to launch local courier buybacks. Earn a <strong className="text-emerald-400">$100 credit bonus</strong> when they register + <strong className="text-cyan-300">5% cross-coop dispatch revenue share</strong>.
            </p>
          </div>

          <div className="shrink-0 flex flex-col sm:flex-row lg:flex-col gap-3">
            <button
              onClick={() => setShowInviteModal(true)}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 uppercase tracking-wider min-h-[46px]"
            >
              <Send className="w-4 h-4" />
              <span>Send Direct Shop Invite</span>
            </button>

            <button
              onClick={handleCopyLink}
              className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/15 text-white border border-white/20 text-xs font-bold transition-all backdrop-blur-md flex items-center justify-center gap-2 uppercase tracking-wider min-h-[46px]"
            >
              {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4 text-cyan-300" />}
              <span>{copiedLink ? 'Copied Share Link!' : 'Copy Partner Link'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* SHAREABLE REFERRAL LINK & CODE CONTAINER */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* REFERRAL CODE & LINK BOX */}
        <div className="md:col-span-2 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 bg-indigo-50 rounded-2xl text-indigo-600">
                <Share2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Your Unique Retail Referral Link</h3>
                <p className="text-xs text-slate-500">Share this link or code with phone repair & electronics store owners</p>
              </div>
            </div>

            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-mono text-[10px] font-bold border border-emerald-200 uppercase tracking-wider">
              Active Partner ID
            </span>
          </div>

          <div className="space-y-3">
            {/* LINK DISPLAY BOX */}
            <div className="flex flex-col sm:flex-row items-center gap-2 p-2 bg-slate-50 rounded-2xl border border-slate-200">
              <div className="flex-1 px-3 py-2 text-xs font-mono text-slate-700 truncate w-full">
                {referralLink || `${window.location.origin}/?ref=${referralCode}`}
              </div>
              <button
                onClick={handleCopyLink}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all flex items-center justify-center gap-2 uppercase tracking-wider shrink-0"
              >
                {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
              </button>
            </div>

            {/* CODE DISPLAY & QUICK SHARE */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <span className="text-xs text-slate-500 font-medium">Referral Code:</span>
                <span className="px-3 py-1 bg-indigo-100 text-indigo-900 rounded-lg font-mono font-extrabold text-sm border border-indigo-200">
                  {referralCode}
                </span>
                <button
                  onClick={handleCopyCode}
                  className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                  title="Copy Code Only"
                >
                  {copiedCode ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <a
                  href={`mailto:?subject=${encodeURIComponent(`Join the OddCoop Buyback Network (${partnerUser.company})`)}&body=${encodeURIComponent(
                    `Hello!\n\n${partnerUser.company} invites your shop to join the OddCoop Retail BuyBack Network to launch local device trade-ins and courier pickups.\n\nUse our referral link to register and receive a $100 activation bonus credit:\n${referralLink || `${window.location.origin}/?ref=${referralCode}`}\n\nReferral Code: ${referralCode}`
                  )}`}
                  className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5 text-slate-500" />
                  <span>Email Invite</span>
                </a>

                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Hey! Check out the OddCoop Retail BuyBack Co-Op Network for local repair shops. Use our store referral link to get a $100 activation bonus: ${referralLink || `${window.location.origin}/?ref=${referralCode}`}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* REWARD SUMMARY / REVENUE OVERRIDE CARD */}
        <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-3xl p-6 text-white shadow-md flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-full bg-white/20 text-white font-mono text-[10px] font-bold uppercase tracking-wider">
                Bonus Earnings
              </span>
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>

            <p className="text-xs text-indigo-100 font-medium">Total Referral Credits Earned</p>
            <div className="text-3xl font-black font-mono tracking-tight text-white">
              ${stats.totalEarned + stats.pendingEarned}
            </div>
            <p className="text-[11px] text-indigo-200">
              ${stats.totalEarned} Paid Out &bull; ${stats.pendingEarned} Pending Registration Activation
            </p>
          </div>

          <div className="p-3 bg-white/10 rounded-2xl border border-white/15 backdrop-blur-xs space-y-1 text-xs">
            <div className="font-bold flex items-center gap-1 text-amber-300">
              <Zap className="w-3.5 h-3.5" />
              <span>Two-Tier Partner Rewards:</span>
            </div>
            <ul className="text-[11px] text-indigo-100 space-y-1 list-disc list-inside">
              <li><strong>$100 Cash Credit</strong> upon store approval</li>
              <li><strong>5% Cross-Coop Override</strong> on courier dispatches</li>
            </ul>
          </div>
        </div>
      </div>

      {/* METRICS STAT CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-semibold">Total Invited</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">
            {stats.totalInvited}
          </div>
          <p className="text-[10px] text-slate-500">Retail shops invited</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-semibold">Registered Stores</span>
            <Building2 className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-indigo-600 font-mono">
            {stats.registeredCount}
          </div>
          <p className="text-[10px] text-indigo-600 font-medium">Pending initial buyback</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-semibold">Active Co-Ops</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-emerald-600 font-mono">
            {stats.activeCoopsCount}
          </div>
          <p className="text-[10px] text-emerald-600 font-medium">Processing orders live</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-semibold">Payout Bonus Total</span>
            <DollarSign className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-black text-purple-600 font-mono">
            ${stats.totalEarned}
          </div>
          <p className="text-[10px] text-purple-600 font-medium">Unlocked reward credits</p>
        </div>
      </div>

      {/* TRACKED REFERRALS LIST & CONTROLS */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-100">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-600" />
              <span>Tracked Retail Shop Referral Invites</span>
            </h3>
            <p className="text-xs text-slate-500">Monitor invitation status, onboarding progress, and released bounty credits</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadReferralData}
              disabled={loading}
              className="p-2.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all"
              title="Refresh Referrals"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={() => setShowInviteModal(true)}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-2 uppercase tracking-wider"
            >
              <Plus className="w-4 h-4" />
              <span>Invite Store</span>
            </button>
          </div>
        </div>

        {/* SEARCH & STATUS FILTERS */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* SEARCH BAR */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search shop name or email..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 bg-slate-50"
            />
          </div>

          {/* STATUS PILLS */}
          <div className="flex items-center gap-1 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
            {[
              { key: 'all', label: 'All Invites' },
              { key: 'invited', label: 'Invited' },
              { key: 'registered', label: 'Registered' },
              { key: 'active_coop', label: 'Active Co-Op' },
              { key: 'rewarded', label: 'Rewarded' }
            ].map(f => (
              <button
                key={f.key}
                onClick={() => setFilterStatus(f.key as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  filterStatus === f.key
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* REFERRALS TABLE */}
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs font-mono space-y-2">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-indigo-500" />
            <p>Loading tracked referral records...</p>
          </div>
        ) : filteredReferrals.length === 0 ? (
          <div className="p-12 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-3">
            <Users className="w-10 h-10 text-slate-300 mx-auto" />
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-slate-700">No Referral Invites Found</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {searchQuery || filterStatus !== 'all'
                  ? 'No invitations match your search filter.'
                  : 'You have not invited any retail shops yet. Send your first invite to earn $100 bounty credits!'}
              </p>
            </div>
            <button
              onClick={() => setShowInviteModal(true)}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-xs inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Send Store Invite Now</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Retail Shop & Owner</th>
                  <th className="py-3 px-4">Contact Info</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date Invited</th>
                  <th className="py-3 px-4 text-right">Reward Bonus</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredReferrals.map(ref => {
                  let badgeBg = 'bg-amber-50 text-amber-700 border-amber-200';
                  let badgeText = 'Invited - Pending';
                  let statusIcon = <Clock className="w-3 h-3" />;

                  if (ref.status === 'registered') {
                    badgeBg = 'bg-indigo-50 text-indigo-700 border-indigo-200';
                    badgeText = 'Store Registered';
                    statusIcon = <Building2 className="w-3 h-3" />;
                  } else if (ref.status === 'active_coop') {
                    badgeBg = 'bg-emerald-50 text-emerald-700 border-emerald-200';
                    badgeText = 'Active Network Co-Op';
                    statusIcon = <CheckCircle2 className="w-3 h-3" />;
                  } else if (ref.status === 'rewarded') {
                    badgeBg = 'bg-purple-50 text-purple-700 border-purple-200';
                    badgeText = '$100 Bonus Rewarded';
                    statusIcon = <Award className="w-3 h-3" />;
                  }

                  return (
                    <tr key={ref.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-medium text-slate-900">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                            {ref.referred_shop_name.charAt(0)}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 block">{ref.referred_shop_name}</span>
                            {ref.notes && <span className="text-[10px] text-slate-400 block truncate max-w-xs">{ref.notes}</span>}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px]">
                        <div>{ref.referred_email}</div>
                        {ref.referred_phone && <div className="text-slate-400">{ref.referred_phone}</div>}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${badgeBg}`}>
                          {statusIcon}
                          <span>{badgeText}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-slate-500 font-mono text-[11px]">
                        {new Date(ref.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                        <span className={ref.status === 'rewarded' ? 'text-purple-600 font-black' : 'text-slate-600'}>
                          ${ref.reward_amount || 100}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={handleCopyLink}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                          title="Copy Share Link"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* DIRECT INVITATION MODAL */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                  <Send className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Invite Retail Shop Partner</h3>
                  <p className="text-xs text-slate-500">Dispatch invitation link + $100 activation bonus</p>
                </div>
              </div>

              <button
                onClick={() => setShowInviteModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSendInvite} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Shop / Business Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SLC Electronics & Repair Shop"
                  value={inviteShopName}
                  onChange={e => setInviteShopName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Owner / Manager Email <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="owner@store.com"
                  value={inviteEmail}
                  onChange={e => setInviteEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Phone Number (Optional)
                </label>
                <input
                  type="tel"
                  placeholder="(801) 555-0199"
                  value={invitePhone}
                  onChange={e => setInvitePhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Personal Message / Note (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Swapped with you on parts last week — check out OddCoop for doorstep buybacks."
                  value={inviteNotes}
                  onChange={e => setInviteNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="p-3 bg-indigo-50 rounded-2xl text-[11px] text-indigo-900 border border-indigo-100 space-y-1">
                <div className="font-bold flex items-center gap-1 text-indigo-700">
                  <Gift className="w-3.5 h-3.5" />
                  <span>Included in Invitation Email:</span>
                </div>
                <p className="text-indigo-800">
                  Unique invite link with referral code <strong>{referralCode}</strong>. $100 activation bonus credit automatically attached upon store approval.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={sendingInvite}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-2 uppercase tracking-wider disabled:opacity-50"
                >
                  {sendingInvite ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>{sendingInvite ? 'Dispatching...' : 'Dispatch Invitation'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
