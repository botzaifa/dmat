import { hasOverlap, normalizeQuarterAngle, serializeMatrix } from "./serialize";
import {
  MATRIX_SIZE,
  TOTAL_SEQUENCE_FRAMES,
  type Difficulty,
  type DirectionalMatrixShape,
  type MatrixColor,
  type MatrixFigure,
  type MatrixShape,
  type MatrixSpec,
  type ReasoningCategory,
  type SymmetricMatrixShape,
} from "./types";

export interface GeneratedRuleOutput {
  ruleFamily: string;
  category: ReasoningCategory;
  /** Length 6: 4 given frames + 2 target frames */
  frames: MatrixSpec[];
  image1Distractors: MatrixSpec[];
  image2Distractors: MatrixSpec[];
  explanation: string;
}

export interface RuleTemplate {
  family: string;
  category: ReasoningCategory;
  difficulties: readonly Difficulty[];
  build: (difficulty: Difficulty) => GeneratedRuleOutput | null;
}

const COLORS: readonly MatrixColor[] = [
  "black",
  "pink",
  "yellow",
  "green",
  "orange",
  "blue",
  "white",
];

const CHROMATIC_COLORS: readonly MatrixColor[] = [
  "black",
  "pink",
  "yellow",
  "green",
  "orange",
  "blue",
];

const DIRECTIONAL_SHAPES: readonly DirectionalMatrixShape[] = [
  "triangle",
  "arrow",
  "semicircle",
  "l_shape",
  "pacman",
];

const ALL_SHAPES: readonly MatrixShape[] = [
  ...DIRECTIONAL_SHAPES,
  "circle",
  "square",
  "diamond",
  "cross",
];

const SYMMETRIC_SHAPES: readonly SymmetricMatrixShape[] = [
  "circle",
  "square",
  "diamond",
  "cross",
];

// 12-cell clockwise outer perimeter of 4x4 matrix
const OUTER_PERIMETER: readonly [number, number][] = [
  [0, 0],
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 3],
  [2, 3],
  [3, 3],
  [3, 2],
  [3, 1],
  [3, 0],
  [2, 0],
  [1, 0],
];

// 4-cell inner 2x2 ring
const INNER_RING: readonly [number, number][] = [
  [1, 1],
  [1, 2],
  [2, 2],
  [2, 1],
];

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleCopy<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

function colorName(c: MatrixColor): string {
  return c;
}

function shapeName(s: MatrixShape): string {
  switch (s) {
    case "l_shape":
      return "L-shape";
    case "semicircle":
      return "semicircle";
    case "pacman":
      return "notched circle";
    default:
      return s;
  }
}

// ---------------------------------------------------------------------------
// Physics / Trajectory Simulators (6 frames: t = 0..5)
// ---------------------------------------------------------------------------

interface ColorSpec {
  frames: MatrixColor[]; // length 6
  summary: string;
}

interface AngleSpec {
  frames: (0 | 90 | 180 | 270)[]; // length 6
  summary: string;
}

interface TrackSpec {
  positions: [number, number][]; // length 6
  summary: string;
}

function buildColorPattern(
  mode: "const" | "alt2" | "cycle3" | "accel"
): ColorSpec {
  const pool = shuffleCopy(COLORS);
  if (mode === "const") {
    const c = pick(CHROMATIC_COLORS);
    return {
      frames: Array.from({ length: TOTAL_SEQUENCE_FRAMES }, () => c),
      summary: `stays ${colorName(c)}`,
    };
  }
  if (mode === "alt2") {
    const [c0, c1] = [pool[0], pool[1]];
    return {
      frames: Array.from({ length: TOTAL_SEQUENCE_FRAMES }, (_, t) =>
        t % 2 === 0 ? c0 : c1
      ),
      summary: `alternates ${colorName(c0)} ↔ ${colorName(c1)}`,
    };
  }
  if (mode === "cycle3") {
    const [c0, c1, c2] = [pool[0], pool[1], pool[2]];
    return {
      frames: Array.from({ length: TOTAL_SEQUENCE_FRAMES }, (_, t) =>
        [c0, c1, c2][t % 3]
      ),
      summary: `cycles colors (${colorName(c0)} → ${colorName(c1)} → ${colorName(
        c2
      )})`,
    };
  }
  // accel x+1 color step through 4 colors (+1, +2, +3, +4, +5 mod 4 -> positions 0, 1, 3, 2, 2, 3 -> use mod 5!)
  const ring = pool.slice(0, 5);
  const frames: MatrixColor[] = [];
  let idx = 0;
  for (let t = 0; t < TOTAL_SEQUENCE_FRAMES; t++) {
    frames.push(ring[mod(idx, 5)]);
    idx += t + 1;
  }
  return {
    frames,
    summary: `advances +1, +2, +3, … colors along a 5-color cycle (${ring
      .map(colorName)
      .join(" → ")})`,
  };
}

