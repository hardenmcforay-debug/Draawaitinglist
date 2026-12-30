"use client";

import { useEffect } from "react";

export default function GlobalError({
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
      console.error("[draa:global-error]", digest || "render_error");
    }
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#b7d0e3",
          color: "#05080d",
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif",
        }}
      >
        <title>Something went wrong</title>
        <main
          style={{
            width: "min(32rem, calc(100% - 2rem))",
            padding: "1.8rem",
            borderRadius: "1.4rem",
            background: "#0c1118",
            color: "white",
            textAlign: "center",
          }}
        >
          <h1 style={{ margin: 0, fontSize: "1.5rem" }}>
            Something went wrong. Please try again.
          </h1>
          <p style={{ margin: "0.85rem 0 0", color: "rgba(255,255,255,0.65)" }}>
            Please try again. If the problem continues, come back in a few
            minutes.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              marginTop: "1.5rem",
              height: "2.9rem",
              padding: "0 1.35rem",
              border: 0,
              borderRadius: "0.85rem",
              background: "linear-gradient(180deg, #4d84ff 0%, #2f6bff 100%)",
              color: "white",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
