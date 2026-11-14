"use client";

import { AlertTriangle } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex h-screen w-full flex-col items-center justify-center gap-4 p-6 text-center">
      <AlertTriangle className="h-10 w-10 text-destructive" />
      <h1 className="font-heading text-xl font-semibold">
        Something went wrong
      </h1>
      <p className="max-w-md text-sm text-muted-foreground">
        The editor crashed unexpectedly. Your data is stored in this browser and
        has not been deleted.
      </p>
      <Button onClick={() => unstable_retry()}>Try again</Button>
    </main>
  );
}
