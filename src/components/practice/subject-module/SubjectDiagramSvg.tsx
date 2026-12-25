import type { SubjectDiagramSpec } from "@/lib/subject-module/types";

interface SubjectDiagramSvgProps {
  spec: SubjectDiagramSpec;
  className?: string;
}

const INK = "#14181f";
const MUTED = "#5a6270";
const GRID = "#e4e4e0";
const ACCENT = "#9e005d";

export function SubjectDiagramSvg({
  spec,
  className = "",
}: SubjectDiagramSvgProps) {
  function renderContent() {
    switch (spec.kind) {
      case "circuit_parallel":
        return renderResistorNetwork(
          [{ type: "parallel", values: spec.resistors }],
          "Parallel resistors"
        );

      case "resistor_network":
        return renderResistorNetwork(spec.segments);

      case "fourier_wave":
        return renderFourierWave(
          spec.variant,
          spec.periodLabel,
          spec.amplitudeLabel
        );

      case "fourier_multi":
        return renderFourierMulti();

      case "logic_gate":
        return renderLogicGate(spec.topology, spec.inputs);

      case "potential_well":
        return renderPotentialWell();

      case "crystal_axes":
        return renderCrystalAxes(
          spec.aLabel,
          spec.bLabel,
          spec.cLabel,
          spec.anglesLabel
        );

      case "control_loop":
        return renderControlLoop();

      case "nyquist_single":
        return renderNyquistSingle(spec.cornerLabel);

      case "nyquist_multi":
        return renderNyquistMulti();

      case "pole_zero":
        return renderPoleZero(spec.zeros, spec.poles);

      case "rankine_ts":
        return renderRankineTs(spec.variant);
    }
  }

  return (
    <figure className={`rounded-lg border border-border bg-surface p-3 ${className}`}>
      {renderContent()}
      {"caption" in spec && spec.caption && (
        <figcaption className="mt-2 text-center text-xs text-muted">
          {spec.caption}
        </figcaption>
      )}
    </figure>
  );
}

function renderResistorNetwork(
  segments: (
    | { type: "series"; value: number }
    | { type: "parallel"; values: number[] }
  )[],
  ariaTitle = "Resistor network schematic"
) {
  const segWidth = 84;
  const startX = 36;
  const totalW = Math.max(320, startX * 2 + segments.length * segWidth);
  const midY = 58;

  return (
    <svg
      viewBox={`0 0 ${totalW} 116`}
      className="mx-auto w-full max-w-lg"
      role="img"
      aria-label={ariaTitle}
    >
      {/* Terminals A and B */}
      <circle cx={18} cy={midY} r={4} fill={ACCENT} />
      <text x={18} y={midY - 10} textAnchor="middle" fontSize="11" fontWeight="600" fill={INK}>
        A
      </text>
      <line x1={22} y1={midY} x2={startX} y2={midY} stroke={INK} strokeWidth={1.6} />

      {segments.map((seg, idx) => {
        const x0 = startX + idx * segWidth;
        const x1 = x0 + segWidth;
        const cx = (x0 + x1) / 2;

        if (seg.type === "series") {
          return (
            <g key={idx}>
              <line x1={x0} y1={midY} x2={cx - 24} y2={midY} stroke={INK} strokeWidth={1.6} />
              <rect
                x={cx - 24}
                y={midY - 10}
                width={48}
                height={20}
                rx={2}
                fill="#ffffff"
                stroke={INK}
                strokeWidth={1.6}
              />
              <text
                x={cx}
                y={midY + 3.5}
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                fill={INK}
              >
                {seg.value} Ω
              </text>
              <line x1={cx + 24} y1={midY} x2={x1} y2={midY} stroke={INK} strokeWidth={1.6} />
            </g>
          );
        }

        // Parallel branch of 2 resistors
        const topY = midY - 26;
        const botY = midY + 26;
        const [r1, r2 = r1] = seg.values;
        return (
          <g key={idx}>
            <line x1={x0} y1={midY} x2={x0 + 10} y2={midY} stroke={INK} strokeWidth={1.6} />
            <circle cx={x0 + 10} cy={midY} r={2.5} fill={INK} />
            <line x1={x0 + 10} y1={topY} x2={x0 + 10} y2={botY} stroke={INK} strokeWidth={1.6} />

            {/* Top branch */}
            <line x1={x0 + 10} y1={topY} x2={cx - 22} y2={topY} stroke={INK} strokeWidth={1.6} />
            <rect x={cx - 22} y={topY - 9} width={44} height={18} rx={2} fill="#ffffff" stroke={INK} strokeWidth={1.6} />
            <text x={cx} y={topY + 3.5} textAnchor="middle" fontSize="9.5" fontWeight="600" fill={INK}>
              {r1} Ω
            </text>
            <line x1={cx + 22} y1={topY} x2={x1 - 10} y2={topY} stroke={INK} strokeWidth={1.6} />

            {/* Bottom branch */}
            <line x1={x0 + 10} y1={botY} x2={cx - 22} y2={botY} stroke={INK} strokeWidth={1.6} />
            <rect x={cx - 22} y={botY - 9} width={44} height={18} rx={2} fill="#ffffff" stroke={INK} strokeWidth={1.6} />
            <text x={cx} y={botY + 3.5} textAnchor="middle" fontSize="9.5" fontWeight="600" fill={INK}>
              {r2} Ω
            </text>
            <line x1={cx + 22} y1={botY} x2={x1 - 10} y2={botY} stroke={INK} strokeWidth={1.6} />

            <line x1={x1 - 10} y1={topY} x2={x1 - 10} y2={botY} stroke={INK} strokeWidth={1.6} />
            <circle cx={x1 - 10} cy={midY} r={2.5} fill={INK} />
            <line x1={x1 - 10} y1={midY} x2={x1} y2={midY} stroke={INK} strokeWidth={1.6} />
          </g>
        );
      })}

      <line
        x1={startX + segments.length * segWidth}
        y1={midY}
        x2={totalW - 22}
        y2={midY}
        stroke={INK}
        strokeWidth={1.6}
      />
      <circle cx={totalW - 18} cy={midY} r={4} fill={ACCENT} />
      <text
        x={totalW - 18}
        y={midY - 10}
        textAnchor="middle"
        fontSize="11"
        fontWeight="600"
        fill={INK}
      >
        B
      </text>
    </svg>
  );
}

