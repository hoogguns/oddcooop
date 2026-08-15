import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  MapPin,
  Globe,
  Truck,
  CheckCircle2,
  Sparkles,
  Info,
  Building2,
  ShieldCheck,
  Zap,
  TrendingUp,
  Sliders,
  Compass
} from 'lucide-react';
import { Tenant, TerritoryDemographics } from '../types.js';
import { checkZipServiceability } from '../lib/api.js';
import { getTerritoryDemographics } from '../lib/zipDemographics.js';

interface SurroundingCity {
  name: string;
  lat: number;
  lng: number;
  pop: number;
  distMiles: number;
  hubZip: string;
  type: 'major' | 'suburb' | 'town';
}

interface UnclaimedExpansionHub {
  city: string;
  zip: string;
  lat: number;
  lng: number;
  region: string;
}

const UNCLAIMED_EXPANSION_HUBS: UnclaimedExpansionHub[] = [
  { city: 'Denver', zip: '80202', lat: 39.7392, lng: -104.9903, region: 'Colorado Metro Corridor' },
  { city: 'Phoenix', zip: '85001', lat: 33.4484, lng: -112.0740, region: 'Arizona Sunbelt Corridor' },
  { city: 'Miami', zip: '33101', lat: 25.7617, lng: -80.1918, region: 'South Florida Coast Corridor' },
  { city: 'Seattle', zip: '98101', lat: 47.6062, lng: -122.3321, region: 'Pacific Northwest Corridor' },
  { city: 'Chicago', zip: '60601', lat: 41.8781, lng: -87.6298, region: 'Greater Midwest Corridor' },
  { city: 'Dallas', zip: '75201', lat: 32.7767, lng: -96.7970, region: 'North Texas DFW Corridor' }
];

