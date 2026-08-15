import React from 'react';
import { ShieldCheck, Lock, Eye, FileText, Server, UserCheck, Mail, ArrowLeft } from 'lucide-react';

interface PrivacyPolicyProps {
  onBackToApp?: () => void;
}

export const PrivacyPolicy: React.FC<PrivacyPolicyProps> = ({ onBackToApp }) => {
  return (
    <div className="max-w-4xl mx-auto space-y-8 text-slate-900 pb-12">
      {/* HEADER BANNER */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
        {onBackToApp && (
          <button
            onClick={onBackToApp}
            className="inline-flex items-center gap-2 text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Trade-In Platform</span>
          </button>
        )}

        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Privacy Policy & Data Disclosures
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              OddCoop Multi-Tenant Device Buyback & Same-Day Courier Network
            </p>
          </div>
        </div>

        <div className="text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-4">
          Effective Date: August 10, 2026 • Version 2.4. OddCoop ("we", "us", or "our") is committed to protecting the privacy, security, and integrity of all customer, driver, and retail partner data collected across our multi-tenant device valuation, doorstep pickup, and mail-in buyback platform.
        </div>
      </div>

      {/* POLICY SECTIONS */}
      <div className="space-y-6">
        
        {/* SECTION 1: INFORMATION WE COLLECT */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Eye className="w-5 h-5 text-indigo-600" />
            <span>1. Categories of Information We Collect</span>
          </h2>

          <div className="grid md:grid-cols-2 gap-4 text-xs text-slate-600">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-indigo-600" />
                <span>Seller & Contact Data</span>
              </h3>
              <p className="leading-relaxed">
                When you initiate a trade-in quote or schedule a doorstep courier, we collect your full legal name, mobile phone number for live SMS dispatch updates, email address, street pickup address, unit number, and 5-digit ZIP code.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-indigo-600" />
                <span>Device & Verification Data</span>
              </h3>
              <p className="leading-relaxed">
                We collect device brand, exact model, storage capacity, physical condition assessment, IMEI/Serial numbers, diagnostic testing results, and courier doorstep inspection photos for security clearance and fraud prevention.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
                <Server className="w-4 h-4 text-indigo-600" />
                <span>Location & Geolocation Data</span>
              </h3>
              <p className="leading-relaxed">
                With your consent, we gather GPS coordinates (latitude and longitude) or 5-digit ZIP codes to evaluate serviceability within our 70-mile doorstep courier corridors and match you to the closest servicing partner store.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-indigo-600" />
                <span>Partner & Courier Credentials</span>
              </h3>
              <p className="leading-relaxed">
                For retail buyback partners and independent courier drivers, we process business registrations, tax IDs, banking payout details, background check certifications, and driver licensing records.
              </p>
            </div>
          </div>
        </div>

        {/* SECTION 2: HOW WE USE YOUR INFORMATION */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <FileText className="w-5 h-5 text-indigo-600" />
            <span>2. How We Use Your Data</span>
          </h2>

          <ul className="space-y-3 text-xs text-slate-600 list-disc pl-5">
            <li>
              <strong className="text-slate-900">Instant Valuation & Quote Engine:</strong> Calculating dual market offers (same-day doorstep cash vs. standard mail-in) based on local inventory margins and real-time corridor demand.
            </li>
            <li>
              <strong className="text-slate-900">Courier Dispatch & Order Execution:</strong> Route optimization for courier drivers to pick up devices, verify condition at your door, and issue instant electronic payouts.
            </li>
            <li>
              <strong className="text-slate-900">IMEI Security Clearance & Anti-Theft:</strong> Querying global stolen device registries and carrier blacklists to ensure all traded devices are legally owned and cleared for refurbishment.
            </li>
            <li>
              <strong className="text-slate-900">Customer Support & Dispute Resolution:</strong> Pre-populating support tickets and facilitating direct communication regarding order statuses and payment receipts.
            </li>
          </ul>
        </div>

        {/* SECTION 3: DATA SHARING & THIRD PARTIES */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Lock className="w-5 h-5 text-indigo-600" />
            <span>3. Data Sharing & Third-Party Disclosures</span>
          </h2>

          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-2">
            <div className="font-extrabold text-emerald-900">Zero Selling of Personal Data Policy</div>
            <p className="leading-relaxed">
              OddCoop <strong className="font-bold text-emerald-950">NEVER</strong> sells, rents, or monetizes your personal data, contact information, or location history to third-party advertisers or data brokers.
            </p>
          </div>

          <div className="text-xs text-slate-600 space-y-2">
            <p>We share data strictly with the following entities solely to fulfill requested trade-in services:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong className="text-slate-900">Servicing Local Partners:</strong> The specific retail buyback store matching your ZIP code to process payouts and refurbish devices.</li>
              <li><strong className="text-slate-900">Verified Field Couriers:</strong> Doorstep drivers receive your pickup address and contact phone number strictly for job duration.</li>
              <li><strong className="text-slate-900">Law Enforcement Compliance:</strong> As required by state secondhand dealer laws, device serial numbers and IMEI records may be made accessible to regulatory law enforcement databases to combat property theft.</li>
            </ul>
          </div>
        </div>

        {/* SECTION 4: DATA RETENTION & SECURITY */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Server className="w-5 h-5 text-indigo-600" />
            <span>4. Security Safeguards & Data Retention</span>
          </h2>

          <p className="text-xs text-slate-600 leading-relaxed">
            All data transmitted through OddCoop is encrypted using standard TLS 1.3 encryption in transit and AES-256 encryption at rest in isolated database instances. Access to personal seller details is strictly restricted to authorized store staff and drivers assigned to your specific order ID.
          </p>
        </div>

        {/* SECTION 5: YOUR RIGHTS & CONTACT */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Mail className="w-5 h-5 text-indigo-600" />
            <span>5. Your Privacy Rights & Contact Information</span>
          </h2>

          <div className="text-xs text-slate-600 space-y-3">
            <p>
              Depending on your jurisdiction, you have the right to request access to, correction of, or permanent deletion of your personal trade-in record and account data.
            </p>
            
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="font-bold text-slate-900">OddCoop Data Privacy Team</div>
                <div className="text-slate-500 text-[11px]">Direct inquiries regarding data deletion or privacy compliance</div>
              </div>
              <a
                href="mailto:privacy@oddcoop.com"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-colors shadow-xs"
              >
                privacy@oddcoop.com
              </a>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
