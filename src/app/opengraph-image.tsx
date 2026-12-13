import { ImageResponse } from "next/og";

export const alt = "Veto — Solana Token Safety Audit & Safe Launch";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "linear-gradient(135deg, #0F1015 0%, #171626 60%, #241F47 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "16px",
              background: "#AB9FF2",
              color: "#141416",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "30px",
              fontWeight: 800,
            }}
          >
            V.
          </div>
          <span style={{ fontSize: "34px", fontWeight: 700, letterSpacing: "-0.02em" }}>
            veto
          </span>
          <span
            style={{
              marginLeft: "12px",
              padding: "6px 14px",
              borderRadius: "999px",
              background: "rgba(16, 185, 129, 0.16)",
              color: "#34D399",
              fontSize: "18px",
              fontWeight: 600,
            }}
          >
            SOLANA MAINNET & DEVNET
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ fontSize: "64px", fontWeight: 800, lineHeight: 1.08, letterSpacing: "-0.03em" }}>
            Audit Before You Ape.
          </div>
          <div style={{ fontSize: "28px", color: "#A1A1AA", maxWidth: "900px", lineHeight: 1.35 }}>
            Instant SPL safety verdicts, dev wallet & funding cluster detection, and rug-proof token launches.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.12)",
            paddingTop: "24px",
            fontSize: "22px",
            color: "#D4D4D8",
          }}
        >
          <span>Mint & Freeze Checks · Holder Clusters · Safe Launch</span>
          <span style={{ color: "#AB9FF2", fontWeight: 700 }}>veto-solana.vercel.app</span>
        </div>
      </div>
    ),
    size
  );
}
