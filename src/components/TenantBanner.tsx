import React from 'react';
import { Tenant } from '../types.js';
import { MapPin, ShieldCheck, Zap, Phone, Mail } from 'lucide-react';
import { useCentralSaasConfig } from '../services/saasConfigModule.js';

interface TenantBannerProps {
  tenant: Tenant;
}

export const TenantBanner: React.FC<TenantBannerProps> = ({ tenant }) => {
  const { saasConfig } = useCentralSaasConfig();

  const isOddCoopMaster =
    tenant.code === 'oddcoop' ||
    tenant.id === 'coop_master' ||
    tenant.code === 'coop_master' ||
    tenant.name.toLowerCase().includes('oddcoop');

  // Contact Phone & Email tied to live CMS configuration for the main company
  const phone = isOddCoopMaster
    ? (saasConfig?.cms?.support_phone || tenant.phone)
    : tenant.phone;

  const email = isOddCoopMaster
    ? (saasConfig?.cms?.support_email || tenant.contact_email || tenant.email)
    : (tenant.contact_email || tenant.email);

  const customLogoUrl = isOddCoopMaster ? saasConfig?.cms?.logo_url : undefined;

  return (
    <div className="relative overflow-hidden rounded-2xl bg-white border border-slate-200 p-6 md:p-8 shadow-xs text-slate-900 transition-all duration-300">
      <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="flex items-start space-x-4">
          {/* Logo / Avatar display logic */}
          {customLogoUrl ? (
            <img
              src={customLogoUrl}
              alt={tenant.name}
              className="h-10 max-w-[140px] object-contain shrink-0 self-center"
            />
          ) : !isOddCoopMaster ? (
            /* Render initial letter avatar box ONLY for non-OddCoop partner cards */
            <div
              className="w-12 h-12 rounded-xl aspect-square object-contain overflow-hidden bg-slate-900 border border-slate-200 flex items-center justify-center text-xl font-bold italic text-white shadow-xs shrink-0"
              style={{ backgroundColor: tenant.brand_color || '#4F46E5' }}
            >
              {tenant.logo_letter || tenant.name.charAt(0).toUpperCase()}
            </div>
          ) : null /* Omit the 'O' avatar box for OddCoop main card */}

          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-mono uppercase tracking-wider">
                Corridor: {tenant.code}
              </span>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 uppercase tracking-wider">
                <Zap className="w-3 h-3 text-emerald-600" /> Dispatch Active
              </span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">
              {tenant.name}
            </h1>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-2 font-medium">
              <MapPin className="w-3.5 h-3.5 text-indigo-600" />
              <span>{tenant.market}</span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-400">{tenant.corridor}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 bg-slate-50 px-4 py-3 rounded-xl border border-slate-200 text-xs text-slate-600">
          <div className="flex items-center space-x-1.5">
            <Phone className="w-3.5 h-3.5 text-indigo-600" />
            <span className="font-mono">{phone}</span>
          </div>
          <div className="text-slate-300">|</div>
          <div className="flex items-center space-x-1.5">
            <Mail className="w-3.5 h-3.5 text-indigo-600" />
            <span>{email}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
