import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { beforeEach, describe, expect, it } from "vitest";
import { mergeFamilyTreeVisualConfig } from "@/lib/familytree";
import {
  createProjectFile,
  FamilyTreeStorage,
  LEGACY_LOCAL_STORAGE_KEYS,
  parseProjectFile,
  sanitizeDataMap,
} from "@/lib/storage";

class MemoryLocalStorage implements Storage {
  private data = new Map<string, string>();
  get length() {
    return this.data.size;
  }
  clear() {
    this.data.clear();
  }
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  key(index: number) {
    return Array.from(this.data.keys())[index] ?? null;
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

const PNG = "data:image/png;base64,iVBORw0KGgo=";

let factory: IDBFactory;
beforeEach(() => {
  factory = new IDBFactory();
});

describe("FamilyTreeStorage (IndexedDB)", () => {
  it("persists settings, sources and data maps across connections", async () => {
    const first = await FamilyTreeStorage.open(factory);
    expect(first.persistent).toBe(true);
    await first.setActiveSample("stark");
    await first.setSource("custom", "- A");
    await first.setDataMap("custom", { "@a": { image: PNG } });
    const config = mergeFamilyTreeVisualConfig({ cardTemplateId: "person-01" });
    await first.setVisualConfig(config);

    const second = await FamilyTreeStorage.open(factory);
    expect(await second.getActiveSample()).toBe("stark");
    expect(await second.getSource("custom")).toBe("- A");
    expect(await second.getSource("stark")).toBeUndefined();
    expect(await second.getDataMap("custom")).toEqual({
      "@a": { image: PNG },
    });
    expect(await second.getAllDataMaps()).toEqual({
      custom: { "@a": { image: PNG } },
    });
    expect((await second.getVisualConfig())?.cardTemplateId).toBe("person-01");
  });

  it("deletes sources", async () => {
    const storage = await FamilyTreeStorage.open(factory);
    await storage.setSource("stark", "- edited");
    await storage.deleteSource("stark");
    expect(await storage.getSource("stark")).toBeUndefined();
  });

  it("falls back to memory when IndexedDB is missing", async () => {
    const storage = await FamilyTreeStorage.open(null);
    expect(storage.persistent).toBe(false);
    await storage.setSource("custom", "- A");
    expect(await storage.getSource("custom")).toBe("- A");
  });
});

describe("localStorage migration", () => {
  const seed = (ls: Storage, activeSample: string) => {
    const k = LEGACY_LOCAL_STORAGE_KEYS;
    ls.setItem(k.activeSample, activeSample);
    ls.setItem(k.source, "- edited sample");
    ls.setItem(k.customSource, "- custom");
    ls.setItem(k.visualConfig, JSON.stringify({ cardTemplateId: "person-00" }));
    ls.setItem(
      k.dataMaps,
      JSON.stringify({
        custom: { "@a": { image: PNG } },
        stark: { "@ned": { image: "javascript:alert(1)" } },
      }),
    );
    ls.setItem("unrelated", "keep");
  };

  it("moves everything into IndexedDB and clears legacy keys", async () => {
    const ls = new MemoryLocalStorage();
    seed(ls, "stark");
    const storage = await FamilyTreeStorage.open(factory);

    expect(await storage.migrateFromLocalStorage(ls)).toBe(true);
    expect(await storage.getActiveSample()).toBe("stark");
    expect(await storage.getSource("custom")).toBe("- custom");
    expect(await storage.getSource("stark")).toBe("- edited sample");
    expect((await storage.getVisualConfig())?.cardTemplateId).toBe("person-00");
    expect(await storage.getDataMap("custom")).toEqual({
      "@a": { image: PNG },
    });
    // unsafe image URL dropped during migration
    expect(await storage.getDataMap("stark")).toEqual({ "@ned": {} });

    for (const key of Object.values(LEGACY_LOCAL_STORAGE_KEYS)) {
      expect(ls.getItem(key)).toBeNull();
    }
    expect(ls.getItem("unrelated")).toBe("keep");
  });

  it("runs only once", async () => {
    const ls = new MemoryLocalStorage();
    seed(ls, "custom");
    const storage = await FamilyTreeStorage.open(factory);
    expect(await storage.migrateFromLocalStorage(ls)).toBe(true);
    seed(ls, "custom");
    expect(await storage.migrateFromLocalStorage(ls)).toBe(false);
    expect(ls.getItem(LEGACY_LOCAL_STORAGE_KEYS.source)).not.toBeNull();
  });

  it("custom scope prefers the dedicated custom source", async () => {
    const ls = new MemoryLocalStorage();
    seed(ls, "custom");
    const storage = await FamilyTreeStorage.open(factory);
    await storage.migrateFromLocalStorage(ls);
    expect(await storage.getSource("custom")).toBe("- custom");
  });

  it("tolerates corrupt JSON", async () => {
    const ls = new MemoryLocalStorage();
    ls.setItem(LEGACY_LOCAL_STORAGE_KEYS.dataMaps, "{not json");
    ls.setItem(LEGACY_LOCAL_STORAGE_KEYS.visualConfig, "[]");
    const storage = await FamilyTreeStorage.open(factory);
    expect(await storage.migrateFromLocalStorage(ls)).toBe(true);
    expect(await storage.getAllDataMaps()).toEqual({});
    expect(await storage.getVisualConfig()).toBeUndefined();
  });

  it("does not migrate into a non-persistent store", async () => {
    const ls = new MemoryLocalStorage();
    seed(ls, "custom");
    const storage = FamilyTreeStorage.inMemory();
    expect(await storage.migrateFromLocalStorage(ls)).toBe(false);
    expect(ls.getItem(LEGACY_LOCAL_STORAGE_KEYS.source)).not.toBeNull();
  });
});

describe("sanitizeDataMap", () => {
  it("keeps only safe, well-formed entries", () => {
    expect(
      sanitizeDataMap({
        "@ok": {
          image: PNG,
          note: "hello",
          "bad key": "x",
          num: 1,
        },
        "@remote": { image: "https://example.com/a.jpg" },
        "@http": { image: "http://example.com/a.jpg" },
        "@svg": { image: "data:image/svg+xml;base64,PHN2Zz4=" },
        noAt: { image: PNG },
        "@arr": [],
      }),
    ).toEqual({
      "@ok": { image: PNG, note: "hello" },
      "@remote": { image: "https://example.com/a.jpg" },
      "@http": {},
      "@svg": {},
    });
    expect(sanitizeDataMap(null)).toEqual({});
    expect(sanitizeDataMap("x")).toEqual({});
  });
});

describe("project file", () => {
  it("round-trips", () => {
    const file = createProjectFile({
      source: "<!-- ftmd v1 -->\n- A @a",
      dataMap: { "@a": { image: PNG } },
    });
    const parsed = parseProjectFile(JSON.stringify(file));
    expect(parsed.source).toBe(file.source);
    expect(parsed.dataMap).toEqual(file.dataMap);
    expect(parsed.ftmdVersion).toBe(1);
  });

  it.each([
    ["not json", "Not a Family Tree project file."],
    [JSON.stringify({ format: "other" }), "Not a Family Tree project file."],
    [
      JSON.stringify({ format: "familytree-project", version: 9, source: "" }),
      "Unsupported project file version: 9",
    ],
    [
      JSON.stringify({ format: "familytree-project", version: 1 }),
      "Project file has no source.",
    ],
  ])("rejects %s", (text, message) => {
    expect(() => parseProjectFile(text)).toThrow(message);
  });
});
