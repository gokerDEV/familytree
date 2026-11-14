import { type DBSchema, type IDBPDatabase, wrap } from "idb";
import {
  type FamilyTreeDataMap,
  type FamilyTreeVisualConfig,
  FTMD_VERSION,
  mergeFamilyTreeVisualConfig,
} from "@/lib/familytree";

/* -------------------------------------------------------------------------- */
/*                                   Schema                                   */
/* -------------------------------------------------------------------------- */

export const DB_NAME = "familytree";
export const DB_VERSION = 1;

type SettingsValueMap = {
  activeSample: string;
  visualConfig: FamilyTreeVisualConfig;
  migratedFromLocalStorage: boolean;
};
export type SettingKey = keyof SettingsValueMap;

export type StoredSource = { source: string; updatedAt: number };

interface FamilyTreeDB extends DBSchema {
  settings: { key: string; value: unknown };
  /** Editor text per scope ("custom" or a sample id that has local edits). */
  sources: { key: string; value: StoredSource };
  /** Per-person data (portraits, …) per scope. */
  dataMaps: { key: string; value: FamilyTreeDataMap };
}

/* -------------------------------------------------------------------------- */
/*                                  Backends                                  */
/* -------------------------------------------------------------------------- */

type StoreName = "settings" | "sources" | "dataMaps";

interface Backend {
  readonly persistent: boolean;
  get(store: StoreName, key: string): Promise<unknown>;
  put(store: StoreName, key: string, value: unknown): Promise<void>;
  delete(store: StoreName, key: string): Promise<void>;
  entries(store: StoreName): Promise<Array<[string, unknown]>>;
}

class IndexedDbBackend implements Backend {
  readonly persistent = true;
  constructor(private readonly db: IDBPDatabase<FamilyTreeDB>) {}
  get(store: StoreName, key: string) {
    return this.db.get(store, key);
  }
  async put(store: StoreName, key: string, value: unknown) {
    // biome-ignore lint/suspicious/noExplicitAny: value is validated by the typed API below
    await this.db.put(store, value as any, key);
  }
  async delete(store: StoreName, key: string) {
    await this.db.delete(store, key);
  }
  async entries(store: StoreName) {
    const tx = this.db.transaction(store);
    const [keys, values] = await Promise.all([
      tx.store.getAllKeys(),
      tx.store.getAll(),
    ]);
    await tx.done;
    return keys.map((key, i) => [String(key), values[i]] as [string, unknown]);
  }
}

/** Used when IndexedDB is unavailable (e.g. some private modes). */
class MemoryBackend implements Backend {
  readonly persistent = false;
  private readonly stores = new Map<StoreName, Map<string, unknown>>();
  private store(name: StoreName) {
    let store = this.stores.get(name);
    if (!store) {
      store = new Map();
      this.stores.set(name, store);
    }
    return store;
  }
  async get(store: StoreName, key: string) {
    return structuredClone(this.store(store).get(key));
  }
  async put(store: StoreName, key: string, value: unknown) {
    this.store(store).set(key, structuredClone(value));
  }
  async delete(store: StoreName, key: string) {
    this.store(store).delete(key);
  }
  async entries(store: StoreName) {
    return Array.from(this.store(store).entries());
  }
}

/* -------------------------------------------------------------------------- */
/*                                 Validation                                 */
/* -------------------------------------------------------------------------- */

const SAFE_IMAGE_URL =
  /^(data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+|https:\/\/\S+)$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Drops anything that is not `{ "@id": { key: string } }` and unsafe image URLs. */
export function sanitizeDataMap(value: unknown): FamilyTreeDataMap {
  if (!isRecord(value)) return {};
  const result: FamilyTreeDataMap = {};
  for (const [refId, personData] of Object.entries(value)) {
    if (!refId.startsWith("@") || !isRecord(personData)) continue;
    const clean: Record<string, string> = {};
    for (const [key, entry] of Object.entries(personData)) {
      if (typeof entry !== "string" || !/^[A-Za-z0-9_-]+$/.test(key)) continue;
      if (key === "image" && !SAFE_IMAGE_URL.test(entry)) continue;
      clean[key] = entry;
    }
    result[refId] = clean;
  }
  return result;
}