function buildAnglePattern(
  shape: MatrixShape,
  mode: "const" | "cw90" | "ccw90" | "flip180" | "accel90"
): AngleSpec {
  const start = pick([0, 90, 180, 270] as const);
  const isDir = DIRECTIONAL_SHAPES.includes(shape as DirectionalMatrixShape);
  if (!isDir || mode === "const") {
    return {
      frames: Array.from({ length: TOTAL_SEQUENCE_FRAMES }, () => start),
      summary: "keeps fixed orientation",
    };
  }
  if (mode === "cw90") {
    return {
      frames: Array.from({ length: TOTAL_SEQUENCE_FRAMES }, (_, t) =>
        normalizeQuarterAngle(start + t * 90)
      ),
      summary: "rotates 90° clockwise each step",
    };
  }
  if (mode === "ccw90") {
    return {
      frames: Array.from({ length: TOTAL_SEQUENCE_FRAMES }, (_, t) =>
        normalizeQuarterAngle(start - t * 90)
      ),
      summary: "rotates 90° counterclockwise each step",
    };
  }
  if (mode === "flip180") {
    return {
      frames: Array.from({ length: TOTAL_SEQUENCE_FRAMES }, (_, t) =>
        normalizeQuarterAngle(start + t * 180)
      ),
      summary: "flips 180° each step",
    };
  }
  // accel90: +90, +180, +270, +360, +450 -> (t*(t+1)/2) * 90
  return {
    frames: Array.from({ length: TOTAL_SEQUENCE_FRAMES }, (_, t) =>
      normalizeQuarterAngle(start + ((t * (t + 1)) / 2) * 90)
    ),
    summary: "rotates +90°, +180°, +270°, +360°, +450° clockwise",
  };
}

function simulateBounce1D(
  startPos: number,
  startDir: 1 | -1,
  stepSchedule: (t: number) => number
): number[] {
  const out: number[] = [startPos];
  let pos = startPos;
  let dir = startDir;
  for (let t = 0; t < TOTAL_SEQUENCE_FRAMES - 1; t++) {
    const steps = stepSchedule(t);
    for (let s = 0; s < steps; s++) {
      if (pos + dir < 0 || pos + dir >= MATRIX_SIZE) {
        dir = (dir * -1) as 1 | -1;
      }
      pos += dir;
    }
    out.push(pos);
  }
  return out;
}

function buildHorizontalBounceTrack(
  row: number,
  accel: boolean,
  stepSize: 1 | 2 = 1
): TrackSpec {
  const col0 = pick([0, 1, 2, 3]);
  const dir0: 1 | -1 = col0 === 0 ? 1 : col0 === 3 ? -1 : pick([1, -1]);
  const cols = simulateBounce1D(col0, dir0, (t) => (accel ? t + 1 : stepSize));
  return {
    positions: cols.map((c) => [row, c]),
    summary: accel
      ? `bounces horizontally across row ${row + 1} by +1, +2, +3, +4, +5 cells`
      : `bounces horizontally across row ${row + 1} by ${stepSize} cell${
          stepSize > 1 ? "s" : ""
        }`,
  };
}

function buildVerticalBounceTrack(
  col: number,
  accel: boolean,
  stepSize: 1 | 2 = 1
): TrackSpec {
  const row0 = pick([0, 1, 2, 3]);
  const dir0: 1 | -1 = row0 === 0 ? 1 : row0 === 3 ? -1 : pick([1, -1]);
  const rows = simulateBounce1D(row0, dir0, (t) => (accel ? t + 1 : stepSize));
  return {
    positions: rows.map((r) => [r, col]),
    summary: accel
      ? `bounces vertically along column ${col + 1} by +1, +2, +3, +4, +5 cells`
      : `bounces vertically along column ${col + 1} by ${stepSize} cell${
          stepSize > 1 ? "s" : ""
        }`,
  };
}

