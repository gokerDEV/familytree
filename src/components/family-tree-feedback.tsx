"use client";

import { AlertTriangle, X } from "lucide-react";
import { type ErrorInfo, unstable_catchError } from "next/error";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";

function PreviewErrorFallback(
  { resetKey }: { resetKey: string },
  { error, reset }: ErrorInfo,
) {
  // Retry automatically once the input changes (e.g. the user keeps typing).
  const initialKey = useRef(resetKey);
  useEffect(() => {
    if (resetKey !== initialKey.current) reset();
  }, [resetKey, reset]);

  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
      <AlertTriangle className="h-8 w-8 text-destructive" />
      <p className="font-medium">The preview could not be rendered.</p>
      <p className="max-w-md text-xs text-muted-foreground">{error.message}</p>
      <Button variant="outline" size="sm" onClick={() => reset()}>
        Try again
      </Button>
    </div>
  );
}

export const PreviewErrorBoundary = unstable_catchError(PreviewErrorFallback);

export function StorageBanner({
  message,
  tone,
  onDismiss,
}: {
  message: string;
  tone: "error" | "warning";
  onDismiss?: () => void;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={
        tone === "error"
          ? "flex items-center gap-2 border-b border-destructive/20 bg-destructive/10 px-4 py-2 text-sm text-destructive"
          : "flex items-center gap-2 border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-sm text-amber-700 dark:text-amber-400"
      }
    >
      <AlertTriangle className="h-4 w-4 shrink-0" />
      <span className="flex-1">{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="rounded p-1 hover:bg-black/5"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
