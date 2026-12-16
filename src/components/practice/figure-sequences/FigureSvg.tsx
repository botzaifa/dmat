"use client";

import { useId } from "react";
import type {
  BasicShape,
  DirectionalShape,
  FigureSize,
  FigureSpec,
  FillStyle,
  InnerMark,
} from "@/lib/figure-sequences/types";

interface FigureSvgProps {
  figure: FigureSpec;
  className?: string;
}

const INK = "#14181f";
const ACCENT = "#1d3b8b";
const GUIDE = "#d6d6d0";

const PERIMETER_COORDS: readonly [number, number][] = [
  [26, 26], // 0: TL
  [50, 26], // 1: TC
  [74, 26], // 2: TR
  [74, 50], // 3: MR
  [74, 74], // 4: BR
  [50, 74], // 5: BC
  [26, 74], // 6: BL
  [26, 50], // 7: ML
];

const COMPASS_COORDS: readonly [number, number][] = [
  [50, 11], // 0: N
  [77.5, 22.5], // 1: NE
  [89, 50], // 2: E
  [77.5, 77.5], // 3: SE
  [50, 89], // 4: S
  [22.5, 77.5], // 5: SW
  [11, 50], // 6: W
  [22.5, 22.5], // 7: NW
];

const COLLECTION_POSITIONS: Record<number, readonly [number, number][]> = {
  1: [[50, 50]],
  2: [
    [33, 50],
    [67, 50],
  ],
  3: [
    [50, 32],
    [32, 65],
    [68, 65],
  ],
  4: [
    [34, 34],
    [66, 34],
    [34, 66],
    [66, 66],
  ],
  5: [
    [29, 29],
    [71, 29],
    [50, 50],
    [29, 71],
    [71, 71],
  ],
  6: [
    [29, 34],
    [50, 34],
    [71, 34],
    [29, 66],
    [50, 66],
    [71, 66],
  ],
};

function resolveFill(
  fill: FillStyle,
  hatchId: string,
  dotId: string,
  color: string
): string {
  switch (fill) {
    case "outline":
      return "#ffffff";
    case "solid":
      return color;
    case "hatched":
      return `url(#${hatchId})`;
    case "dotted":
      return `url(#${dotId})`;
  }
}

