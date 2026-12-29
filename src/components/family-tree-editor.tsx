"use client";

import { markdown } from "@codemirror/lang-markdown";
import CodeMirror from "@uiw/react-codemirror";
import { useEffect, useState } from "react";
import { useFamilyTreeStore } from "../hooks/use-family-tree-store";
import { useIsDarkTheme } from "../hooks/use-is-dark-theme";
import { downloadFile, fileSlug } from "../lib/download";
import { parseFamilyTree, withFtmdVersionDirective } from "../lib/familytree";
import { fetchCardTemplate } from "../lib/samples";
import { createProjectFile, parseProjectFile } from "../lib/storage";
import { FamilyTreeDataSheet } from "./family-tree-data-sheet";
import { PreviewErrorBoundary, StorageBanner } from "./family-tree-feedback";
import { FamilyTreeHeader } from "./family-tree-header";
import { FamilyTreePreview } from "./family-tree-preview";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "./ui/resizable";

export interface FamilyTreeEditorProps {
  /** Base URL prefix for `/samples/*.ftmd` and `/templates/*.svg` assets. */
  assetBasePath?: string;
  /** Show standalone brand wordmark in toolbar (disable when hosted inside a studio shell). */
  showBrand?: boolean;
  /** Show GitHub link in toolbar (disable when host shell already renders it). */
  showGitHubLink?: boolean;
}

export function FamilyTreeEditor({
  assetBasePath = "",
  showBrand = true,
  showGitHubLink = true,
}: FamilyTreeEditorProps = {}) {
  const isDark = useIsDarkTheme();
  const store = useFamilyTreeStore(assetBasePath);
  const { visualConfig, reportError } = store;
  const [isImagesSheetOpen, setIsImagesSheetOpen] = useState(false);
  const [templateSvg, setTemplateSvg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchCardTemplate(visualConfig.cardTemplateId, assetBasePath)
      .then((svg) => {
        if (!cancelled) setTemplateSvg(svg);
      })
      .catch((err: unknown) => {
        console.error(err);
        if (cancelled) return;
        setTemplateSvg(null);
        reportError(
          `Could not load the card template: ${err instanceof Error ? err.message : String(err)}`,
        );
      });
    return () => {
      cancelled = true;
    };
  }, [visualConfig.cardTemplateId, reportError, assetBasePath]);

  const handleExportProject = () => {
    const source = withFtmdVersionDirective(store.source);
    const project = createProjectFile({
      source,
      dataMap: store.activeDataMap,
      visualConfig: store.visualConfig,
    });
    const title = parseFamilyTree(source).document.title;
    downloadFile(
      JSON.stringify(project, null, 2),
      `${fileSlug(title)}.familytree.json`,
      "application/json",
    );
  };

  const handleImportProject = async (file: File) => {
    try {
      const project = parseProjectFile(await file.text());
      await store.importProject(project);
    } catch (err) {
      reportError(
        `Could not import the project: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  };

  if (store.status === "loading") {
    return (
      <div className="flex h-full w-full flex-col" aria-busy="true">
        <div className="h-14 border-b border-border" />
        <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
          Loading your family tree…
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden w-full">
      <FamilyTreeHeader
        visualConfig={store.visualConfig}
        setVisualConfig={store.setVisualConfig}
        onResetConfig={store.resetVisualConfig}
        activeSample={store.activeSample}
        onSelectSample={store.selectSample}
        isDirty={store.isDirty}
        onOpenImagesSheet={() => setIsImagesSheetOpen(true)}
        onExportProject={handleExportProject}
        onImportProject={handleImportProject}
        showBrand={showBrand}
        showGitHubLink={showGitHubLink}
      />

      {!store.persistent && (
        <StorageBanner
          tone="warning"
          message="Browser storage is unavailable (private mode?). Your changes will be lost when you close this tab — use Export to keep them."
        />
      )}
      {store.error && (
        <StorageBanner
          tone="error"
          message={store.error}
          onDismiss={store.dismissError}
        />
      )}

      <FamilyTreeDataSheet
        open={isImagesSheetOpen}
        onOpenChange={setIsImagesSheetOpen}
        source={store.source}
        dataMap={store.activeDataMap}
        onChangeDataMap={store.setActiveDataMap}
      />

      <div className="flex-1 overflow-hidden w-full">
        <ResizablePanelGroup orientation="horizontal">
          <ResizablePanel
            defaultSize={42}
            minSize={25}
            className="flex flex-col border-r bg-background"
          >
            <div className="flex-1 overflow-auto h-full relative">
              <CodeMirror
                value={store.source}
                height="100%"
                theme={isDark ? "dark" : "light"}
                extensions={[markdown()]}
                onChange={store.setSource}
                className="absolute inset-0 text-sm"
                aria-label="Family tree notation (FTMD)"
              />
            </div>
          </ResizablePanel>

          <ResizableHandle withHandle />

          <ResizablePanel
            defaultSize={58}
            minSize={35}
            className="flex flex-col bg-background relative"
          >
            <PreviewErrorBoundary
              resetKey={`${store.source}\u0000${visualConfig.cardTemplateId}`}
            >
              <FamilyTreePreview
                source={store.source}
                visualConfig={store.visualConfig}
                templateSvg={templateSvg}
                dataMap={store.activeDataMap}
                activeSample={store.activeSample}
              />
            </PreviewErrorBoundary>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
}