function buildDiagonalBounceTrack(accel: boolean): TrackSpec {
  let r = randInt(0, 3);
  let c = randInt(0, 3);
  let dr: 1 | -1 = r === 0 ? 1 : r === 3 ? -1 : pick([1, -1]);
  let dc: 1 | -1 = c === 0 ? 1 : c === 3 ? -1 : pick([1, -1]);
  const positions: [number, number][] = [[r, c]];

  for (let t = 0; t < TOTAL_SEQUENCE_FRAMES - 1; t++) {
    const steps = accel ? t + 1 : 1;
    for (let s = 0; s < steps; s++) {
      if (r + dr < 0 || r + dr >= MATRIX_SIZE) dr = (dr * -1) as 1 | -1;
      if (c + dc < 0 || c + dc >= MATRIX_SIZE) dc = (dc * -1) as 1 | -1;
      r += dr;
      c += dc;
    }
    positions.push([r, c]);
  }

  return {
    positions,
    summary: accel
      ? "moves diagonally (bouncing off walls) by +1, +2, +3, +4, +5 cells"
      : "moves diagonally by 1 cell per step, bouncing off matrix edges",
  };
}

function buildPerimeterTrack(
  accel: boolean,
  stepSize: 1 | 2 = 1,
  dir: 1 | -1 = pick([1, -1])
): TrackSpec {
  const startIdx = randInt(0, OUTER_PERIMETER.length - 1);
  const positions: [number, number][] = [];
  let idx = startIdx;
  for (let t = 0; t < TOTAL_SEQUENCE_FRAMES; t++) {
    positions.push(OUTER_PERIMETER[mod(idx, OUTER_PERIMETER.length)]);
    idx += dir * (accel ? t + 1 : stepSize);
  }
  const dirLabel = dir === 1 ? "clockwise" : "counterclockwise";
  return {
    positions,
    summary: accel
      ? `travels ${dirLabel} along the outer perimeter by +1, +2, +3, +4, +5 cells`
      : `travels ${dirLabel} along the outer perimeter by ${stepSize} cell${
          stepSize > 1 ? "s" : ""
        }`,
  };
}

function buildInnerRingTrack(
  accel: boolean,
  dir: 1 | -1 = pick([1, -1])
): TrackSpec {
  const startIdx = randInt(0, INNER_RING.length - 1);
  const positions: [number, number][] = [];
  let idx = startIdx;
  for (let t = 0; t < TOTAL_SEQUENCE_FRAMES; t++) {
    positions.push(INNER_RING[mod(idx, INNER_RING.length)]);
    idx += dir * (accel ? t + 1 : 1);
  }
  const dirLabel = dir === 1 ? "clockwise" : "counterclockwise";
  return {
    positions,
    summary: accel
      ? `moves ${dirLabel} around the center 2×2 cells by +1, +2, +3, …`
      : `cycles ${dirLabel} around the center 2×2 cells`,
  };
}

function buildFourDirectionCycleTrack(): TrackSpec {
  // PDF p. 8: moves by 1 cell in 4 alternating directions, e.g. right, down, left, up
  // Starting from a 2x2 sub-block inside 4x4 so all 5 transitions stay strictly inside bounds!
  const baseR = randInt(0, 2);
  const baseC = randInt(0, 2);
  const box: readonly [number, number][] = [
    [baseR, baseC],
    [baseR, baseC + 1],
    [baseR + 1, baseC + 1],
    [baseR + 1, baseC],
  ];
  const dir: 1 | -1 = pick([1, -1]);
  const start = randInt(0, 3);
  const positions: [number, number][] = [];
  for (let t = 0; t < TOTAL_SEQUENCE_FRAMES; t++) {
    positions.push(box[mod(start + dir * t, 4)]);
  }
  return {
    positions,
    summary:
      dir === 1
        ? "steps 1 cell in a 4-direction clockwise cycle (right, down, left, up)"
        : "steps 1 cell in a 4-direction counterclockwise cycle (down, right, up, left)",
  };
}

interface SimulatedActor {
  shape: MatrixShape;
  track: TrackSpec;
  color: ColorSpec;
  angle: AngleSpec;
}

