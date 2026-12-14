"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const ref = error instanceof Error && "digest" in error ? String((error as Error & { digest?: string }).digest ?? "") : "";
  return (
    <div className="wrap grid min-h-[50vh] place-items-center py-16 text-center">
      <div>
        <h1 className="h-display text-3xl">Something went wrong</h1>
        <p className="mt-3 text-muted">Please try again. If it keeps happening, send the error reference below to your developer.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button onClick={() => retry()} className="btn-primary">
            Try again
          </button>
          <Link href="/admin" className="btn-outline">
            Back to dashboard
          </Link>
        </div>
        {ref && <p className="mt-6 text-xs text-muted">Error reference: {ref}</p>}
      </div>
    </div>
  );
}
