"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_FAMILY_TREE_EXAMPLE,
  type FamilyTreeDataMap,
  type FamilyTreeVisualConfig,
  mergeFamilyTreeVisualConfig,
} from "../lib/familytree";
import { CUSTOM_SAMPLE_ID, fetchSample, isKnownSample } from "../lib/samples";
import { type FamilyTreeProjectFile, FamilyTreeStorage } from "../lib/storage";

const SOURCE_WRITE_DELAY_MS = 300;

export type StoreStatus = "loading" | "ready";

export type FamilyTreeStore = ReturnType<typeof useFamilyTreeStore>;

function describeError(error: unknown, action: string): string {
  if (error instanceof DOMException && error.name === "QuotaExceededError") {
    return `Could not ${action}: browser storage is full. Remove some images or export your project.`;
  }
  const message = error instanceof Error ? error.message : String(error);
  return `Could not ${action}: ${message}`;
}

export function useFamilyTreeStore(assetBasePath = "") {
  const [status, setStatus] = useState<StoreStatus>("loading");
  const [persistent, setPersistent] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeSample, setActiveSample] = useState(CUSTOM_SAMPLE_ID);
  const [source, setSourceState] = useState(DEFAULT_FAMILY_TREE_EXAMPLE);
  const [originalSource, setOriginalSource] = useState(
    DEFAULT_FAMILY_TREE_EXAMPLE,
  );
  const [visualConfig, setVisualConfigState] = useState<FamilyTreeVisualConfig>(
    () => mergeFamilyTreeVisualConfig(),
  );
  const [dataMaps, setDataMaps] = useState<Record<string, FamilyTreeDataMap>>(
    {},
  );

  const storageRef = useRef<FamilyTreeStorage | null>(null);
  const pendingSourceRef = useRef<{
    scope: string;
    source: string;
    original: string;
  } | null>(null);
  const sourceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const persistRequestedRef = useRef(false);

  const run = useCallback(async (action: string, task: () => Promise<void>) => {
    try {
      await task();
    } catch (err) {
      console.error(err);
      setError(describeError(err, action));
    }
  }, []);

  const reportError = useCallback((message: string) => setError(message), []);
  const dismissError = useCallback(() => setError(null), []);

  /* ------------------------------- load ---------------------------------- */

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const storage = await FamilyTreeStorage.open();
      try {
        await storage.migrateFromLocalStorage();
      } catch (err) {
        console.error(err);
        setError(describeError(err, "import your previous data"));
      }

      let sample = (await storage.getActiveSample()) ?? CUSTOM_SAMPLE_ID;
      if (!isKnownSample(sample)) sample = CUSTOM_SAMPLE_ID;

      const [storedConfig, storedMaps, storedSource] = await Promise.all([
        storage.getVisualConfig(),
        storage.getAllDataMaps(),
        storage.getSource(sample),
      ]);

      let nextSource = storedSource ?? DEFAULT_FAMILY_TREE_EXAMPLE;
      let nextOriginal = nextSource;
      if (sample !== CUSTOM_SAMPLE_ID) {
        try {
          nextOriginal = await fetchSample(sample, assetBasePath);
          nextSource = storedSource ?? nextOriginal;
        } catch (err) {
          console.error(err);
          if (storedSource === undefined) {
            sample = CUSTOM_SAMPLE_ID;
            nextSource =
              (await storage.getSource(CUSTOM_SAMPLE_ID)) ??
              DEFAULT_FAMILY_TREE_EXAMPLE;
            nextOriginal = nextSource;
          }
          setError(describeError(err, "load the sample"));
        }
      }

      if (cancelled) return;
      storageRef.current = storage;
      setPersistent(storage.persistent);
      setActiveSample(sample);
      setSourceState(nextSource);
      setOriginalSource(nextOriginal);
      if (storedConfig) setVisualConfigState(storedConfig);
      setDataMaps(storedMaps);
      setStatus("ready");
    })().catch((err) => {
      console.error(err);
      if (!cancelled) {
        setError(describeError(err, "open browser storage"));
        storageRef.current = FamilyTreeStorage.inMemory();
        setPersistent(false);
        setStatus("ready");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [assetBasePath]);

  /* ------------------------------ sources -------------------------------- */

  const flushSource = useCallback(async () => {
    if (sourceTimerRef.current) {
      clearTimeout(sourceTimerRef.current);
      sourceTimerRef.current = null;
    }
    const pending = pendingSourceRef.current;
    const storage = storageRef.current;
    pendingSourceRef.current = null;
    if (!pending || !storage) return;
    await run("save your changes", async () => {
      // An unmodified sample does not need a local copy.
      if (
        pending.scope !== CUSTOM_SAMPLE_ID &&
        pending.source === pending.original
      ) {
        await storage.deleteSource(pending.scope);
      } else {
        await storage.setSource(pending.scope, pending.source);
      }
    });
  }, [run]);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") void flushSource();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
    };
  }, [flushSource]);

  const setSource = (next: string) => {
    setSourceState(next);
    pendingSourceRef.current = {
      scope: activeSample,
      source: next,
      original: originalSource,
    };
    if (sourceTimerRef.current) clearTimeout(sourceTimerRef.current);
    sourceTimerRef.current = setTimeout(() => {
      void flushSource();
    }, SOURCE_WRITE_DELAY_MS);
  };

  const selectSample = async (sampleId: string) => {
    const storage = storageRef.current;
    if (!storage) return;
    await flushSource();

    if (sampleId === CUSTOM_SAMPLE_ID) {
      const custom =
        (await storage.getSource(CUSTOM_SAMPLE_ID)) ??
        DEFAULT_FAMILY_TREE_EXAMPLE;
      setSourceState(custom);
      setOriginalSource(custom);
      setActiveSample(CUSTOM_SAMPLE_ID);
      await run("save your selection", () =>
        storage.setActiveSample(CUSTOM_SAMPLE_ID),
      );
      return;
    }

    await run("load the sample", async () => {
      const text = await fetchSample(sampleId, assetBasePath);
      setSourceState(text);
      setOriginalSource(text);
      setActiveSample(sampleId);
      // Switching samples discards local edits (the UI confirms this).
      await storage.deleteSource(sampleId);
      await storage.setActiveSample(sampleId);
    });
  };

  /* --------------------------- visual config ----------------------------- */

  const setVisualConfig = setVisualConfigState;

  useEffect(() => {
    const storage = storageRef.current;
    if (status !== "ready" || !storage) return;
    void run("save visual settings", () =>
      storage.setVisualConfig(visualConfig),
    );
  }, [visualConfig, status, run]);

  const resetVisualConfig = () =>
    setVisualConfig(mergeFamilyTreeVisualConfig());

  /* ----------------------------- data maps ------------------------------- */

  const activeDataMap = dataMaps[activeSample] ?? {};

  const setActiveDataMap = (next: FamilyTreeDataMap) => {
    const scope = activeSample;
    setDataMaps((prev) => ({ ...prev, [scope]: next }));
    const storage = storageRef.current;
    if (!storage) return;
    void run("save images", () => storage.setDataMap(scope, next));

    // Ask the browser not to evict our data once the user adds real content.
    if (!persistRequestedRef.current && navigator.storage?.persist) {
      persistRequestedRef.current = true;
      void navigator.storage.persist().catch(() => {});
    }
  };

  /* ------------------------------ project -------------------------------- */

  /** Loads an exported project into the "custom" scope. */
  const importProject = async (project: FamilyTreeProjectFile) => {
    const storage = storageRef.current;
    if (!storage) return;
    await flushSource();
    await run("import the project", async () => {
      await storage.setSource(CUSTOM_SAMPLE_ID, project.source);
      await storage.setDataMap(CUSTOM_SAMPLE_ID, project.dataMap);
      await storage.setActiveSample(CUSTOM_SAMPLE_ID);
      if (project.visualConfig) {
        setVisualConfigState(project.visualConfig);
      }
      setDataMaps((prev) => ({ ...prev, [CUSTOM_SAMPLE_ID]: project.dataMap }));
      setSourceState(project.source);
      setOriginalSource(project.source);
      setActiveSample(CUSTOM_SAMPLE_ID);
    });
  };

  return {
    status,
    persistent,
    error,
    dismissError,
    reportError,
    activeSample,
    source,
    isDirty: activeSample !== CUSTOM_SAMPLE_ID && source !== originalSource,
    setSource,
    selectSample,
    visualConfig,
    setVisualConfig,
    resetVisualConfig,
    activeDataMap,
    setActiveDataMap,
    importProject,
  };
}
