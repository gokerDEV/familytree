"use client";

import { Image as ImageIcon, Trash2, UploadCloud } from "lucide-react";
import type React from "react";
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { type FamilyTreeDataMap, parseFamilyTree } from "@/lib/familytree";
import { FamilyTreeImageCropDialog } from "./family-tree-image-crop-dialog";

interface FamilyTreeDataSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  source: string;
  dataMap: FamilyTreeDataMap;
  onChangeDataMap: (newMap: FamilyTreeDataMap) => void;
}

export function FamilyTreeDataSheet({
  open,
  onOpenChange,
  source,
  dataMap,
  onChangeDataMap,
}: FamilyTreeDataSheetProps) {
  const [cropDialogOpen, setCropDialogOpen] = useState(false);
  const [cropImageUrl, setCropImageUrl] = useState<string | null>(null);
  const [activeRefId, setActiveRefId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Determine active and inactive persons
  const { activeRows, inactiveRows } = useMemo(() => {
    const parsed = parseFamilyTree(source);
    const activeRefs = new Set<string>();

    const active = parsed.document.persons.map((p) => {
      const refId = `@${p.id}`;
      activeRefs.add(refId);
      return {
        refId,
        personId: p.id,
        displayName: p.name || p.id,
        data: dataMap[refId] || {},
      };
    });

    const inactive: Array<{
      refId: string;
      displayName: string;
      data: Record<string, string>;
    }> = [];
    for (const refId of Object.keys(dataMap)) {
      if (!activeRefs.has(refId)) {
        inactive.push({
          refId,
          displayName: refId,
          data: dataMap[refId] as Record<string, string>,
        });
      }
    }

    return { activeRows: active, inactiveRows: inactive };
  }, [source, dataMap]);

  const handleSync = () => {
    const newMap = { ...dataMap };
    let changed = false;
    for (const row of activeRows) {
      if (!newMap[row.refId]) {
        newMap[row.refId] = {};
        changed = true;
      }
    }
    if (changed) {
      onChangeDataMap(newMap);
    }
  };

  const handleThumbnailClick = (refId: string) => {
    setActiveRefId(refId);
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (
      file &&
      (file.type === "image/jpeg" ||
        file.type === "image/png" ||
        file.type === "image/webp")
    ) {
      const url = URL.createObjectURL(file);
      setCropImageUrl(url);
      setCropDialogOpen(true);
    }
    // reset
    if (e.target) {
      e.target.value = "";
    }
  };

  const handleCropComplete = (dataUrl: string) => {
    if (activeRefId) {
      onChangeDataMap({
        ...dataMap,
        [activeRefId]: {
          ...dataMap[activeRefId],
          image: dataUrl,
        },
      });
    }
    // clean up object URL
    if (cropImageUrl) {
      URL.revokeObjectURL(cropImageUrl);
    }
    setCropImageUrl(null);
    setActiveRefId(null);
  };

  const handleRemoveImage = (refId: string) => {
    const updatedPersonData = { ...dataMap[refId] };
    delete updatedPersonData.image;
    onChangeDataMap({
      ...dataMap,
      [refId]: updatedPersonData,
    });
  };

  const handleDeleteData = (refId: string) => {
    const newMap = { ...dataMap };
    delete newMap[refId];
    onChangeDataMap(newMap);
  };

  const renderRow = (
    row: { refId: string; displayName: string; data: Record<string, string> },
    isActive: boolean,
  ) => {
    const hasImage = !!row.data.image;

    return (
      <div
        key={row.refId}
        className={`flex items-start gap-4 p-3 rounded-lg border bg-card text-card-foreground shadow-sm ${!isActive ? "opacity-50 grayscale" : ""}`}
      >
        <button
          type="button"
          className="relative w-[75px] h-[113px] bg-muted border-2 border-dashed border-muted-foreground/25 rounded cursor-pointer overflow-hidden flex flex-col items-center justify-center shrink-0 hover:bg-muted/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => handleThumbnailClick(row.refId)}
          title={isActive ? "Click to upload image" : "Inactive person"}
          aria-label={`Upload image for ${row.displayName}`}
        >
          {hasImage ? (
            // biome-ignore lint/performance/noImgElement: data: URLs from local storage; next/image adds no value
            <img
              src={row.data.image}
              alt={row.displayName}
              className="w-full h-full object-cover"
            />
          ) : (
            <>
              <UploadCloud className="w-6 h-6 text-muted-foreground/50 mb-1" />
              <span className="text-[10px] text-muted-foreground/70 text-center leading-tight px-1">
                Add image
              </span>
            </>
          )}
        </button>
        <div className="flex-1 min-w-0 py-1 flex flex-col gap-1">
          <div className="font-medium text-sm truncate">{row.displayName}</div>
          <div className="text-xs text-muted-foreground truncate">
            {row.refId}
          </div>
          {!isActive && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-secondary text-secondary-foreground w-fit mt-1">
              Inactive
            </span>
          )}
          <div className="mt-auto pt-2">
            {isActive ? (
              hasImage && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={() => handleRemoveImage(row.refId)}
                >
                  <Trash2 className="w-3 h-3 mr-1.5" />
                  Remove image
                </Button>
              )
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="h-7 px-2 text-xs text-destructive hover:bg-destructive/10"
                onClick={() => handleDeleteData(row.refId)}
              >
                <Trash2 className="w-3 h-3 mr-1.5" />
                Delete data
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="w-[85vw] data-[side=right]:max-w-full! data-[side=right]:w-xl flex flex-col p-0"
        >
          <div className="p-6 pb-4">
            <SheetHeader className="flex flex-row items-center justify-between space-y-0">
              <SheetTitle>Person Images</SheetTitle>
              <Button variant="outline" size="sm" onClick={handleSync}>
                Sync with notation
              </Button>
            </SheetHeader>
          </div>

          <Separator />

          <ScrollArea className="flex-1 min-h-0 p-6">
            <div className="flex flex-col gap-4">
              {activeRows.length > 0 && (
                <div className="flex flex-col gap-3">
                  <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                    Active Persons
                  </h4>
                  {activeRows.map((row) => renderRow(row, true))}
                </div>
              )}

              {inactiveRows.length > 0 && (
                <div className="flex flex-col gap-3 mt-4">
                  <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                    Inactive Persons
                  </h4>
                  {inactiveRows.map((row) => renderRow(row, false))}
                </div>
              )}

              {activeRows.length === 0 && inactiveRows.length === 0 && (
                <div className="text-center text-muted-foreground p-8 flex flex-col items-center gap-2">
                  <ImageIcon className="w-8 h-8 opacity-20" />
                  <p className="text-sm">No persons found in the notation.</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
      />

      <FamilyTreeImageCropDialog
        open={cropDialogOpen}
        onOpenChange={(isOpen) => {
          setCropDialogOpen(isOpen);
          if (!isOpen && cropImageUrl) {
            URL.revokeObjectURL(cropImageUrl);
            setCropImageUrl(null);
            setActiveRefId(null);
          }
        }}
        imageUrl={cropImageUrl}
        onCropComplete={handleCropComplete}
      />
    </>
  );
}
