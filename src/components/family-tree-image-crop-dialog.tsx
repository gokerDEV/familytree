"use client";

import type React from "react";
import { useEffect, useRef, useState } from "react";
import ReactCrop, {
  type Crop,
  centerCrop,
  makeAspectCrop,
  type PixelCrop,
} from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ImageCropDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  imageUrl: string | null;
  onCropComplete: (dataUrl: string) => void;
}

const PORTRAIT_WIDTH_PX = 151;
const PORTRAIT_HEIGHT_PX = 227;
const PORTRAIT_ASPECT = 4 / 6;

function centerAspectCrop(
  mediaWidth: number,
  mediaHeight: number,
  aspect: number,
) {
  return centerCrop(
    makeAspectCrop({ unit: "%", width: 90 }, aspect, mediaWidth, mediaHeight),
    mediaWidth,
    mediaHeight,
  );
}

export function FamilyTreeImageCropDialog({
  open,
  onOpenChange,
  imageUrl,
  onCropComplete,
}: ImageCropDialogProps) {
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (!open) {
      setCrop(undefined);
      setCompletedCrop(undefined);
    }
  }, [open]);

  const onImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { width, height } = e.currentTarget;
    setCrop(centerAspectCrop(width, height, PORTRAIT_ASPECT));
  };

  const handleSave = async () => {
    if (!completedCrop || !imgRef.current) return;

    const image = imgRef.current;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // We want the exact output size
    canvas.width = PORTRAIT_WIDTH_PX;
    canvas.height = PORTRAIT_HEIGHT_PX;

    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;

    // Draw the cropped image onto the canvas, resized to 151x227
    ctx.drawImage(
      image,
      completedCrop.x * scaleX,
      completedCrop.y * scaleY,
      completedCrop.width * scaleX,
      completedCrop.height * scaleY,
      0,
      0,
      PORTRAIT_WIDTH_PX,
      PORTRAIT_HEIGHT_PX,
    );

    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    onCropComplete(dataUrl);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Crop Image</DialogTitle>
          <DialogDescription>
            Adjust the crop area to fit the portrait.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center justify-center p-4 bg-muted/50 rounded-md overflow-hidden min-h-[300px]">
          {imageUrl ? (
            <ReactCrop
              crop={crop}
              onChange={(_, percentCrop) => setCrop(percentCrop)}
              onComplete={(c) => setCompletedCrop(c)}
              aspect={PORTRAIT_ASPECT}
            >
              {/* biome-ignore lint/performance/noImgElement: local blob: URL for cropping */}
              <img
                ref={imgRef}
                src={imageUrl}
                alt="Crop preview"
                className="max-h-[500px] w-auto object-contain"
                onLoad={onImageLoad}
              />
            </ReactCrop>
          ) : (
            <span className="text-sm text-muted-foreground">
              No image provided
            </span>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={!completedCrop?.width || !completedCrop?.height}
          >
            Save image
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
