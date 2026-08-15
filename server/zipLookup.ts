/**
 * ZIP Code lookup database and 1-hour drive radius calculation engine
 */

import { TerritoryDemographics } from '../src/types.js';
import { getTerritoryDemographics } from '../src/lib/zipDemographics.js';

export interface ZipLocation {
  zip: string;
  city: string;
  state: string;
  lat: number;
  lng: number;
}

// Comprehensive database of US ZIP codes for key metro corridors & surrounding cities
const ZIP_DATABASE: Record<string, ZipLocation> = {
  // New Jersey & Pennsylvania Metro Area
  '08083': { zip: '08083', city: 'Sicklerville / Swedesboro', state: 'NJ', lat: 39.7890, lng: -74.9800 },
  '08085': { zip: '08085', city: 'Swedesboro', state: 'NJ', lat: 39.7476, lng: -75.3105 },
  '08002': { zip: '08002', city: 'Cherry Hill', state: 'NJ', lat: 39.9268, lng: -75.0249 },
  '08003': { zip: '08003', city: 'Cherry Hill', state: 'NJ', lat: 39.8970, lng: -74.9863 },
  '08102': { zip: '08102', city: 'Camden', state: 'NJ', lat: 39.9448, lng: -75.1199 },
  '19102': { zip: '19102', city: 'Philadelphia', state: 'PA', lat: 39.9526, lng: -75.1652 },
  '19104': { zip: '19104', city: 'Philadelphia', state: 'PA', lat: 39.9575, lng: -75.1931 },

  // Utah - Wasatch Front (Ogden -> Salt Lake -> Provo corridor)
  '84101': { zip: '84101', city: 'Salt Lake City', state: 'UT', lat: 40.7608, lng: -111.8910 },
  '84102': { zip: '84102', city: 'Salt Lake City', state: 'UT', lat: 40.7589, lng: -111.8680 },
  '84103': { zip: '84103', city: 'Salt Lake City', state: 'UT', lat: 40.7850, lng: -111.8620 },
  '84105': { zip: '84105', city: 'Salt Lake City', state: 'UT', lat: 40.7360, lng: -111.8630 },
  '84106': { zip: '84106', city: 'Salt Lake City', state: 'UT', lat: 40.7070, lng: -111.8590 },
  '84107': { zip: '84107', city: 'Murray', state: 'UT', lat: 40.6670, lng: -111.8870 },
  '84070': { zip: '84070', city: 'Sandy', state: 'UT', lat: 40.5700, lng: -111.8790 },
  '84092': { zip: '84092', city: 'Sandy', state: 'UT', lat: 40.5690, lng: -111.8210 },
  '84047': { zip: '84047', city: 'Midvale', state: 'UT', lat: 40.6120, lng: -111.8980 },
  '84095': { zip: '84095', city: 'South Jordan', state: 'UT', lat: 40.5510, lng: -111.9660 },
  '84003': { zip: '84003', city: 'American Fork', state: 'UT', lat: 40.3850, lng: -111.7890 },
  '84057': { zip: '84057', city: 'Orem', state: 'UT', lat: 40.3010, lng: -111.6960 },
  '84601': { zip: '84601', city: 'Provo', state: 'UT', lat: 40.2338, lng: -111.6585 },
  '84604': { zip: '84604', city: 'Provo', state: 'UT', lat: 40.2640, lng: -111.6530 },
  '84401': { zip: '84401', city: 'Ogden', state: 'UT', lat: 41.2230, lng: -111.9738 },
  '84403': { zip: '84403', city: 'Ogden', state: 'UT', lat: 41.1960, lng: -111.9420 },
  '84015': { zip: '84015', city: 'Clearfield', state: 'UT', lat: 41.1140, lng: -112.0280 },
  '84041': { zip: '84041', city: 'Layton', state: 'UT', lat: 41.0600, lng: -111.9710 },
  '84010': { zip: '84010', city: 'Bountiful', state: 'UT', lat: 40.8890, lng: -111.8800 },
  '84060': { zip: '84060', city: 'Park City', state: 'UT', lat: 40.6460, lng: -111.4980 },

  // Texas - Austin Metro & Corridor
  '78701': { zip: '78701', city: 'Austin', state: 'TX', lat: 30.2672, lng: -97.7431 },
  '78702': { zip: '78702', city: 'Austin', state: 'TX', lat: 30.2630, lng: -97.7180 },
  '78704': { zip: '78704', city: 'Austin', state: 'TX', lat: 30.2440, lng: -97.7650 },
  '78745': { zip: '78745', city: 'Austin', state: 'TX', lat: 30.2070, lng: -97.7940 },
  '78660': { zip: '78660', city: 'Pflugerville', state: 'TX', lat: 30.4390, lng: -97.6200 },
  '78664': { zip: '78664', city: 'Round Rock', state: 'TX', lat: 30.5080, lng: -97.6780 },
  '78613': { zip: '78613', city: 'Cedar Park', state: 'TX', lat: 30.5050, lng: -97.8300 },
  '78666': { zip: '78666', city: 'San Marcos', state: 'TX', lat: 29.8830, lng: -97.9410 },
  '78130': { zip: '78130', city: 'New Braunfels', state: 'TX', lat: 29.7030, lng: -98.1240 },
  '78205': { zip: '78205', city: 'San Antonio', state: 'TX', lat: 29.4241, lng: -98.4936 },

  // Texas - DFW Metro
  '75201': { zip: '75201', city: 'Dallas', state: 'TX', lat: 32.7767, lng: -96.7970 },
  '75204': { zip: '75204', city: 'Dallas', state: 'TX', lat: 32.7980, lng: -96.7870 },
  '75001': { zip: '75001', city: 'Addison', state: 'TX', lat: 32.9610, lng: -96.8290 },
  '75034': { zip: '75034', city: 'Frisco', state: 'TX', lat: 33.1500, lng: -96.8230 },
  '75024': { zip: '75024', city: 'Plano', state: 'TX', lat: 33.0780, lng: -96.8090 },
  '76102': { zip: '76102', city: 'Fort Worth', state: 'TX', lat: 32.7555, lng: -97.3308 },
  '76010': { zip: '76010', city: 'Arlington', state: 'TX', lat: 32.7350, lng: -97.1080 },

  // Colorado - Denver Metro
  '80202': { zip: '80202', city: 'Denver', state: 'CO', lat: 39.7392, lng: -104.9903 },
  '80205': { zip: '80205', city: 'Denver', state: 'CO', lat: 39.7610, lng: -104.9720 },
  '80301': { zip: '80301', city: 'Boulder', state: 'CO', lat: 40.0380, lng: -105.2150 },
  '80014': { zip: '80014', city: 'Aurora', state: 'CO', lat: 39.6640, lng: -104.8290 },
  '80111': { zip: '80111', city: 'Englewood', state: 'CO', lat: 39.6100, lng: -104.8980 },

  // Arizona - Phoenix Metro
  '85001': { zip: '85001', city: 'Phoenix', state: 'AZ', lat: 33.4484, lng: -112.0740 },
  '85251': { zip: '85251', city: 'Scottsdale', state: 'AZ', lat: 33.4940, lng: -111.9260 },
  '85281': { zip: '85281', city: 'Tempe', state: 'AZ', lat: 33.4250, lng: -111.9400 },
  '85201': { zip: '85201', city: 'Mesa', state: 'AZ', lat: 33.4150, lng: -111.8310 },

  // Washington - Seattle Metro
  '98101': { zip: '98101', city: 'Seattle', state: 'WA', lat: 47.6062, lng: -122.3321 },
  '98004': { zip: '98004', city: 'Bellevue', state: 'WA', lat: 47.6100, lng: -122.2010 },
  '98052': { zip: '98052', city: 'Redmond', state: 'WA', lat: 47.6740, lng: -122.1210 },
  '98402': { zip: '98402', city: 'Tacoma', state: 'WA', lat: 47.2529, lng: -122.4443 },

  // Florida - Miami Metro
  '33101': { zip: '33101', city: 'Miami', state: 'FL', lat: 25.7617, lng: -80.1918 },
  '33139': { zip: '33139', city: 'Miami Beach', state: 'FL', lat: 25.7907, lng: -80.1300 },
  '33301': { zip: '33301', city: 'Fort Lauderdale', state: 'FL', lat: 26.1224, lng: -80.1373 },

  // Georgia - Atlanta Metro
  '30301': { zip: '30301', city: 'Atlanta', state: 'GA', lat: 33.7490, lng: -84.3880 },
  '30009': { zip: '30009', city: 'Alpharetta', state: 'GA', lat: 34.0754, lng: -84.2941 },

  // Illinois - Chicago Metro
  '60601': { zip: '60601', city: 'Chicago', state: 'IL', lat: 41.8781, lng: -87.6298 },
  '60540': { zip: '60540', city: 'Naperville', state: 'IL', lat: 41.7729, lng: -88.1535 },

  // California - Los Angeles Metro
  '90012': { zip: '90012', city: 'Los Angeles', state: 'CA', lat: 34.0522, lng: -118.2437 },
  '90401': { zip: '90401', city: 'Santa Monica', state: 'CA', lat: 34.0195, lng: -118.4912 },
  '91101': { zip: '91101', city: 'Pasadena', state: 'CA', lat: 34.1478, lng: -118.1445 },

  // California - San Francisco Bay Area
  '94102': { zip: '94102', city: 'San Francisco', state: 'CA', lat: 37.7749, lng: -122.4194 },
  '95113': { zip: '95113', city: 'San Jose', state: 'CA', lat: 37.3382, lng: -121.8863 },

  // Massachusetts - Boston Metro
  '02108': { zip: '02108', city: 'Boston', state: 'MA', lat: 42.3601, lng: -71.0589 },
  '02138': { zip: '02138', city: 'Cambridge', state: 'MA', lat: 42.3736, lng: -71.1097 },

  // New York - NYC Metro
  '10001': { zip: '10001', city: 'New York', state: 'NY', lat: 40.7128, lng: -74.0060 },
  '11201': { zip: '11201', city: 'Brooklyn', state: 'NY', lat: 40.6925, lng: -73.9903 },

  // Oregon - Portland Metro
  '97201': { zip: '97201', city: 'Portland', state: 'OR', lat: 45.5152, lng: -122.6784 },
  '97005': { zip: '97005', city: 'Beaverton', state: 'OR', lat: 45.4871, lng: -122.8037 },

  // Nevada - Las Vegas Metro
  '89101': { zip: '89101', city: 'Las Vegas', state: 'NV', lat: 36.1699, lng: -115.1398 },
  '89014': { zip: '89014', city: 'Henderson', state: 'NV', lat: 36.0397, lng: -115.0350 }
};

