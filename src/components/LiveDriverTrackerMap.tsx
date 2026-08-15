import React from 'react';
import { Order, DriverLocation } from '../types.js';
import { Truck, Navigation, MapPin, Gauge, Clock, Radio, CheckCircle2, ShieldCheck } from 'lucide-react';

interface LiveDriverTrackerMapProps {
  order: Order;
  location?: DriverLocation;
  isConnected: boolean;
  onSimulateStep?: (orderId: string) => void;
}

export const LiveDriverTrackerMap: React.FC<LiveDriverTrackerMapProps> = ({
  order,
  location,
  isConnected,
  onSimulateStep
}) => {
  const progress = location?.progress_percent ?? (order.status === 'en_route' ? 45 : order.status === 'arrived' ? 100 : 0);
  const currentStreet = location?.current_street || (order.status === 'arrived' ? 'Arrived at Pickup Address' : 'En Route on Main Corridor');
  const speed = location?.speed_mph ?? (order.status === 'en_route' ? 26 : 0);
  const eta = location?.eta_minutes ?? (order.status === 'en_route' ? 9 : 0);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
      
      {/* HEADER BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <Radio className={`w-4 h-4 ${isConnected ? 'text-emerald-500 animate-pulse' : 'text-slate-400'}`} />
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span>Real-Time Driver GPS Tracking</span>
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                {order.order_number}
              </span>
            </h4>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Courier: <strong className="text-slate-900 font-semibold">{order.driver_name || 'Assigned Courier'}</strong> • Pickup Address: <strong className="text-slate-900 font-semibold">{order.pickup_address}</strong>
          </p>
        </div>

        {/* WEBSOCKET STATUS PILL */}
        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <span
            className={`text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1.5 ${
              isConnected
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-700 border border-amber-200'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'}`} />
            <span>{isConnected ? 'WS Live Sync Connected' : 'Connecting WS...'}</span>
          </span>
        </div>
      </div>

      {/* METRICS DASHBOARD */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl space-y-0.5">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            <Clock className="w-3.5 h-3.5 text-indigo-600" />
            <span>Estimated Arrival</span>
          </div>
          <div className="text-lg font-extrabold font-mono text-slate-900">
            {order.status === 'arrived' || progress >= 100 ? 'ARRIVED' : `${eta} mins`}
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl space-y-0.5">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            <Gauge className="w-3.5 h-3.5 text-blue-600" />
            <span>Speed</span>
          </div>
          <div className="text-lg font-extrabold font-mono text-slate-900">
            {speed} <span className="text-xs font-normal text-slate-500 font-sans">mph</span>
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl space-y-0.5">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            <Navigation className="w-3.5 h-3.5 text-emerald-600" />
            <span>Current Corridor</span>
          </div>
          <div className="text-xs font-bold text-slate-800 truncate">
            {currentStreet}
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl space-y-0.5">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            <MapPin className="w-3.5 h-3.5 text-amber-600" />
            <span>Route Progress</span>
          </div>
          <div className="text-lg font-extrabold font-mono text-slate-900">
            {progress}%
          </div>
        </div>
      </div>

      {/* VISUAL ROUTE CANVAS & PROGRESS TRACKER */}
      <div className="bg-slate-900 rounded-xl p-4 text-white relative overflow-hidden space-y-4 shadow-inner">
        {/* TOP ROUTE LABELS */}
        <div className="flex items-center justify-between text-xs text-slate-300 font-medium">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-indigo-400" />
            <span>Coop Dispatch Depot</span>
          </div>
          <div className="flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-emerald-400" />
            <span className="font-bold text-white">{order.pickup_address}</span>
          </div>
        </div>

        {/* PROGRESS TRACK BAR */}
        <div className="relative py-2">
          {/* Track line background */}
          <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 via-blue-500 to-emerald-400 transition-all duration-700 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Animated Driver Icon */}
          <div
            className="absolute top-0 -ml-4 transition-all duration-700 ease-out flex flex-col items-center"
            style={{ left: `${Math.min(95, Math.max(5, progress))}%` }}
          >
            <div className="p-1.5 rounded-full bg-emerald-500 text-slate-950 shadow-lg ring-4 ring-emerald-500/30">
              <Truck className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* BOTTOM METRICS BAR */}
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-1">
          <div>GPS Lat: {location?.lat || 41.1874} • Lng: {location?.lng || -111.9750}</div>
          <div className="text-emerald-400 font-bold">
            {progress >= 100 ? 'ARRIVED AT DOOR' : `${100 - progress}% remaining to destination`}
          </div>
        </div>
      </div>

      {/* QUICK SIMULATION CONTROL BUTTON */}
      {onSimulateStep && (
        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] text-slate-500">
            Realtime WebSocket pushes driver updates automatically every 3 seconds en route.
          </span>
          <button
            onClick={() => onSimulateStep(order.id)}
            className="px-3 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs border border-indigo-200 transition-all flex items-center gap-1 uppercase tracking-wider"
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Ping GPS Tick</span>
          </button>
        </div>
      )}
    </div>
  );
};
