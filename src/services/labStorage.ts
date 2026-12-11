import { createSeedData } from '../data/seedData';
import type { LabDataState } from '../types/lab';

const STORAGE_KEY = 'labassist_demo_data_v1';

export function loadLocalLabData(): LabDataState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedData();
      saveLocalLabData(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as LabDataState;
    if (
      !parsed ||
      !Array.isArray(parsed.equipment) ||
      !Array.isArray(parsed.issueRecords) ||
      !Array.isArray(parsed.returnRecords) ||
      !Array.isArray(parsed.transactions)
    ) {
      const seed = createSeedData();
      saveLocalLabData(seed);
      return seed;
    }
    return parsed;
  } catch {
    const seed = createSeedData();
    saveLocalLabData(seed);
    return seed;
  }
}

export function saveLocalLabData(data: LabDataState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function resetLocalLabData(): LabDataState {
  const seed = createSeedData();
  saveLocalLabData(seed);
  return seed;
}

export function normalizeRfidUid(uid: string): string {
  return uid.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function formatRfidUid(uid: string): string {
  const clean = normalizeRfidUid(uid);
  if (clean.length >= 4 && clean.length % 2 === 0 && !uid.includes(':')) {
    return clean.match(/.{1,2}/g)?.join(':') ?? uid.trim().toUpperCase();
  }
  return uid.trim().toUpperCase();
}