const LOCAL_SURROUNDING_CITIES: SurroundingCity[] = [
  // 84405 Ogden / Wasatch Front Metro Cluster
  { name: 'Ogden (84405 Hub)', lat: 41.1874, lng: -111.9750, pop: 87000, distMiles: 0, hubZip: '84405', type: 'major' },
  { name: 'West Haven', lat: 41.218, lng: -112.038, pop: 23000, distMiles: 4.2, hubZip: '84405', type: 'suburb' },
  { name: 'Riverdale', lat: 41.176, lng: -111.990, pop: 9200, distMiles: 3.1, hubZip: '84405', type: 'suburb' },
  { name: 'Roy', lat: 41.168, lng: -112.029, pop: 39000, distMiles: 4.8, hubZip: '84405', type: 'suburb' },
  { name: 'South Ogden', lat: 41.189, lng: -111.954, pop: 17500, distMiles: 2.1, hubZip: '84405', type: 'suburb' },
  { name: 'Washington Terrace', lat: 41.178, lng: -111.977, pop: 9300, distMiles: 1.8, hubZip: '84405', type: 'suburb' },
  { name: 'North Ogden', lat: 41.306, lng: -111.961, pop: 21000, distMiles: 6.5, hubZip: '84405', type: 'suburb' },
  { name: 'Clearfield', lat: 41.114, lng: -112.023, pop: 33000, distMiles: 8.5, hubZip: '84405', type: 'suburb' },
  { name: 'Clinton', lat: 41.144, lng: -112.062, pop: 23000, distMiles: 7.8, hubZip: '84405', type: 'suburb' },
  { name: 'Syracuse', lat: 41.089, lng: -112.065, pop: 33000, distMiles: 10.2, hubZip: '84405', type: 'suburb' },
  { name: 'Layton', lat: 41.060, lng: -111.971, pop: 82000, distMiles: 11.5, hubZip: '84405', type: 'major' },
  { name: 'Kaysville', lat: 41.035, lng: -111.938, pop: 32000, distMiles: 13.8, hubZip: '84405', type: 'suburb' },
  { name: 'Farmington', lat: 40.981, lng: -111.887, pop: 25000, distMiles: 17.1, hubZip: '84405', type: 'suburb' },
  { name: 'Bountiful', lat: 40.889, lng: -111.880, pop: 45000, distMiles: 23.5, hubZip: '84405', type: 'suburb' },
  { name: 'Salt Lake City', lat: 40.760, lng: -111.891, pop: 200000, distMiles: 32.4, hubZip: '84405', type: 'major' },
  { name: 'Sandy', lat: 40.571, lng: -111.859, pop: 96000, distMiles: 45.1, hubZip: '84405', type: 'suburb' },
  { name: 'West Jordan', lat: 40.609, lng: -111.939, pop: 116000, distMiles: 42.8, hubZip: '84405', type: 'suburb' },
  { name: 'Draper', lat: 40.525, lng: -111.863, pop: 51000, distMiles: 48.5, hubZip: '84405', type: 'suburb' },
  { name: 'Lehi', lat: 40.391, lng: -111.850, pop: 80000, distMiles: 58.2, hubZip: '84405', type: 'suburb' },
  { name: 'Provo / Orem', lat: 40.233, lng: -111.658, pop: 210000, distMiles: 68.5, hubZip: '84405', type: 'major' },
  { name: 'Brigham City', lat: 41.510, lng: -112.015, pop: 200000, distMiles: 22.8, hubZip: '84405', type: 'town' },
  { name: 'Park City', lat: 40.646, lng: -111.498, pop: 8500, distMiles: 42.1, hubZip: '84405', type: 'town' },

  // Austin Metro Cluster
  { name: 'Austin Downtown', lat: 30.2672, lng: -97.7431, pop: 975000, distMiles: 0, hubZip: '78701', type: 'major' },
  { name: 'Round Rock', lat: 30.5083, lng: -97.6789, pop: 128000, distMiles: 17.2, hubZip: '78701', type: 'suburb' },
  { name: 'Cedar Park', lat: 30.5052, lng: -97.8203, pop: 78000, distMiles: 18.5, hubZip: '78701', type: 'suburb' },
  { name: 'Pflugerville', lat: 30.4394, lng: -97.6200, pop: 65000, distMiles: 14.1, hubZip: '78701', type: 'suburb' },
  { name: 'Georgetown', lat: 30.6333, lng: -97.6772, pop: 75000, distMiles: 26.4, hubZip: '78701', type: 'suburb' },
  { name: 'San Marcos', lat: 29.8833, lng: -97.9414, pop: 67000, distMiles: 31.0, hubZip: '78701', type: 'suburb' },

  // Denver Metro Cluster
  { name: 'Denver Downtown', lat: 39.7392, lng: -104.9903, pop: 715000, distMiles: 0, hubZip: '80202', type: 'major' },
  { name: 'Boulder', lat: 40.0150, lng: -105.2705, pop: 108000, distMiles: 28.5, hubZip: '80202', type: 'suburb' },
  { name: 'Aurora', lat: 39.7294, lng: -104.8319, pop: 386000, distMiles: 9.8, hubZip: '80202', type: 'suburb' },
  { name: 'Lakewood', lat: 39.7047, lng: -105.0814, pop: 156000, distMiles: 6.2, hubZip: '80202', type: 'suburb' },
  { name: 'Fort Collins', lat: 40.5853, lng: -105.0844, pop: 170000, distMiles: 64.0, hubZip: '80202', type: 'major' },

  // DFW Metro Cluster
  { name: 'Dallas Central', lat: 32.7767, lng: -96.7970, pop: 1300000, distMiles: 0, hubZip: '75201', type: 'major' },
  { name: 'Fort Worth', lat: 32.7555, lng: -97.3308, pop: 935000, distMiles: 32.0, hubZip: '75201', type: 'major' },
  { name: 'Arlington', lat: 32.7357, lng: -97.1081, pop: 398000, distMiles: 19.5, hubZip: '75201', type: 'suburb' },
  { name: 'Plano', lat: 33.0198, lng: -96.6989, pop: 285000, distMiles: 18.2, hubZip: '75201', type: 'suburb' },
  { name: 'Frisco', lat: 33.1507, lng: -96.8236, pop: 200000, distMiles: 27.5, hubZip: '75201', type: 'suburb' }
];

interface UsaLeafletMapProps {
  coops: Tenant[];
  appMode: 'live' | 'demo';
  onToggleMode: (mode: 'live' | 'demo') => void;
  onSelectCoop?: (coop: Tenant) => void;
  onClaimTerritory?: (zip: string) => void;
}

