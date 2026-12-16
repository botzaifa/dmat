import { normalizeAngle, normalizeSlot, serializeFigure } from "./serialize";
import {
  SEQUENCE_LENGTH,
  type BasicShape,
  type CollectionFigureSpec,
  type Difficulty,
  type DirectionalShape,
  type FigureSize,
  type FigureSpec,
  type FillStyle,
  type GridCellsFigureSpec,
  type InnerMark,
  type OrbitFigureSpec,
  type ReasoningCategory,
  type TransformFigureSpec,
} from "./types";

export interface GeneratedRuleOutput {
  ruleFamily: string;
  category: ReasoningCategory;
  sequence: FigureSpec[];
  missingIndex: number;
  distractors: FigureSpec[];
  explanation: string;
}

export interface RuleTemplate {
  family: string;
  category: ReasoningCategory;
  difficulties: readonly Difficulty[];
  build: (difficulty: Difficulty) => GeneratedRuleOutput;
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function pickTwoDistinct<T>(items: readonly T[]): [T, T] {
  const first = pick(items);
  const remaining = items.filter((x) => x !== first);
  return [first, pick(remaining)];
}

function pickThreeDistinct<T>(items: readonly T[]): [T, T, T] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return [copy[0], copy[1], copy[2]];
}

const FILLS_THREE: readonly FillStyle[] = ["outline", "hatched", "solid"];
const FILLS_FOUR: readonly FillStyle[] = ["outline", "hatched", "dotted", "solid"];
const SIZES: readonly FigureSize[] = ["sm", "md", "lg"];
const BASIC_SHAPES: readonly BasicShape[] = [
  "circle",
  "square",
  "triangle",
  "diamond",
  "pentagon",
  "hexagon",
  "cross",
];
const DIRECTIONAL_45_SHAPES: readonly DirectionalShape[] = [
  "arrow",
  "triangle",
  "chevron",
  "semicircle",
];
const MARK_CAPABLE_SHAPES: readonly DirectionalShape[] = [
  "arrow",
  "triangle",
  "semicircle",
];

function describeAngleStep(step: number): string {
  if (step > 0) return `${step}° clockwise`;
  return `${Math.abs(step)}° counterclockwise`;
}

function describeFill(fill: FillStyle): string {
  switch (fill) {
    case "outline":
      return "outline";
    case "solid":
      return "solid";
    case "hatched":
      return "striped";
    case "dotted":
      return "dotted";
  }
}

function rotate3x3Cells(
  cells: readonly (FillStyle | null)[],
  cwQuarterTurns: number
): (FillStyle | null)[] {
  let current = [...cells];
  const turns = ((cwQuarterTurns % 4) + 4) % 4;
  for (let t = 0; t < turns; t++) {
    const next = new Array<FillStyle | null>(9).fill(null);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const nr = c;
        const nc = 2 - r;
        next[nr * 3 + nc] = current[r * 3 + c];
      }
    }
    current = next;
  }
  return current;
}

