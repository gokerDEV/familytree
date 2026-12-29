"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Download, Image as ImageIcon, Paintbrush, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { useSamples } from "../hooks/use-samples";
import type { FamilyTreeVisualConfig } from "../lib/familytree";
import { CARD_TEMPLATES, getCardTemplateLabel } from "../lib/samples";
import { REPOSITORY_URL } from "../lib/site";
import { FamilyTreeHowToSheet } from "./family-tree-how-to-sheet";
import { FamilyTreeTemplateSheet } from "./family-tree-template-sheet";
import { Button, buttonVariants } from "./ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

interface FamilyTreeHeaderProps {
  visualConfig: FamilyTreeVisualConfig;
  setVisualConfig: React.Dispatch<React.SetStateAction<FamilyTreeVisualConfig>>;
  onResetConfig: () => void;
  activeSample: string;
  onSelectSample: (sampleId: string) => void;
  isDirty: boolean;
  onOpenImagesSheet: () => void;
  onExportProject: () => void;
  onImportProject: (file: File) => void;
  showBrand?: boolean;
  showGitHubLink?: boolean;
}

type PendingConfirm = {
  title: string;
  description: string;
  onConfirm: () => void;
};

export function FamilyTreeHeader({
  visualConfig,
  setVisualConfig,
  onResetConfig,
  activeSample,
  onSelectSample,
  isDirty,
  onOpenImagesSheet,
  onExportProject,
  onImportProject,
  showBrand = true,
  showGitHubLink = true,
}: FamilyTreeHeaderProps) {
  const { samples, getSampleLabel } = useSamples();
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(
    null,
  );
  const importInputRef = useRef<HTMLInputElement>(null);
  const [templateSheetOpen, setTemplateSheetOpen] = useState(false);

  const handleSampleChange = (val: string | null) => {
    if (!val || val === activeSample) return;

    if (isDirty) {
      setPendingConfirm({
        title: "Change Example?",
        description:
          "Changing the example will reset the editor. Any modifications you made to this sample will be lost. Do you want to continue?",
        onConfirm: () => onSelectSample(val),
      });
    } else {
      onSelectSample(val);
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPendingConfirm({
      title: "Import project?",
      description:
        "The imported project replaces your Custom tree and its images. Export your current work first if you want to keep it.",
      onConfirm: () => onImportProject(file),
    });
  };

  const confirm = () => {
    pendingConfirm?.onConfirm();
    setPendingConfirm(null);
  };

  return (
    <header className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-border bg-background/95 px-4 py-2">
      <div className="flex flex-wrap items-center gap-2.5">
        {showBrand && (
          <a
            href="/"
            className="mr-1.5 font-semibold text-foreground transition-colors hover:text-muted-foreground"
            aria-label="Familytree home"
          >
            familyTree
          </a>
        )}
        <Select value={activeSample} onValueChange={handleSampleChange}>
          <SelectTrigger
            className="w-[180px] h-8 text-xs"
            aria-label="Load a sample"
          >
            <SelectValue placeholder="Load a sample...">
              {getSampleLabel(activeSample)}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {samples.map((sample) => (
              <SelectItem key={sample.value} value={sample.value}>
                {sample.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-1.5">
          <Select
            value={visualConfig.cardTemplateId}
            onValueChange={(val) =>
              setVisualConfig((prev) => ({
                ...prev,
                cardTemplateId: val || "default",
              }))
            }
          >
            <SelectTrigger
              className="w-[180px] h-8 text-xs"
              aria-label="Card template"
            >
              <SelectValue placeholder="Card Template">
                {getCardTemplateLabel(visualConfig.cardTemplateId)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {CARD_TEMPLATES.map((template) => (
                <SelectItem key={template.value} value={template.value}>
                  {template.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => setTemplateSheetOpen(true)}
            aria-label="Customize template"
            title="Customize template"
          >
            <Paintbrush className="w-4 h-4" />
          </Button>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={onOpenImagesSheet}>
          <ImageIcon className="w-4 h-4 mr-2" />
          Images
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onExportProject}
          title="Download the tree and its images as a project file"
        >
          <Download className="w-4 h-4 mr-2" />
          Export
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => importInputRef.current?.click()}
          title="Load a project file into the Custom tree"
        >
          <Upload className="w-4 h-4 mr-2" />
          Import
        </Button>
        <input
          ref={importInputRef}
          type="file"
          accept="application/json,.json,.familytree.json"
          className="hidden"
          onChange={handleImportFile}
        />
        <FamilyTreeHowToSheet />
        {showGitHubLink && (
          <a
            href={REPOSITORY_URL}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            GitHub
          </a>
        )}
      </div>

      <FamilyTreeTemplateSheet
        open={templateSheetOpen}
        onOpenChange={setTemplateSheetOpen}
        visualConfig={visualConfig}
        setVisualConfig={setVisualConfig}
        onResetConfig={onResetConfig}
      />

      <Dialog.Root
        open={pendingConfirm !== null}
        onOpenChange={(open) => {
          if (!open) setPendingConfirm(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/80 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 supports-backdrop-filter:backdrop-blur-xs" />
          <Dialog.Popup className="fixed left-1/2 top-1/2 z-50 grid w-full max-w-md -translate-x-1/2 -translate-y-1/2 gap-4 border bg-background p-6 shadow-lg sm:rounded-lg transition duration-200 ease-in-out data-ending-style:opacity-0 data-ending-style:scale-95 data-starting-style:opacity-0 data-starting-style:scale-95">
            <div className="flex flex-col space-y-2 text-center sm:text-left">
              <Dialog.Title className="text-lg font-semibold font-heading text-foreground">
                {pendingConfirm?.title}
              </Dialog.Title>
              <Dialog.Description className="text-sm text-muted-foreground">
                {pendingConfirm?.description}
              </Dialog.Description>
            </div>
            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Dialog.Close render={<Button variant="outline" />}>
                Cancel
              </Dialog.Close>
              <Button type="button" onClick={confirm}>
                Continue
              </Button>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </header>
  );
}
