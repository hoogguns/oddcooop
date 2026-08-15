import { Router } from 'express';
import { lookupZipCode, evaluateZipServiceability, findClosestZipToCoords } from './zipLookup.js';

export const marketRouter = Router();

/**
 * GET /api/market/detect-coords?lat=40.7608&lng=-111.8910
 * Detects closest US ZIP code and servicing tenant based on client GPS coordinates.
 */
marketRouter.get('/detect-coords', async (req, res) => {
  try {
    const lat = parseFloat(String(req.query.lat || ''));
    const lng = parseFloat(String(req.query.lng || ''));

    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({ error: 'Valid lat and lng numeric parameters are required.' });
    }

    const closestLoc = findClosestZipToCoords(lat, lng);

    const { db } = await import('./db.js');
    const allTenants = await db.getAllTenants();
    const activeTenants = (allTenants || []).filter(
      (t: any) => (t.status === 'active' || !t.status) && t.code !== 'oddcoop' && t.id !== 'coop_master'
    );

    const serviceability = evaluateZipServiceability(closestLoc.zip, activeTenants);

    return res.json({
      zip: closestLoc.zip,
      userCity: closestLoc.city,
      userState: closestLoc.state,
      isServed: serviceability.is_served,
      servicingCoopId: serviceability.servicing_coop_id,
      servicingCoopName: serviceability.servicing_coop_name,
      distanceMiles: serviceability.distance_miles,
      driveTimeMins: serviceability.drive_time_mins
    });
  } catch (err: any) {
    console.error('[marketRoutes] /detect-coords error:', err);
    return res.status(500).json({ error: 'Coordinate detection failed.' });
  }
});

/**
 * GET /api/market/detect?zip=84101
 * Returns the user's city from their ZIP and the closest/largest hub city within 70 miles.
 * Uses the existing zipLookup engine — no external API needed.
 */
marketRouter.get('/detect', async (req, res) => {
  try {
    const zip = String(req.query.zip || '').trim().slice(0, 5);
    if (!zip || zip.length < 5 || !/^\d{5}$/.test(zip)) {
      return res.status(400).json({ error: 'A valid 5-digit US ZIP code is required.' });
    }

    const loc = lookupZipCode(zip);
    if (!loc) {
      return res.status(404).json({ error: `ZIP ${zip} could not be resolved.` });
    }

    // Pull active tenants from DB to find closest hub
    // Import db lazily to avoid circular dep issues
    const { db } = await import('./db.js');
    const allTenants = await db.getAllTenants();
    const activeTenants = (allTenants || []).filter(
      (t: any) => (t.status === 'active' || !t.status) && t.code !== 'oddcoop' && t.id !== 'coop_master'
    );

    const serviceability = evaluateZipServiceability(zip, activeTenants);

    // Derive the best "market city" label — prefer the servicing coop's hub city,
    // fall back to the user's own city if unserved
    let marketCity = loc.city;
    let marketLabel = `${loc.city}, ${loc.state}`;

    if (serviceability.is_served && serviceability.servicing_coop_name) {
      // Find the hub city of the servicing coop for the "largest city within 70mi" label
      const servCoop = activeTenants.find(
        (t: any) => t.id === serviceability.servicing_coop_id
      );
      if (servCoop?.hub_zip) {
        const hubLoc = lookupZipCode(servCoop.hub_zip);
        if (hubLoc) {
          marketCity = hubLoc.city;
          marketLabel = `${hubLoc.city}, ${hubLoc.state}`;
        }
      } else {
        // Use the coop name as the market label if no hub_zip
        marketCity = serviceability.servicing_coop_name.replace(/\s*(Co-?Op|OddCoop|Cooperative).*$/i, '').trim() || loc.city;
        marketLabel = `${marketCity}, ${loc.state}`;
      }
    }

    return res.json({
      zip: loc.zip,
      userCity: loc.city,
      userState: loc.state,
      marketCity,
      marketLabel,
      isServed: serviceability.is_served,
      distanceMiles: serviceability.distance_miles,
      servicingCoopName: serviceability.servicing_coop_name,
      driveTimeMins: serviceability.drive_time_mins
    });
  } catch (err: any) {
    console.error('[marketRoutes] /detect error:', err);
    return res.status(500).json({ error: 'Market detection failed.' });
  }
});