// ---------------------------------------------------------------------------
// 1. ROTATION & ORIENTATION
// ---------------------------------------------------------------------------
const rotationRule: RuleTemplate = {
  family: "rotation-progression",
  category: "rotation",
  difficulties: ["easy", "medium", "hard"],
  build(difficulty) {
    const shape =
      difficulty === "easy"
        ? pick([...DIRECTIONAL_45_SHAPES, "l_shape"] as const)
        : pick(DIRECTIONAL_45_SHAPES);

    const startRot = pick([0, 45, 90, 135, 180, 225, 270, 315]);
    const baseFill = pick(FILLS_THREE);
    const altFill = pick(FILLS_THREE.filter((f) => f !== baseFill));
    const fillCycle = pickThreeDistinct(FILLS_FOUR);
    const size: FigureSize = "md";

    let rotations: number[] = [];
    let fills: FillStyle[] = new Array(SEQUENCE_LENGTH).fill(baseFill);
    let innerMarks: InnerMark[] = new Array(SEQUENCE_LENGTH).fill("none");
    let missingIndex = 4;
    let explanation = "";

    if (difficulty === "easy") {
      const steps =
        shape === "l_shape" ? [-90, 90] : [-90, -45, 45, 90, 135];
      const step = pick(steps);
      rotations = Array.from({ length: SEQUENCE_LENGTH }, (_, i) =>
        normalizeAngle(startRot + i * step)
      );
      missingIndex = pick([3, 4]);
      explanation = `The ${shape.replace("_", "-")} rotates ${describeAngleStep(
        step
      )} at each step.`;
    } else if (difficulty === "medium") {
      const useAccelerating = Math.random() < 0.5;
      if (useAccelerating) {
        const baseStep = pick([45, -45]);
        let cur = startRot;
        rotations = [cur];
        for (let i = 1; i < SEQUENCE_LENGTH; i++) {
          cur = normalizeAngle(cur + i * baseStep);
          rotations.push(cur);
        }
        missingIndex = pick([2, 3, 4]);
        explanation = `The rotation angle increases by ${Math.abs(
          baseStep
        )}° each step (${baseStep > 0 ? "clockwise" : "counterclockwise"}: 45°, 90°, 135°, 180°).`;
      } else {
        const s1 = pick([90, 135]);
        const s2 = pick([-45, 45]);
        let cur = startRot;
        rotations = [cur];
        for (let i = 1; i < SEQUENCE_LENGTH; i++) {
          cur = normalizeAngle(cur + (i % 2 === 1 ? s1 : s2));
          rotations.push(cur);
        }
        fills = Array.from({ length: SEQUENCE_LENGTH }, (_, i) =>
          i % 2 === 0 ? baseFill : altFill
        );
        missingIndex = pick([3, 4]);
        explanation = `The rotation alternates between ${describeAngleStep(
          s1
        )} and ${describeAngleStep(
          s2
        )}, while the fill alternates between ${describeFill(
          baseFill
        )} and ${describeFill(altFill)}.`;
      }
    } else {
      // Hard: accelerating or alternating rotation + 3-fill cycle + optional inner mark alternation
      const chosenShape = pick(MARK_CAPABLE_SHAPES);
      const baseStep = pick([45, -45]);
      let cur = startRot;
      rotations = [cur];
      for (let i = 1; i < SEQUENCE_LENGTH; i++) {
        cur = normalizeAngle(cur + i * baseStep);
        rotations.push(cur);
      }
      fills = Array.from(
        { length: SEQUENCE_LENGTH },
        (_, i) => fillCycle[i % 3]
      );
      const [m1, m2] = pickTwoDistinct(["dot", "ring", "cross"] as const);
      innerMarks = Array.from({ length: SEQUENCE_LENGTH }, (_, i) =>
        i % 2 === 0 ? m1 : m2
      );
      missingIndex = pick([3, 4]); // Keep 0,1,2 visible so 3-fill cycle is unambiguous

      const sequence: TransformFigureSpec[] = rotations.map((rot, i) => ({
        schema: "transform",
        shape: chosenShape,
        rotation: rot,
        fill: fills[i],
        size,
        innerMark: innerMarks[i],
        satelliteSlot: null,
      }));
      const ans = sequence[missingIndex];
      const distractors: TransformFigureSpec[] = [
        { ...ans, rotation: normalizeAngle(ans.rotation + 45) },
        { ...ans, rotation: normalizeAngle(ans.rotation - 45) },
        { ...ans, fill: fills[(missingIndex + 1) % SEQUENCE_LENGTH] },
        { ...ans, innerMark: ans.innerMark === m1 ? m2 : m1 },
        { ...ans, rotation: normalizeAngle(ans.rotation + 90) },
      ];
      return {
        ruleFamily: this.family,
        category: this.category,
        sequence,
        missingIndex,
        distractors,
        explanation: `The rotation grows by ${Math.abs(baseStep)}° per step (${
          baseStep > 0 ? "clockwise" : "counterclockwise"
        }), the fill cycles (${fillCycle.map(describeFill).join(" → ")}), and the inner mark alternates between ${m1} and ${m2}.`,
      };
    }

    const sequence: TransformFigureSpec[] = rotations.map((rot, i) => ({
      schema: "transform",
      shape,
      rotation: rot,
      fill: fills[i],
      size,
      innerMark: innerMarks[i],
      satelliteSlot: null,
    }));

    const ans = sequence[missingIndex];
    const stepCandidates =
      shape === "l_shape" ? [90, -90, 180] : [45, -45, 90, -90, 135, 180];
    const distractors: TransformFigureSpec[] = stepCandidates.map((delta) => ({
      ...ans,
      rotation: normalizeAngle(ans.rotation + delta),
      fill:
        difficulty === "medium" && fills[0] !== fills[1] && delta === 90
          ? altFill === ans.fill
            ? baseFill
            : altFill
          : ans.fill,
    }));

    if (difficulty === "medium" && fills[0] !== fills[1]) {
      distractors.unshift({
        ...ans,
        fill: ans.fill === baseFill ? altFill : baseFill,
      });
    }

    return {
      ruleFamily: this.family,
      category: this.category,
      sequence,
      missingIndex,
      distractors,
      explanation,
    };
  },
};