function assembleFramesAndValidate(
  actors: readonly SimulatedActor[]
): MatrixSpec[] | null {
  const frames: MatrixSpec[] = [];
  for (let t = 0; t < TOTAL_SEQUENCE_FRAMES; t++) {
    const figures: MatrixFigure[] = actors.map((actor) => ({
      shape: actor.shape,
      color: actor.color.frames[t],
      row: actor.track.positions[t][0],
      col: actor.track.positions[t][1],
      angle: actor.angle.frames[t],
    }));
    // Strict no-overlap rule across ALL 6 matrices (p. 8)
    if (hasOverlap(figures)) {
      return null;
    }
    frames.push({ figures });
  }

  // Avoid trivial sequences where Image 1 or Image 2 is identical to Frame 4
  const f3Key = serializeMatrix(frames[3]);
  const f4Key = serializeMatrix(frames[4]);
  const f5Key = serializeMatrix(frames[5]);
  if (f4Key === f3Key || f5Key === f4Key) {
    return null;
  }

  return frames;
}

function buildPlausibleDistractors(
  frames: readonly MatrixSpec[],
  actors: readonly SimulatedActor[],
  targetFrameIdx: 4 | 5
): MatrixSpec[] {
  const correct = frames[targetFrameIdx];
  const correctKey = serializeMatrix(correct);
  const distractorKeys = new Set<string>([correctKey]);
  const result: MatrixSpec[] = [];

  const pushCandidate = (figures: MatrixFigure[]): void => {
    if (hasOverlap(figures)) return;
    const spec: MatrixSpec = { figures };
    const key = serializeMatrix(spec);
    if (!distractorKeys.has(key)) {
      distractorKeys.add(key);
      result.push(spec);
    }
  };

  // Near-miss perturbation mutations per actor (never overlapping, visually plausible)
  for (let aIdx = 0; aIdx < actors.length && result.length < 4; aIdx++) {
    const actor = actors[aIdx];
    const baseFigs = correct.figures;
    const cur = baseFigs[aIdx];

    // 1. Position slip: take previous frame position or next-frame-style extra cell along track
    const prevPos = actor.track.positions[targetFrameIdx - 1];
    if (prevPos[0] !== cur.row || prevPos[1] !== cur.col) {
      pushCandidate(
        baseFigs.map((f, i) =>
          i === aIdx ? { ...f, row: prevPos[0], col: prevPos[1] } : f
        )
      );
    }

    // Also try adjacent valid cell on same row/col or diagonal
    const neighbors: [number, number][] = [
      [cur.row, cur.col + 1],
      [cur.row, cur.col - 1],
      [cur.row + 1, cur.col],
      [cur.row - 1, cur.col],
    ];
    for (const [nr, nc] of shuffleCopy(neighbors)) {
      if (nr >= 0 && nr < MATRIX_SIZE && nc >= 0 && nc < MATRIX_SIZE) {
        pushCandidate(
          baseFigs.map((f, i) => (i === aIdx ? { ...f, row: nr, col: nc } : f))
        );
      }
    }

    // 2. Rotation error (90 or 180 deg off) on directional shapes
    if (DIRECTIONAL_SHAPES.includes(cur.shape as DirectionalMatrixShape)) {
      for (const delta of [90, 270, 180]) {
        pushCandidate(
          baseFigs.map((f, i) =>
            i === aIdx
              ? { ...f, angle: normalizeQuarterAngle(f.angle + delta) }
              : f
          )
        );
      }
    }

    // 3. Color phase error (other color from this actor's own cycle or nearby chromatic color)
    const cycleColors = [...new Set(actor.color.frames)];
    const candidateColors =
      cycleColors.length >= 2
        ? cycleColors
        : CHROMATIC_COLORS.filter((c) => c !== cur.color).slice(0, 2);
    for (const altColor of candidateColors) {
      if (altColor !== cur.color) {
        pushCandidate(
          baseFigs.map((f, i) =>
            i === aIdx ? { ...f, color: altColor } : f
          )
        );
      }
    }
  }

  return shuffleCopy(result).slice(0, 2);
}

