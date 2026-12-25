import { ImageResponse } from "next/og";

export const alt =
  "dMAT Practice — Digital Master Test Preparation & Mock Examinations";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#f8f8f6",
          padding: "64px 72px",
          fontFamily: "sans-serif",
          borderTop: "10px solid #9e005d",
        }}
      >
        {/* Top Brand Row */}
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              width: "52px",
              height: "52px",
              padding: "6px",
              gap: "4px",
              backgroundColor: "#f2f2ef",
              border: "2px solid #cfcfc9",
              borderRadius: "10px",
            }}
          >
            <div
              style={{
                width: "16px",
                height: "16px",
                backgroundColor: "#14181f",
                borderRadius: "3px",
              }}
            />
            <div
              style={{
                width: "16px",
                height: "16px",
                backgroundColor: "#cfcfc9",
                borderRadius: "3px",
              }}
            />
            <div
              style={{
                width: "16px",
                height: "16px",
                backgroundColor: "#cfcfc9",
                borderRadius: "3px",
              }}
            />
            <div
              style={{
                width: "16px",
                height: "16px",
                backgroundColor: "#9e005d",
                borderRadius: "3px",
              }}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span
              style={{
                fontSize: "28px",
                fontWeight: 700,
                color: "#14181f",
                letterSpacing: "-0.02em",
              }}
            >
              dMAT Practice
            </span>
            <span style={{ fontSize: "16px", color: "#5a6270" }}>
              Digital Master Test Preparation
            </span>
          </div>
        </div>

        {/* Main Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <span
            style={{
              fontSize: "56px",
              fontWeight: 700,
              color: "#14181f",
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
              maxWidth: "960px",
            }}
          >
            Focused preparation for the Digital Master Test.
          </span>
          <span
            style={{
              fontSize: "24px",
              color: "#5a6270",
              lineHeight: 1.4,
              maxWidth: "900px",
            }}
          >
            Programmatically generated practice questions and a 90-minute Core
            Module mock examination across Figure Sequences, Mathematical
            Equations, and Latin Squares.
          </span>
        </div>

        {/* Bottom Module Badges */}
        <div style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
          {[
            "Figure Sequences",
            "Mathematical Equations",
            "Latin Squares",
            "90-Min Core Mock Exam",
          ].map((label) => (
            <div
              key={label}
              style={{
                backgroundColor: "#ffffff",
                border: "1.5px solid #cfcfc9",
                borderRadius: "8px",
                padding: "10px 18px",
                fontSize: "18px",
                fontWeight: 600,
                color: "#14181f",
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