// ---------------------------------------------------------------------------
// 2. SINGLE OBJECT MOVEMENT (PERIMETER OR 3x3 GRID)
// ---------------------------------------------------------------------------
const singleMovementRule: RuleTemplate = {
  family: "single-orbit-movement",
  category: "movement",
  difficulties: ["easy", "medium", "hard"],
  build(difficulty) {
    const shape = pick(BASIC_SHAPES);
    const fill = pick(FILLS_THREE);
    const altFill = pick(FILLS_THREE.filter((f) => f !== fill));

    if (difficulty === "easy") {
      const useGrid9 = Math.random() < 0.35;
      const track = useGrid9 ? "grid9" : "perimeter";
      const mod = useGrid9 ? 9 : 8;
      const startSlot = Math.floor(Math.random() * mod);
      const step = useGrid9 ? pick([1, 2, -1]) : pick([1, 2, 3, -1, -2]);
      const sequence: OrbitFigureSpec[] = Array.from(
        { length: SEQUENCE_LENGTH },
        (_, i) => ({
          schema: "orbit",
          track,
          tokens: [
            {
              id: "t1",
              slot: normalizeSlot(startSlot + i * step, mod),
              shape,
              fill,
              size: "md",
            },
          ],
        })
      );
      const missingIndex = pick([2, 3, 4]);
      const ansSlot = sequence[missingIndex].tokens[0].slot;
      const distractors: OrbitFigureSpec[] = [-2, -1, 1, 2, 3].map((d) => ({
        schema: "orbit",
        track,
        tokens: [
          {
            id: "t1",
            slot: normalizeSlot(ansSlot + d, mod),
            shape,
            fill,
            size: "md",
          },
        ],
      }));
      const dirText =
        track === "perimeter"
          ? step > 0
            ? `${step} step${Math.abs(step) > 1 ? "s" : ""} clockwise around the border`
            : `${Math.abs(step)} step${
                Math.abs(step) > 1 ? "s" : ""
              } counterclockwise around the border`
          : step > 0
          ? `forward ${step} cell${Math.abs(step) > 1 ? "s" : ""} in reading order`
          : `backward ${Math.abs(step)} cell in reading order`;
      return {
        ruleFamily: this.family,
        category: this.category,
        sequence,
        missingIndex,
        distractors,
        explanation: `The ${shape} moves ${dirText} at each step.`,
      };
    }

    if (difficulty === "medium") {
      const startSlot = Math.floor(Math.random() * 8);
      const dir = pick([1, -1]);
      let cur = startSlot;
      const slots = [cur];
      for (let i = 1; i < SEQUENCE_LENGTH; i++) {
        cur = normalizeSlot(cur + i * dir, 8);
        slots.push(cur);
      }
      const sequence: OrbitFigureSpec[] = slots.map((slot, i) => ({
        schema: "orbit",
        track: "perimeter",
        tokens: [
          {
            id: "t1",
            slot,
            shape,
            fill: i % 2 === 0 ? fill : altFill,
            size: "md",
          },
        ],
      }));
      const missingIndex = pick([2, 3, 4]);
      const ans = sequence[missingIndex].tokens[0];
      const wrongFill = ans.fill === fill ? altFill : fill;
      const distractors: OrbitFigureSpec[] = [
        { ...sequence[missingIndex], tokens: [{ ...ans, fill: wrongFill }] },
        {
          ...sequence[missingIndex],
          tokens: [{ ...ans, slot: normalizeSlot(ans.slot + 1, 8) }],
        },
        {
          ...sequence[missingIndex],
          tokens: [{ ...ans, slot: normalizeSlot(ans.slot - 1, 8) }],
        },
        {
          ...sequence[missingIndex],
          tokens: [{ ...ans, slot: normalizeSlot(ans.slot + 2, 8) }],
        },
        {
          ...sequence[missingIndex],
          tokens: [
            {
              ...ans,
              slot: normalizeSlot(ans.slot - dir, 8),
              fill: wrongFill,
            },
          ],
        },
      ];
      return {
        ruleFamily: this.family,
        category: this.category,
        sequence,
        missingIndex,
        distractors,
        explanation: `The ${shape} moves ${
          dir > 0 ? "clockwise" : "counterclockwise"
        } by 1, 2, 3, 4 border steps while alternating between ${describeFill(
          fill
        )} and ${describeFill(altFill)}.`,
      };
    }

    // Hard: accelerating perimeter steps + 3-shape cycle + 3-fill cycle
    const shapeCycle = pickThreeDistinct(BASIC_SHAPES);
    const fillCycle = pickThreeDistinct(FILLS_FOUR);
    const startSlot = Math.floor(Math.random() * 8);
    const dir = pick([1, -1]);
    let cur = startSlot;
    const slots = [cur];
    for (let i = 1; i < SEQUENCE_LENGTH; i++) {
      cur = normalizeSlot(cur + i * dir, 8);
      slots.push(cur);
    }
    const sequence: OrbitFigureSpec[] = slots.map((slot, i) => ({
      schema: "orbit",
      track: "perimeter",
      tokens: [
        {
          id: "t1",
          slot,
          shape: shapeCycle[i % 3],
          fill: fillCycle[i % 3],
          size: "md",
        },
      ],
    }));
    const missingIndex = pick([3, 4]);
    const ans = sequence[missingIndex].tokens[0];
    const distractors: OrbitFigureSpec[] = [
      {
        schema: "orbit",
        track: "perimeter",
        tokens: [{ ...ans, fill: fillCycle[(missingIndex + 1) % 3] }],
      },
      {
        schema: "orbit",
        track: "perimeter",
        tokens: [{ ...ans, shape: shapeCycle[(missingIndex + 1) % 3] }],
      },
      {
        schema: "orbit",
        track: "perimeter",
        tokens: [{ ...ans, slot: normalizeSlot(ans.slot + 1, 8) }],
      },
      {
        schema: "orbit",
        track: "perimeter",
        tokens: [{ ...ans, slot: normalizeSlot(ans.slot - 1, 8) }],
      },
      {
        schema: "orbit",
        track: "perimeter",
        tokens: [{ ...ans, slot: normalizeSlot(ans.slot + 2, 8) }],
      },
    ];
    return {
      ruleFamily: this.family,
      category: "combined",
      sequence,
      missingIndex,
      distractors,
      explanation: `The token advances by 1, 2, 3, 4 border steps ${
        dir > 0 ? "clockwise" : "counterclockwise"
      }, while cycling shape (${shapeCycle.join(" → ")}) and shading (${fillCycle
        .map(describeFill)
        .join(" → ")}).`,
    };
  },
};

