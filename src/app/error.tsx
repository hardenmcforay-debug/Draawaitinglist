"use client";

import { useEffect } from "react";
import { WAITLIST_PUBLIC_ERRORS } from "@/lib/waitlist-errors";

export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      const digest =
        error && typeof error === "object" && "digest" in error
          ? String((error as { digest?: unknown }).digest ?? "")
          : "";
      console.error("[draa:error-boundary]", digest || "render_error");
    }
  }, [error]);

  return (
    <div className="site-shell">
      <div className="site-frame flex min-h-[70vh] items-center justify-center px-5 py-16">
        <div className="form-shell w-full max-w-lg text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            {WAITLIST_PUBLIC_ERRORS.unexpected}
          </h1>
          <p className="mt-3 text-[0.95rem] leading-relaxed text-white/65">
            Please try again. If the problem continues, come back in a few
            minutes.
          </p>
          <button type="button" className="btn-primary mt-6" onClick={() => retry()}>
            Try again
          </button>
        </div>
      </div>
    </div>
  );
}
