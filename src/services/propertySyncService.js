import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
import { isPubliclyEligibleProperty } from './propertyService';

const CACHE_KEY = 'plotby:public-property-cache:v1';
const CHECKPOINT_KEY = 'plotby:public-property-sync:v1';
const TABLES = ['properties', 'agricultural_properties'];
const PAGE_SIZE = 250;
const MIN_INTERVAL_MS = 60 * 1000;
let running = null;
let lastRun = 0;

const recordKey = (table, id) => `${table}:${String(id)}`;

async function readCache() {
  try { return JSON.parse(await AsyncStorage.getItem(CACHE_KEY) || '{}'); }
  catch { return {}; }
}

async function syncTable(table, checkpoint, cache) {
  let from = 0;
  let newest = checkpoint;
  while (true) {
    let query = supabase.from(table).select('*').order('updated_at', { ascending: true, nullsFirst: false }).range(from, from + PAGE_SIZE - 1);
    if (checkpoint) query = query.gt('updated_at', checkpoint);
    const { data, error } = await query;
    if (error) throw error;
    const rows = data || [];
    for (const row of rows) {
      if (row.updated_at && (!newest || row.updated_at > newest)) newest = row.updated_at;
      const key = recordKey(table, row.id);
      if (isPubliclyEligibleProperty(row, table)) cache[key] = { ...row, source_table: table };
      else delete cache[key];
    }
    if (rows.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }
  return newest;
}

export async function syncPublicProperties({ force = false } = {}) {
  const now = Date.now();
  if (!force && now - lastRun < MIN_INTERVAL_MS) return { skipped: true };
  if (running) return running;
  running = (async () => {
    const [checkpoint, cache] = await Promise.all([
      AsyncStorage.getItem(CHECKPOINT_KEY),
      readCache(),
    ]);
    let newest = checkpoint;
    try {
      for (const table of TABLES) newest = await syncTable(table, checkpoint, cache) || newest;
      await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(cache));
      if (newest) await AsyncStorage.setItem(CHECKPOINT_KEY, newest);
      lastRun = Date.now();
      return { skipped: false, count: Object.keys(cache).length };
    } finally {
      running = null;
    }
  })();
  return running;
}
