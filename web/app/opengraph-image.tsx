import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#1c2430";
const INK_2 = "#39424f";
const PAPER = "#f7f1e3";
const CARD = "#fcf9f1";
const RULE = "#ded4bd";
const ACCENT = "#f6d455";
const MINT = "#84d9ac";

function OptionRow({
  letter,
  label,
  right = false,
}: {
  letter: string;
  label: string;
  right?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "12px 16px",
        borderRadius: 16,
        background: right ? MINT : CARD,
        border: `2px solid ${right ? MINT : RULE}`,
        boxShadow: right ? "0 4px 0 0 #2f8a63" : "0 4px 0 0 #d3c19c",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 36,
          height: 36,
          borderRadius: 10,
          background: right ? INK : "#efe7d4",
          color: right ? PAPER : INK_2,
          fontSize: 20,
          fontWeight: 700,
        }}
      >
        {letter}
      </div>
      <div style={{ fontSize: 27, fontWeight: 600, color: INK }}>{label}</div>
    </div>
  );
}

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 48,
          padding: "64px 72px",
          background: PAPER,
          fontFamily: "sans-serif",
        }}
      >
        {/* Left: brand */}
        <div style={{ display: "flex", flexDirection: "column", width: 570 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                position: "relative",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 76,
                height: 76,
                borderRadius: 22,
                background: ACCENT,
                boxShadow: "0 5px 0 0 #d8a72b",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 38,
                  height: 34,
                  borderRadius: "5px 5px 15px 15px",
                  background: CARD,
                  border: `3px solid ${INK}`,
                  color: INK,
                  fontSize: 24,
                  fontWeight: 800,
                  lineHeight: 1,
                }}
              >
                ?
              </div>
              <div
                style={{
                  position: "absolute",
                  right: 10,
                  top: 31,
                  width: 12,
                  height: 17,
                  border: `3px solid ${INK}`,
                  borderLeft: "none",
                  borderRadius: "0 9px 9px 0",
                }}
              />
            </div>
            <div style={{ fontSize: 34, fontWeight: 700, color: INK_2 }}>Çok oyunculu bilgi yarışması</div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              marginTop: 40,
              fontSize: 108,
              fontWeight: 800,
              letterSpacing: -4,
              lineHeight: 0.98,
              color: INK,
            }}
          >
            <div>Quiz</div>
            <div style={{ display: "flex" }}>
              <div style={{ background: ACCENT, borderRadius: 14, padding: "0 14px" }}>Mocha</div>
            </div>
          </div>

          <div style={{ marginTop: 34, fontSize: 30, lineHeight: 1.35, color: INK_2, maxWidth: 520 }}>
            Arkadaşlarını masaya çağır, oda kodunu paylaş; hızlı cevaplayan kazansın.
          </div>
        </div>

        {/* Right: question card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 430,
            padding: 26,
            borderRadius: 28,
            background: CARD,
            border: `2px solid ${RULE}`,
            boxShadow: "0 10px 0 0 #d3c19c",
            transform: "rotate(1.5deg)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: 22,
              fontWeight: 600,
              color: INK_2,
            }}
          >
            <div>Soru 4 / 10</div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 52,
                height: 52,
                borderRadius: 26,
                background: ACCENT,
                border: `3px solid ${INK}`,
                color: INK,
                fontSize: 24,
                fontWeight: 800,
              }}
            >
              24
            </div>
          </div>
          <div style={{ marginTop: 16, marginBottom: 20, fontSize: 32, fontWeight: 700, lineHeight: 1.2, color: INK }}>
            Avustralya&apos;nın başkenti hangi şehirdir?
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <OptionRow letter="A" label="Sydney" />
            <OptionRow letter="B" label="Melbourne" />
            <OptionRow letter="C" label="Kanberra" right />
            <OptionRow letter="D" label="Perth" />
          </div>
        </div>
      </div>
    ),
    size
  );
}