function renderFourierWave(
  variant: "even_cos" | "odd_sin" | "square" | "sawtooth" | "pulse",
  periodLabel?: string,
  amplitudeLabel?: string
) {
  let wavePath = "";
  if (variant === "even_cos") {
    wavePath =
      "M 35 76 C 55 76, 65 28, 85 28 C 105 28, 115 76, 135 76 C 155 76, 165 28, 185 28 C 205 28, 215 76, 235 76 C 255 76, 265 28, 285 28";
  } else if (variant === "sawtooth") {
    wavePath =
      "M 45 78 L 105 28 L 105 78 L 165 28 L 165 78 L 225 28 L 225 78 L 285 28 L 285 78";
  } else if (variant === "pulse") {
    wavePath =
      "M 45 76 H 95 V 30 H 145 V 76 H 195 V 30 H 245 V 76 H 295";
  } else {
    wavePath =
      "M 35 55 C 55 25, 75 25, 95 55 C 115 85, 135 85, 155 55 C 175 25, 195 25, 215 55 C 235 85, 255 85, 275 55";
  }

  return (
    <svg viewBox="0 0 320 112" className="mx-auto w-full max-w-sm" role="img" aria-label="Periodic signal plot">
      {/* Axes */}
      <line x1={30} y1={76} x2={300} y2={76} stroke={MUTED} strokeWidth={1.2} />
      <line x1={165} y1={14} x2={165} y2={96} stroke={MUTED} strokeWidth={1.2} />
      <text x={303} y={79} fontSize="10" fill={MUTED}>
        t
      </text>
      <text x={170} y={20} fontSize="10" fill={MUTED}>
        f(t)
      </text>

      {amplitudeLabel && (
        <text x={156} y={33} textAnchor="end" fontSize="10" fontWeight="600" fill={INK}>
          +{amplitudeLabel}
        </text>
      )}

      <path d={wavePath} fill="none" stroke={ACCENT} strokeWidth={2.2} strokeLinejoin="round" />

      {periodLabel && (
        <g>
          <line x1={105} y1={90} x2={165} y2={90} stroke={INK} strokeWidth={1.2} />
          <line x1={105} y1={85} x2={105} y2={95} stroke={INK} strokeWidth={1.2} />
          <line x1={165} y1={85} x2={165} y2={95} stroke={INK} strokeWidth={1.2} />
          <text x={135} y={104} textAnchor="middle" fontSize="10" fontWeight="600" fill={INK}>
            p = {periodLabel}
          </text>
        </g>
      )}
    </svg>
  );
}

