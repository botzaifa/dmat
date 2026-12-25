"use client";

import type {
  MatrixColor,
  MatrixFigure,
  MatrixSpec,
} from "@/lib/figure-sequences/types";

interface FigureSvgProps {
  figure: MatrixSpec;
  className?: string;
}

const CELL = 30;
const GRID_TOTAL = 120;

const COLOR_STYLES: Record<
  MatrixColor,
  { fill: string; stroke: string; strokeWidth: number }
> = {
  black: { fill: "#18181b", stroke: "#09090b", strokeWidth: 1.2 },
  pink: { fill: "#ec4899", stroke: "#be185d", strokeWidth: 1.2 },
  yellow: { fill: "#facc15", stroke: "#a16207", strokeWidth: 1.3 },
  green: { fill: "#16a34a", stroke: "#15803d", strokeWidth: 1.2 },
  orange: { fill: "#f97316", stroke: "#c2410c", strokeWidth: 1.2 },
  blue: { fill: "#2563eb", stroke: "#1d4ed8", strokeWidth: 1.2 },
  white: { fill: "#ffffff", stroke: "#18181b", strokeWidth: 1.8 },
};

function renderCellFigure(fig: MatrixFigure, idx: number) {
  const cx = fig.col * CELL + CELL / 2;
  const cy = fig.row * CELL + CELL / 2;
  const style = COLOR_STYLES[fig.color] ?? COLOR_STYLES.black;
  const transform = `rotate(${fig.angle} ${cx} ${cy})`;

  switch (fig.shape) {
    case "circle":
      return (
        <circle
          key={idx}
          cx={cx}
          cy={cy}
          r={9}
          fill={style.fill}
          stroke={style.stroke}
          strokeWidth={style.strokeWidth}
        />
      );

    case "square":
      return (
        <rect
          key={idx}
          x={cx - 8.5}
          y={cy - 8.5}
          width={17}
          height={17}
          rx={1.5}
          fill={style.fill}
          stroke={style.stroke}
          strokeWidth={style.strokeWidth}
        />
      );

    case "diamond":
      return (
        <polygon
          key={idx}
          points={`${cx},${cy - 10} ${cx + 10},${cy} ${cx},${cy + 10} ${cx - 10},${cy}`}
          fill={style.fill}
          stroke={style.stroke}
          strokeWidth={style.strokeWidth}
          strokeLinejoin="round"
        />
      );

    case "cross": {
      const arm = 3.2;
      const span = 9.2;
      const d = [
        `M ${cx - arm} ${cy - span}`,
        `H ${cx + arm}`,
        `V ${cy - arm}`,
        `H ${cx + span}`,
        `V ${cy + arm}`,
        `H ${cx + arm}`,
        `V ${cy + span}`,
        `H ${cx - arm}`,
        `V ${cy + arm}`,
        `H ${cx - span}`,
        `V ${cy - arm}`,
        `H ${cx - arm}`,
        "Z",
      ].join(" ");
      return (
        <path
          key={idx}
          d={d}
          fill={style.fill}
          stroke={style.stroke}
          strokeWidth={style.strokeWidth}
          strokeLinejoin="round"
        />
      );
    }

    case "triangle":
      // Points UP at 0 deg
      return (
        <polygon
          key={idx}
          points={`${cx},${cy - 9.5} ${cx + 9.5},${cy + 8.5} ${cx - 9.5},${cy + 8.5}`}
          transform={transform}
          fill={style.fill}
          stroke={style.stroke}
          strokeWidth={style.strokeWidth}
          strokeLinejoin="round"
        />
      );

    case "arrow": {
      // Bold UP arrow at 0 deg
      const d = [
        `M ${cx} ${cy - 10}`,
        `L ${cx + 8.5} ${cy - 1}`,
        `H ${cx + 3.4}`,
        `V ${cy + 9.5}`,
        `H ${cx - 3.4}`,
        `V ${cy - 1}`,
        `H ${cx - 8.5}`,
        "Z",
      ].join(" ");
      return (
        <path
          key={idx}
          d={d}
          transform={transform}
          fill={style.fill}
          stroke={style.stroke}
          strokeWidth={style.strokeWidth}
          strokeLinejoin="round"
        />
      );
    }

    case "semicircle": {
      // Top dome, flat bottom at 0 deg
      const r = 9.5;
      const d = `M ${cx - r} ${cy + 4} A ${r} ${r} 0 0 1 ${cx + r} ${cy + 4} Z`;
      return (
        <path
          key={idx}
          d={d}
          transform={transform}
          fill={style.fill}
          stroke={style.stroke}
          strokeWidth={style.strokeWidth}
          strokeLinejoin="round"
        />
      );
    }

    case "l_shape": {
      // Distinct asymmetrical L-bracket at 0 deg
      const d = [
        `M ${cx - 8.5} ${cy - 9}`,
        `H ${cx - 2}`,
        `V ${cy + 2.5}`,
        `H ${cx + 8.5}`,
        `V ${cy + 9}`,
        `H ${cx - 8.5}`,
        "Z",
      ].join(" ");
      return (
        <path
          key={idx}
          d={d}
          transform={transform}
          fill={style.fill}
          stroke={style.stroke}
          strokeWidth={style.strokeWidth}
          strokeLinejoin="round"
        />
      );
    }

    case "pacman": {
      // 3/4 disc missing upper-right wedge at 0 deg
      const r = 9.2;
      const d = [
        `M ${cx} ${cy}`,
        `L ${cx + r} ${cy}`,
        `A ${r} ${r} 0 1 1 ${cx} ${cy - r}`,
        "Z",
      ].join(" ");
      return (
        <path
          key={idx}
          d={d}
          transform={transform}
          fill={style.fill}
          stroke={style.stroke}
          strokeWidth={style.strokeWidth}
          strokeLinejoin="round"
        />
      );
    }
  }
}

export function FigureSvg({ figure, className = "" }: FigureSvgProps) {
  return (
    <svg
      viewBox={`0 0 ${GRID_TOTAL} ${GRID_TOTAL}`}
      className={`block select-none ${className}`}
      aria-hidden="true"
    >
      {/* Pure crisp white cell canvas so high-contrast dMAT palette colors remain faithful */}
      <rect x={0} y={0} width={GRID_TOTAL} height={GRID_TOTAL} fill="#ffffff" />

      {/* 4x4 internal grid dividers */}
      {[1, 2, 3].map((i) => (
        <g key={i}>
          <line
            x1={i * CELL}
            y1={0}
            x2={i * CELL}
            y2={GRID_TOTAL}
            stroke="#cbd5e1"
            strokeWidth={1}
          />
          <line
            x1={0}
            y1={i * CELL}
            x2={GRID_TOTAL}
            y2={i * CELL}
            stroke="#cbd5e1"
            strokeWidth={1}
          />
        </g>
      ))}

      {/* Non-overlapping matrix figures */}
      {figure.figures.map((fig, idx) => renderCellFigure(fig, idx))}

      {/* Outer matrix border */}
      <rect
        x={0.75}
        y={0.75}
        width={GRID_TOTAL - 1.5}
        height={GRID_TOTAL - 1.5}
        fill="none"
        stroke="#334155"
        strokeWidth={1.5}
      />
    </svg>
  );
}
