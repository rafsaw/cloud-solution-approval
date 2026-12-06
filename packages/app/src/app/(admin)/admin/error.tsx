"use client";

import { Button } from "@csa/ui/components/button";

/** Error boundary of the admin pages. Server errors are logged by `instrumentation.ts`. */
export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : undefined;
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Something went wrong</h1>
      <p className="text-muted-foreground mt-2 text-sm">The page could not be loaded. Please try again.</p>
      {digest && <p className="text-muted-foreground mt-2 text-xs">Reference: {digest}</p>}
      <Button className="mt-6" onClick={() => retry()}>
        Try again
      </Button>
    </main>
  );
}
