import React, { useState } from 'react';
import {
  Globe,
  Truck,
  CheckCircle2,
  Sparkles,
  Info,
  Users,
  Smartphone,
  ShoppingBag,
  TrendingUp,
  Building2,
  DollarSign,
  ExternalLink
} from 'lucide-react';
import { Tenant, TerritoryDemographics } from '../types.js';
import { checkZipServiceability } from '../lib/api.js';
import { UsaLeafletMap } from './UsaLeafletMap.js';

interface CorridorMapOverviewProps {
  coops: Tenant[];
  currentCoop?: Tenant | null;
  appMode?: 'live' | 'demo';
  onToggleMode?: (mode: 'live' | 'demo') => void;
  onSelectCoop?: (coop: Tenant) => void;
  onConnectDomain?: (coopId: string, customDomain: string) => void;
  onClaimTerritory?: (zip: string) => void;
}

export const CorridorMapOverview: React.FC<CorridorMapOverviewProps> = ({
  coops,
  currentCoop,
  appMode = 'live',
  onToggleMode,
  onSelectCoop,
  onConnectDomain,
  onClaimTerritory
}) => {
  const [selectedMapCoop, setSelectedMapCoop] = useState<Tenant | null>(null);
  const [customDomainInput, setCustomDomainInput] = useState<string>('');
  const [domainSuccessMsg, setDomainSuccessMsg] = useState<string | null>(null);

  // Map ZIP code lookup state
  const [mapZipInput, setMapZipInput] = useState<string>('');
  const [mapZipResult, setMapZipResult] = useState<{
    matchedCoop: Tenant | null;
    zip: string;
    distance: number;
    served: boolean;
    city?: string;
    state?: string;
    message?: string;
    demographics?: TerritoryDemographics;
  } | null>(null);

  const handleZipSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapZipInput.trim()) return;

    const cleanZip = mapZipInput.trim().slice(0, 5);
    try {
      const { result } = await checkZipServiceability(cleanZip);

      let matched: Tenant | null = null;
      if (result.servicing_coop_id) {
        matched = coops.find((c) => c.id === result.servicing_coop_id || c.code === result.servicing_coop_id) || null;
      }

      if (!matched) {
        matched = coops.find((c) => c.code === 'oddcoop' || c.id === 'coop_master') || coops[0];
      }

      if (matched && result.is_served) {
        setSelectedMapCoop(matched);
        if (onSelectCoop) onSelectCoop(matched);
      }

      setMapZipResult({
        matchedCoop: matched,
        zip: cleanZip,
        distance: result.distance_miles,
        served: result.is_served,
        city: result.city,
        state: result.state,
        message: result.message,
        demographics: result.demographics
      });
    } catch (err) {
      console.error('ZIP serviceability check failed:', err);
    }
  };

  const handleDomainSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMapCoop && !currentCoop) return;
    const targetCoop = selectedMapCoop || currentCoop;
    if (targetCoop && customDomainInput.trim() && onConnectDomain) {
      onConnectDomain(targetCoop.id, customDomainInput.trim());
      setDomainSuccessMsg(`Domain ${customDomainInput} bound to ${targetCoop.name}. Carbon-copy mirror activated!`);
      setCustomDomainInput('');
      setTimeout(() => setDomainSuccessMsg(null), 4000);
    }
  };

  return (
    <div className="space-y-6">
      {/* INTERACTIVE USA LEAFLET MAP */}
      <UsaLeafletMap
        coops={coops}
        appMode={appMode}
        onToggleMode={(mode) => {
          if (onToggleMode) onToggleMode(mode);
        }}
        onSelectCoop={onSelectCoop}
        onClaimTerritory={onClaimTerritory}
      />

      {/* DOMAIN MAPPING / CUSTOM DOMAIN INTEGRATION PANEL */}
      {onConnectDomain && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Globe className="w-5 h-5 text-indigo-600" />
                <span>Connect Custom Domain to Tenant Storefront</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Global Admin Control: Tenants can bind a custom domain (e.g., <code className="bg-slate-100 px-1.5 py-0.5 rounded text-indigo-700 font-mono">buyback.utahdevice.com</code>) to mirror their territory website.
              </p>
            </div>

            <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>Admin Domain Governance</span>
            </div>
          </div>

          {domainSuccessMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{domainSuccessMsg}</span>
            </div>
          )}

          <form onSubmit={handleDomainSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end pt-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Target Tenant Storefront</label>
              <select
                value={selectedMapCoop?.id || currentCoop?.id || ''}
                onChange={(e) => {
                  const found = coops.find((c) => c.id === e.target.value);
                  if (found) setSelectedMapCoop(found);
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:border-indigo-600"
              >
                {coops.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code}.oddcoop.com)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Custom Domain Name</label>
              <input
                type="text"
                placeholder="e.g. buyback.utahdevice.com"
                value={customDomainInput}
                onChange={(e) => setCustomDomainInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
              />
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-all shadow-xs uppercase tracking-wider flex items-center justify-center gap-2"
            >
              <Globe className="w-4 h-4" />
              <span>Bind Domain & Sync</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
