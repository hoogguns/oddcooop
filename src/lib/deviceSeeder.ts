import { DEVICE_CATALOG_SEED_DATA, DeviceCatalogItem } from '../data/deviceCatalogData.js';

export interface SeedResult {
  success: boolean;
  total: number;
  written: number;
  errors: string[];
  message: string;
}

/**
 * Bulk-seeds the Neon PostgreSQL 'devices' collection with smartphone and tablet models from 2021 to iPhone 17 and Galaxy 27.
 */
export async function seedFirestoreDevices(): Promise<SeedResult> {
  try {
    const res = await fetch('/api/admin/seed-devices', { method: 'POST' });
    const data = await res.json();
    if (res.ok && data.success) {
      return data.result || {
        success: true,
        total: DEVICE_CATALOG_SEED_DATA.length,
        written: DEVICE_CATALOG_SEED_DATA.length,
        errors: [],
        message: 'Successfully seeded device catalog into Neon PostgreSQL.'
      };
    }
    throw new Error(data.error || 'Failed to seed devices');
  } catch (err: any) {
    const errorMsg = err?.message || String(err);
    console.error('[DeviceSeeder Error] Bulk seeding failed:', err);
    return {
      success: false,
      total: DEVICE_CATALOG_SEED_DATA.length,
      written: 0,
      errors: [errorMsg],
      message: `Failed to seed devices to Neon PostgreSQL: ${errorMsg}`
    };
  }
}

/**
 * Fetches all devices from Neon PostgreSQL device catalog
 */
export async function fetchFirestoreDevices(): Promise<DeviceCatalogItem[]> {
  try {
    const res = await fetch('/api/devices');
    if (!res.ok) throw new Error('Failed to fetch devices');
    const data = await res.json();
    if (Array.isArray(data.devices)) {
      return data.devices;
    }
    return DEVICE_CATALOG_SEED_DATA;
  } catch (err) {
    console.warn('[DeviceSeeder] Failed to fetch devices from Neon PostgreSQL, using fallback:', err);
    return DEVICE_CATALOG_SEED_DATA;
  }
}

export const fetchDevices = fetchFirestoreDevices;
export const seedDevices = seedFirestoreDevices;

/**
 * Updates the base trade value for a specific device in Neon PostgreSQL
 */
export async function updateDeviceBaseValue(id: string, baseValue: number): Promise<DeviceCatalogItem> {
  const res = await fetch(`/api/devices/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ base_value: baseValue })
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to update device base value');
  }
  return data.device;
}
