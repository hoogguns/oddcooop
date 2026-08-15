import 'dotenv/config';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, doc, setDoc, writeBatch } from 'firebase/firestore';
import { readFileSync } from 'fs';
import { join } from 'path';

// Load Firebase configuration
const configPath = join(process.cwd(), 'firebase-applet-config.json');
const configRaw = readFileSync(configPath, 'utf-8');
const config = JSON.parse(configRaw);

const firebaseConfig = {
  apiKey: config.apiKey,
  authDomain: config.authDomain,
  projectId: config.projectId,
  storageBucket: config.storageBucket,
  messagingSenderId: config.messagingSenderId,
  appId: config.appId
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(
  app,
  config.firestoreDatabaseId && config.firestoreDatabaseId !== ''
    ? config.firestoreDatabaseId
    : '(default)'
);

import { DEVICE_CATALOG_SEED_DATA } from '../src/data/deviceCatalogData.js';

async function runBulkSeed() {
  console.log(`=======================================================`);
  console.log(`🚀 Starting Firestore Bulk Device Catalog Seeder`);
  console.log(`Target Collection: 'devices'`);
  console.log(`Target Database ID: ${config.firestoreDatabaseId}`);
  console.log(`Total Models to Seed: ${DEVICE_CATALOG_SEED_DATA.length}`);
  console.log(`Scope: Smartphones & Tablets (2021 to iPhone 17 & Galaxy S27)`);
  console.log(`=======================================================\n`);

  const BATCH_SIZE = 450;
  let batch = writeBatch(db);
  let batchCount = 0;
  let totalWritten = 0;
  const timestamp = new Date().toISOString();

  for (const item of DEVICE_CATALOG_SEED_DATA) {
    const docRef = doc(db, 'devices', item.id);
    const docData = {
      id: item.id,
      model: item.model,
      brand: item.brand,
      series: item.series,
      release_year: item.release_year,
      category: item.category,
      base_value: item.base_value || 300,
      createdAt: timestamp,
      updatedAt: timestamp
    };

    batch.set(docRef, docData, { merge: true });
    batchCount++;
    totalWritten++;

    if (batchCount >= BATCH_SIZE) {
      await batch.commit();
      console.log(`✅ Batch of ${batchCount} documents committed.`);
      batch = writeBatch(db);
      batchCount = 0;
    }
  }

  if (batchCount > 0) {
    await batch.commit();
    console.log(`✅ Final batch of ${batchCount} documents committed.`);
  }

  console.log(`\n🎉 SUCCESS: Successfully bulk-seeded ${totalWritten} device models into Firestore!`);
  console.log(`Each document includes: { model, brand, series, release_year, category, base_value, createdAt }`);
}

runBulkSeed().catch((err) => {
  console.error('❌ Bulk seeding failed with error:', err);
  process.exit(1);
});