// ---------------------------------------------------------------------------
// 3. DUAL INDEPENDENT MOVING OBJECTS
// ---------------------------------------------------------------------------
const dualOrbitRule: RuleTemplate = {
  family: "dual-orbit-movement",
  category: "movement",
  difficulties: ["medium", "hard"],
  build(difficulty) {
    const [s1, s2] = pickTwoDistinct(["circle", "square", "triangle", "diamond"] as const);
    const start1 = Math.floor(Math.random() * 8);
    const start2 = normalizeSlot(start1 + pick([2, 3, 4, 5]), 8);

    const step1 = pick([1, 2]);
    const step2 = pick([-1, -2, -3]);
    const f1: FillStyle = "solid";
    const [f2a, f2b] = pickTwoDistinct(["outline", "hatched", "solid"] as const);

    const sequence: OrbitFigureSpec[] = Array.from(
      { length: SEQUENCE_LENGTH },
      (_, i) => {
        const slot1 =
          difficulty === "hard"
            ? normalizeSlot(start1 + (i * (i + 1)) / 2, 8) // +1, +2, +3, +4
            : normalizeSlot(start1 + i * step1, 8);
        const slot2 = normalizeSlot(start2 + i * step2, 8);
        return {
          schema: "orbit",
          track: "perimeter",
          tokens: [
            { id: "a", slot: slot1, shape: s1, fill: f1, size: "md" },
            {
              id: "b",
              slot: slot2,
              shape: s2,
              fill: difficulty === "hard" ? (i % 2 === 0 ? f2a : f2b) : f2a,
              size: "md",
              accent: true,
            },
          ],
        };
      }
    );

    const missingIndex = pick([2, 3, 4]);
    const ansTokens = sequence[missingIndex].tokens;
    const tA = ansTokens[0];
    const tB = ansTokens[1];

    const distractors: OrbitFigureSpec[] = [
      {
        schema: "orbit",
        track: "perimeter",
        tokens: [{ ...tA, slot: normalizeSlot(tA.slot + 1, 8) }, tB],
      },
      {
        schema: "orbit",
        track: "perimeter",
        tokens: [{ ...tA, slot: normalizeSlot(tA.slot - 1, 8) }, tB],
      },
      {
        schema: "orbit",
        track: "perimeter",
        tokens: [tA, { ...tB, slot: normalizeSlot(tB.slot + 1, 8) }],
      },
      {
        schema: "orbit",
        track: "perimeter",
        tokens: [tA, { ...tB, slot: normalizeSlot(tB.slot - 1, 8) }],
      },
      {
        schema: "orbit",
        track: "perimeter",
        tokens: [
          tA,
          {
            ...tB,
            fill:
              difficulty === "hard"
                ? tB.fill === f2a
                  ? f2b
                  : f2a
                : f2a === "outline"
                ? "solid"
                : "outline",
          },
        ],
      },
    ];

    const explanation =
      difficulty === "hard"
        ? `The black ${s1} accelerates clockwise (+1, +2, +3, +4), while the blue ${s2} moves ${Math.abs(
            step2
          )} step${Math.abs(step2) > 1 ? "s" : ""} counterclockwise and alternates between ${describeFill(
            f2a
          )} and ${describeFill(f2b)}.`
        : `The black ${s1} moves ${step1} step${
            step1 > 1 ? "s" : ""
          } clockwise while the blue ${s2} moves ${Math.abs(step2)} step${
            Math.abs(step2) > 1 ? "s" : ""
          } counterclockwise.`;

    return {
      ruleFamily: this.family,
      category: difficulty === "hard" ? "combined" : "movement",
      sequence,
      missingIndex,
      distractors,
      explanation,
    };
  },
};

// ---------------------------------------------------------------------------
// 4. QUANTITY, SHAPE, SIZE & SHADING IN COLLECTIONS
// ---------------------------------------------------------------------------
const collectionRule: RuleTemplate = {
  family: "collection-progression",
  category: "shape_size_quantity",
  difficulties: ["easy", "medium", "hard"],
  build(difficulty) {
    const shape = pick(["circle", "square", "triangle", "diamond", "hexagon"] as const);
    const fill = pick(FILLS_THREE);
    const altFill = pick(FILLS_THREE.filter((f) => f !== fill));

    if (difficulty === "easy") {
      const ascending = Math.random() < 0.5;
      const start = ascending ? pick([1, 2]) : pick([5, 6]);
      const delta = ascending ? 1 : -1;
      const counts = Array.from(
        { length: SEQUENCE_LENGTH },
        (_, i) => start + i * delta
      );
      const sequence: CollectionFigureSpec[] = counts.map((count) => ({
        schema: "collection",
        count,
        shape,
        fill,
        size: "md",
      }));
      const missingIndex = pick([2, 3, 4]);
      const ans = sequence[missingIndex];
      const candidates = [1, 2, 3, 4, 5, 6].filter((c) => c !== ans.count);
      const distractors: CollectionFigureSpec[] = candidates
        .slice(0, 4)
        .map((c) => ({ ...ans, count: c }));
      distractors.push({ ...ans, fill: altFill });
      return {
        ruleFamily: this.family,
        category: this.category,
        sequence,
        missingIndex,
        distractors,
        explanation: `The number of ${shape}s ${
          ascending ? "increases" : "decreases"
        } by 1 at each step (${counts.join(", ")}).`,
      };
    }

    if (difficulty === "medium") {
      // Alternating +2, -1 or -2, +1 with alternating fill
      const upFirst = Math.random() < 0.5;
      const start = upFirst ? pick([1, 2]) : pick([4, 5]);
      const counts = [start];
      for (let i = 1; i < SEQUENCE_LENGTH; i++) {
        const d = upFirst
          ? i % 2 === 1
            ? 2
            : -1
          : i % 2 === 1
          ? -2
          : 1;
        counts.push(counts[i - 1] + d);
      }
      const sequence: CollectionFigureSpec[] = counts.map((count, i) => ({
        schema: "collection",
        count,
        shape,
        fill: i % 2 === 0 ? fill : altFill,
        size: "md",
      }));
      const missingIndex = pick([3, 4]);
      const ans = sequence[missingIndex];
      const wrongFill = ans.fill === fill ? altFill : fill;
      const nearCounts = [
        ans.count - 1,
        ans.count + 1,
        ans.count + 2,
        ans.count - 2,
      ].filter((c) => c >= 1 && c <= 6 && c !== ans.count);
      const distractors: CollectionFigureSpec[] = [
        { ...ans, fill: wrongFill },
        ...nearCounts.map((c) => ({ ...ans, count: c })),
        { ...ans, count: Math.min(6, Math.max(1, ans.count + 1)), fill: wrongFill },
      ];
      return {
        ruleFamily: this.family,
        category: "addition_removal",
        sequence,
        missingIndex,
        distractors,
        explanation: `The count alternates (${
          upFirst ? "+2, −1" : "−2, +1"
        }: ${counts.join(", ")}) while the fill alternates between ${describeFill(
          fill
        )} and ${describeFill(altFill)}.`,
      };
    }

    // Hard: +2, -1 count + 3-shape cycle + 3-fill cycle + size alternation
    const start = pick([1, 2]);
    const counts = [start];
    for (let i = 1; i < SEQUENCE_LENGTH; i++) {
      counts.push(counts[i - 1] + (i % 2 === 1 ? 2 : -1));
    }
    const shapeCycle = pickThreeDistinct(BASIC_SHAPES);
    const fillCycle = pickThreeDistinct(FILLS_FOUR);
    const sizeCycle = [SIZES[0], SIZES[1], SIZES[2]] as const;

    const sequence: CollectionFigureSpec[] = counts.map((count, i) => ({
      schema: "collection",
      count,
      shape: shapeCycle[i % 3],
      fill: fillCycle[i % 3],
      size: sizeCycle[i % 3],
    }));

    const missingIndex = pick([3, 4]);
    const ans = sequence[missingIndex];
    const distractors: CollectionFigureSpec[] = [
      { ...ans, count: Math.max(1, ans.count - 1) },
      { ...ans, count: Math.min(6, ans.count + 1) },
      { ...ans, fill: fillCycle[(missingIndex + 1) % 3] },
      { ...ans, shape: shapeCycle[(missingIndex + 1) % 3] },
      { ...ans, size: sizeCycle[(missingIndex + 1) % 3] },
    ];
    return {
      ruleFamily: this.family,
      category: "combined",
      sequence,
      missingIndex,
      distractors,
      explanation: `The count follows +2, −1 (${counts.join(
        ", "
      )}), while shape (${shapeCycle.join(" → ")}), fill (${fillCycle
        .map(describeFill)
        .join(" → ")}), and size (small → medium → large) cycle every 3 steps.`,
    };
  },
};

