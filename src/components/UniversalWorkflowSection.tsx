import React, { useState } from 'react';
import { useToast } from '../context/ToastContext.js';
import {
  Smartphone,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Truck,
  ShieldCheck,
  DollarSign,
  Package,
  Clock,
  ArrowRight,
  ChevronRight,
  RotateCcw,
  Activity,
  Layers,
  Cpu,
  Lock,
  FileText,
  UserCheck,
  MapPin,
  Globe,
  Award,
  AlertCircle,
  Eye,
  BarChart3
} from 'lucide-react';

interface UniversalWorkflowSectionProps {
  onGoToQuote?: () => void;
}

export const UniversalWorkflowSection: React.FC<UniversalWorkflowSectionProps> = ({ onGoToQuote }) => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<'phases' | 'exceptions' | 'services' | 'simulator'>('phases');
  const [selectedPhase, setSelectedPhase] = useState<number>(1);
  const [selectedException, setSelectedException] = useState<'mismatch' | 'imei' | 'sla'>('mismatch');

  // Simulator State
  const [simStep, setSimStep] = useState<number>(1);
  const [simImeiAttempts, setSimImeiAttempts] = useState<number>(0);
  const [simImeiInput, setSimImeiInput] = useState<string>('354891092837412');
  const [simMismatch, setSimMismatch] = useState<boolean>(false);
  const [simLogs, setSimLogs] = useState<Array<{ step: string; message: string; timestamp: string; actor: string }>>([
    {
      step: 'Phase 1',
      message: 'Seller initiated quote for iPhone 15 Pro (256GB, Good)',
      timestamp: new Date().toLocaleTimeString(),
      actor: 'Seller'
    }
  ]);

  const advanceSimStep = (nextStep: number, logMsg: string, actor: string = 'OddCoop Engine') => {
    setSimStep(nextStep);
    setSimLogs((prev) => [
      ...prev,
      {
        step: `Phase ${nextStep}`,
        message: logMsg,
        timestamp: new Date().toLocaleTimeString(),
        actor
      }
    ]);
  };

  const resetSim = () => {
    setSimStep(1);
    setSimImeiAttempts(0);
    setSimImeiInput('354891092837412');
    setSimMismatch(false);
    setSimLogs([
      {
        step: 'Phase 1',
        message: 'Simulator reset. Quote initiated for iPhone 15 Pro (256GB, Good).',
        timestamp: new Date().toLocaleTimeString(),
        actor: 'Seller'
      }
    ]);
  };

  const phases = [
    {
      num: 1,
      title: 'Buyback Initiation',
      subtitle: 'Quote Widget & ZIP Serviceability',
      icon: Smartphone,
      color: 'indigo',
      actor: 'Seller & Embedded Widget',
      steps: [
        'Seller visits partner retail shop website or OddCoop portal',
        'Selects device brand (Apple, Samsung, Google)',
        'Describes model, storage capacity, and physical condition',
        'Enters 5-digit pickup ZIP code',
        'OddCoop Engine calculates instant market valuation & runs same-day coverage check'
      ]
    },
    {
      num: 2,
      title: 'Offer Generation',
      subtitle: 'Dynamic Dual-Pricing Engine',
      icon: Zap,
      color: 'amber',
      actor: 'OddCoop Pricing Engine',
      steps: [
        'Fetches live market wholesale resale values across regional hubs',
        'Applies physical condition algorithmic adjustments (Like New, Good, Fair, Broken)',
        'Evaluates partner margin & business rules',
        'Determines mandatory 70-mile territory coverage via spatial lookup',
        'Generates dual offers: Same-Day Doorstep Cash vs Standard Mail-In'
      ]
    },
    {
      num: 3,
      title: 'Offer Acceptance',
      subtitle: 'Order Creation & Master ID',
      icon: CheckCircle2,
      color: 'emerald',
      actor: 'Seller & Partner System',
      steps: [
        'Seller selects preferred offer (Same-Day Courier vs Standard Mail-In)',
        'Provides contact details (Name, Mobile Phone for SMS updates, Pickup Address)',
        'Selects instant payment method preference (Zelle, Venmo, Cash on Site, Direct Deposit)',
        'Partner API creates localized buyback order',
        'OddCoop Master Ledger generates cryptographic Order ID (e.g. ODD-7824)'
      ]
    },
    {
      num: 4,
      title: 'Territory Resolution',
      subtitle: 'Spatial Co-Op Route Matching',
      icon: MapPin,
      color: 'cyan',
      actor: 'Territory Resolution Service',
      steps: [
        'Evaluates seller ZIP code against 70-mile territory shapefiles',
        'Locates assigned local Co-Op hub store (or neighboring inter-coop store)',
        'Verifies servicing store standing (Good vs Probation/Suspended)',
        'Checks real-time field driver availability in 70-mile corridor',
        'Decision Branch: If Coverage YES -> Trigger Same-Day Flow; If NO -> Trigger Prepaid Mail-In Box Flow'
      ]
    },
    {
      num: 5,
      title: 'Same-Day Orchestration',
      subtitle: 'Dispatch & ETA Tracking',
      icon: Clock,
      color: 'blue',
      actor: 'OddCoop Dispatcher',
      steps: [
        'Buying partner receives instant new-order webhook notification',
        'Local servicing Co-Op store alerted of pickup obligation',
        'Assigned field courier receives order details & GPS route on mobile portal',
        'Pickup appointment scheduled within 60-minute window',
        'Seller receives real-time SMS with courier live map tracking link & ETA'
      ]
    },
    {
      num: 6,
      title: 'Driver Pickup',
      subtitle: '4-Point On-Site Verification',
      icon: UserCheck,
      color: 'purple',
      actor: 'Trained Field Courier',
      steps: [
        'Courier arrives at seller doorstep within 60 minutes',
        'Validates seller photo ID & mobile phone confirmation code',
        'Dials *#06# on device to verify exact 15-digit IMEI against stolen databases',
        'Runs 4-point digital checklist (Screen digitizer, iCloud/Find My unlock, body wear, camera)',
        'Captures electronic seller signature on mobile audit portal'
      ]
    },
    {
      num: 7,
      title: 'Payment Authorization',
      subtitle: 'SLA Timer & Instant Funds Release',
      icon: DollarSign,
      color: 'emerald',
      actor: 'OddCoop SLA Engine & Buying Partner',
      steps: [
        'Doorstep inspection approved by courier',
        'OddCoop starts strict 60-minute Payment SLA Timer',
        'Buying partner receives real-time approval alert with verified audit photos',
        'Buying partner issues instant payout (Zelle, Venmo, Direct Deposit, or Cash)',
        'Seller receives funds immediately at doorstep prior to courier departure'
      ]
    },
    {
      num: 8,
      title: 'Logistics & Shipping',
      subtitle: 'Inter-Store Pre-Made Label',
      icon: Truck,
      color: 'amber',
      actor: 'Servicing Co-Op Store',
      steps: [
        'Courier returns device to servicing local Co-Op store',
        'System generates pre-paid inter-store shipping label (UPS Ground Priority)',
        'Device securely packaged in anti-static tamper-evident box',
        'Shipped directly to the purchasing partner store',
        'Purchasing partner receives real-time carrier tracking updates'
      ]
    },
    {
      num: 9,
      title: 'Order Completion',
      subtitle: 'Inventory Receipt & Metrics',
      icon: Package,
      color: 'slate',
      actor: 'Buying Partner & Master Engine',
      steps: [
        'Carrier delivers package to buying partner store',
        'Buying partner inspects package & scans device into local inventory',
        'Master order status updated to CLOSED / COMPLETED',
        'Partner performance scoring & fulfillment metrics updated across network'
      ]
    }
  ];

  const exceptions = [
    {
      id: 'mismatch',
      title: 'Device Condition Variance',
      subtitle: 'On-Site Condition Mismatch',
      icon: AlertTriangle,
      color: 'amber',
      trigger: 'Courier discovers undisclosed damage (e.g. cracked back glass or active carrier lock) during doorstep inspection.',
      flow: [
        'Courier marks item as Condition Mismatch in field portal',
        'Variance recorded with high-resolution evidence photos & checklist notes',
        'Buying partner instantly notified via WebSocket alert',
        'Partner selects action: 1) Issue Revised Offer, 2) Reject Device, or 3) Request Manual Review',
        'Seller can accept revised quote on the spot or decline with zero cancellation fee'
      ]
    },
    {
      id: 'imei',
      title: 'IMEI Verification Failure',
      subtitle: 'Stolen / Blacklisted / Incorrect IMEI',
      icon: ShieldCheck,
      color: 'rose',
      trigger: 'IMEI check fails, device is blacklisted, or invalid 15-digit code entered.',
      flow: [
        'IMEI validation attempt recorded in security log',
        'System increments failed IMEI attempt counter (Attempts 1 to 8)',
        'If maximum 8 failed attempts reached:',
        'Order automatically LOCKED & CANCELLED by security gate',
        'Global fraud detection event logged to protect co-op stores'
      ]
    },
    {
      id: 'sla',
      title: 'Payment SLA Missed',
      subtitle: '60-Minute Payment Deadline Breach',
      icon: Clock,
      color: 'red',
      trigger: 'Buying partner fails to release payment within 60 minutes of inspection pass.',
      flow: [
        '60-minute payment countdown timer expires',
        'System triggers high-priority partner urgency alert',
        'Late payment strike logged against partner account',
        'Strikes 1-2: Partner placed on PROBATION status',
        'Strike 3: Partner suspended from network & security deposit review initiated'
      ]
    }
  ];

  const services = [
    { name: 'Dynamic Pricing Engine', desc: 'Real-time market valuation algorithms across regional wholesale hubs.', icon: Zap },
    { name: 'Device Catalog Manager', desc: 'Maintains canonical specs for thousands of smartphone, tablet & laptop models.', icon: Smartphone },
    { name: 'Territory Resolution', desc: 'Spatial ZIP shapefile engine for mandatory 70-mile courier pickup radius.', icon: MapPin },
    { name: 'Cooperative Routing', desc: 'Multi-store inter-coop dispatch and courier load balancing.', icon: Layers },
    { name: 'Field Driver Dispatch', desc: 'Automated courier assignment and live turn-by-turn tracking links.', icon: Truck },
    { name: 'Real-Time Notifications', desc: 'Low-latency WebSocket event hub for instant SMS and dashboard alerts.', icon: Activity },
    { name: 'Inspection Validation', desc: '4-point on-site condition checklist & IMEI stolen database verification.', icon: ShieldCheck },
    { name: 'Immutable Audit Logging', desc: 'Cryptographic event history for every order state transition.', icon: FileText },
    { name: 'Payment SLA Monitoring', desc: 'Automated 60-minute timer enforcement with partner strike penalties.', icon: Clock },
    { name: 'Shipment Tracking', desc: 'Inter-store shipping label generation & carrier API synchronization.', icon: Package },
    { name: 'Partner Performance Scoring', desc: 'Tracks SLA compliance, fulfillment speed, and customer ratings.', icon: Award },
    { name: 'Fraud Detection Gate', desc: 'Zero-tolerance order locking, deposit enforcement & blacklist checks.', icon: Lock },
    { name: 'Co-Op Analytics & Reporting', desc: 'Network trade-in volume, courier density & margin dashboards.', icon: BarChart3 }
  ];

  const currentPhaseData = phases.find((p) => p.num === selectedPhase) || phases[0];
  const currentExceptionData = exceptions.find((e) => e.id === selectedException) || exceptions[0];

  return (
    <div id="universal-seller-workflow" className="space-y-8 bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-sm text-slate-900">
      
      {/* HEADER SECTION */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase tracking-wider">
          <Cpu className="w-3.5 h-3.5 text-indigo-600" />
          <span>Universal Seller Workflow & Engine Architecture</span>
        </div>
        <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
          Complete Buyback Lifecycle & Orchestration
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Explore how OddCoop seamlessly powers every step of the transaction—from quote initiation to doorstep 4-point verification, 60-minute payment SLA enforcement, and inter-store shipment.
        </p>
      </div>

      {/* TOP TAB NAVIGATION */}
      <div className="flex flex-wrap items-center justify-center gap-2 border-b border-slate-200 pb-4">
        <button
          onClick={() => setActiveTab('phases')}
          className={`px-4 py-2 rounded-xl font-bold text-xs transition-all flex items-center gap-2 uppercase tracking-wider ${
            activeTab === 'phases'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <Layers className="w-4 h-4 text-indigo-400" />
          <span>9-Phase Lifecycle</span>
        </button>

        <button
          onClick={() => setActiveTab('exceptions')}
          className={`px-4 py-2 rounded-xl font-bold text-xs transition-all flex items-center gap-2 uppercase tracking-wider ${
            activeTab === 'exceptions'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-amber-400" />
          <span>Exception Workflows</span>
        </button>

        <button
          onClick={() => setActiveTab('services')}
          className={`px-4 py-2 rounded-xl font-bold text-xs transition-all flex items-center gap-2 uppercase tracking-wider ${
            activeTab === 'services'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <Cpu className="w-4 h-4 text-emerald-400" />
          <span>Behind-the-Scenes Services</span>
        </button>

        <button
          onClick={() => setActiveTab('simulator')}
          className={`px-4 py-2 rounded-xl font-bold text-xs transition-all flex items-center gap-2 uppercase tracking-wider ${
            activeTab === 'simulator'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200'
          }`}
        >
          <Activity className="w-4 h-4 text-indigo-300 animate-pulse" />
          <span>Interactive Lifecycle Simulator</span>
        </button>
      </div>

      {/* TAB 1: 9-PHASE LIFECYCLE */}
      {activeTab === 'phases' && (
        <div className="space-y-8">
          
          {/* HORIZONTAL PHASE TIMELINE SELECTOR */}
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-2">
            {phases.map((p) => {
              const IconComp = p.icon;
              const isSelected = p.num === selectedPhase;
              return (
                <button
                  key={p.num}
                  onClick={() => setSelectedPhase(p.num)}
                  className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center justify-between gap-2.5 ${
                    isSelected
                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-md scale-105'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className={`text-[10px] font-mono font-black px-1.5 py-0.5 rounded ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                  }`}>
                    P{p.num}
                  </span>
                  <IconComp className={`w-5 h-5 ${isSelected ? 'text-white' : 'text-slate-500'}`} />
                  <span className="text-[10px] font-bold leading-tight line-clamp-1">{p.title}</span>
                </button>
              );
            })}
          </div>

          {/* ACTIVE PHASE DISPLAY CARD */}
          <div className="bg-slate-50 border-2 border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white font-mono font-extrabold text-xl flex items-center justify-center shadow-sm">
                  {currentPhaseData.num}
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-900">
                    Phase {currentPhaseData.num}: {currentPhaseData.title}
                  </h3>
                  <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
                    {currentPhaseData.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500">Responsible Actor:</span>
                <span className="px-3 py-1 rounded-xl bg-white border border-slate-300 font-bold text-xs text-indigo-700 font-mono shadow-2xs">
                  {currentPhaseData.actor}
                </span>
              </div>
            </div>

            {/* STEP LIST */}
            <div className="space-y-3">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                Sequential Workflow Execution Steps
              </div>
              <div className="grid gap-3">
                {currentPhaseData.steps.map((st, idx) => (
                  <div key={idx} className="p-3.5 rounded-2xl bg-white border border-slate-200 flex items-start gap-3 shadow-2xs">
                    <div className="w-6 h-6 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-slate-800 leading-relaxed">
                      {st}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* PREV / NEXT NAVIGATION BUTTONS */}
            <div className="flex justify-between items-center pt-2">
              <button
                disabled={selectedPhase === 1}
                onClick={() => setSelectedPhase((curr) => Math.max(1, curr - 1))}
                className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition-all uppercase tracking-wider"
              >
                Previous Phase
              </button>

              <span className="text-xs font-mono font-bold text-slate-400">
                Phase {selectedPhase} of 9
              </span>

              <button
                disabled={selectedPhase === 9}
                onClick={() => setSelectedPhase((curr) => Math.min(9, curr + 1))}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-40 transition-all uppercase tracking-wider flex items-center gap-1"
              >
                <span>Next Phase</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: EXCEPTION WORKFLOWS */}
      {activeTab === 'exceptions' && (
        <div className="space-y-8">
          <div className="grid sm:grid-cols-3 gap-4">
            {exceptions.map((exc) => {
              const Icon = exc.icon;
              const isSelected = exc.id === selectedException;
              return (
                <button
                  key={exc.id}
                  onClick={() => setSelectedException(exc.id as any)}
                  className={`p-5 rounded-2xl border text-left transition-all space-y-2 ${
                    isSelected
                      ? 'bg-slate-900 border-slate-900 text-white shadow-md'
                      : 'bg-slate-50 border-slate-200 text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Icon className={`w-6 h-6 ${isSelected ? 'text-amber-400' : 'text-amber-600'}`} />
                    <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded ${
                      isSelected ? 'bg-white/10 text-white' : 'bg-slate-200 text-slate-700'
                    }`}>
                      Exception Gate
                    </span>
                  </div>
                  <div className="font-extrabold text-sm">{exc.title}</div>
                  <div className={`text-xs ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                    {exc.subtitle}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-6 sm:p-8 rounded-3xl bg-amber-50/60 border-2 border-amber-200 text-amber-950 space-y-5">
            <div className="flex items-center space-x-3 border-b border-amber-200/80 pb-4">
              <div className="p-3 rounded-2xl bg-amber-500 text-white shadow-xs">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-amber-950">{currentExceptionData.title}</h3>
                <p className="text-xs font-semibold text-amber-800">{currentExceptionData.subtitle}</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-amber-200 text-xs space-y-1">
              <span className="font-extrabold uppercase tracking-wider text-amber-900 block">Trigger Condition:</span>
              <p className="text-slate-700 font-medium">{currentExceptionData.trigger}</p>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-bold text-amber-900 uppercase tracking-widest">
                Automated Resolution Protocol
              </div>
              <div className="space-y-2">
                {currentExceptionData.flow.map((step, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-white/80 border border-amber-200/60 text-xs font-semibold text-slate-800">
                    <div className="w-5 h-5 rounded-full bg-amber-200 text-amber-900 font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {i + 1}
                    </div>
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: BEHIND-THE-SCENES SERVICES */}
      {activeTab === 'services' && (
        <div className="space-y-6">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">
            13 Platform Orchestration Services (Invisible to Tenant)
          </div>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
            {services.map((srv, idx) => {
              const Icon = srv.icon;
              return (
                <div key={idx} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 hover:border-indigo-300 transition-all">
                  <div className="flex items-center space-x-2 text-indigo-600 font-bold text-xs">
                    <Icon className="w-4 h-4" />
                    <span>{srv.name}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-normal font-normal">{srv.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: INTERACTIVE LIFECYCLE SIMULATOR */}
      {activeTab === 'simulator' && (
        <div className="space-y-8">
          <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 space-y-6 border border-slate-800 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                  <span>Real-Time Engine Lifecycle Simulator</span>
                </span>
                <h3 className="text-xl font-extrabold text-white mt-1">
                  Simulate Order #ODD-SIM-2026
                </h3>
              </div>

              <button
                onClick={resetSim}
                className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center gap-1.5 border border-slate-700 transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                <span>Reset Simulation</span>
              </button>
            </div>

            {/* SIMULATOR STAGE INDICATOR */}
            <div className="grid grid-cols-3 sm:grid-cols-9 gap-1.5 font-mono text-[10px] font-bold">
              {phases.map((p) => {
                const isActive = simStep === p.num;
                const isPassed = simStep > p.num;
                return (
                  <div
                    key={p.num}
                    className={`py-2 px-1 text-center rounded-xl border transition-all ${
                      isActive
                        ? 'bg-indigo-600 border-indigo-500 text-white shadow-sm'
                        : isPassed
                        ? 'bg-emerald-950/80 border-emerald-800 text-emerald-400'
                        : 'bg-slate-800/60 border-slate-800 text-slate-500'
                    }`}
                  >
                    <div>P{p.num}</div>
                    <div className="text-[9px] truncate">{p.title.split(' ')[0]}</div>
                  </div>
                );
              })}
            </div>

            {/* STEP SPECIFIC ACTION PANEL */}
            <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
              {simStep === 1 && (
                <div className="space-y-3">
                  <div className="text-xs font-bold text-indigo-400 uppercase tracking-wider">
                    Phase 1: Quote Initiation & Territory Coverage
                  </div>
                  <p className="text-xs text-slate-300">
                    Device: <strong className="text-white">iPhone 15 Pro (256GB, Good)</strong> • Pickup ZIP: <strong className="text-emerald-400">84101 (Salt Lake City)</strong>
                  </p>
                  <button
                    onClick={() => advanceSimStep(2, 'Calculated live valuation: $680 Same-Day Cash / $740 Mail-In.', 'Dynamic Pricing Engine')}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2"
                  >
                    <span>Generate Instant Quote</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {simStep === 2 && (
                <div className="space-y-3">
                  <div className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                    Phase 2: Dual Offers Generated
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-900 border border-indigo-500/50">
                      <div className="text-indigo-400 font-extrabold uppercase">Option A: Same-Day Courier</div>
                      <div className="text-2xl font-black font-mono text-white mt-1">$680.00</div>
                      <div className="text-[10px] text-slate-400 mt-1">Paid on site upon 4-point verification</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                      <div className="text-slate-400 font-extrabold uppercase">Option B: Standard Mail-In</div>
                      <div className="text-xl font-bold font-mono text-slate-300 mt-1">$740.00</div>
                      <div className="text-[10px] text-slate-500 mt-1">Padded shipping box mailed to seller</div>
                    </div>
                  </div>
                  <button
                    onClick={() => advanceSimStep(3, 'Seller selected Same-Day Courier ($680) & submitted contact info.', 'Seller')}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2"
                  >
                    <span>Accept Same-Day $680 Offer</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {simStep === 3 && (
                <div className="space-y-3">
                  <div className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                    Phase 3 & 4: Order Created & Territory Resolved
                  </div>
                  <p className="text-xs text-slate-300">
                    Master Order ID: <strong className="font-mono text-emerald-400">ODD-SIM-2026</strong> • Territory: <strong className="text-white">SLC Wasatch Corridor (70-Mile Hub)</strong>
                  </p>
                  <button
                    onClick={() => advanceSimStep(5, 'Territory hub matched. Field courier Marcus Vance assigned to pickup.', 'Territory Resolution Service')}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2"
                  >
                    <span>Assign Courier & Schedule Pickup</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {simStep === 5 && (
                <div className="space-y-3">
                  <div className="text-xs font-bold text-blue-400 uppercase tracking-wider">
                    Phase 5 & 6: Doorstep Arrival & 4-Point Inspection
                  </div>
                  <p className="text-xs text-slate-300">
                    Courier Marcus Vance arrived at seller doorstep. Dialing <strong className="font-mono text-amber-400">*#06#</strong> for IMEI verification.
                  </p>

                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      value={simImeiInput}
                      onChange={(e) => setSimImeiInput(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                      placeholder="Enter 15-digit IMEI"
                    />
                    <button
                      onClick={() => {
                        if (simImeiInput.length < 14) {
                          setSimImeiAttempts((a) => a + 1);
                          if (simImeiAttempts + 1 >= 8) {
                            toast.error('Maximum 8 attempts reached! Order LOCKED & CANCELLED by security gate.', 'Security Gate Action');
                            resetSim();
                          } else {
                            toast.warning(`Invalid IMEI length. Attempt ${simImeiAttempts + 1}/8.`, 'IMEI Validation Warning');
                          }
                        } else {
                          advanceSimStep(7, `IMEI ${simImeiInput} passed stolen check. Doorstep inspection verified. 60-min payment SLA timer started.`, 'Courier');
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs uppercase"
                    >
                      Verify IMEI
                    </button>
                  </div>
                </div>
              )}

              {simStep === 7 && (
                <div className="space-y-3">
                  <div className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                    Phase 7: Payment Authorization (SLA Active)
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800 text-xs text-emerald-200">
                    60-Minute Payment SLA Timer: <strong className="font-mono font-extrabold text-white">58m 12s remaining</strong>
                  </div>
                  <button
                    onClick={() => advanceSimStep(8, 'Buying partner released $680 payout via Zelle. Seller received funds at doorstep.', 'Buying Partner')}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2"
                  >
                    <span>Release $680 Instant Payment</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {simStep === 8 && (
                <div className="space-y-3">
                  <div className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                    Phase 8: Inter-Store Pre-Made Shipping Label
                  </div>
                  <p className="text-xs text-slate-300">
                    Pre-made label generated: <strong className="font-mono text-amber-300">1Z-ODD-SIM-2026-USA</strong>. Device packaged for inter-store transit.
                  </p>
                  <button
                    onClick={() => advanceSimStep(9, 'Carrier delivered package to buying partner store. Inventory received & master order CLOSED.', 'Carrier Logistics')}
                    className="px-5 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2"
                  >
                    <span>Confirm Delivery & Close Order</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {simStep === 9 && (
                <div className="space-y-3 text-center py-4">
                  <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                  <div className="text-lg font-extrabold text-white">Order Successfully Completed!</div>
                  <p className="text-xs text-slate-400">
                    The complete 9-phase OddCoop Universal Seller Lifecycle executed seamlessly.
                  </p>
                  <button
                    onClick={resetSim}
                    className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-bold text-xs uppercase tracking-wider"
                  >
                    Run Another Simulation
                  </button>
                </div>
              )}
            </div>

            {/* AUDIT EVENT LOG */}
            <div className="space-y-2">
              <div className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest">
                Immutable Master Audit Log
              </div>
              <div className="max-h-40 overflow-y-auto space-y-1.5 p-3 rounded-2xl bg-black border border-slate-800 text-[11px] font-mono">
                {simLogs.map((log, i) => (
                  <div key={i} className="flex items-start justify-between gap-2 text-slate-300 border-b border-slate-900 pb-1">
                    <span>
                      <span className="text-slate-500">[{log.timestamp}]</span> <strong className="text-indigo-400">[{log.actor}]</strong> {log.message}
                    </span>
                    <span className="text-emerald-400 font-bold shrink-0">{log.step}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER CTA */}
      <div className="pt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 text-xs">
        <div className="flex items-center gap-2 text-slate-600">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Turnkey BaaS Infrastructure • Zero Monthly SaaS Fees</span>
        </div>

        {onGoToQuote && (
          <button
            onClick={onGoToQuote}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-all uppercase tracking-wider flex items-center gap-1.5"
          >
            <span>Test Live Quote Engine</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
