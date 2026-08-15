import React, { useEffect, useRef, useState, useMemo } from 'react';
import L from 'leaflet';
import { Order, Driver, Tenant } from '../types.js';
import {
  MapPin,
  Truck,
  Navigation,
  Layers,
  Zap,
  Maximize2,
  Minimize2,
  Filter,
  RefreshCw,
  Phone,
  DollarSign,
  CheckCircle2,
  Clock,
  AlertCircle,
  Eye
} from 'lucide-react';

interface DriverTerritoryMapProps {
  orders: Order[];
  selectedOrder: Order | null;
  onSelectOrder: (order: Order) => void;
  driverUser: Driver;
  currentCoop: Tenant;
}

// Known geographic coordinate mapping for Utah corridor ZIP codes / cities
const ZIP_COORDINATES: Record<string, [number, number]> = {
  '84101': [40.7608, -111.8910], // Salt Lake City Downtown
  '84102': [40.7580, -111.8680], // Salt Lake East
  '84103': [40.7850, -111.8750], // Salt Lake Avenues
  '84104': [40.7450, -111.9250], // Salt Lake West
  '84105': [40.7350, -111.8600], // Sugar House
  '84106': [40.7020, -111.8610], // Millcreek
  '84107': [40.6669, -111.8879], // Murray
  '84108': [40.7410, -111.8200], // Foothill
  '84109': [40.6920, -111.8150], // East Millcreek
  '84111': [40.7620, -111.8820], // Central SLC
  '84115': [40.7180, -111.8890], // South Salt Lake
  '84119': [40.6916, -112.0011], // West Valley City
  '84120': [40.6890, -112.0250], // West Valley South
  '84121': [40.6250, -111.8410], // Cottonwood Heights
  '84123': [40.6380, -111.9180], // Taylorsville
  '84124': [40.6610, -111.8120], // Holladay
  '84010': [40.8900, -111.8800], // Bountiful
  '84014': [40.9120, -111.8710], // Centerville
  '84025': [40.9850, -111.8880], // Farmington
  '84037': [41.0320, -111.9200], // Kaysville
  '84041': [41.0600, -111.9700], // Layton
  '84047': [40.5900, -111.8900], // Midvale
  '84070': [40.5708, -111.8950], // Sandy
  '84092': [40.5650, -111.8100], // Sandy East
  '84093': [40.5620, -111.8500], // Sandy Central
  '84094': [40.5500, -111.8700], // Sandy South
  '84095': [40.5400, -111.9600], // South Jordan
  '84096': [40.5100, -112.0000], // Herriman
  '84003': [40.3800, -111.7900], // American Fork
  '84043': [40.3900, -111.8500], // Lehi
  '84057': [40.2969, -111.6946], // Orem
  '84601': [40.2338, -111.6585], // Provo
  '84604': [40.2600, -111.6500], // Provo North
  '84401': [41.2230, -111.9738], // Ogden Downtown
  '84403': [41.1900, -111.9500], // Ogden South
  '84404': [41.2600, -111.9600], // Ogden North
  '84405': [41.1600, -111.9800], // South Ogden
};

// Utility to generate distinct coordinates for any order based on zip or hashing order id
function getOrderCoordinates(order: Order, index: number): [number, number] {
  const zip = (order.pickup_zip || '').trim();
  if (ZIP_COORDINATES[zip]) {
    const [baseLat, baseLng] = ZIP_COORDINATES[zip];
    // Add tiny deterministic scatter offset so overlapping orders in same ZIP don't hide each other
    const hash = order.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) + index * 17;
    const offsetLat = ((hash % 100) - 50) * 0.00015;
    const offsetLng = (((hash * 13) % 100) - 50) * 0.00015;
    return [baseLat + offsetLat, baseLng + offsetLng];
  }

  // Default baseline centered in Salt Lake Corridor with deterministic spread
  const defaultLat = 40.7300;
  const defaultLng = -111.8900;
  const hash = order.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) + index * 23;
  const offsetLat = ((hash % 120) - 60) * 0.003;
  const offsetLng = (((hash * 19) % 120) - 60) * 0.003;
  return [defaultLat + offsetLat, defaultLng + offsetLng];
}