export function isSafeImageUrl(value: string): boolean {
  return SAFE_IMAGE_URL.test(value);
}

/* -------------------------------------------------------------------------- */
/*                                   Storage                                  */
/* -------------------------------------------------------------------------- */

export const LEGACY_LOCAL_STORAGE_KEYS = {
  activeSample: "familytree.activeSample",
  source: "familytree.source",
  customSource: "familytree.custom.source",
  visualConfig: "familytree.visual-config.v1",
  dataMaps: "familytree.data-map.v1",
} as const;

export class FamilyTreeStorage {
  private constructor(private readonly backend: Backend) {}

  /** `true` when data survives a reload (IndexedDB available). */
  get persistent(): boolean {
    return this.backend.persistent;
  }

  static async open(
    factory: IDBFactory | null = globalThis.indexedDB ?? null,
  ): Promise<FamilyTreeStorage> {
    if (!factory) return new FamilyTreeStorage(new MemoryBackend());
    try {
      const request = factory.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        for (const store of ["settings", "sources", "dataMaps"] as const) {
          if (!database.objectStoreNames.contains(store)) {
            database.createObjectStore(store);
          }
        }
      };
      const db = (await wrap(request)) as IDBPDatabase<FamilyTreeDB>;
      return new FamilyTreeStorage(new IndexedDbBackend(db));
    } catch (error) {
      console.warn("IndexedDB unavailable, falling back to memory", error);
      return new FamilyTreeStorage(new MemoryBackend());
    }
  }

  static inMemory(): FamilyTreeStorage {
    return new FamilyTreeStorage(new MemoryBackend());
  }

  /* settings ---------------------------------------------------------------- */

  async getActiveSample(): Promise<string | undefined> {
    const value = await this.backend.get("settings", "activeSample");
    return typeof value === "string" ? value : undefined;
  }

  setActiveSample(sampleId: string) {
    return this.setSetting("activeSample", sampleId);
  }

  async getVisualConfig(): Promise<FamilyTreeVisualConfig | undefined> {
    const value = await this.backend.get("settings", "visualConfig");
    return isRecord(value)
      ? mergeFamilyTreeVisualConfig(value as Partial<FamilyTreeVisualConfig>)
      : undefined;
  }

  setVisualConfig(config: FamilyTreeVisualConfig) {
    return this.setSetting("visualConfig", config);
  }

  private setSetting<K extends SettingKey>(key: K, value: SettingsValueMap[K]) {
    return this.backend.put("settings", key, value);
  }

  /* sources ----------------------------------------------------------------- */

  async getSource(scope: string): Promise<string | undefined> {
    const value = await this.backend.get("sources", scope);
    return isRecord(value) && typeof value.source === "string"
      ? value.source
      : undefined;
  }

  setSource(scope: string, source: string) {
    const value: StoredSource = { source, updatedAt: Date.now() };
    return this.backend.put("sources", scope, value);
  }

  deleteSource(scope: string) {
    return this.backend.delete("sources", scope);
  }

  /* data maps --------------------------------------------------------------- */

  async getDataMap(scope: string): Promise<FamilyTreeDataMap> {
    return sanitizeDataMap(await this.backend.get("dataMaps", scope));
  }

  async getAllDataMaps(): Promise<Record<string, FamilyTreeDataMap>> {
    const entries = await this.backend.entries("dataMaps");
    return Object.fromEntries(
      entries.map(([scope, map]) => [scope, sanitizeDataMap(map)]),
    );
  }

  setDataMap(scope: string, dataMap: FamilyTreeDataMap) {
    return this.backend.put("dataMaps", scope, dataMap);
  }

  /* migration --------------------------------------------------------------- */

  /**
   * One-time import of the pre-IndexedDB localStorage data. Legacy keys are
   * removed only after everything was written successfully.
   */
  async migrateFromLocalStorage(
    localStorage: Storage | undefined = globalThis.localStorage,
  ): Promise<boolean> {
    if (!this.persistent || !localStorage) return false;
    if (await this.backend.get("settings", "migratedFromLocalStorage")) {
      return false;
    }

    const keys = LEGACY_LOCAL_STORAGE_KEYS;
    const activeSample = localStorage.getItem(keys.activeSample);
    const source = localStorage.getItem(keys.source);
    const customSource = localStorage.getItem(keys.customSource);
    const visualConfig = parseJson(localStorage.getItem(keys.visualConfig));
    const dataMaps = parseJson(localStorage.getItem(keys.dataMaps));

    if (activeSample) await this.setActiveSample(activeSample);
    if (customSource) await this.setSource("custom", customSource);
    if (source) {
      const scope = activeSample || "custom";
      if (scope !== "custom" || !customSource) {
        await this.setSource(scope, source);
      }
    }
    if (isRecord(visualConfig)) {
      await this.setVisualConfig(
        mergeFamilyTreeVisualConfig(
          visualConfig as Partial<FamilyTreeVisualConfig>,
        ),
      );
    }
    if (isRecord(dataMaps)) {
      for (const [scope, map] of Object.entries(dataMaps)) {
        await this.setDataMap(scope, sanitizeDataMap(map));
      }
    }

    await this.setSetting("migratedFromLocalStorage", true);
    for (const key of Object.values(keys)) localStorage.removeItem(key);
    return true;
  }
}