function formatActorsExplanation(actors: readonly SimulatedActor[]): string {
  return actors
    .map((actor, idx) => {
      const prefix =
        actors.length === 1
          ? `The ${shapeName(actor.shape)}`
          : `Figure ${idx + 1} (${shapeName(actor.shape)})`;
      const parts = [actor.track.summary];
      if (!actor.angle.summary.startsWith("keeps fixed")) {
        parts.push(actor.angle.summary);
      }
      parts.push(actor.color.summary);
      return `${prefix} ${parts.join(", ")}.`;
    })
    .join(" ");
}

function finalizeOutput(
  family: string,
  category: ReasoningCategory,
  actors: readonly SimulatedActor[]
): GeneratedRuleOutput | null {
  const frames = assembleFramesAndValidate(actors);
  if (!frames) return null;

  const d1 = buildPlausibleDistractors(frames, actors, 4);
  const d2 = buildPlausibleDistractors(frames, actors, 5);
  if (d1.length < 2 || d2.length < 2) return null;

  return {
    ruleFamily: family,
    category,
    frames,
    image1Distractors: d1,
    image2Distractors: d2,
    explanation: formatActorsExplanation(actors),
  };
}

// ===========================================================================
// EASY (Low): 1 figure in 4x4 matrix
// Matches PDF pp. 9–11 & 14 Exercises 1–2
// ===========================================================================

const easyOrthoBounceRule: RuleTemplate = {
  family: "easy-ortho-bounce",
  category: "movement_bounce",
  difficulties: ["easy"],
  build() {
    const horizontal = Math.random() < 0.5;
    const shape = pick(ALL_SHAPES);
    const track = horizontal
      ? buildHorizontalBounceTrack(randInt(0, 3), false, pick([1, 2]))
      : buildVerticalBounceTrack(randInt(0, 3), false, pick([1, 2]));
    const color = buildColorPattern(pick(["alt2", "const"]));
    const angle = buildAnglePattern(
      shape,
      DIRECTIONAL_SHAPES.includes(shape as DirectionalMatrixShape)
        ? pick(["cw90", "ccw90", "const"])
        : "const"
    );
    return finalizeOutput("easy-ortho-bounce", "movement_bounce", [
      { shape, track, color, angle },
    ]);
  },
};

const easyDiagonalBounceRule: RuleTemplate = {
  family: "easy-diagonal-bounce",
  category: "movement_bounce",
  difficulties: ["easy"],
  build() {
    const shape = pick(DIRECTIONAL_SHAPES);
    const track = buildDiagonalBounceTrack(false);
    const color = buildColorPattern(pick(["const", "alt2"]));
    const angle = buildAnglePattern(shape, pick(["cw90", "ccw90", "flip180"]));
    return finalizeOutput("easy-diagonal-bounce", "movement_bounce", [
      { shape, track, color, angle },
    ]);
  },
};

const easyPerimeterWalkRule: RuleTemplate = {
  family: "easy-perimeter-walk",
  category: "movement_perimeter",
  difficulties: ["easy"],
  build() {
    const shape = pick(ALL_SHAPES);
    const track = buildPerimeterTrack(false, pick([1, 2]));
    const color = buildColorPattern(pick(["alt2", "cycle3"]));
    const angle = buildAnglePattern(shape, "const");
    return finalizeOutput("easy-perimeter-walk", "movement_perimeter", [
      { shape, track, color, angle },
    ]);
  },
};

const easyFourDirectionBoxRule: RuleTemplate = {
  family: "easy-four-direction-box",
  category: "movement_perimeter",
  difficulties: ["easy"],
  build() {
    const shape = pick(DIRECTIONAL_SHAPES);
    const track = buildFourDirectionCycleTrack();
    const color = buildColorPattern(pick(["alt2", "cycle3"]));
    const angle = buildAnglePattern(shape, pick(["cw90", "ccw90"]));
    return finalizeOutput("easy-four-direction-box", "rotation", [
      { shape, track, color, angle },
    ]);
  },
};

const easyAccelSingleRule: RuleTemplate = {
  family: "easy-accel-single",
  category: "acceleration",
  difficulties: ["easy"],
  build() {
    const shape = pick(ALL_SHAPES);
    const track = buildPerimeterTrack(true);
    const color = buildColorPattern(pick(["const", "alt2"]));
    const angle = buildAnglePattern(shape, "const");
    return finalizeOutput("easy-accel-single", "acceleration", [
      { shape, track, color, angle },
    ]);
  },
};