function renderBasicShape(
  shape: BasicShape,
  cx: number,
  cy: number,
  r: number,
  fillAttr: string,
  strokeColor: string,
  key?: string
) {
  const strokeWidth = 2;

  switch (shape) {
    case "circle":
      return (
        <circle
          key={key}
          cx={cx}
          cy={cy}
          r={r}
          fill={fillAttr}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
        />
      );
    case "square":
      return (
        <rect
          key={key}
          x={cx - r * 0.88}
          y={cy - r * 0.88}
          width={r * 1.76}
          height={r * 1.76}
          rx={1.5}
          fill={fillAttr}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
        />
      );
    case "diamond": {
      const pts = `${cx},${cy - r * 1.08} ${cx + r * 1.08},${cy} ${cx},${cy + r * 1.08} ${cx - r * 1.08},${cy}`;
      return (
        <polygon
          key={key}
          points={pts}
          fill={fillAttr}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
    }
    case "triangle": {
      const h = r * 1.05;
      const w = r * 1.05;
      const pts = `${cx},${cy - h} ${cx + w},${cy + h * 0.85} ${cx - w},${cy + h * 0.85}`;
      return (
        <polygon
          key={key}
          points={pts}
          fill={fillAttr}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
    }
    case "pentagon": {
      const pts = Array.from({ length: 5 }, (_, i) => {
        const angle = ((i * 72 - 90) * Math.PI) / 180;
        return `${(cx + r * 1.05 * Math.cos(angle)).toFixed(2)},${(
          cy +
          r * 1.05 * Math.sin(angle)
        ).toFixed(2)}`;
      }).join(" ");
      return (
        <polygon
          key={key}
          points={pts}
          fill={fillAttr}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
    }
    case "hexagon": {
      const pts = Array.from({ length: 6 }, (_, i) => {
        const angle = ((i * 60 - 90) * Math.PI) / 180;
        return `${(cx + r * 1.05 * Math.cos(angle)).toFixed(2)},${(
          cy +
          r * 1.05 * Math.sin(angle)
        ).toFixed(2)}`;
      }).join(" ");
      return (
        <polygon
          key={key}
          points={pts}
          fill={fillAttr}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
    }
    case "cross": {
      const t = r * 0.38;
      const l = r * 1.02;
      const d = `M ${cx - t} ${cy - l} H ${cx + t} V ${cy - t} H ${cx + l} V ${cy + t} H ${cx + t} V ${cy + l} H ${cx - t} V ${cy + t} H ${cx - l} V ${cy - t} H ${cx - t} Z`;
      return (
        <path
          key={key}
          d={d}
          fill={fillAttr}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
    }
  }
}

function getDirectionalPath(shape: DirectionalShape): {
  d: string;
  markCenter: [number, number];
} {
  switch (shape) {
    case "arrow":
      return {
        d: "M 50 22 L 73 46 H 59 V 76 H 41 V 46 H 27 Z",
        markCenter: [50, 56],
      };
    case "triangle":
      return {
        d: "M 50 21 L 72 74 H 28 Z",
        markCenter: [50, 57],
      };
    case "chevron":
      return {
        d: "M 50 23 L 75 68 H 59 L 50 51 L 41 68 H 25 Z",
        markCenter: [50, 38],
      };
    case "semicircle":
      return {
        d: "M 24 62 A 26 26 0 0 1 76 62 Z",
        markCenter: [50, 50],
      };
    case "l_shape":
      return {
        d: "M 33 24 H 49 V 59 H 72 V 75 H 33 Z",
        markCenter: [41, 67],
      };
  }
}

function renderInnerMark(
  mark: InnerMark,
  cx: number,
  cy: number,
  parentFill: FillStyle
) {
  if (mark === "none") return null;
  const fg = parentFill === "solid" ? "#ffffff" : INK;

  switch (mark) {
    case "dot":
      return <circle cx={cx} cy={cy} r={3.6} fill={fg} />;
    case "ring":
      return (
        <circle
          cx={cx}
          cy={cy}
          r={4.2}
          fill={parentFill === "solid" ? INK : "#ffffff"}
          stroke={fg}
          strokeWidth={2}
        />
      );
    case "cross":
      return (
        <g stroke={fg} strokeWidth={2} strokeLinecap="round">
          <line x1={cx - 4} y1={cy - 4} x2={cx + 4} y2={cy + 4} />
          <line x1={cx + 4} y1={cy - 4} x2={cx - 4} y2={cy + 4} />
        </g>
      );
  }
}

function sizeToRadius(size: FigureSize, base: number): number {
  switch (size) {
    case "sm":
      return base * 0.68;
    case "md":
      return base;
    case "lg":
      return base * 1.28;
  }
}

export function FigureSvg({ figure, className = "w-full h-full" }: FigureSvgProps) {
  const uid = useId().replace(/:/g, "");
  const hatchInkId = `hatch-ink-${uid}`;
  const hatchAccentId = `hatch-acc-${uid}`;
  const dotInkId = `dot-ink-${uid}`;
  const dotAccentId = `dot-acc-${uid}`;

  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={hatchInkId}
          width="5"
          height="5"
          patternTransform="rotate(45 0 0)"
          patternUnits="userSpaceOnUse"
        >
          <rect width="5" height="5" fill="#ffffff" />
          <line x1="0" y1="0" x2="0" y2="5" stroke={INK} strokeWidth="2.1" />
        </pattern>
        <pattern
          id={hatchAccentId}
          width="5"
          height="5"
          patternTransform="rotate(45 0 0)"
          patternUnits="userSpaceOnUse"
        >
          <rect width="5" height="5" fill="#ffffff" />
          <line x1="0" y1="0" x2="0" y2="5" stroke={ACCENT} strokeWidth="2.1" />
        </pattern>
        <pattern
          id={dotInkId}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
        >
          <rect width="6" height="6" fill="#ffffff" />
          <circle cx="3" cy="3" r="1.4" fill={INK} />
        </pattern>
        <pattern
          id={dotAccentId}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
        >
          <rect width="6" height="6" fill="#ffffff" />
          <circle cx="3" cy="3" r="1.4" fill={ACCENT} />
        </pattern>
      </defs>

      {figure.schema === "orbit" && (
        <g>
          {/* Faint 3x3 structural guide */}
          <rect
            x="14"
            y="14"
            width="72"
            height="72"
            rx="4"
            fill="none"
            stroke={GUIDE}
            strokeWidth="1"
          />
          <line x1="38" y1="14" x2="38" y2="86" stroke={GUIDE} strokeWidth="1" />
          <line x1="62" y1="14" x2="62" y2="86" stroke={GUIDE} strokeWidth="1" />
          <line x1="14" y1="38" x2="86" y2="38" stroke={GUIDE} strokeWidth="1" />
          <line x1="14" y1="62" x2="86" y2="62" stroke={GUIDE} strokeWidth="1" />

          {(() => {
            const slotCounts = new Map<number, number>();
            for (const tok of figure.tokens) {
              slotCounts.set(tok.slot, (slotCounts.get(tok.slot) ?? 0) + 1);
            }
            const seenInSlot = new Map<number, number>();

            return figure.tokens.map((tok) => {
              const baseCoord =
                figure.track === "perimeter"
                  ? PERIMETER_COORDS[((tok.slot % 8) + 8) % 8]
                  : [
                      26 + (tok.slot % 3) * 24,
                      26 + Math.floor(tok.slot / 3) * 24,
                    ];

              const countHere = slotCounts.get(tok.slot) ?? 1;
              const idxHere = seenInSlot.get(tok.slot) ?? 0;
              seenInSlot.set(tok.slot, idxHere + 1);

              const offset =
                countHere > 1 ? (idxHere === 0 ? -3.8 : 3.8) : 0;
              const baseR = countHere > 1 ? 5.6 : 7.4;
              const r = sizeToRadius(tok.size, baseR);

              const strokeColor = tok.accent ? ACCENT : INK;
              const fillAttr = resolveFill(
                tok.fill,
                tok.accent ? hatchAccentId : hatchInkId,
                tok.accent ? dotAccentId : dotInkId,
                strokeColor
              );

              return renderBasicShape(
                tok.shape,
                baseCoord[0] + offset,
                baseCoord[1] + offset,
                r,
                fillAttr,
                strokeColor,
                tok.id
              );
            });
          })()}
        </g>
      )}

      {figure.schema === "transform" && (
        <g>
          {figure.satelliteSlot !== null && (
            <circle
              cx="50"
              cy="50"
              r="39"
              fill="none"
              stroke={GUIDE}
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          )}

          {(() => {
            const scale =
              figure.size === "sm" ? 0.68 : figure.size === "lg" ? 1.15 : 0.92;
            const { d, markCenter } = getDirectionalPath(figure.shape);
            const fillAttr = resolveFill(figure.fill, hatchInkId, dotInkId, INK);

            return (
              <g
                transform={`translate(50 50) rotate(${figure.rotation}) scale(${scale}) translate(-50 -50)`}
              >
                <path
                  d={d}
                  fill={fillAttr}
                  stroke={INK}
                  strokeWidth={2.2 / scale}
                  strokeLinejoin="round"
                />
                {renderInnerMark(
                  figure.innerMark,
                  markCenter[0],
                  markCenter[1],
                  figure.fill
                )}
              </g>
            );
          })()}

          {figure.satelliteSlot !== null &&
            (() => {
              const [sx, sy] =
                COMPASS_COORDS[((figure.satelliteSlot % 8) + 8) % 8];
              return (
                <circle
                  cx={sx}
                  cy={sy}
                  r="4.6"
                  fill={ACCENT}
                  stroke="#ffffff"
                  strokeWidth="1.2"
                />
              );
            })()}
        </g>
      )}

      {figure.schema === "collection" && (
        <g>
          {(COLLECTION_POSITIONS[figure.count] ?? COLLECTION_POSITIONS[1]).map(
            ([cx, cy], idx) => {
              const cappedBase = figure.count >= 5 ? 7.6 : 8.8;
              const r = sizeToRadius(figure.size, cappedBase);
              const itemFill =
                figure.alternateSecondFill && idx % 2 === 1
                  ? figure.alternateSecondFill
                  : figure.fill;
              const fillAttr = resolveFill(itemFill, hatchInkId, dotInkId, INK);
              return renderBasicShape(
                figure.shape,
                cx,
                cy,
                r,
                fillAttr,
                INK,
                `item-${idx}`
              );
            }
          )}
        </g>
      )}

      {figure.schema === "grid_cells" && (
        <g>
          <rect
            x="14"
            y="14"
            width="72"
            height="72"
            rx="4"
            fill="#ffffff"
            stroke={GUIDE}
            strokeWidth="1.2"
          />
          <line x1="38" y1="14" x2="38" y2="86" stroke={GUIDE} strokeWidth="1" />
          <line x1="62" y1="14" x2="62" y2="86" stroke={GUIDE} strokeWidth="1" />
          <line x1="14" y1="38" x2="86" y2="38" stroke={GUIDE} strokeWidth="1" />
          <line x1="14" y1="62" x2="86" y2="62" stroke={GUIDE} strokeWidth="1" />

          {figure.cells.map((cellFill, idx) => {
            if (!cellFill) return null;
            const r = Math.floor(idx / 3);
            const c = idx % 3;
            const x = 16.5 + c * 24;
            const y = 16.5 + r * 24;
            const fillAttr = resolveFill(cellFill, hatchInkId, dotInkId, INK);
            return (
              <rect
                key={`cell-${idx}`}
                x={x}
                y={y}
                width={19}
                height={19}
                rx={2.5}
                fill={fillAttr}
                stroke={INK}
                strokeWidth="1.6"
              />
            );
          })}

          {figure.cornerMarker !== null &&
            (() => {
              const [sx, sy] =
                COMPASS_COORDS[((figure.cornerMarker % 8) + 8) % 8];
              return (
                <circle
                  cx={sx}
                  cy={sy}
                  r="4.2"
                  fill={ACCENT}
                  stroke="#ffffff"
                  strokeWidth="1.2"
                />
              );
            })()}
        </g>
      )}
    </svg>
  );
}