/**
 * Resolve lat/lng and location for any 5-digit US ZIP code
 */
export function lookupZipCode(zip: string): ZipLocation | null {
  const cleanZip = zip.trim().slice(0, 5);
  if (!cleanZip || cleanZip.length < 5) return null;

  if (ZIP_DATABASE[cleanZip]) {
    return ZIP_DATABASE[cleanZip];
  }

  // Fallback hash generator for unknown US zip codes to estimate lat/lng based on ZIP prefix
  const prefix = cleanZip.slice(0, 3);
  let baseLat = 39.8283; // US Geographic Center
  let baseLng = -98.5795;
  let city = `ZIP Zone ${cleanZip}`;
  let state = 'US';

  // State prefix estimation
  if (prefix.startsWith('07') || prefix.startsWith('08')) { baseLat = 40.0; baseLng = -74.5; city = 'New Jersey Region'; state = 'NJ'; }
  else if (prefix.startsWith('15') || prefix.startsWith('16') || prefix.startsWith('17') || prefix.startsWith('18') || prefix.startsWith('19')) { baseLat = 40.2; baseLng = -76.8; city = 'Pennsylvania Region'; state = 'PA'; }
  else if (prefix.startsWith('01') || prefix.startsWith('02')) { baseLat = 42.36; baseLng = -71.06; city = 'Massachusetts Region'; state = 'MA'; }
  else if (prefix.startsWith('06')) { baseLat = 41.60; baseLng = -72.70; city = 'Connecticut Region'; state = 'CT'; }
  else if (prefix.startsWith('10') || prefix.startsWith('11') || prefix.startsWith('12') || prefix.startsWith('13') || prefix.startsWith('14')) { baseLat = 40.71; baseLng = -74.00; city = 'New York Region'; state = 'NY'; }
  else if (prefix.startsWith('20') || prefix.startsWith('21')) { baseLat = 38.90; baseLng = -77.03; city = 'Maryland / DC Region'; state = 'MD'; }
  else if (prefix.startsWith('22') || prefix.startsWith('23') || prefix.startsWith('24')) { baseLat = 37.54; baseLng = -77.43; city = 'Virginia Region'; state = 'VA'; }
  else if (prefix.startsWith('27') || prefix.startsWith('28')) { baseLat = 35.77; baseLng = -78.63; city = 'North Carolina Region'; state = 'NC'; }
  else if (prefix.startsWith('30') || prefix.startsWith('31')) { baseLat = 33.74; baseLng = -84.38; city = 'Georgia Region'; state = 'GA'; }
  else if (prefix.startsWith('32') || prefix.startsWith('33') || prefix.startsWith('34')) { baseLat = 27.99; baseLng = -81.76; city = 'Florida Region'; state = 'FL'; }
  else if (prefix.startsWith('43') || prefix.startsWith('44') || prefix.startsWith('45')) { baseLat = 40.0; baseLng = -83.0; city = 'Ohio Region'; state = 'OH'; }
  else if (prefix.startsWith('48') || prefix.startsWith('49')) { baseLat = 42.33; baseLng = -83.04; city = 'Michigan Region'; state = 'MI'; }
  else if (prefix.startsWith('60') || prefix.startsWith('61') || prefix.startsWith('62')) { baseLat = 41.87; baseLng = -87.62; city = 'Illinois Region'; state = 'IL'; }
  else if (prefix.startsWith('70') || prefix.startsWith('71')) { baseLat = 29.95; baseLng = -90.07; city = 'Louisiana Region'; state = 'LA'; }
  else if (prefix.startsWith('73') || prefix.startsWith('74')) { baseLat = 35.46; baseLng = -97.51; city = 'Oklahoma Region'; state = 'OK'; }
  else if (prefix.startsWith('75') || prefix.startsWith('76') || prefix.startsWith('77') || prefix.startsWith('78') || prefix.startsWith('79')) { baseLat = 31.0; baseLng = -97.5; city = 'Texas Region'; state = 'TX'; }
  else if (prefix.startsWith('80') || prefix.startsWith('81')) { baseLat = 39.73; baseLng = -104.99; city = 'Colorado Region'; state = 'CO'; }
  else if (prefix.startsWith('84')) { baseLat = 40.75; baseLng = -111.89; city = 'Utah Region'; state = 'UT'; }
  else if (prefix.startsWith('85') || prefix.startsWith('86')) { baseLat = 33.44; baseLng = -112.07; city = 'Arizona Region'; state = 'AZ'; }
  else if (prefix.startsWith('87') || prefix.startsWith('88')) { baseLat = 35.08; baseLng = -106.65; city = 'New Mexico Region'; state = 'NM'; }
  else if (prefix.startsWith('89')) { baseLat = 36.16; baseLng = -115.13; city = 'Nevada Region'; state = 'NV'; }
  else if (prefix.startsWith('90') || prefix.startsWith('91') || prefix.startsWith('92') || prefix.startsWith('93') || prefix.startsWith('94') || prefix.startsWith('95') || prefix.startsWith('96')) { baseLat = 34.05; baseLng = -118.24; city = 'California Region'; state = 'CA'; }
  else if (prefix.startsWith('97')) { baseLat = 45.51; baseLng = -122.67; city = 'Oregon Region'; state = 'OR'; }
  else if (prefix.startsWith('98') || prefix.startsWith('99')) { baseLat = 47.60; baseLng = -122.33; city = 'Washington Region'; state = 'WA'; }

  // Add deterministic offset based on numeric zip modulo
  const num = parseInt(cleanZip, 10) || 10000;
  const offsetLat = ((num % 100) - 50) * 0.01;
  const offsetLng = (((num * 13) % 100) - 50) * 0.01;

  return {
    zip: cleanZip,
    city,
    state,
    lat: baseLat + offsetLat,
    lng: baseLng + offsetLng
  };
}