export const UsaLeafletMap: React.FC<UsaLeafletMapProps> = ({
  coops,
  appMode,
  onToggleMode,
  onSelectCoop,
  onClaimTerritory
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const layersGroupRef = useRef<L.LayerGroup | null>(null);

  const [currentZoom, setCurrentZoom] = useState<number>(4);
  const [mapZipInput, setMapZipInput] = useState<string>('');
  const [isSearchingZip, setIsSearchingZip] = useState<boolean>(false);
  const [zipResult, setZipResult] = useState<any | null>(null);
  const [selectedHub, setSelectedHub] = useState<Tenant | null>(null);

  // Default focus center: contiguous USA
  const US_CENTER: [number, number] = [39.8283, -98.5795];
  const OGDEN_CENTER: [number, number] = [41.1874, -111.9750]; // 84405 OddCoop Founder Hub

  // Initialize Leaflet map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!leafletMapRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: OGDEN_CENTER,
        zoom: 5,
        minZoom: 3,
        maxZoom: 16,
        zoomControl: false,
        attributionControl: false
      });

      // CartoDB Voyager Clean Vector Tile Layer
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
        subdomains: 'abcd'
      }).addTo(map);

      // Create overlay layer group
      const layerGroup = L.layerGroup().addTo(map);
      layersGroupRef.current = layerGroup;

      // Track zoom level changes for semantic rendering
      map.on('zoomend', () => {
        setCurrentZoom(map.getZoom());
      });

      leafletMapRef.current = map;
    }

    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, []);

  // Update Map Overlays whenever `coops`, `appMode`, or `currentZoom` changes
  useEffect(() => {
    const map = leafletMapRef.current;
    const layerGroup = layersGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    // 1. Draw 70-Mile Territory Radius Circles & Hub Markers for Active & Claimed Tenants
    coops.forEach((tenant) => {
      const isOddCoop = tenant.code === 'oddcoop' || tenant.id === 'coop_master';
      const isActive = isOddCoop || tenant.status === 'active';
      const isPending = tenant.status === 'pending';
      const lat = tenant.center_lat || (isOddCoop ? 41.1874 : 40.7608);
      const lng = tenant.center_lng || (isOddCoop ? -111.9750 : -111.8910);
      const hubZip = tenant.hub_zip || (isOddCoop ? '84405' : '84101');
      const brandColor = tenant.brand_color || (isOddCoop ? '#4F46E5' : '#06B6D4');

      // 70 miles in meters = 112,654 meters
      const radiusMeters = 112654;

      if (isActive) {
        // CLAIMED ACTIVE CO-OP TERRITORY (Rendered in Blue / Brand Color with 70-Mile Radius)
        const circle = L.circle([lat, lng], {
          radius: radiusMeters,
          color: brandColor,
          fillColor: brandColor,
          fillOpacity: 0.18,
          weight: 2.5,
          dashArray: isOddCoop ? '8, 6' : undefined
        });

        const shortName = tenant.company || tenant.name.split(' - ')[0] || `Hub ${hubZip}`;

        const iconHtml = `
          <div class="relative flex items-center justify-center">
            ${isOddCoop ? '<div class="absolute -inset-2 rounded-full bg-indigo-500/30 animate-ping"></div>' : ''}
            <div class="relative bg-slate-900 text-white border-2 px-3 py-1 rounded-full text-xs font-black shadow-xl flex items-center gap-1.5 whitespace-nowrap cursor-pointer hover:scale-110 transition-transform" style="border-color: ${brandColor}">
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>${shortName} (${hubZip})</span>
            </div>
          </div>
        `;

        const markerIcon = L.divIcon({
          html: iconHtml,
          className: 'custom-hub-marker',
          iconSize: [180, 36],
          iconAnchor: [90, 18]
        });

        const marker = L.marker([lat, lng], { icon: markerIcon });
        marker.on('click', () => {
          setSelectedHub(tenant);
          if (onSelectCoop) onSelectCoop(tenant);
        });

        circle.addTo(layerGroup);
        marker.addTo(layerGroup);
      } else if (isPending) {
        // PENDING APPROVAL HUB
        const circle = L.circle([lat, lng], {
          radius: radiusMeters,
          color: '#EAB308',
          fillColor: '#FACC15',
          fillOpacity: 0.12,
          weight: 2,
          dashArray: '6, 6'
        });

        const iconHtml = `
          <div class="relative bg-slate-900 text-yellow-300 border border-yellow-500 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer hover:scale-105 transition-transform">
            <span class="w-2 h-2 rounded-full bg-yellow-400 animate-pulse"></span>
            <span>Pending Hub (${hubZip})</span>
          </div>
        `;

        const markerIcon = L.divIcon({
          html: iconHtml,
          className: 'custom-pending-marker',
          iconSize: [140, 30],
          iconAnchor: [70, 15]
        });

        const marker = L.marker([lat, lng], { icon: markerIcon });
        marker.on('click', () => {
          setSelectedHub(tenant);
          if (onSelectCoop) onSelectCoop(tenant);
        });

        circle.addTo(layerGroup);
        marker.addTo(layerGroup);
      } else {
        // UNCLAIMED / OPEN TERRITORY IN TENANTS LIST
        const circle = L.circle([lat, lng], {
          radius: radiusMeters,
          color: '#D97706',
          fillColor: '#F59E0B',
          fillOpacity: 0.08,
          weight: 1.5,
          dashArray: '5, 5'
        });

        const iconHtml = `
          <div class="relative bg-slate-900/95 text-amber-300 border border-amber-500 px-2.5 py-1 rounded-full text-[10px] font-bold shadow-md flex items-center gap-1 cursor-pointer hover:bg-amber-600 hover:text-white transition-all whitespace-nowrap">
            <span>Open Territory (${hubZip})</span>
            <span class="bg-amber-500/20 px-1 rounded text-[9px] font-black">Claim</span>
          </div>
        `;

        const markerIcon = L.divIcon({
          html: iconHtml,
          className: 'custom-open-marker',
          iconSize: [140, 28],
          iconAnchor: [70, 14]
        });

        const marker = L.marker([lat, lng], { icon: markerIcon });
        marker.on('click', () => {
          setSelectedHub(tenant);
          if (onClaimTerritory) onClaimTerritory(hubZip);
        });

        circle.addTo(layerGroup);
        marker.addTo(layerGroup);
      }
    });

    // 2. Render Open Unclaimed Expansion Hubs
    const claimedZips = new Set(coops.map((c) => c.hub_zip));
    UNCLAIMED_EXPANSION_HUBS.forEach((openHub) => {
      if (!claimedZips.has(openHub.zip)) {
        const circle = L.circle([openHub.lat, openHub.lng], {
          radius: 112654,
          color: '#D97706',
          fillColor: '#F59E0B',
          fillOpacity: 0.08,
          weight: 1.5,
          dashArray: '5, 5'
        });

        const iconHtml = `
          <div class="relative bg-slate-900/95 text-amber-300 border border-amber-500/80 px-2.5 py-1 rounded-full text-[10px] font-bold shadow-md flex items-center gap-1 cursor-pointer hover:bg-amber-600 hover:text-white transition-all whitespace-nowrap">
            <span>Open Territory (${openHub.city} ${openHub.zip})</span>
            <span class="bg-amber-500/20 px-1 rounded text-[9px] font-black">Claim</span>
          </div>
        `;

        const markerIcon = L.divIcon({
          html: iconHtml,
          className: 'custom-open-marker',
          iconSize: [170, 28],
          iconAnchor: [85, 14]
        });

        const marker = L.marker([openHub.lat, openHub.lng], { icon: markerIcon });
        marker.on('click', () => {
          if (onClaimTerritory) onClaimTerritory(openHub.zip);
        });

        circle.addTo(layerGroup);
        marker.addTo(layerGroup);
      }
    });

    // 2. Semantic Zoom Level Rendering for Cities/Towns
    if (currentZoom >= 8) {
      // High Zoom (>= 8): Render local surrounding towns & cities in zone
      LOCAL_SURROUNDING_CITIES.forEach((city) => {
        // Only render if within active radius or visible bounds
        const cityIconHtml = `
          <div class="flex items-center gap-1 bg-white/90 backdrop-blur-xs text-slate-800 px-1.5 py-0.5 rounded border border-slate-300 text-[10px] font-mono shadow-xs hover:bg-indigo-600 hover:text-white transition-colors cursor-pointer">
            <span class="w-1.5 h-1.5 rounded-full ${city.distMiles === 0 ? 'bg-indigo-600' : 'bg-emerald-500'}"></span>
            <span class="font-bold">${city.name}</span>
            <span class="text-[9px] opacity-70">(${city.distMiles}m)</span>
          </div>
        `;

        const cityMarkerIcon = L.divIcon({
          html: cityIconHtml,
          className: 'city-suburb-marker',
          iconSize: [110, 22],
          iconAnchor: [55, 11]
        });

        const cityMarker = L.marker([city.lat, city.lng], { icon: cityMarkerIcon });
        cityMarker.bindTooltip(
          `<strong>${city.name}</strong><br/>Pop: ${city.pop.toLocaleString()}<br/>Distance to 84405 Hub: ${city.distMiles} mi<br/>1-Hr Doorstep Courier Active`,
          { direction: 'top', className: 'custom-tooltip' }
        );

        cityMarker.addTo(layerGroup);
      });
    }
  }, [coops, appMode, currentZoom]);

  // Controls Handlers
  const handleZoomIn = () => leafletMapRef.current?.zoomIn();
  const handleZoomOut = () => leafletMapRef.current?.zoomOut();
  const handleFitUsa = () => {
    leafletMapRef.current?.flyTo(US_CENTER, 4, { duration: 1.2 });
    setZipResult(null);
  };
  const handleFocusOgden = () => {
    leafletMapRef.current?.flyTo(OGDEN_CENTER, 10, { duration: 1.2 });
  };

  const handleZipSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapZipInput.trim()) return;

    const cleanZip = mapZipInput.trim().slice(0, 5);
    setIsSearchingZip(true);
    try {
      const { result } = await checkZipServiceability(cleanZip);

      // Pan map directly to location
      if (result.lat && result.lng && result.lat !== 0) {
        leafletMapRef.current?.flyTo([result.lat, result.lng], 10, { duration: 1.2 });

        // Add search pin on map
        if (layersGroupRef.current) {
          const pinIcon = L.divIcon({
            html: `
              <div class="relative flex items-center justify-center">
                <div class="absolute -inset-3 rounded-full bg-emerald-500/30 animate-ping"></div>
                <div class="bg-emerald-600 text-white font-extrabold text-xs px-2.5 py-1 rounded-full shadow-2xl border-2 border-white flex items-center gap-1">
                  <span>📍 ${cleanZip} (${result.city})</span>
                </div>
              </div>
            `,
            className: 'search-zip-marker',
            iconSize: [140, 32],
            iconAnchor: [70, 16]
          });

          L.marker([result.lat, result.lng], { icon: pinIcon }).addTo(layersGroupRef.current);
        }
      }

      setZipResult(result);
    } catch (err) {
      console.error('ZIP lookup failed:', err);
    } finally {
      setIsSearchingZip(false);
    }
  };

  // Dynamic calculation of active co-op partners and their respective territory populations
  const activePartners = coops.filter(
    (c) => c.status === 'active' || c.code === 'oddcoop' || c.id === 'coop_master'
  );

  const activePopulationSum = activePartners.reduce((acc, partner) => {
    const hubZip = partner.hub_zip || '84405';
    const demo = getTerritoryDemographics(hubZip);
    return acc + demo.territory_population;
  }, 0);

  const allNetworkPopulationSum = coops.reduce((acc, partner) => {
    const hubZip = partner.hub_zip || '84405';
    const demo = getTerritoryDemographics(hubZip);
    return acc + demo.territory_population;
  }, 0);

  const totalCoveredPopulation = appMode === 'live' ? activePopulationSum : allNetworkPopulationSum;
  const activeHubsCount = appMode === 'live' ? activePartners.length : coops.length;

  const partnerBreakdownList = activePartners.map((p) => {
    const hubZip = p.hub_zip || '84405';
    const demo = getTerritoryDemographics(hubZip);
    const shortName = p.company || p.name;
    const city = p.market?.split(',')[0] || p.market || p.hub_zip;
    return {
      id: p.id,
      name: shortName,
      city,
      zip: hubZip,
      pop: demo.territory_population
    };
  });

  return (
    <div className="space-y-4">
      {/* MAP HEADER CONTROLS & MODE TOGGLE */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <Globe className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
              <span>Interactive USA Co-op Territory Map</span>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-700">
                Leaflet Multi-Level Zoom
              </span>
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Real-time interactive Leaflet vector map displaying 70-mile territory corridors across the USA. Zoom in to inspect surrounding towns and zone density; zoom out for national hub distribution.
          </p>
        </div>

        {/* MODE SELECTOR TOGGLE (LIVE LAUNCH vs DEMO SHOWCASE) */}
        <div className="flex flex-wrap items-center gap-3 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
          <button
            onClick={() => onToggleMode('live')}
            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition-all flex items-center gap-2 ${
              appMode === 'live'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 ring-1 ring-indigo-400'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>🟢 Live Production (84405 Only)</span>
          </button>

          <button
            onClick={() => onToggleMode('demo')}
            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition-all flex items-center gap-2 ${
              appMode === 'demo'
                ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-600/30 ring-1 ring-cyan-400'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
            <span>🧪 Marketing Demo Showcase</span>
          </button>
        </div>
      </div>

      {/* MAP CANVAS CONTAINER WITH FLOATING OVERLAYS */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-2xl h-[620px]">
        {/* LEAFLET MAP ELEMENT */}
        <div ref={mapContainerRef} className="w-full h-full z-0" />

        {/* TOP LEFT FLOATING MAP NAVIGATION & ZIP SEARCH */}
        <div className="absolute top-4 left-4 z-10 flex flex-col gap-2 max-w-sm">
          <form onSubmit={handleZipSearch} className="flex items-center gap-1.5 bg-slate-900/95 backdrop-blur-md p-2 rounded-xl border border-slate-800 shadow-2xl">
            <div className="relative">
              <input
                type="text"
                maxLength={5}
                placeholder="Enter ZIP (e.g. 84405)"
                value={mapZipInput}
                onChange={(e) => setMapZipInput(e.target.value.replace(/\D/g, ''))}
                className="w-36 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono font-bold text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={isSearchingZip}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs transition-all uppercase tracking-wider shadow-md disabled:opacity-50"
            >
              {isSearchingZip ? 'Searching...' : 'Locate ZIP'}
            </button>
          </form>

          {/* QUICK TARGET BUTTONS */}
          <div className="flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md p-1.5 rounded-xl border border-slate-800 shadow-xl">
            <button
              onClick={handleFocusOgden}
              className="px-2.5 py-1 rounded-lg bg-indigo-950/80 hover:bg-indigo-900 text-indigo-300 border border-indigo-700/80 text-[10px] font-black uppercase tracking-wider flex items-center gap-1"
            >
              <Zap className="w-3 h-3 text-indigo-400" />
              <span>Focus 84405 Hub</span>
            </button>
            <button
              onClick={handleFitUsa}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1"
            >
              <Compass className="w-3 h-3 text-slate-400" />
              <span>Fit USA</span>
            </button>
          </div>
        </div>

        {/* TOP RIGHT MAP ZOOM CONTROLS */}
        <div className="absolute top-4 right-4 z-10 flex flex-col gap-1.5 bg-slate-900/95 backdrop-blur-md p-1.5 rounded-xl border border-slate-800 shadow-2xl">
          <button
            onClick={handleZoomIn}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-all"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={handleZoomOut}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-all"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <div className="text-[9px] font-mono font-bold text-slate-400 text-center py-1 border-t border-slate-800">
            Z:{currentZoom}
          </div>
        </div>

        {/* BOTTOM LEFT SEMANTIC ZOOM STATUS BADGE */}
        <div className="absolute bottom-4 left-4 z-10 bg-slate-900/95 backdrop-blur-md border border-slate-800 text-white px-3 py-2 rounded-xl text-xs space-y-1 shadow-2xl max-w-xs">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1">
            <span className="text-[10px] font-extrabold text-indigo-400 uppercase tracking-widest flex items-center gap-1">
              <Sliders className="w-3 h-3 text-indigo-400" />
              Semantic Detail Level
            </span>
            <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950/80 px-1.5 py-0.5 rounded border border-cyan-800">
              {currentZoom <= 5 ? 'National View' : currentZoom <= 8 ? 'Regional View' : 'Granular Zone View'}
            </span>
          </div>
          <p className="text-[10px] text-slate-400">
            {currentZoom <= 5
              ? 'Showing major metropolitan hubs and 70-mile territory corridors.'
              : currentZoom <= 8
              ? 'Showing state regional hub boundaries and distance vectors.'
              : 'Showing surrounding cities, local towns, and doorstep courier coverage.'}
          </p>
        </div>

        {/* BOTTOM RIGHT ZIP SERVICEABILITY POPUP CARD */}
        {zipResult && (
          <div className="absolute bottom-4 right-4 z-10 bg-slate-950 border-2 border-indigo-600 text-white p-4 rounded-2xl shadow-2xl max-w-sm font-mono space-y-2 animate-slide-up">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-400" />
                <span className="font-extrabold text-sm text-white">ZIP {zipResult.seller_zip} ({zipResult.city}, {zipResult.state})</span>
              </div>
              <button onClick={() => setZipResult(null)} className="text-slate-400 hover:text-white text-xs font-bold">✕</button>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Doorstep Courier Status:</span>
                <strong className={zipResult.is_served ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
                  {zipResult.is_served ? '🟢 1-Hr Courier Active' : '🟡 Mail-In Buyback'}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Servicing Hub:</span>
                <strong className="text-indigo-300">{zipResult.servicing_coop_name || 'OddCoop Ogden 84405'}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Distance to Hub:</span>
                <strong className="text-white">{zipResult.distance_miles} miles</strong>
              </div>
              {zipResult.demographics && (
                <div className="border-t border-slate-800/80 pt-1.5 mt-1 space-y-1 text-[11px]">
                  <div className="flex justify-between text-slate-300">
                    <span>70-Mi Population:</span>
                    <strong className="text-cyan-300">{zipResult.demographics.territory_population.toLocaleString()}</strong>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Est. Monthly Buybacks:</span>
                    <strong className="text-emerald-400">~{zipResult.demographics.monthly_tradein_devices_est.toLocaleString()} Devs / Mo</strong>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Est. Monthly Co-Op Margin:</span>
                    <strong className="text-emerald-300 font-black">${zipResult.demographics.monthly_coop_profit_est.toLocaleString()} / Mo</strong>
                  </div>
                </div>
              )}
            </div>

            {!zipResult.is_served && onClaimTerritory && (
              <button
                onClick={() => onClaimTerritory(zipResult.seller_zip)}
                className="w-full mt-2 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition-all uppercase tracking-wider shadow-lg"
              >
                Claim Territory for ZIP {zipResult.seller_zip}
              </button>
            )}
          </div>
        )}
      </div>

      {/* FOOTER DEMOGRAPHIC & NETWORK STATUS OVERVIEW */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-1">
          <div className="flex items-center gap-2 text-indigo-600 font-extrabold text-xs uppercase tracking-wider">
            <Building2 className="w-4 h-4" />
            <span>Active Live Network</span>
          </div>
          <div className="text-lg font-black text-slate-900">
            {appMode === 'live' ? `${activeHubsCount} Active Co-Op Hubs` : `${coops.length} Demo Network Hubs`}
          </div>
          <p className="text-xs text-slate-500">
            {appMode === 'live'
              ? 'Same-day payment hubs operating across Ogden, Salt Lake City, and Austin corridors.'
              : 'Multi-region demonstration network for partner onboarding & pitches.'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-600 font-extrabold text-xs uppercase tracking-wider">
              <TrendingUp className="w-4 h-4" />
              <span>Same-Day Payout Coverage</span>
            </div>
            <span className="text-[10px] font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
              {activePartners.length} Active Corridors
            </span>
          </div>
          <div className="text-lg font-black text-slate-900">
            {totalCoveredPopulation.toLocaleString()} Residents Covered
          </div>
          <p className="text-xs text-slate-500">
            Combined 70-mile doorstep payment population across active partner hubs:
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {partnerBreakdownList.map((item) => (
              <span
                key={item.id}
                className="inline-flex items-center gap-1 text-[11px] font-mono font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded-md border border-slate-200"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                <span>{item.city} ({item.zip}): {(item.pop / 1000000).toFixed(2)}M</span>
              </span>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-1">
          <div className="flex items-center gap-2 text-cyan-600 font-extrabold text-xs uppercase tracking-wider">
            <Truck className="w-4 h-4" />
            <span>Mandatory Pickup Policy</span>
          </div>
          <div className="text-lg font-black text-slate-900">
            70-Mile Radius Guarantee
          </div>
          <p className="text-xs text-slate-500">
            Every co-op partner gets zero courier surcharge within their assigned 70-mile corridor.
          </p>
        </div>
      </div>
    </div>
  );
};