// ---------------------------------------------------------------------------
// 5. ADDITION & REMOVAL / ROTATION IN 3x3 GRID CELLS
// ---------------------------------------------------------------------------
const gridCellsRule: RuleTemplate = {
  family: "grid-cells-pattern",
  category: "addition_removal",
  difficulties: ["easy", "medium", "hard"],
  build(difficulty) {
    const fill = pick(FILLS_THREE);
    const fillCycle = pickThreeDistinct(FILLS_FOUR);

    if (difficulty === "easy") {
      // Progressive cell addition or removal along a clear 3x3 path
      const paths = [
        [0, 1, 2, 5, 8, 7, 6, 3, 4], // clockwise outer spiral
        [0, 1, 2, 3, 4, 5, 6, 7, 8], // row by row
        [0, 4, 8, 2, 6, 1, 3, 5, 7], // diagonals then edges
      ];
      const path = pick(paths);
      const isRemoving = Math.random() < 0.45;
      const startCount = isRemoving ? pick([6, 7]) : pick([1, 2]);
      const sequence: GridCellsFigureSpec[] = Array.from(
        { length: SEQUENCE_LENGTH },
        (_, i) => {
          const n = isRemoving ? startCount - i : startCount + i;
          const cells = new Array<FillStyle | null>(9).fill(null);
          for (let k = 0; k < n; k++) {
            cells[path[k]] = fill;
          }
          return { schema: "grid_cells", cells, cornerMarker: null };
        }
      );

      const missingIndex = pick([3, 4]);
      const ans = sequence[missingIndex];
      const activeIndices = ans.cells
        .map((c, idx) => (c !== null ? idx : -1))
        .filter((x) => x !== -1);
      const emptyIndices = ans.cells
        .map((c, idx) => (c === null ? idx : -1))
        .filter((x) => x !== -1);

      const distractors: GridCellsFigureSpec[] = [];
      // 1 fewer cell
      if (activeIndices.length > 1) {
        const c1 = [...ans.cells];
        c1[activeIndices[activeIndices.length - 1]] = null;
        distractors.push({ schema: "grid_cells", cells: c1, cornerMarker: null });
      }
      // 1 extra cell
      if (emptyIndices.length > 0) {
        const c2 = [...ans.cells];
        c2[emptyIndices[0]] = fill;
        distractors.push({ schema: "grid_cells", cells: c2, cornerMarker: null });
      }
      // Wrong next cell position (same count)
      for (let k = 0; k < Math.min(3, emptyIndices.length); k++) {
        const cWrong = [...ans.cells];
        cWrong[activeIndices[activeIndices.length - 1]] = null;
        cWrong[emptyIndices[k]] = fill;
        distractors.push({
          schema: "grid_cells",
          cells: cWrong,
          cornerMarker: null,
        });
      }

      return {
        ruleFamily: this.family,
        category: "addition_removal",
        sequence,
        missingIndex,
        distractors,
        explanation: `${
          isRemoving ? "One tile is removed" : "One tile is added"
        } at each step along the grid sequence.`,
      };
    }

    if (difficulty === "medium") {
      // Asymmetric 3x3 polyomino rotating 90 degrees each step + alternating fill
      const polyominoes = [
        [0, 3, 6, 7], // L-shape
        [0, 1, 3, 7], // asymmetric hook
        [1, 4, 3, 8], // staggered Z-cluster
        [0, 1, 5, 8], // corner bend
      ];
      const basePoly = pick(polyominoes);
      const dir = pick([1, -1]); // +90 CW or -90 CCW
      const [f1, f2] = pickTwoDistinct(FILLS_THREE);

      const baseCells = new Array<FillStyle | null>(9).fill(null);
      for (const idx of basePoly) baseCells[idx] = f1;

      const sequence: GridCellsFigureSpec[] = Array.from(
        { length: SEQUENCE_LENGTH },
        (_, i) => {
          const rotated = rotate3x3Cells(baseCells, i * dir);
          const stepFill = i % 2 === 0 ? f1 : f2;
          return {
            schema: "grid_cells",
            cells: rotated.map((c) => (c !== null ? stepFill : null)),
            cornerMarker: null,
          };
        }
      );

      const missingIndex = pick([2, 3, 4]);
      const ans = sequence[missingIndex];
      const wrongFill = (ans.cells.find((c) => c !== null) ?? f1) === f1 ? f2 : f1;
      const distractors: GridCellsFigureSpec[] = [
        {
          schema: "grid_cells",
          cells: ans.cells.map((c) => (c !== null ? wrongFill : null)),
          cornerMarker: null,
        },
        {
          schema: "grid_cells",
          cells: rotate3x3Cells(ans.cells, 1),
          cornerMarker: null,
        },
        {
          schema: "grid_cells",
          cells: rotate3x3Cells(ans.cells, 2),
          cornerMarker: null,
        },
        {
          schema: "grid_cells",
          cells: rotate3x3Cells(ans.cells, 3),
          cornerMarker: null,
        },
        {
          schema: "grid_cells",
          cells: rotate3x3Cells(ans.cells, 1).map((c) =>
            c !== null ? wrongFill : null
          ),
          cornerMarker: null,
        },
      ];

      return {
        ruleFamily: this.family,
        category: "rotation",
        sequence,
        missingIndex,
        distractors,
        explanation: `The tile cluster rotates 90° ${
          dir > 0 ? "clockwise" : "counterclockwise"
        } each step while alternating between ${describeFill(
          f1
        )} and ${describeFill(f2)}.`,
      };
    }

    // Hard: 3x3 polyomino rotating 90 deg + 3-fill cycle + orbiting corner marker
    const polyominoes = [
      [0, 3, 6, 7],
      [0, 1, 3, 7],
      [1, 4, 3, 8],
    ];
    const basePoly = pick(polyominoes);
    const rotDir = pick([1, -1]);
    const markerStart = Math.floor(Math.random() * 8);
    const markerStep = pick([-1, -2, 2, 3]);

    const baseCells = new Array<FillStyle | null>(9).fill(null);
    for (const idx of basePoly) baseCells[idx] = fillCycle[0];

    const sequence: GridCellsFigureSpec[] = Array.from(
      { length: SEQUENCE_LENGTH },
      (_, i) => {
        const rotated = rotate3x3Cells(baseCells, i * rotDir);
        const stepFill = fillCycle[i % 3];
        return {
          schema: "grid_cells",
          cells: rotated.map((c) => (c !== null ? stepFill : null)),
          cornerMarker: normalizeSlot(markerStart + i * markerStep, 8),
        };
      }
    );

    const missingIndex = pick([3, 4]);
    const ans = sequence[missingIndex];
    const altCycleFill = fillCycle[(missingIndex + 1) % 3];
    const distractors: GridCellsFigureSpec[] = [
      {
        schema: "grid_cells",
        cells: ans.cells.map((c) => (c !== null ? altCycleFill : null)),
        cornerMarker: ans.cornerMarker,
      },
      {
        schema: "grid_cells",
        cells: ans.cells,
        cornerMarker: normalizeSlot((ans.cornerMarker ?? 0) + 1, 8),
      },
      {
        schema: "grid_cells",
        cells: ans.cells,
        cornerMarker: normalizeSlot((ans.cornerMarker ?? 0) - 1, 8),
      },
      {
        schema: "grid_cells",
        cells: rotate3x3Cells(ans.cells, 1),
        cornerMarker: ans.cornerMarker,
      },
      {
        schema: "grid_cells",
        cells: rotate3x3Cells(ans.cells, 2),
        cornerMarker: ans.cornerMarker,
      },
    ];

    return {
      ruleFamily: this.family,
      category: "combined",
      sequence,
      missingIndex,
      distractors,
      explanation: `The tile cluster rotates 90° ${
        rotDir > 0 ? "clockwise" : "counterclockwise"
      }, its fill cycles (${fillCycle.map(describeFill).join(" → ")}), and the blue border dot moves ${Math.abs(
        markerStep
      )} step${Math.abs(markerStep) > 1 ? "s" : ""} ${
        markerStep > 0 ? "clockwise" : "counterclockwise"
      }.`,
    };
  },
};