export const DriverTerritoryMap: React.FC<DriverTerritoryMapProps> = ({
  orders,
  selectedOrder,
  onSelectOrder,
  driverUser,
  currentCoop
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const driverMarkerRef = useRef<L.Marker | null>(null);

  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [mapLoaded, setMapLoaded] = useState<boolean>(false);

  // Driver base location (Salt Lake Hub baseline)
  const driverPos: [number, number] = useMemo(() => [40.7580, -111.8880], []);

  // Filter orders based on status selector
  const filteredOrders = useMemo(() => {
    if (filterStatus === 'all') return orders;
    if (filterStatus === 'active') return orders.filter(o => o.status === 'claimed' || o.status === 'en_route');
    if (filterStatus === 'arrived') return orders.filter(o => o.status === 'arrived_at_door');
    if (filterStatus === 'verified') return orders.filter(o => o.status === 'verified' || o.status === 'paid');
    return orders;
  }, [orders, filterStatus]);

  // Total value in current map view
  const totalMapPayout = useMemo(() => {
    return filteredOrders.reduce((sum, o) => sum + (o.final_payout || 0), 0);
  }, [filteredOrders]);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      // Create Leaflet Map instance
      const map = L.map(mapContainerRef.current, {
        center: driverPos,
        zoom: 11,
        zoomControl: false,
        attributionControl: false
      });

      // Add clean CartoDB Voyager tile layer for modern UI styling
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
        subdomains: 'abcd'
      }).addTo(map);

      // Add zoom control at bottom right
      L.control.zoom({ position: 'bottomright' }).addTo(map);

      // Layer group for pickup markers
      const markersLayer = L.layerGroup().addTo(map);
      markersLayerRef.current = markersLayer;

      // 70-Mile Territory Circle Representation (~30km radius visual ring)
      const territoryCircle = L.circle(driverPos, {
        radius: 28000, // 28 km visual territory circle
        color: '#4f46e5',
        weight: 1.5,
        dashArray: '6, 6',
        fillColor: '#6366f1',
        fillOpacity: 0.05
      }).addTo(map);

      territoryCircle.bindTooltip('Driver Territory: 70-Mile Corridor Radius', {
        permanent: false,
        direction: 'top',
        className: 'leaflet-territory-tooltip'
      });

      // Animated Driver Vehicle Marker
      const driverIcon = L.divIcon({
        className: 'custom-driver-icon',
        html: `
          <div class="relative flex items-center justify-center w-10 h-10">
            <div class="absolute inset-0 bg-indigo-500 rounded-full animate-ping opacity-30"></div>
            <div class="relative w-9 h-9 bg-slate-900 border-2 border-indigo-400 rounded-full flex items-center justify-center text-white shadow-lg">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-truck text-indigo-300"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>
            </div>
            <div class="absolute -bottom-1 bg-emerald-500 text-[9px] font-bold text-white px-1.5 py-0.2 rounded-full border border-white shadow-xs">
              LIVE
            </div>
          </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 20]
      });

      const driverMarker = L.marker(driverPos, { icon: driverIcon }).addTo(map);
      driverMarker.bindPopup(`
        <div style="font-family: system-ui, sans-serif; padding: 4px; max-width: 200px;">
          <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #4f46e5;">Active Courier Position</div>
          <div style="font-size: 13px; font-weight: 800; color: #0f172a; margin-top: 2px;">${driverUser.name}</div>
          <div style="font-size: 11px; color: #64748b; margin-top: 2px;">Vehicle: <strong>${driverUser.vehicle}</strong></div>
          <div style="font-size: 10px; color: #059669; font-weight: 700; margin-top: 4px;">⚡ Live GPS Signal Active</div>
        </div>
      `);
      driverMarkerRef.current = driverMarker;

      mapInstanceRef.current = map;
      setMapLoaded(true);
    }

    // Handle container resize
    const resizeObserver = new ResizeObserver(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    });

    if (mapContainerRef.current) {
      resizeObserver.observe(mapContainerRef.current);
    }

    return () => {
      resizeObserver.disconnect();
    };
  }, [driverUser, driverPos]);

  // Update pickup task markers when orders or selectedOrder change
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) return;

    // Clear existing task markers
    markersLayer.clearLayers();

    const bounds = L.latLngBounds([driverPos]);

    filteredOrders.forEach((order, idx) => {
      const coords = getOrderCoordinates(order, idx);
      bounds.extend(coords);

      const isSelected = selectedOrder?.id === order.id;

      // Determine color theme based on order status
      let badgeBg = 'bg-indigo-600';
      let borderCol = 'border-white';
      let statusLabel = 'Claimed Task';

      if (order.status === 'en_route') {
        badgeBg = 'bg-blue-600';
        statusLabel = 'En Route';
      } else if (order.status === 'arrived_at_door') {
        badgeBg = 'bg-amber-500';
        statusLabel = 'Arrived at Door';
      } else if (order.status === 'verified' || order.status === 'paid') {
        badgeBg = 'bg-emerald-600';
        statusLabel = 'Completed';
      }

      if (isSelected) {
        borderCol = 'border-amber-400 ring-4 ring-indigo-500/30';
      }

      const taskIcon = L.divIcon({
        className: 'custom-task-marker',
        html: `
          <div class="relative flex flex-col items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-95">
            ${isSelected ? '<div class="absolute -inset-2 bg-indigo-500/20 rounded-full animate-ping"></div>' : ''}
            <div class="relative ${badgeBg} text-white font-extrabold text-xs px-2.5 py-1 rounded-full shadow-lg border-2 ${borderCol} flex items-center gap-1">
              <span class="font-mono">$${order.final_payout}</span>
            </div>
            <div class="w-2 h-2 ${badgeBg} transform rotate-45 -mt-1 shadow-xs"></div>
          </div>
        `,
        iconSize: [60, 30],
        iconAnchor: [30, 30]
      });

      const marker = L.marker(coords, { icon: taskIcon });

      // Create rich popup content
      const popupHtml = `
        <div style="font-family: system-ui, -apple-system, sans-serif; padding: 6px; width: 220px;">
          <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #f1f5f9; padding-bottom: 6px; margin-bottom: 6px;">
            <span style="font-family: monospace; font-size: 11px; font-weight: 800; color: #4f46e5;">${order.order_number}</span>
            <span style="font-size: 10px; font-weight: 800; text-transform: uppercase; background: #e0e7ff; color: #3730a3; padding: 2px 6px; border-radius: 4px;">${statusLabel}</span>
          </div>

          <div style="font-size: 13px; font-weight: 800; color: #0f172a;">${order.device_brand} ${order.device_model}</div>
          <div style="font-size: 11px; color: #64748b; margin-top: 2px;">${order.device_storage || 'Standard Storage'}</div>

          <div style="margin-top: 8px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 6px;">
            <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 700;">Pickup Address</div>
            <div style="font-size: 11px; font-weight: 600; color: #1e293b; margin-top: 1px;">${order.pickup_address}</div>
            <div style="font-size: 10px; color: #4f46e5; font-weight: 700; margin-top: 2px;">Seller: ${order.seller_name}</div>
          </div>

          <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 8px; padding-top: 4px;">
            <div>
              <div style="font-size: 9px; color: #64748b; text-transform: uppercase; font-weight: 700;">Doorstep Payout</div>
              <div style="font-size: 16px; font-weight: 900; font-family: monospace; color: #059669;">$${order.final_payout}</div>
            </div>
            <button
              id="btn-select-order-${order.id}"
              style="background: #4f46e5; color: white; border: none; padding: 6px 12px; border-radius: 6px; font-size: 11px; font-weight: 800; cursor: pointer; text-transform: uppercase; letter-spacing: 0.5px;"
            >
              Focus Task
            </button>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);

      // On popup open, attach event listener to the "Focus Task" button
      marker.on('popupopen', () => {
        const btn = document.getElementById(`btn-select-order-${order.id}`);
        if (btn) {
          btn.onclick = () => {
            onSelectOrder(order);
          };
        }
      });

      // On marker click, trigger onSelectOrder directly
      marker.on('click', () => {
        onSelectOrder(order);
      });

      markersLayer.addLayer(marker);
    });

    // Auto fit bounds if we have orders
    if (filteredOrders.length > 0) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 });
    }
  }, [filteredOrders, selectedOrder, onSelectOrder, driverPos]);

  // Recenter map to fit driver position and all tasks
  const handleRecenter = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (filteredOrders.length === 0) {
      map.setView(driverPos, 11);
      return;
    }
    const bounds = L.latLngBounds([driverPos]);
    filteredOrders.forEach((o, idx) => {
      bounds.extend(getOrderCoordinates(o, idx));
    });
    map.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col transition-all">
      
      {/* MAP CONTROL BAR */}
      <div className="p-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-600/30 border border-indigo-400/40 flex items-center justify-center text-indigo-400">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-white">
                Territory Dispatch Radar Map
              </h4>
              <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px] font-mono font-bold border border-indigo-500/30">
                {driverUser.zones?.[0] || 'Utah Corridor'}
              </span>
            </div>
            <p className="text-[10px] text-slate-400">
              Interactive pick-up tasks & live courier coverage radius
            </p>
          </div>
        </div>

        {/* STATS BADGES */}
        <div className="hidden sm:flex items-center gap-2 text-xs">
          <div className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 flex items-center gap-1.5 font-mono">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Active Tasks: <strong className="text-white">{filteredOrders.length}</strong></span>
          </div>
          <div className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 flex items-center gap-1.5 font-mono">
            <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
            <span>Territory Value: <strong className="text-emerald-400">${totalMapPayout.toLocaleString()}</strong></span>
          </div>
        </div>

        {/* MAP ACTIONS */}
        <div className="flex items-center gap-2">
          {/* Status Filter Dropdown */}
          <div className="flex items-center gap-1 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-[11px]">
            <Filter className="w-3 h-3 text-slate-400" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-transparent text-slate-200 text-xs font-bold focus:outline-none cursor-pointer"
            >
              <option value="all" className="bg-slate-900 text-slate-200">All Tasks ({orders.length})</option>
              <option value="active" className="bg-slate-900 text-slate-200">En Route / Active</option>
              <option value="arrived" className="bg-slate-900 text-slate-200">Arrived at Door</option>
              <option value="verified" className="bg-slate-900 text-slate-200">Completed</option>
            </select>
          </div>

          <button
            onClick={handleRecenter}
            className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1"
            title="Fit map bounds to active tasks and courier location"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden md:inline text-[11px]">Fit Radar</span>
          </button>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all border border-slate-700"
            title={isExpanded ? 'Compress Map' : 'Expand Map'}
          >
            {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* LEAFLET MAP CONTAINER */}
      <div className="relative w-full">
        <div
          ref={mapContainerRef}
          className={`w-full transition-all duration-300 z-0 ${
            isExpanded ? 'h-[480px]' : 'h-[280px] sm:h-[320px]'
          }`}
        />

        {/* MAP OVERLAY LEGEND */}
        <div className="absolute bottom-3 left-3 z-[1000] bg-white/90 backdrop-blur-md border border-slate-200/80 p-2 rounded-xl shadow-md text-[10px] space-y-1 text-slate-800">
          <div className="font-extrabold uppercase tracking-wider text-slate-500 text-[9px] border-b border-slate-200 pb-1 mb-1">
            Territory Legend
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-900 border border-indigo-400 inline-block"></span>
            <span className="font-semibold text-slate-700">Driver Vehicle (Live)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 inline-block"></span>
            <span className="font-semibold text-slate-700">Pickup Task Pin</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 border-b-2 border-dashed border-indigo-500 inline-block"></span>
            <span className="font-semibold text-slate-700">70-Mi Coverage Perimeter</span>
          </div>
        </div>

        {/* SELECTED TASK QUICK FLOATING CARD */}
        {selectedOrder && (
          <div className="absolute top-3 left-3 right-3 sm:right-auto sm:max-w-xs z-[1000] bg-slate-900/95 text-white backdrop-blur-md p-3 rounded-xl border border-indigo-500/40 shadow-xl space-y-1.5 animate-slide-up">
            <div className="flex items-center justify-between text-[10px] font-mono text-indigo-300 border-b border-slate-800 pb-1">
              <span className="font-bold flex items-center gap-1">
                <Navigation className="w-3 h-3 text-indigo-400" />
                <span>Focused Dispatch</span>
              </span>
              <span className="font-bold text-emerald-400 font-mono">${selectedOrder.final_payout}</span>
            </div>
            <div className="text-xs font-bold truncate">
              {selectedOrder.device_brand} {selectedOrder.device_model}
            </div>
            <div className="text-[11px] text-slate-300 truncate flex items-center gap-1">
              <MapPin className="w-3 h-3 text-indigo-400 shrink-0" />
              <span>{selectedOrder.pickup_address}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