function parseJson(value: string | null): unknown {
  if (!value) return undefined;
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

/* -------------------------------------------------------------------------- */
/*                               Project export                               */
/* -------------------------------------------------------------------------- */

export const PROJECT_FILE_FORMAT = "familytree-project";
export const PROJECT_FILE_VERSION = 1;

export type FamilyTreeProjectFile = {
  format: typeof PROJECT_FILE_FORMAT;
  version: typeof PROJECT_FILE_VERSION;
  ftmdVersion: typeof FTMD_VERSION;
  exportedAt: string;
  source: string;
  dataMap: FamilyTreeDataMap;
  visualConfig?: FamilyTreeVisualConfig;
};

export function createProjectFile(input: {
  source: string;
  dataMap: FamilyTreeDataMap;
  visualConfig?: FamilyTreeVisualConfig;
}): FamilyTreeProjectFile {
  return {
    format: PROJECT_FILE_FORMAT,
    version: PROJECT_FILE_VERSION,
    ftmdVersion: FTMD_VERSION,
    exportedAt: new Date().toISOString(),
    source: input.source,
    dataMap: input.dataMap,
    visualConfig: input.visualConfig,
  };
}

export function parseProjectFile(text: string): FamilyTreeProjectFile {
  const value = parseJson(text);
  if (!isRecord(value) || value.format !== PROJECT_FILE_FORMAT) {
    throw new Error("Not a Family Tree project file.");
  }
  if (value.version !== PROJECT_FILE_VERSION) {
    throw new Error(`Unsupported project file version: ${value.version}`);
  }
  if (typeof value.source !== "string") {
    throw new Error("Project file has no source.");
  }
  return {
    format: PROJECT_FILE_FORMAT,
    version: PROJECT_FILE_VERSION,
    ftmdVersion: FTMD_VERSION,
    exportedAt:
      typeof value.exportedAt === "string" ? value.exportedAt : "unknown",
    source: value.source,
    dataMap: sanitizeDataMap(value.dataMap),
    visualConfig: isRecord(value.visualConfig)
      ? mergeFamilyTreeVisualConfig(
          value.visualConfig as Partial<FamilyTreeVisualConfig>,
        )
      : undefined,
  };
}
