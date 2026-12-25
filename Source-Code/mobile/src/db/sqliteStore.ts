import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Breakdown, Machine, ServiceRecord, SyncQueueItem } from '../types/models';

let SQLite: typeof import('expo-sqlite') | null = null;
if (Platform.OS !== 'web') {
  try {
    SQLite = require('expo-sqlite');
  } catch {
    SQLite = null;
  }
}

const DB_NAME = 'workshop_maintenance.db';
const WEB_CACHE_PREFIX = 'wmt_offline_';

class OfflineStore {
  private db: any = null;
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) return;
    if (SQLite && Platform.OS !== 'web') {
      this.db = await SQLite.openDatabaseAsync(DB_NAME);
      await this.db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS machines (
          id TEXT PRIMARY KEY,
          data_json TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS service_records (
          id TEXT PRIMARY KEY,
          machine_id TEXT NOT NULL,
          data_json TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS breakdowns (
          id TEXT PRIMARY KEY,
          machine_id TEXT NOT NULL,
          data_json TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS sync_queue (
          client_op_id TEXT PRIMARY KEY,
          entity_type TEXT NOT NULL,
          entity_id TEXT NOT NULL,
          operation TEXT NOT NULL,
          payload_json TEXT NOT NULL,
          client_updated_at TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          retry_count INTEGER NOT NULL DEFAULT 0,
          last_error TEXT
        );
      `);
    }
    this.initialized = true;
  }

  async saveMachines(items: Machine[]): Promise<void> {
    await this.init();
    if (!this.db) {
      await AsyncStorage.setItem(`${WEB_CACHE_PREFIX}machines`, JSON.stringify(items));
      return;
    }
    for (const item of items) {
      await this.db.runAsync(
        `INSERT OR REPLACE INTO machines (id, data_json, updated_at) VALUES (?, ?, ?)`,
        [item.id, JSON.stringify(item), item.updated_at]
      );
    }
  }

  async getMachines(): Promise<Machine[]> {
    await this.init();
    if (!this.db) {
      const raw = await AsyncStorage.getItem(`${WEB_CACHE_PREFIX}machines`);
      return raw ? JSON.parse(raw) : [];
    }
    const rows = await this.db.getAllAsync(`SELECT data_json FROM machines ORDER BY updated_at DESC`);
    return rows.map((r: { data_json: string }) => JSON.parse(r.data_json));
  }

  async saveServices(items: ServiceRecord[]): Promise<void> {
    await this.init();
    if (!this.db) {
      await AsyncStorage.setItem(`${WEB_CACHE_PREFIX}services`, JSON.stringify(items));
      return;
    }
    for (const item of items) {
      await this.db.runAsync(
        `INSERT OR REPLACE INTO service_records (id, machine_id, data_json, updated_at) VALUES (?, ?, ?, ?)`,
        [item.id, item.machine_id, JSON.stringify(item), item.updated_at]
      );
    }
  }

  async getServices(): Promise<ServiceRecord[]> {
    await this.init();
    if (!this.db) {
      const raw = await AsyncStorage.getItem(`${WEB_CACHE_PREFIX}services`);
      return raw ? JSON.parse(raw) : [];
    }
    const rows = await this.db.getAllAsync(`SELECT data_json FROM service_records ORDER BY updated_at DESC`);
    return rows.map((r: { data_json: string }) => JSON.parse(r.data_json));
  }

  async saveBreakdowns(items: Breakdown[]): Promise<void> {
    await this.init();
    if (!this.db) {
      await AsyncStorage.setItem(`${WEB_CACHE_PREFIX}breakdowns`, JSON.stringify(items));
      return;
    }
    for (const item of items) {
      await this.db.runAsync(
        `INSERT OR REPLACE INTO breakdowns (id, machine_id, data_json, updated_at) VALUES (?, ?, ?, ?)`,
        [item.id, item.machine_id, JSON.stringify(item), item.updated_at]
      );
    }
  }

  async getBreakdowns(): Promise<Breakdown[]> {
    await this.init();
    if (!this.db) {
      const raw = await AsyncStorage.getItem(`${WEB_CACHE_PREFIX}breakdowns`);
      return raw ? JSON.parse(raw) : [];
    }
    const rows = await this.db.getAllAsync(`SELECT data_json FROM breakdowns ORDER BY updated_at DESC`);
    return rows.map((r: { data_json: string }) => JSON.parse(r.data_json));
  }

  async enqueueSync(item: SyncQueueItem): Promise<void> {
    await this.init();
    if (!this.db) {
      const q = await this.getPendingSyncQueue();
      q.push(item);
      await AsyncStorage.setItem(`${WEB_CACHE_PREFIX}sync_queue`, JSON.stringify(q));
      return;
    }
    await this.db.runAsync(
      `INSERT OR REPLACE INTO sync_queue (client_op_id, entity_type, entity_id, operation, payload_json, client_updated_at, status, retry_count, last_error)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        item.client_op_id,
        item.entity_type,
        item.entity_id,
        item.operation,
        JSON.stringify(item.payload),
        item.client_updated_at,
        item.status,
        item.retry_count,
        item.last_error || null,
      ]
    );
  }

  async getPendingSyncQueue(): Promise<SyncQueueItem[]> {
    await this.init();
    if (!this.db) {
      const raw = await AsyncStorage.getItem(`${WEB_CACHE_PREFIX}sync_queue`);
      return raw ? JSON.parse(raw) : [];
    }
    const rows = await this.db.getAllAsync(
      `SELECT * FROM sync_queue WHERE status IN ('pending', 'failed') ORDER BY client_updated_at ASC`
    );
    return rows.map((r: any) => ({
      client_op_id: r.client_op_id,
      entity_type: r.entity_type,
      entity_id: r.entity_id,
      operation: r.operation,
      payload: JSON.parse(r.payload_json),
      client_updated_at: r.client_updated_at,
      status: r.status,
      retry_count: r.retry_count,
      last_error: r.last_error,
    }));
  }

  async removeSyncItems(opIds: string[]): Promise<void> {
    if (opIds.length === 0) return;
    await this.init();
    if (!this.db) {
      const q = await this.getPendingSyncQueue();
      const filtered = q.filter((x) => !opIds.includes(x.client_op_id));
      await AsyncStorage.setItem(`${WEB_CACHE_PREFIX}sync_queue`, JSON.stringify(filtered));
      return;
    }
    for (const id of opIds) {
      await this.db.runAsync(`DELETE FROM sync_queue WHERE client_op_id = ?`, [id]);
    }
  }
}

export const offlineStore = new OfflineStore();