function renderFourierMulti() {
  return (
    <svg viewBox="0 0 360 150" className="mx-auto w-full max-w-md" role="img" aria-label="Four candidate signal graphs">
      {/* Panel 1: Periodic repeating pattern */}
      <g transform="translate(8,8)">
        <rect width="164" height="62" fill="#fafafa" stroke={GRID} rx="4" />
        <line x1="8" y1="36" x2="156" y2="36" stroke={MUTED} strokeWidth="1" />
        <path
          d="M 16 14 Q 32 58 48 14 M 54 14 Q 70 58 86 14 M 92 14 Q 108 58 124 14 M 130 14 Q 144 58 154 24"
          fill="none"
          stroke={ACCENT}
          strokeWidth="1.8"
        />
        <text x="12" y="16" fontSize="9.5" fontWeight="600" fill={INK}>
          Graph 1
        </text>
      </g>
      {/* Panel 2: Damped non-periodic */}
      <g transform="translate(188,8)">
        <rect width="164" height="62" fill="#fafafa" stroke={GRID} rx="4" />
        <line x1="8" y1="36" x2="156" y2="36" stroke={MUTED} strokeWidth="1" />
        <path
          d="M 14 14 Q 26 56 38 20 Q 50 48 64 28 Q 80 42 100 33 L 154 36"
          fill="none"
          stroke={INK}
          strokeWidth="1.8"
        />
        <text x="12" y="16" fontSize="9.5" fontWeight="600" fill={INK}>
          Graph 2
        </text>
      </g>
      {/* Panel 3: Exponential growth */}
      <g transform="translate(8,80)">
        <rect width="164" height="62" fill="#fafafa" stroke={GRID} rx="4" />
        <line x1="8" y1="50" x2="156" y2="50" stroke={MUTED} strokeWidth="1" />
        <path d="M 14 48 Q 95 46 148 12" fill="none" stroke={INK} strokeWidth="1.8" />
        <text x="12" y="16" fontSize="9.5" fontWeight="600" fill={INK}>
          Graph 3
        </text>
      </g>
      {/* Panel 4: Non-repeating step decay */}
      <g transform="translate(188,80)">
        <rect width="164" height="62" fill="#fafafa" stroke={GRID} rx="4" />
        <line x1="8" y1="50" x2="156" y2="50" stroke={MUTED} strokeWidth="1" />
        <path d="M 14 18 L 60 28 L 105 42 L 152 46" fill="none" stroke={INK} strokeWidth="1.8" />
        <text x="12" y="16" fontSize="9.5" fontWeight="600" fill={INK}>
          Graph 4
        </text>
      </g>
    </svg>
  );
}

