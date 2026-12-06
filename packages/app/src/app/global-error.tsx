"use client";

import "./(site)/globals.css";

/**
 * Replaces a root layout when the layout itself fails. Renders its own document, so it imports the
 * plain-Tailwind styles of the public pages. Server errors are logged by `instrumentation.ts`.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : undefined;
  return (
    <html lang="en">
      <body className="bg-slate-50 font-sans text-slate-900">
        <title>Error · Cloud Solution Approval</title>
        <main className="mx-auto w-full max-w-5xl px-6 py-12">
          <h1 className="text-2xl font-bold tracking-tight">Something went wrong</h1>
          <p className="mt-2 text-slate-600">The application could not be loaded. Please try again.</p>
          {digest && <p className="mt-2 text-xs text-slate-500">Reference: {digest}</p>}
          <button
            type="button"
            onClick={() => retry()}
            className="mt-6 rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