// ===========================================================================
// MEDIUM: 2–3 non-overlapping figures in 4x4 matrix
// Matches PDF pp. 11–12 & 14–15 Exercises 3–4
// ===========================================================================

const medTwoOrthoCrossRule: RuleTemplate = {
  family: "med-two-ortho-cross",
  category: "movement_bounce",
  difficulties: ["medium"],
  build() {
    const [s1, s2] = shuffleCopy(ALL_SHAPES);
    const r1 = randInt(0, 1);
    const r2 = randInt(2, 3);
    const a1: SimulatedActor = {
      shape: s1,
      track: buildHorizontalBounceTrack(r1, false, pick([1, 2])),
      color: buildColorPattern("alt2"),
      angle: buildAnglePattern(s1, pick(["cw90", "const"])),
    };
    const a2: SimulatedActor = {
      shape: s2,
      track: buildHorizontalBounceTrack(r2, true),
      color: buildColorPattern("cycle3"),
      angle: buildAnglePattern(s2, pick(["ccw90", "flip180"])),
    };
    return finalizeOutput("med-two-ortho-cross", "movement_bounce", [a1, a2]);
  },
};

const medPerimeterAndDiagonalRule: RuleTemplate = {
  family: "med-perimeter-and-diagonal",
  category: "movement_perimeter",
  difficulties: ["medium"],
  build() {
    const [s1, s2] = shuffleCopy(DIRECTIONAL_SHAPES);
    const a1: SimulatedActor = {
      shape: s1,
      track: buildPerimeterTrack(false, pick([1, 2])),
      color: buildColorPattern("alt2"),
      angle: buildAnglePattern(s1, pick(["cw90", "const"])),
    };
    const a2: SimulatedActor = {
      shape: s2,
      track: buildDiagonalBounceTrack(false),
      color: buildColorPattern("cycle3"),
      angle: buildAnglePattern(s2, pick(["ccw90", "cw90"])),
    };
    return finalizeOutput("med-perimeter-and-diagonal", "movement_perimeter", [
      a1,
      a2,
    ]);
  },
};

const medThreeFigureMixedRule: RuleTemplate = {
  family: "med-three-figure-mixed",
  category: "combined",
  difficulties: ["medium"],
  build() {
    const [s1, s2, s3] = shuffleCopy(ALL_SHAPES);
    const a1: SimulatedActor = {
      shape: s1,
      track: buildPerimeterTrack(false, 1, 1),
      color: buildColorPattern("alt2"),
      angle: buildAnglePattern(s1, "cw90"),
    };
    const a2: SimulatedActor = {
      shape: s2,
      track: buildInnerRingTrack(false, -1),
      color: buildColorPattern("cycle3"),
      angle: buildAnglePattern(s2, "flip180"),
    };
    const a3: SimulatedActor = {
      shape: s3,
      track: buildPerimeterTrack(false, 2, -1),
      color: buildColorPattern("const"),
      angle: buildAnglePattern(s3, "ccw90"),
    };
    return finalizeOutput("med-three-figure-mixed", "combined", [a1, a2, a3]);
  },
};

const medDualAccelRule: RuleTemplate = {
  family: "med-dual-accel",
  category: "acceleration",
  difficulties: ["medium"],
  build() {
    const [s1, s2] = shuffleCopy(DIRECTIONAL_SHAPES);
    const a1: SimulatedActor = {
      shape: s1,
      track: buildPerimeterTrack(true),
      color: buildColorPattern("alt2"),
      angle: buildAnglePattern(s1, "accel90"),
    };
    const a2: SimulatedActor = {
      shape: s2,
      track: buildInnerRingTrack(false),
      color: buildColorPattern("cycle3"),
      angle: buildAnglePattern(s2, "cw90"),
    };
    return finalizeOutput("med-dual-accel", "acceleration", [a1, a2]);
  },
};

