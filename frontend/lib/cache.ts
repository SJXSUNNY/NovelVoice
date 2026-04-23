import { openDB, DBSchema, IDBPDatabase } from 'idb';

interface AnalysisCacheDBSchema extends DBSchema {
  analysisCache: {
    key: string;
    value: {
      contentHash: string;
      paragraphs: Array<{
        id: string;
        text: string;
        type: string;
        characterId?: string;
        emotion: string;
        confidence: number;
      }>;
      createdAt: number;
    };
  };
}

const DB_NAME = 'novel-voice-cache';
const DB_VERSION = 1;
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

let dbInstance: IDBPDatabase<AnalysisCacheDBSchema> | null = null;

async function getDB(): Promise<IDBPDatabase<AnalysisCacheDBSchema>> {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB<AnalysisCacheDBSchema>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('analysisCache')) {
        db.createObjectStore('analysisCache', { keyPath: 'contentHash' });
      }
    },
  });

  return dbInstance;
}

export async function computeContentHash(content: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(content);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function getCachedAnalysis(
  content: string
): Promise<AnalysisCacheDBSchema['analysisCache']['value'] | null> {
  try {
    const hash = await computeContentHash(content);
    const db = await getDB();
    const cached = await db.get('analysisCache', hash);

    if (!cached) return null;

    const now = Date.now();
    if (now - cached.createdAt > CACHE_TTL_MS) {
      await db.delete('analysisCache', hash);
      return null;
    }

    return cached;
  } catch (error) {
    console.error('Failed to get cached analysis:', error);
    return null;
  }
}

export async function setCachedAnalysis(
  content: string,
  paragraphs: AnalysisCacheDBSchema['analysisCache']['value']['paragraphs']
): Promise<void> {
  try {
    const hash = await computeContentHash(content);
    const db = await getDB();

    await db.put('analysisCache', {
      contentHash: hash,
      paragraphs,
      createdAt: Date.now(),
    });
  } catch (error) {
    console.error('Failed to cache analysis:', error);
  }
}

export async function clearExpiredCache(): Promise<void> {
  try {
    const db = await getDB();
    const tx = db.transaction('analysisCache', 'readwrite');
    const store = tx.objectStore('analysisCache');
    const allKeys = await store.getAllKeys();
    const now = Date.now();

    for (const key of allKeys) {
      const item = await store.getItem(key);
      if (item && now - item.createdAt > CACHE_TTL_MS) {
        await store.delete(key);
      }
    }

    await tx.done;
  } catch (error) {
    console.error('Failed to clear expired cache:', error);
  }
}

export async function clearAllCache(): Promise<void> {
  try {
    const db = await getDB();
    await db.clear('analysisCache');
  } catch (error) {
    console.error('Failed to clear all cache:', error);
  }
}