// ---------------------------------------------------------------------------
// 6. SHADING, SIZE & SHAPE ATTRIBUTE CYCLES
// ---------------------------------------------------------------------------
const attributeCycleRule: RuleTemplate = {
  family: "attribute-cycles",
  category: "shading_attributes",
  difficulties: ["easy", "medium", "hard"],
  build(difficulty) {
    if (difficulty === "easy") {
      // Unambiguous 3-fill cycle or 3-size cycle on a fixed shape (missingIndex 3 or 4)
      const useFillCycle = Math.random() < 0.55;
      const shape = pick(["triangle", "square", "pentagon", "hexagon"] as const);
      if (useFillCycle) {
        const fills = pickThreeDistinct(FILLS_FOUR);
        const sequence: CollectionFigureSpec[] = Array.from(
          { length: SEQUENCE_LENGTH },
          (_, i) => ({
            schema: "collection",
            count: 1,
            shape,
            fill: fills[i % 3],
            size: "lg",
          })
        );
        const missingIndex = pick([3, 4]);
        const ans = sequence[missingIndex];
        const distractors: CollectionFigureSpec[] = FILLS_FOUR.filter(
          (f) => f !== ans.fill
        ).map((f) => ({ ...ans, fill: f }));
        distractors.push({
          ...ans,
          shape: shape === "square" ? "triangle" : "square",
        });
        return {
          ruleFamily: this.family,
          category: "shading_attributes",
          sequence,
          missingIndex,
          distractors,
          explanation: `The ${shape} repeats a 3-step shading cycle: ${fills
            .map(describeFill)
            .join(" → ")}.`,
        };
      }

      // Size cycle or progression
      const ascending = Math.random() < 0.5;
      const sizeOrder: readonly FigureSize[] = ascending
        ? ["sm", "md", "lg"]
        : ["lg", "md", "sm"];
      const fixedFill = pick(FILLS_THREE);
      const sequence: CollectionFigureSpec[] = Array.from(
        { length: SEQUENCE_LENGTH },
        (_, i) => ({
          schema: "collection",
          count: 1,
          shape,
          fill: fixedFill,
          size: sizeOrder[i % 3],
        })
      );
      const missingIndex = pick([3, 4]);
      const ans = sequence[missingIndex];
      const distractors: CollectionFigureSpec[] = SIZES.filter(
        (s) => s !== ans.size
      ).map((s) => ({ ...ans, size: s }));
      distractors.push(
        {
          ...ans,
          fill: fixedFill === "solid" ? "outline" : "solid",
        },
        {
          ...ans,
          count: 2,
          size: "md",
        }
      );
      return {
        ruleFamily: this.family,
        category: "shape_size_quantity",
        sequence,
        missingIndex,
        distractors,
        explanation: `The ${shape} cycles through ${
          ascending ? "small → medium → large" : "large → medium → small"
        }.`,
      };
    }

    // Medium / Hard: coupled shape 3-cycle + fill 2-alternation (or + count/size)
    const shapeCycle = pickThreeDistinct(BASIC_SHAPES);
    const [f1, f2] = pickTwoDistinct(FILLS_FOUR);
    const sizeCycle = pick([[0, 1, 2], [2, 1, 0]] as const).map(
      (idx) => SIZES[idx]
    );

    const sequence: CollectionFigureSpec[] = Array.from(
      { length: SEQUENCE_LENGTH },
      (_, i) => ({
        schema: "collection",
        count: difficulty === "hard" ? (i % 3) + 1 : 2,
        shape: shapeCycle[i % 3],
        fill: i % 2 === 0 ? f1 : f2,
        size: difficulty === "hard" ? sizeCycle[i % 3] : "md",
      })
    );

    const missingIndex = pick([3, 4]);
    const ans = sequence[missingIndex];
    const wrongFill = ans.fill === f1 ? f2 : f1;
    const distractors: CollectionFigureSpec[] = [
      { ...ans, fill: wrongFill },
      { ...ans, shape: shapeCycle[(missingIndex + 1) % 3] },
      { ...ans, shape: shapeCycle[(missingIndex + 2) % 3] },
      {
        ...ans,
        shape: shapeCycle[(missingIndex + 1) % 3],
        fill: wrongFill,
      },
      {
        ...ans,
        count: difficulty === "hard" ? ((ans.count % 3) + 1) : 3,
      },
    ];

    return {
      ruleFamily: this.family,
      category: difficulty === "hard" ? "combined" : "shading_attributes",
      sequence,
      missingIndex,
      distractors,
      explanation:
        difficulty === "hard"
          ? `Shape (${shapeCycle.join(
              " → "
            )}), count (1 → 2 → 3), and size cycle every 3 steps while shading alternates between ${describeFill(
              f1
            )} and ${describeFill(f2)}.`
          : `The shape cycles every 3 steps (${shapeCycle.join(
              " → "
            )}) while shading alternates between ${describeFill(
              f1
            )} and ${describeFill(f2)}.`,
    };
  },
};

