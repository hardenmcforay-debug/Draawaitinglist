import { ImageResponse } from "next/og";

export const alt = "Draa — Everyday services. One platform. Endless possibilities.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#080B12",
          color: "white",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
          }}
        >
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: "#2563EB",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 24,
              fontWeight: 700,
            }}
          >
            D
          </div>
          <div style={{ fontSize: 32, fontWeight: 600, letterSpacing: -1 }}>
            Draa
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 650,
              letterSpacing: -2,
              lineHeight: 1.1,
              maxWidth: 900,
            }}
          >
            Everyday services. One platform. Endless possibilities.
          </div>
          <div style={{ marginTop: 24, fontSize: 24, color: "#93C5FD" }}>
            Coming soon to Sierra Leone
          </div>
        </div>
      </div>
    ),
    size,
  );
}