function renderLogicGate(
  topology: "and_not" | "or_not_out" | "or_and_not" | "two_and_or",
  inputs: string[]
) {
  const a = inputs[0] ?? "A";
  const b = inputs[1] ?? "B";
  const c = inputs[2] ?? "C";

  if (topology === "or_not_out") {
    return (
      <svg viewBox="0 0 280 96" className="mx-auto w-full max-w-xs" role="img" aria-label="Combinational logic gate">
        <text x={16} y={32} fontSize="11" fontWeight="600" fill={INK}>
          {a}
        </text>
        <text x={16} y={66} fontSize="11" fontWeight="600" fill={INK}>
          {b}
        </text>
        <line x1={38} y1={28} x2={92} y2={28} stroke={INK} strokeWidth={1.6} />
        <line x1={38} y1={62} x2={92} y2={62} stroke={INK} strokeWidth={1.6} />
        {/* OR Gate box */}
        <path
          d="M 88 18 Q 112 45 88 72 Q 134 72 152 45 Q 134 18 88 18 Z"
          fill="#ffffff"
          stroke={INK}
          strokeWidth={1.6}
        />
        <text x={118} y={49} textAnchor="middle" fontSize="10" fontWeight="600" fill={INK}>
          ≥1
        </text>
        {/* Output inversion bubble */}
        <circle cx={157} cy={45} r={4.5} fill="#ffffff" stroke={ACCENT} strokeWidth={1.8} />
        <line x1={162} y1={45} x2={228} y2={45} stroke={INK} strokeWidth={1.6} />
        <text x={242} y={49} fontSize="12" fontWeight="700" fill={ACCENT}>
          X
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 310 112" className="mx-auto w-full max-w-xs" role="img" aria-label="Three-input combinational logic circuit">
      <text x={16} y={28} fontSize="11" fontWeight="600" fill={INK}>
        {a}
      </text>
      <text x={16} y={56} fontSize="11" fontWeight="600" fill={INK}>
        {b}
      </text>
      <text x={16} y={92} fontSize="11" fontWeight="600" fill={INK}>
        {c}
      </text>

      <line x1={34} y1={24} x2={82} y2={24} stroke={INK} strokeWidth={1.6} />
      <line x1={34} y1={52} x2={82} y2={52} stroke={INK} strokeWidth={1.6} />
      {/* OR gate for A, B */}
      <rect x={82} y={16} width={44} height={44} rx={4} fill="#ffffff" stroke={INK} strokeWidth={1.6} />
      <text x={104} y={42} textAnchor="middle" fontSize="10" fontWeight="600" fill={INK}>
        OR
      </text>

      {/* Connector to final AND */}
      <path d="M 126 38 H 164 V 54 H 184" fill="none" stroke={INK} strokeWidth={1.6} />
      <path d="M 38 88 H 164 V 74 H 184" fill="none" stroke={INK} strokeWidth={1.6} />

      <rect x={184} y={44} width={48} height={42} rx={4} fill="#ffffff" stroke={ACCENT} strokeWidth={1.8} />
      <text x={208} y={69} textAnchor="middle" fontSize="10" fontWeight="600" fill={INK}>
        AND
      </text>

      <line x1={232} y1={65} x2={275} y2={65} stroke={INK} strokeWidth={1.6} />
      <text x={286} y={69} fontSize="12" fontWeight="700" fill={ACCENT}>
        X
      </text>
    </svg>
  );
}

function renderPotentialWell() {
  return (
    <svg viewBox="0 0 260 130" className="mx-auto w-full max-w-xs" role="img" aria-label="Harmonic oscillator potential well">
      <line x1={130} y1={14} x2={130} y2={116} stroke={MUTED} strokeWidth={1.2} />
      <line x1={24} y1={106} x2={236} y2={106} stroke={MUTED} strokeWidth={1.2} />
      <text x={240} y={109} fontSize="10" fill={MUTED}>
        x
      </text>
      <text x={135} y={20} fontSize="10" fill={MUTED}>
        V(x)
      </text>

      <path d="M 48 20 Q 130 165 212 20" fill="none" stroke={INK} strokeWidth={2} />

      {/* n=0 and n=1 levels */}
      <line x1={94} y1={78} x2={166} y2={78} stroke={ACCENT} strokeWidth={1.6} />
      <text x={172} y={81} fontSize="9.5" fontWeight="600" fill={INK}>
        n = 0
      </text>
      <line x1={76} y1={52} x2={184} y2={52} stroke={ACCENT} strokeWidth={1.6} />
      <text x={190} y={55} fontSize="9.5" fontWeight="600" fill={INK}>
        n = 1
      </text>

      <line x1={115} y1={78} x2={115} y2={54} stroke={ACCENT} strokeWidth={1.5} strokeDasharray="2 2" />
      <text x={98} y={68} fontSize="9.5" fontWeight="600" fill={ACCENT}>
        ΔE
      </text>
    </svg>
  );
}

function renderCrystalAxes(
  aLabel: string,
  bLabel: string,
  cLabel: string,
  anglesLabel: string
) {
  return (
    <svg viewBox="0 0 280 120" className="mx-auto w-full max-w-xs" role="img" aria-label="Crystal lattice basis vectors">
      {/* Origin O */}
      <circle cx={90} cy={88} r={3} fill={INK} />
      {/* Vector c up */}
      <line x1={90} y1={88} x2={90} y2={20} stroke={ACCENT} strokeWidth={1.8} />
      <text x={80} y={24} fontSize="10.5" fontWeight="600" fill={INK}>
        {cLabel}
      </text>
      {/* Vector b right */}
      <line x1={90} y1={88} x2={200} y2={88} stroke={ACCENT} strokeWidth={1.8} />
      <text x={198} y={102} fontSize="10.5" fontWeight="600" fill={INK}>
        {bLabel}
      </text>
      {/* Vector a oblique */}
      <line x1={90} y1={88} x2={44} y2={110} stroke={ACCENT} strokeWidth={1.8} />
      <text x={24} y={110} fontSize="10.5" fontWeight="600" fill={INK}>
        {aLabel}
      </text>
      <text x={135} y={44} fontSize="10.5" fontWeight="500" fill={MUTED}>
        {anglesLabel}
      </text>
    </svg>
  );
}

function renderControlLoop() {
  return (
    <svg viewBox="0 0 360 110" className="mx-auto w-full max-w-md" role="img" aria-label="Closed-loop control diagram">
      <text x={12} y={42} fontSize="10.5" fontWeight="600" fill={INK}>
        W(s)
      </text>
      <line x1={38} y1={38} x2={68} y2={38} stroke={INK} strokeWidth={1.5} />
      <circle cx={78} cy={38} r={10} fill="#ffffff" stroke={INK} strokeWidth={1.5} />
      <text x={78} y={41} textAnchor="middle" fontSize="11" fill={INK}>
        Σ
      </text>
      <text x={60} y={32} fontSize="9" fill={INK}>
        +
      </text>
      <text x={85} y={58} fontSize="10" fill={ACCENT}>
        -
      </text>

      <line x1={88} y1={38} x2={118} y2={38} stroke={INK} strokeWidth={1.5} />
      <text x={102} y={32} fontSize="9.5" fill={MUTED}>
        E
      </text>

      <rect x={118} y={24} width={78} height={28} rx={4} fill="#ffffff" stroke={ACCENT} strokeWidth={1.6} />
      <text x={157} y={42} textAnchor="middle" fontSize="10" fontWeight="600" fill={INK}>
        Fo(s) = R·G
      </text>

      <line x1={196} y1={38} x2={242} y2={38} stroke={INK} strokeWidth={1.5} />
      <circle cx={252} cy={38} r={10} fill="#ffffff" stroke={INK} strokeWidth={1.5} />
      <text x={252} y={41} textAnchor="middle" fontSize="11" fill={INK}>
        +
      </text>
      <line x1={252} y1={10} x2={252} y2={28} stroke={INK} strokeWidth={1.5} />
      <text x={260} y={18} fontSize="10" fontWeight="600" fill={INK}>
        D(s)
      </text>

      <line x1={262} y1={38} x2={326} y2={38} stroke={INK} strokeWidth={1.5} />
      <text x={334} y={42} fontSize="10.5" fontWeight="600" fill={INK}>
        Y(s)
      </text>

      {/* Feedback branch */}
      <path d="M 300 38 V 84 H 78 V 48" fill="none" stroke={INK} strokeWidth={1.5} />
      <circle cx={300} cy={38} r={2.5} fill={INK} />
    </svg>
  );
}

function renderNyquistSingle(label?: string) {
  return (
    <svg viewBox="0 0 240 130" className="mx-auto w-full max-w-xs" role="img" aria-label="Nyquist plot in complex plane">
      <line x1={30} y1={40} x2={215} y2={40} stroke={MUTED} strokeWidth={1.2} />
      <line x1={70} y1={14} x2={70} y2={116} stroke={MUTED} strokeWidth={1.2} />
      <text x={200} y={34} fontSize="9.5" fill={MUTED}>
        Re
      </text>
      <text x={76} y={22} fontSize="9.5" fill={MUTED}>
        j·Im
      </text>

      {/* Fourth-quadrant semicircle from (170, 40) to (70, 40) */}
      <path
        d="M 170 40 A 50 50 0 0 1 70 40"
        fill="none"
        stroke={ACCENT}
        strokeWidth={2.2}
      />
      <circle cx={170} cy={40} r={3.5} fill={ACCENT} />
      <text x={170} y={31} textAnchor="middle" fontSize="9.5" fontWeight="600" fill={INK}>
        1 (ω=0)
      </text>
      {label && (
        <text x={135} y={108} textAnchor="middle" fontSize="9.5" fill={MUTED}>
          ω → ∞ at origin
        </text>
      )}
    </svg>
  );
}

function renderNyquistMulti() {
  return (
    <svg viewBox="0 0 260 150" className="mx-auto w-full max-w-xs" role="img" aria-label="Three Nyquist curves in the complex plane">
      <line x1={20} y1={75} x2={240} y2={75} stroke={MUTED} strokeWidth={1.2} />
      <line x1={130} y1={12} x2={130} y2={138} stroke={MUTED} strokeWidth={1.2} />
      <text x={225} y={69} fontSize="9.5" fill={MUTED}>
        Re
      </text>
      <text x={136} y={22} fontSize="9.5" fill={MUTED}>
        j·Im
      </text>

      {/* Curve 3 (I-behavior: stays in Q3 approaching 0 along negative real) */}
      <path d="M 96 132 Q 108 88 130 75" fill="none" stroke={INK} strokeWidth={1.8} />
      <text x={88} y={134} fontSize="10" fontWeight="700" fill={INK}>
        3
      </text>

      {/* Curve 2 (I^2-behavior: Q2 approaching 0) */}
      <path d="M 50 40 Q 82 42 130 75" fill="none" stroke={MUTED} strokeWidth={1.8} strokeDasharray="4 2" />
      <text x={42} y={40} fontSize="10" fontWeight="700" fill={INK}>
        2
      </text>

      {/* Curve 1 (I^3-behavior: wraps to Q1 above origin) */}
      <path d="M 185 28 Q 165 65 130 75" fill="none" stroke={ACCENT} strokeWidth={2.1} />
      <text x={191} y={30} fontSize="10" fontWeight="700" fill={ACCENT}>
        1
      </text>
    </svg>
  );
}

function renderPoleZero(zeros: [number, number][], poles: [number, number][]) {
  const ox = 150;
  const oy = 72;
  const scale = 22;

  return (
    <svg viewBox="0 0 260 144" className="mx-auto w-full max-w-xs" role="img" aria-label="Pole-zero plot">
      <line x1={20} y1={oy} x2={240} y2={oy} stroke={MUTED} strokeWidth={1.2} />
      <line x1={ox} y1={12} x2={ox} y2={132} stroke={MUTED} strokeWidth={1.2} />
      <text x={228} y={oy - 6} fontSize="9.5" fill={MUTED}>
        σ
      </text>
      <text x={ox + 6} y={22} fontSize="9.5" fill={MUTED}>
        jω
      </text>

      {[-4, -3, -2, -1, 1, 2].map((tick) => (
        <g key={tick}>
          <line
            x1={ox + tick * scale}
            y1={oy - 3}
            x2={ox + tick * scale}
            y2={oy + 3}
            stroke={MUTED}
            strokeWidth={1}
          />
          <text
            x={ox + tick * scale}
            y={oy + 12}
            textAnchor="middle"
            fontSize="8"
            fill={MUTED}
          >
            {tick}
          </text>
        </g>
      ))}

      {/* Zeros as hollow circles */}
      {zeros.map(([re, im], idx) => (
        <circle
          key={`z-${idx}`}
          cx={ox + re * scale}
          cy={oy - im * scale}
          r={4.5}
          fill="#ffffff"
          stroke={ACCENT}
          strokeWidth={1.8}
        />
      ))}

      {/* Poles as crosses */}
      {poles.map(([re, im], idx) => {
        const px = ox + re * scale;
        const py = oy - im * scale;
        return (
          <g key={`p-${idx}`}>
            <line x1={px - 4} y1={py - 4} x2={px + 4} y2={py + 4} stroke={INK} strokeWidth={1.8} />
            <line x1={px - 4} y1={py + 4} x2={px + 4} y2={py - 4} stroke={INK} strokeWidth={1.8} />
            {im !== 0 && (
              <text x={px - 8} y={py + 3} textAnchor="end" fontSize="8" fill={MUTED}>
                {im > 0 ? `+${im}j` : `${im}j`}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function renderRankineTs(variant: "basic" | "reheat" | "superheat" | "isochoric") {
  let cyclePath = "M 74 96 V 76 L 100 42 H 158 V 96 Z";
  if (variant === "reheat") {
    cyclePath = "M 74 96 V 76 L 100 42 H 146 V 68 L 166 48 V 96 Z";
  } else if (variant === "superheat") {
    cyclePath = "M 74 96 V 76 L 100 42 H 146 L 168 24 V 96 Z";
  } else if (variant === "isochoric") {
    cyclePath = "M 74 96 L 96 48 Q 124 44 158 58 L 146 96 Z";
  }

  return (
    <svg viewBox="0 0 230 130" className="mx-auto w-full max-w-[230px]" role="img" aria-label="T-s thermodynamic cycle diagram">
      <line x1={32} y1={14} x2={32} y2={112} stroke={MUTED} strokeWidth={1.2} />
      <line x1={32} y1={112} x2={212} y2={112} stroke={MUTED} strokeWidth={1.2} />
      <text x={24} y={22} fontSize="10" fontWeight="600" fill={MUTED}>
        T
      </text>
      <text x={206} y={106} fontSize="10" fontWeight="600" fill={MUTED}>
        s
      </text>

      {/* Vapor saturation dome */}
      <path
        d="M 56 106 Q 112 18 178 106"
        fill="none"
        stroke={GRID}
        strokeWidth={2}
        strokeDasharray="3 2"
      />

      {/* Cycle curve */}
      <path
        d={cyclePath}
        fill="none"
        stroke={ACCENT}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
    </svg>
  );
}