const medThreeTrackRowsRule: RuleTemplate = {
  family: "med-three-track-rows",
  category: "color_cycle",
  difficulties: ["medium"],
  build() {
    const [s1, s2, s3] = shuffleCopy(ALL_SHAPES);
    const cols = shuffleCopy([0, 1, 2, 3]);
    const a1: SimulatedActor = {
      shape: s1,
      track: buildVerticalBounceTrack(cols[0], false, 1),
      color: buildColorPattern("cycle3"),
      angle: buildAnglePattern(s1, "cw90"),
    };
    const a2: SimulatedActor = {
      shape: s2,
      track: buildVerticalBounceTrack(cols[1], true),
      color: buildColorPattern("alt2"),
      angle: buildAnglePattern(s2, "ccw90"),
    };
    const a3: SimulatedActor = {
      shape: s3,
      track: buildVerticalBounceTrack(cols[2], false, 2),
      color: buildColorPattern("const"),
      angle: buildAnglePattern(s3, "flip180"),
    };
    return finalizeOutput("med-three-track-rows", "color_cycle", [a1, a2, a3]);
  },
};

// ===========================================================================
// HARD: 3–4 non-overlapping figures with x+1 acceleration & multi-attribute cycles
// Matches PDF pp. 12–13 & 15–16 Exercises 5–6
// ===========================================================================

const hardTripleAccelPerimeterRule: RuleTemplate = {
  family: "hard-triple-accel-perimeter",
  category: "acceleration",
  difficulties: ["hard"],
  build() {
    const [s1, s2, s3] = shuffleCopy(DIRECTIONAL_SHAPES);
    const a1: SimulatedActor = {
      shape: s1,
      track: buildPerimeterTrack(true, 1, 1),
      color: buildColorPattern("cycle3"),
      angle: buildAnglePattern(s1, "accel90"),
    };
    const a2: SimulatedActor = {
      shape: s2,
      track: buildInnerRingTrack(true, -1),
      color: buildColorPattern("alt2"),
      angle: buildAnglePattern(s2, "ccw90"),
    };
    const a3: SimulatedActor = {
      shape: s3,
      track: buildPerimeterTrack(false, 2, -1),
      color: buildColorPattern("accel"),
      angle: buildAnglePattern(s3, "cw90"),
    };
    return finalizeOutput("hard-triple-accel-perimeter", "acceleration", [
      a1,
      a2,
      a3,
    ]);
  },
};

const hardQuadDisjointTracksRule: RuleTemplate = {
  family: "hard-quad-disjoint-tracks",
  category: "combined",
  difficulties: ["hard"],
  build() {
    const s1 = pick(DIRECTIONAL_SHAPES);
    const s2 = pick(DIRECTIONAL_SHAPES.filter((s) => s !== s1));
    const [s3, s4] = shuffleCopy(SYMMETRIC_SHAPES);
    const [rTop, rBot] = pick([
      [0, 3],
      [1, 2],
    ]);
    const a1: SimulatedActor = {
      shape: s1,
      track: buildHorizontalBounceTrack(rTop, true),
      color: buildColorPattern("cycle3"),
      angle: buildAnglePattern(s1, "accel90"),
    };
    const a2: SimulatedActor = {
      shape: s2,
      track: buildHorizontalBounceTrack(rBot, false, 2),
      color: buildColorPattern("alt2"),
      angle: buildAnglePattern(s2, "ccw90"),
    };
    const a3: SimulatedActor = {
      shape: s3,
      track: buildPerimeterTrack(false, 1, 1),
      color: buildColorPattern("accel"),
      angle: buildAnglePattern(s3, "const"),
    };
    const a4: SimulatedActor = {
      shape: s4,
      track: buildInnerRingTrack(false, 1),
      color: buildColorPattern("cycle3"),
      angle: buildAnglePattern(s4, "const"),
    };
    return finalizeOutput("hard-quad-disjoint-tracks", "combined", [
      a1,
      a2,
      a3,
      a4,
    ]);
  },
};

