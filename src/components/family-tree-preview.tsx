"use client";

import { AlertCircle } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { downloadFile, fileSlug } from "../lib/download";
import {
  type FamilyTreeDataMap,
  type FamilyTreeVisualConfig,
  parseAndRenderFamilyTreeSvg,
  withFtmdVersionDirective,
} from "../lib/familytree";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "./ui/context-menu";

interface FamilyTreePreviewProps {
  source: string;
  visualConfig: FamilyTreeVisualConfig;
  templateSvg?: string | null;
  dataMap?: FamilyTreeDataMap;
  activeSample?: string;
}

export function FamilyTreePreview({
  source,
  visualConfig,
  templateSvg,
  dataMap,
  activeSample,
}: FamilyTreePreviewProps) {
  const { result, svg } = useMemo(() => {
    return parseAndRenderFamilyTreeSvg(source, {
      visualConfig,
      showLegend: true,
      cardTemplateSvg: templateSvg,
      dataMap,
    });
  }, [source, visualConfig, templateSvg, dataMap]);

  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleWheel = (e: React.WheelEvent) => {
    if (!containerRef.current) return;
    const zoomFactor = 0.001;
    const delta = -e.deltaY * zoomFactor;
    const newScale = Math.min(Math.max(0.25, scale * (1 + delta)), 3);

    const containerRect = containerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - containerRect.left;
    const mouseY = e.clientY - containerRect.top;

    const ratio = newScale / scale;
    setPan({
      x: mouseX - (mouseX - pan.x) * ratio,
      y: mouseY - (mouseY - pan.y) * ratio,
    });
    setScale(newScale);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    // Only accept left mouse button or touch
    if (e.button !== 0 && e.pointerType === "mouse") return;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setPan((prev) => ({
      x: prev.x + e.movementX,
      y: prev.y + e.movementY,
    }));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const fitToWindow = useCallback(() => {
    if (!containerRef.current) return;
    const svgElement = containerRef.current.querySelector("svg");
    if (!svgElement) return;

    const viewBox = svgElement.viewBox.baseVal;
    if (!viewBox || viewBox.width === 0) return;

    const containerRect = containerRef.current.getBoundingClientRect();

    const newScale =
      Math.min(
        containerRect.width / viewBox.width,
        containerRect.height / viewBox.height,
      ) * 0.95;

    const clampedScale = Math.min(Math.max(0.25, newScale), 3);
    setScale(clampedScale);

    setPan({
      x: (containerRect.width - viewBox.width * clampedScale) / 2,
      y: (containerRect.height - viewBox.height * clampedScale) / 2,
    });
  }, []);

  useEffect(() => {
    if (activeSample) {
      const timeout = setTimeout(() => {
        fitToWindow();
      }, 50);
      return () => clearTimeout(timeout);
    }
  }, [activeSample, fitToWindow]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.key === "+" || e.key === "=") {
        setScale((prev) => {
          const newScale = Math.min(prev * 1.2, 3);
          if (containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const cx = rect.width / 2;
            const cy = rect.height / 2;
            const ratio = newScale / prev;
            setPan((p) => ({
              x: cx - (cx - p.x) * ratio,
              y: cy - (cy - p.y) * ratio,
            }));
          }
          return newScale;
        });
      } else if (e.key === "-") {
        setScale((prev) => {
          const newScale = Math.max(prev / 1.2, 0.25);
          if (containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const cx = rect.width / 2;
            const cy = rect.height / 2;
            const ratio = newScale / prev;
            setPan((p) => ({
              x: cx - (cx - p.x) * ratio,
              y: cy - (cy - p.y) * ratio,
            }));
          }
          return newScale;
        });
      } else if (e.key === "0") {
        fitToWindow();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [fitToWindow]);

  const filename = fileSlug(result.document.title);

  const downloadSvg = () => {
    downloadFile(svg, `${filename}.svg`, "image/svg+xml;charset=utf-8");
  };

  const downloadSource = () => {
    downloadFile(
      withFtmdVersionDirective(source),
      `${filename}.ftmd`,
      "text/markdown;charset=utf-8",
    );
  };

  return (
    <div className="flex flex-col h-full overflow-hidden relative">
      {!result.ok && result.issues.length > 0 && (
        <div className="absolute top-0 left-0 right-0 z-20 p-3 bg-destructive/10 border-b border-destructive/20 text-destructive text-sm flex flex-col gap-1">
          {result.issues.map((issue) => (
            <div
              key={`${issue.line}-${issue.code}`}
              className="flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                Line {issue.line}: {issue.code} — {issue.message}
              </span>
            </div>
          ))}
        </div>
      )}

      <ContextMenu>
        <ContextMenuTrigger
          ref={containerRef}
          className="relative flex-1 overflow-hidden bg-muted/35 bg-[radial-gradient(color-mix(in_oklab,var(--border)_75%,transparent)_1px,transparent_1px)] [background-size:18px_18px] cursor-grab active:cursor-grabbing"
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <div
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
              transformOrigin: "0 0",
            }}
            // biome-ignore lint/security/noDangerouslySetInnerHtml: The SVG output is trusted
            dangerouslySetInnerHTML={{ __html: svg }}
            className="absolute inset-0 [&>svg]:rounded-xl [&>svg]:shadow-md [&>svg]:ring-1 [&>svg]:ring-border/60"
          />
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem onClick={fitToWindow}>
            Fit the window
          </ContextMenuItem>
          <ContextMenuItem onClick={downloadSvg}>Download SVG</ContextMenuItem>
          <ContextMenuItem onClick={downloadSource}>
            Download FTMD
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    </div>
  );
}