/**
 * Calculate Haversine distance in miles between two lat/lng coordinates
 */
export function calculateDistanceMiles(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3958.8; // Earth's radius in miles
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/**
 * Estimate drive time in minutes based on 45mph average corridor transit speed
 */
export function estimateDriveTimeMins(distanceMiles: number): number {
  return Math.max(12, Math.round((distanceMiles / 45) * 60));
}

export interface ZipServiceabilityResult {
  seller_zip: string;
  city: string;
  state: string;
  lat: number;
  lng: number;
  is_served: boolean;
  servicing_coop_id: string | null;
  servicing_coop_name: string | null;
  distance_miles: number;
  drive_time_mins: number;
  max_radius_miles: number;
  logistics_provider: 'BuybackNetwork' | 'LocalCourier';
  within_one_hour_drive: boolean;
  message: string;
  demographics?: TerritoryDemographics;
}

export function evaluateZipServiceability(sellerZip: string, tenants: any[]): ZipServiceabilityResult {
  const sellerLoc = lookupZipCode(sellerZip);
  const demographics = getTerritoryDemographics(sellerZip);
  
  if (!sellerLoc) {
    return {
      seller_zip: sellerZip,
      city: 'Unknown',
      state: 'US',
      lat: 0,
      lng: 0,
      is_served: false,
      servicing_coop_id: null,
      servicing_coop_name: null,
      distance_miles: 999,
      drive_time_mins: 999,
      max_radius_miles: 70,
      logistics_provider: 'LocalCourier',
      within_one_hour_drive: false,
      message: `ZIP ${sellerZip} is invalid or unrecognized.`,
      demographics
    };
  }

  // Exclude 'coop_master' / 'oddcoop' from local same-day doorstep pickup matching (as it's the master platform entity)
  const activeTenants = tenants.filter(
    (t) => (t.status === 'active' || !t.status) && t.code !== 'oddcoop' && t.id !== 'coop_master'
  );
  const candidateTenants = activeTenants.length > 0 ? activeTenants : tenants.filter((t) => t.status === 'active' || !t.status);
  let bestMatch: { tenant: any; distance: number; driveTime: number } | null = null;

  for (const tenant of candidateTenants) {
    const hubZip = tenant.hub_zip || (tenant.code === 'saltlake' ? '84101' : tenant.code === 'austin' ? '78701' : tenant.code === 'dallas' ? '75201' : tenant.code === 'denver' ? '80202' : tenant.code === 'phoenix' ? '85001' : tenant.code === 'seattle' ? '98101' : '84101');
    const hubLoc = lookupZipCode(hubZip) || { lat: tenant.center_lat || 40.7608, lng: tenant.center_lng || -111.8910 };
    
    // Prefer explicitly provided center_lat/center_lng if non-zero
    const lat2 = tenant.center_lat && tenant.center_lat !== 0 ? tenant.center_lat : hubLoc.lat;
    const lng2 = tenant.center_lng && tenant.center_lng !== 0 ? tenant.center_lng : hubLoc.lng;

    const distance = calculateDistanceMiles(sellerLoc.lat, sellerLoc.lng, lat2, lng2);
    const driveTime = estimateDriveTimeMins(distance);

    if (!bestMatch || distance < bestMatch.distance) {
      bestMatch = { tenant, distance, driveTime };
    }
  }

  if (!bestMatch) {
    return {
      seller_zip: sellerLoc.zip,
      city: sellerLoc.city,
      state: sellerLoc.state,
      lat: sellerLoc.lat,
      lng: sellerLoc.lng,
      is_served: false,
      servicing_coop_id: null,
      servicing_coop_name: null,
      distance_miles: 999,
      drive_time_mins: 999,
      max_radius_miles: 70,
      logistics_provider: 'LocalCourier',
      within_one_hour_drive: false,
      message: `ZIP ${sellerLoc.zip} (${sellerLoc.city}, ${sellerLoc.state}) has no active local buyback coops.`,
      demographics
    };
  }

  const tenant = bestMatch.tenant;
  const maxRadius = tenant.radius_miles || 70; // Mandatory 70-mile pickup radius policy
  const isServed = bestMatch.distance <= maxRadius;
  const provider: 'BuybackNetwork' | 'LocalCourier' = tenant.logistics_provider || 'BuybackNetwork';

  const providerLabel = provider === 'BuybackNetwork' ? 'Buyback Network Courier' : 'Local Buyback Courier';

  const message = isServed
    ? `ZIP ${sellerLoc.zip} (${sellerLoc.city}, ${sellerLoc.state}) is SERVED by ${tenant.name} (${bestMatch.distance} mi, ~${bestMatch.driveTime} mins drive time via ${providerLabel} within mandatory 70-Mile Pickup Radius).`
    : `ZIP ${sellerLoc.zip} (${sellerLoc.city}, ${sellerLoc.state}) is OUTSIDE the 70-Mile Mandatory Pickup Radius of ${tenant.name} (${bestMatch.distance} mi away vs ${maxRadius} mi max radius). Same-day doorstep pickup unavailable; Standard Mail-In active.`;

  return {
    seller_zip: sellerLoc.zip,
    city: sellerLoc.city,
    state: sellerLoc.state,
    lat: sellerLoc.lat,
    lng: sellerLoc.lng,
    is_served: isServed,
    servicing_coop_id: isServed ? tenant.id : null,
    servicing_coop_name: isServed ? tenant.name : null,
    distance_miles: bestMatch.distance,
    drive_time_mins: bestMatch.driveTime,
    max_radius_miles: maxRadius,
    logistics_provider: provider,
    within_one_hour_drive: isServed,
    message,
    demographics
  };
}

/**
 * Find the closest ZIP code entry in our database to a given lat/lng pair
 */
export function findClosestZipToCoords(lat: number, lng: number): ZipLocation {
  let closest: ZipLocation = ZIP_DATABASE['84101']; // Default Salt Lake City fallback
  let minDistance = Infinity;

  for (const entry of Object.values(ZIP_DATABASE)) {
    const dist = calculateDistanceMiles(lat, lng, entry.lat, entry.lng);
    if (dist < minDistance) {
      minDistance = dist;
      closest = entry;
    }
  }

  return closest;
}