const hardQuadColumnCascadeRule: RuleTemplate = {
  family: "hard-quad-column-cascade",
  category: "rotation",
  difficulties: ["hard"],
  build() {
    const shapes = shuffleCopy(ALL_SHAPES);
    const a1: SimulatedActor = {
      shape: shapes[0],
      track: buildVerticalBounceTrack(0, true),
      color: buildColorPattern("cycle3"),
      angle: buildAnglePattern(shapes[0], "cw90"),
    };
    const a2: SimulatedActor = {
      shape: shapes[1],
      track: buildVerticalBounceTrack(1, false, 2),
      color: buildColorPattern("alt2"),
      angle: buildAnglePattern(shapes[1], "accel90"),
    };
    const a3: SimulatedActor = {
      shape: shapes[2],
      track: buildVerticalBounceTrack(2, true),
      color: buildColorPattern("accel"),
      angle: buildAnglePattern(shapes[2], "ccw90"),
    };
    const a4: SimulatedActor = {
      shape: shapes[3],
      track: buildVerticalBounceTrack(3, false, 1),
      color: buildColorPattern("cycle3"),
      angle: buildAnglePattern(shapes[3], "flip180"),
    };
    return finalizeOutput("hard-quad-column-cascade", "rotation", [
      a1,
      a2,
      a3,
      a4,
    ]);
  },
};

const hardTripleDiagonalAccelRule: RuleTemplate = {
  family: "hard-triple-diagonal-accel",
  category: "movement_bounce",
  difficulties: ["hard"],
  build() {
    const [s1, s2, s3] = shuffleCopy(DIRECTIONAL_SHAPES);
    const a1: SimulatedActor = {
      shape: s1,
      track: buildDiagonalBounceTrack(true),
      color: buildColorPattern("cycle3"),
      angle: buildAnglePattern(s1, "accel90"),
    };
    const a2: SimulatedActor = {
      shape: s2,
      track: buildPerimeterTrack(true, 1, -1),
      color: buildColorPattern("alt2"),
      angle: buildAnglePattern(s2, "cw90"),
    };
    const a3: SimulatedActor = {
      shape: s3,
      track: buildFourDirectionCycleTrack(),
      color: buildColorPattern("accel"),
      angle: buildAnglePattern(s3, "ccw90"),
    };
    return finalizeOutput("hard-triple-diagonal-accel", "movement_bounce", [
      a1,
      a2,
      a3,
    ]);
  },
};

const hardQuadPerimeterInnerRule: RuleTemplate = {
  family: "hard-quad-perimeter-inner",
  category: "movement_perimeter",
  difficulties: ["hard"],
  build() {
    const [s1, s2, s3, s4] = shuffleCopy(ALL_SHAPES);
    const a1: SimulatedActor = {
      shape: s1,
      track: buildPerimeterTrack(true, 1, 1),
      color: buildColorPattern("cycle3"),
      angle: buildAnglePattern(s1, "cw90"),
    };
    const a2: SimulatedActor = {
      shape: s2,
      track: buildPerimeterTrack(false, 2, -1),
      color: buildColorPattern("alt2"),
      angle: buildAnglePattern(s2, "accel90"),
    };
    const a3: SimulatedActor = {
      shape: s3,
      track: buildInnerRingTrack(true, 1),
      color: buildColorPattern("accel"),
      angle: buildAnglePattern(s3, "ccw90"),
    };
    const a4: SimulatedActor = {
      shape: s4,
      track: buildInnerRingTrack(false, -1),
      color: buildColorPattern("cycle3"),
      angle: buildAnglePattern(s4, "flip180"),
    };
    return finalizeOutput("hard-quad-perimeter-inner", "movement_perimeter", [
      a1,
      a2,
      a3,
      a4,
    ]);
  },
};

export const RULE_TEMPLATES: readonly RuleTemplate[] = [
  // Easy (Low: 1 figure)
  easyOrthoBounceRule,
  easyDiagonalBounceRule,
  easyPerimeterWalkRule,
  easyFourDirectionBoxRule,
  easyAccelSingleRule,
  // Medium (2-3 figures)
  medTwoOrthoCrossRule,
  medPerimeterAndDiagonalRule,
  medThreeFigureMixedRule,
  medDualAccelRule,
  medThreeTrackRowsRule,
  // Hard (3-4 figures)
  hardTripleAccelPerimeterRule,
  hardQuadDisjointTracksRule,
  hardQuadColumnCascadeRule,
  hardTripleDiagonalAccelRule,
  hardQuadPerimeterInnerRule,
];

export function isThreeOptionSetDistinct(
  correct: MatrixSpec,
  options: readonly MatrixSpec[]
): boolean {
  if (options.length !== 3) return false;
  const serialized = options.map((o) => serializeMatrix(o));
  if (new Set(serialized).size !== 3) return false;
  const correctKey = serializeMatrix(correct);
  return serialized.includes(correctKey);
}