// ---------------------------------------------------------------------------
// 7. ALTERNATING & INTERLEAVED PATTERNS
// ---------------------------------------------------------------------------
const alternatingRule: RuleTemplate = {
  family: "alternating-interleaved",
  category: "alternating",
  difficulties: ["easy", "medium", "hard"],
  build(difficulty) {
    if (difficulty === "easy") {
      // Clean A, B, A, B, ? alternation on shape + fill (with moving slot or fixed)
      const [s1, s2] = pickTwoDistinct(["circle", "triangle", "square", "diamond"] as const);
      const [f1, f2] = pickTwoDistinct(["outline", "solid", "hatched"] as const);
      const sequence: CollectionFigureSpec[] = Array.from(
        { length: SEQUENCE_LENGTH },
        (_, i) => ({
          schema: "collection",
          count: i % 2 === 0 ? 1 : 2,
          shape: i % 2 === 0 ? s1 : s2,
          fill: i % 2 === 0 ? f1 : f2,
          size: "md",
        })
      );
      const missingIndex = pick([2, 3, 4]);
      const ans = sequence[missingIndex];
      const other = sequence[missingIndex === 0 ? 1 : missingIndex - 1];
      const distractors: CollectionFigureSpec[] = [
        other,
        { ...ans, fill: other.fill },
        { ...ans, shape: other.shape },
        { ...ans, count: other.count },
        { ...ans, count: 3 },
      ];
      return {
        ruleFamily: this.family,
        category: "alternating",
        sequence,
        missingIndex,
        distractors,
        explanation: `The pattern alternates between 1 ${describeFill(
          f1
        )} ${s1} and 2 ${describeFill(f2)} ${s2}s.`,
      };
    }

    // Medium / Hard: Interleaved even-position progression vs odd-position rule.
    // missingIndex MUST be 4 so indices 0 and 2 are both visible to establish the even rule!
    const evenShape = pick(DIRECTIONAL_45_SHAPES);
    const oddShape = pick(DIRECTIONAL_45_SHAPES.filter((s) => s !== evenShape));
    const evenStart = pick([0, 90, 180, 270]);
    const oddStart = pick([45, 135, 225, 315]);
    const evenStep = pick([90, -90]);
    const satStart = Math.floor(Math.random() * 8);
    const satStep = pick([1, -1, 2]);

    const sequence: TransformFigureSpec[] = Array.from(
      { length: SEQUENCE_LENGTH },
      (_, i) => {
        if (i % 2 === 0) {
          const stepIndex = i / 2;
          return {
            schema: "transform",
            shape: evenShape,
            rotation: normalizeAngle(evenStart + stepIndex * evenStep),
            fill: "solid",
            size: "md",
            innerMark: "none",
            satelliteSlot:
              difficulty === "hard"
                ? normalizeSlot(satStart + stepIndex * satStep, 8)
                : null,
          };
        }
        return {
          schema: "transform",
          shape: oddShape,
          rotation: oddStart,
          fill: "outline",
          size: "md",
          innerMark: "none",
          satelliteSlot:
            difficulty === "hard" ? normalizeSlot(satStart + 4, 8) : null,
        };
      }
    );

    const missingIndex = 4;
    const ans = sequence[4];
    const distractors: TransformFigureSpec[] = [
      { ...ans, rotation: normalizeAngle(ans.rotation + 90) },
      { ...ans, rotation: normalizeAngle(ans.rotation - 90) },
      { ...ans, fill: "outline" },
      { ...ans, shape: oddShape },
      ...(difficulty === "hard"
        ? [
            {
              ...ans,
              satelliteSlot: normalizeSlot((ans.satelliteSlot ?? 0) + 1, 8),
            },
          ]
        : [{ ...ans, rotation: normalizeAngle(ans.rotation + 45) }]),
    ];

    return {
      ruleFamily: this.family,
      category: "alternating",
      sequence,
      missingIndex,
      distractors,
      explanation:
        difficulty === "hard"
          ? `Odd and even steps alternate: positions 1, 3, 5 show a solid ${evenShape} rotating ${describeAngleStep(
              evenStep
            )} while its blue marker moves ${Math.abs(satStep)} step${
              Math.abs(satStep) > 1 ? "s" : ""
            } ${satStep > 0 ? "clockwise" : "counterclockwise"}.`
          : `Positions alternate: positions 1, 3, 5 show a solid ${evenShape} rotating ${describeAngleStep(
              evenStep
            )} each time.`,
    };
  },
};

