import React, { useState, useEffect } from 'react';
import { Sparkles, MapPin, Zap, ArrowRight, CheckCircle2, X } from 'lucide-react';
import { Tenant } from '../types.js';
import { MarketInfo } from '../lib/useMarket.js';

interface SaltLakePilotBannerProps {
  currentCoop?: Tenant;
  sellerZip?: string;
  market?: MarketInfo;
  onSelectSLC?: () => void;
  onGoToQuote?: () => void;
}

export const SaltLakePilotBanner: React.FC<SaltLakePilotBannerProps> = ({
  currentCoop,
  sellerZip,
  market,
  onSelectSLC,
  onGoToQuote
}) => {
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    return localStorage.getItem('oddcoop_slc_pilot_dismissed') === 'true';
  });

  if (isDismissed) return null;

  // Area Check: show if:
  //   1. Active coop is saltlake, OR
  //   2. Detected market is Salt Lake City / Wasatch area, OR
  //   3. ZIP starts with 84 (Utah), OR
  //   4. No zip specified yet (first visit)
  const detectedMarketIsSLC =
    market?.marketCity?.toLowerCase().includes('salt lake') ||
    market?.marketCity?.toLowerCase().includes('ogden') ||
    market?.marketCity?.toLowerCase().includes('provo') ||
    market?.marketCity?.toLowerCase().includes('orem') ||
    market?.userCity?.toLowerCase().includes('salt lake') ||
    market?.userCity?.toLowerCase().includes('ogden') ||
    market?.userCity?.toLowerCase().includes('provo');

  const isSaltLakeArea =
    currentCoop?.code === 'saltlake' ||
    detectedMarketIsSLC ||
    !sellerZip ||
    sellerZip.startsWith('84') ||
    sellerZip === '';

  if (!isSaltLakeArea) return null;

  const handleDismiss = () => {
    setIsDismissed(true);
    localStorage.setItem('oddcoop_slc_pilot_dismissed', 'true');
  };

  // Use detected market city in button label if available
  const hubSwitchLabel = market?.marketLabel && market.marketLabel !== 'Your Market'
    ? `Switch hub to ${market.marketLabel}`
    : sellerZip && sellerZip.trim()
    ? `Switch hub to ${sellerZip.trim()}`
    : 'Switch hub to 84101 (Salt Lake Metro)';

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-cyan-950 p-4 sm:p-8 text-white shadow-xl border border-indigo-500/30 w-full max-w-full">
      {/* Close button to dismiss and permanently hide for partner/user session */}
      <button
        onClick={handleDismiss}
        title="Dismiss Salt Lake Pilot Banner"
        className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-all border border-white/10"
      >
        <X className="w-4 h-4" />
      </button>

      {/* Decorative background glow */}
      <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/3 -mb-12 w-80 h-80 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6 pr-6">
        <div className="space-y-2.5 sm:space-y-3 max-w-2xl min-w-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 text-[10px] sm:text-xs font-bold uppercase tracking-wider max-w-full">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse shrink-0" />
            <span className="truncate">Limited-Time Greater Salt Lake City Pilot Program</span>
          </div>

          <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
            Same-Day Doorstep Pickup at <span className="text-cyan-400 underline decoration-cyan-400/50 decoration-2 underline-offset-4">100% Full Mail-In Payout Rates</span>
          </h2>

          <p className="text-sm text-slate-300 leading-relaxed font-normal">
            We are actively testing our same-day local courier pickup network across the entire Wasatch Front corridor from <strong className="text-white font-semibold">Provo to Ogden</strong>. Get paid instant cash/Zelle at your door with zero mail-in delays or shipping fees.
          </p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs text-slate-300">
            <span className="flex items-center gap-1 text-cyan-300 font-semibold">
              <MapPin className="w-3.5 h-3.5 text-cyan-400" /> Provo → Orem → SLC → Layton → Ogden
            </span>
            <span className="text-slate-500 hidden sm:inline">•</span>
            <span className="flex items-center gap-1 text-emerald-400 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> $0 Doorstep Fee during Pilot
            </span>
            <span className="text-slate-500 hidden sm:inline">•</span>
            <span className="flex items-center gap-1 text-amber-300 font-semibold">
              <Zap className="w-3.5 h-3.5 text-amber-400" /> 60-Minute Instant Payout
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
          {onGoToQuote && (
            <button
              onClick={onGoToQuote}
              className="px-5 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-all shadow-lg hover:shadow-cyan-500/25 flex items-center justify-center gap-2 uppercase tracking-wider"
            >
              <span>Get Salt Lake Pilot Quote</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          {onSelectSLC && (
            <button
              onClick={onSelectSLC}
              className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/20 transition-all flex items-center justify-center gap-2"
            >
              <MapPin className="w-3.5 h-3.5 text-cyan-300" />
              <span>{hubSwitchLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