// ---------------------------------------------------------------------------
// 8. COMBINED MULTI-TRANSFORMATION (ROTATION + SATELLITE ORBIT + ATTRIBUTES)
// ---------------------------------------------------------------------------
const combinedTransformRule: RuleTemplate = {
  family: "combined-transform-satellite",
  category: "combined",
  difficulties: ["medium", "hard"],
  build(difficulty) {
    const shape = pick(MARK_CAPABLE_SHAPES);
    const rotStart = pick([0, 45, 90, 135, 180, 225, 270, 315]);
    const rotStep = pick([45, -45, 90, -90]);
    const satStart = Math.floor(Math.random() * 8);
    const satStep = pick([-1, -2, 1, 2].filter((s) => Math.sign(s) !== Math.sign(rotStep)));
    const [f1, f2] = pickTwoDistinct(["outline", "hatched", "solid"] as const);
    const fillCycle = pickThreeDistinct(FILLS_FOUR);
    const sizeCycle = pick([
      ["sm", "md", "lg"],
      ["lg", "md", "sm"],
    ] as const);

    const sequence: TransformFigureSpec[] = Array.from(
      { length: SEQUENCE_LENGTH },
      (_, i) => ({
        schema: "transform",
        shape,
        rotation: normalizeAngle(rotStart + i * rotStep),
        fill: difficulty === "hard" ? fillCycle[i % 3] : i % 2 === 0 ? f1 : f2,
        size: difficulty === "hard" ? sizeCycle[i % 3] : "md",
        innerMark: "none",
        satelliteSlot: normalizeSlot(satStart + i * satStep, 8),
      })
    );

    const missingIndex = difficulty === "hard" ? pick([3, 4]) : pick([2, 3, 4]);
    const ans = sequence[missingIndex];

    const distractors: TransformFigureSpec[] = [
      { ...ans, rotation: normalizeAngle(ans.rotation + 45) },
      { ...ans, rotation: normalizeAngle(ans.rotation + 90) },
      {
        ...ans,
        satelliteSlot: normalizeSlot((ans.satelliteSlot ?? 0) + 1, 8),
      },
      {
        ...ans,
        satelliteSlot: normalizeSlot((ans.satelliteSlot ?? 0) - 1, 8),
      },
      {
        ...ans,
        fill:
          difficulty === "hard"
            ? fillCycle[(missingIndex + 1) % 3]
            : ans.fill === f1
            ? f2
            : f1,
      },
      ...(difficulty === "hard"
        ? [{ ...ans, size: sizeCycle[(missingIndex + 1) % 3] }]
        : []),
    ];

    const explanation =
      difficulty === "hard"
        ? `Three combined changes: the ${shape} rotates ${describeAngleStep(
            rotStep
          )}, the blue dot orbits ${Math.abs(satStep)} step${
            Math.abs(satStep) > 1 ? "s" : ""
          } ${
            satStep > 0 ? "clockwise" : "counterclockwise"
          }, and both shading (${fillCycle
            .map(describeFill)
            .join(" → ")}) and size cycle every 3 steps.`
        : `The ${shape} rotates ${describeAngleStep(
            rotStep
          )}, the blue dot moves ${Math.abs(satStep)} step${
            Math.abs(satStep) > 1 ? "s" : ""
          } ${
            satStep > 0 ? "clockwise" : "counterclockwise"
          }, and shading alternates between ${describeFill(
            f1
          )} and ${describeFill(f2)}.`;

    return {
      ruleFamily: this.family,
      category: "combined",
      sequence,
      missingIndex,
      distractors,
      explanation,
    };
  },
};

export const RULE_TEMPLATES: readonly RuleTemplate[] = [
  rotationRule,
  singleMovementRule,
  dualOrbitRule,
  collectionRule,
  gridCellsRule,
  attributeCycleRule,
  alternatingRule,
  combinedTransformRule,
];

export function isOptionSetDistinct(
  correct: FigureSpec,
  options: readonly FigureSpec[]
): boolean {
  const seen = new Set<string>();
  let foundCorrect = false;
  const correctKey = serializeFigure(correct);

  for (const opt of options) {
    const key = serializeFigure(opt);
    if (seen.has(key)) return false;
    seen.add(key);
    if (key === correctKey) foundCorrect = true;
  }

  return foundCorrect && options.length === 5;
}
