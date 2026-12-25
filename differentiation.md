# dMAT Practice vs. Official dMAT Preparatory Materials — Differentiation & Implementation Plan

> Reference document comparing the current **dMAT Practice** codebase against the official **Digital Master Test (dMAT) Preparatory Materials** (`public/dMAT_Preparatoy-Materials.pdf`, dated `18.02.2025`, 137 pages).
>
> **Scope policy:** Sections A–D define the phased alignment changes to be implemented one by one in the Core Module and Exam Runner. **Section E** stores the full **Subject Module / General Academic Module** specification from the PDF for future implementation and is **not** implemented in this cycle.

---

## 1. Executive Summary: High-Level Platform & Timing Differences

| Dimension | Current Implementation | Official dMAT PDF Specification | Required Action |
| :--- | :--- | :--- | :--- |
| **Core Module total time** | `90` minutes (`CORE_MOCK_DURATION_MINUTES = 90`) | `90` minutes total (20 tasks per subtest; PDF guidance lists **25 minutes per subtest** for instructions + solving within the ~90-minute Core Module block) | Keep 90-minute shared Core Mock timer; document 25-minute subtest guidance in `/dmat-guide` and timed-practice presets (`25 min` default option alongside custom). |
| **Break between Core & Subject Modules** | `breakAfterMinutes: 15` in `CORE_MODULE_BLUEPRINT` (`src/lib/exam/timer.ts`) | **30-minute break** between Core Module (90 min) and Subject Module (90 min) (PDF p. 6) | Update `breakAfterMinutes: 30` in `src/lib/exam/timer.ts` and guide copy. |
| **Exam conduct / rules** | No explicit no-notes rule or guessing prompt | **"You may not take notes throughout the exam"** and **"If you do not know an answer, please guess"** (PDF pp. 6, 8, 17, 24) | Surface official rules accurately on `/exam`, `/dmat-guide`, and mock exam pre-start screens. |
| **Latin Squares** | 5×5 `A–E`, 1 `?`, 5 options `A–E`; difficulty driven mostly by sparse clues (`5–8` hard); explanation only states final cell | 5×5 `A–E`, 1 `?`, 5 options `A–E` vertically beside grid; **10–11 clues across Low, Medium, and High** differentiated strictly by logical chain depth; **column labels `α, β, γ, δ, ε` & row labels `1–5`** with full step-by-step deduction path | Calibrate Low/Med/High to deduction chain depth at realistic clue counts; record and display full `α–ε / 1–5` step-by-step solution traces; align grid + vertical option layout. |
| **Mathematical Equations** | Lowercase `x, y, z` / `a, b, c`, negative integers allowed, `x²`, parentheses in statements, asks composite expressions (`2x − y`) | Uppercase **`A, B, (C, D)`**, integers **strictly `1..20`**, explicit `×`/`÷`/`+`/`−` notation (no `²`, no parentheses in given equations), Low = 2 vars/2 eqs, Medium = 3 vars/3 eqs, High = 4 vars/4 eqs substituting into eq. 1 | Rebuild rule templates & verifier for `A–D ∈ {1..20}`, uppercase letters, explicit `×`/`÷` syntax, 2/3/4-variable scaling, and PDF-style step-by-step substitution explanations. |
| **Figure Sequences** | 5 single frames on 3×3/clusters/orbits, monochrome ink+accent, 1 `?` anywhere in sequence, 5 options (`A–E`), allows addition/removal/size changes/overlap | **4×4 coloured matrices**, **4 given matrices + 2 missing (`?`, `?`)**; **3 candidate matrices (`Matrix 1–3`) below EACH `?`**; figures **never disappear, never overlap (across all 6 frames), never change size**; Low = 1 figure, Medium = 2–3 figures, High = 3–4 figures with `x+1` acceleration, bounces, perimeter moves, rotations, and 2–3 color cycles | Major engine & UI redesign: 4×4 color matrix renderer, 4-given + 2-target (`Image 1` & `Image 2`, 3 options each) sequence structure, strict no-overlap solver, and updated practice/exam answer model. |
| **Subject Module** | Placeholder / not implemented | 90-minute Subject Module (`Battery Science & Technology` in PDF; `General Academic Module` for APS route), stimulus + 4 options (`a–d`) | **Document in Section E only; do not implement yet.** |

---

## 2. Detailed Section-by-Section Differentiation & Implementation Plan

### Section A: Latin Squares (Phase 1 — First to Implement)

**PDF Source:** Pages 23–32 (Instructions, 2 Examples, Exercises 1–6 across Low/Medium/High, Solution Paths).

#### 1. Current Codebase Logic (`src/lib/latin-squares/`)
- **Grid & Symbols (`types.ts`):** 5×5 grid, symbols `A, B, C, D, E`, one target `?`, 5 answer options `A–E`.
- **Difficulty Calibration (`generator.ts:matchesDifficulty`):**
  - `easy`: `10–13` clues, `solvedBy === "singles"`, `wavesToTarget <= 2`, `cellsSolvedBeforeTarget <= 2`, `rowClues < 4 && colClues < 4`.
  - `medium`: `7–10` clues, `initialTargetCandidates >= 2`, `wavesToTarget` `2..4`, `cellsSolvedBeforeTarget >= 2`.
  - `hard`: `5–8` clues, `initialTargetCandidates >= 3`, contradiction or deep subset/singles chains.
- **Deduction Analysis & Explanations (`solver.ts`, UI components):**
  - `analyzePuzzleDeduction` computes `clueCount`, `initialTargetCandidates`, `wavesToTarget`, `cellsSolvedBeforeTarget`, `usedSubsets`, `solvedBy`, **without saving the ordered reasoning steps**.
  - UI components display `"Row X, Column Y is uniquely determined to be Z"` rather than a cell-by-cell deduction walkthrough.
- **Coordinates & Layout (`LatinSquareGrid.tsx`):**
  - Plain 5×5 grid without `α, β, γ, δ, ε` column headers or `1..5` row numbers.
  - Answer buttons `A–E` sit horizontally below the grid; target `?` uses standard accent styling rather than the PDF's red/highlighted target box and side-by-side option column.

#### 2. Official PDF Specification
- **Clue Distribution vs Difficulty (PDF pp. 25–27):**
  - **Low (Ex. 1–2):** Uses **10–11 clues**. Solvable in **1–2 direct steps** (e.g., Ex. 1 fills `γ3` from row/column exclusion then immediately determines `α3`; Ex. 2 has `D` already placed in 4 other rows/columns so `δ2 = D` directly).
  - **Medium (Ex. 3–4):** Uses **10–11 clues**. Solvable in **3–5 chained singles steps** across intersecting rows/columns before resolving `?`.
  - **High (Ex. 5–6):** Uses **10–11 clues** (or `9–11` clues) where `?` has multiple initial candidates and requires **6+ chained row/column deductions** (including scanning across multiple columns/rows and resolving dependencies step-by-step).
- **Coordinate System & Explanations (PDF pp. 28–32):**
  - Columns are labeled **`α, β, γ, δ, ε`** (left to right); rows are labeled **`1, 2, 3, 4, 5`** (top to bottom), forming cell references like `β4`, `γ1`, `ε3`.
  - Explanations trace each deduced cell in order until reaching `?`, stating *which row/column or letter elimination* forces each value (e.g., *"In column γ, A, B, and D are already given, and E is present in row 3, so γ3 must be C..."*).
- **Visual Format:** 5×5 grid with `?` cell visually highlighted, and the 5 options `A–E` arranged cleanly vertically beside the grid on desktop (stacking responsively on mobile).

#### 3. Target Alignment Changes (Phase 1)
1. **`src/lib/latin-squares/types.ts`:**
   - Add `COLUMN_LABELS = ["α", "β", "γ", "δ", "ε"]` and `ROW_LABELS = ["1", "2", "3", "4", "5"]`.
   - Extend `PuzzleAnalysis` (or `LatinSquarePuzzle`) with `steps: LatinDeductionStep[]` / `stepExplanations: string[]` capturing the ordered human-readable path to `?`.
2. **`src/lib/latin-squares/solver.ts`:**
   - Enhance `analyzePuzzleDeduction` to record each forced deduction in sequence (`cell`, `coord` e.g. `γ3`, `symbol`, `technique`: `"row-column-exclusion"` | `"hidden-single-row"` | `"hidden-single-col"` | `"subset"` | `"elimination"`, and plain-English reason referencing `α–ε` / `1–5`).
   - Count single-cell deduction steps cleanly (`deductionStepsToTarget`) alongside `wavesToTarget`.
3. **`src/lib/latin-squares/generator.ts`:**
   - Re-calibrate `matchesDifficulty`:
     - **`easy`**: `10–12` clues, `1–2` deduction steps to `?` (allows direct single-step exclusions as in Ex. 2, without forcing overly trivial `<10`-clue layouts).
     - **`medium`**: `9–11` clues, `3–5` deduction steps to `?` (`wavesToTarget >= 2`), target starts with `>= 2` candidates.
     - **`hard`**: `8–11` clues (preferring `9–11`), `>= 6` deduction steps to `?` (or subset/deep multi-wave chain with `>= 4` cells deduced before `?` and `initialTargetCandidates >= 3`).
4. **UI (`LatinSquareGrid.tsx`, `PracticeWorkspace.tsx`, `ResultsSummary.tsx`, `ExamQuestionView.tsx`):**
   - Render optional/clean `α β γ δ ε` & `1–5` axis labels around `LatinSquareGrid` (especially helpful and aligned with the solution steps) and crisp red/coral `?` indicator.
   - Display options `A–E` in a clean vertical column alongside the grid on `sm:`+ screens while preserving accessibility, keyboard shortcuts (`1–5` / `A–E`), and mobile ergonomics.
   - Render the step-by-step `α–ε / 1–5` Solution Path in practice feedback and post-session/post-exam review (plus optional full completed 5×5 grid toggle).

---

### Section B: Mathematical Equations (Phase 2 — Second to Implement)

**PDF Source:** Pages 17–22 (Instructions, 2 Examples, Exercises 1–6 across Low/Medium/High, Solutions).

#### 1. Current Codebase Logic (`src/lib/math-equations/`)
- **Variable Naming & Domain (`rules.ts`, `types.ts`):**
  - Uses lowercase variable sets (`x, y, z`, `a, b, c`, `p, q, r`, `m, n, k`).
  - Allows `0` and **negative integers**, exponents (`pow2`), and compound target expressions (`2x − y`, `x×z − y`).
- **Rule Families:**
  - `two-step-substitution`, `linear-elimination`, `weighted-combo`, `division-chain`, `quadratic-relation`, `proportional-difference`, `three-var-cascade`, `difference-pyramid`, `system-with-product`.
- **Options:** 5 numeric options (`A–E`), including negative distractors.

#### 2. Official PDF Specification
- **Strict Variable & Domain Rules (PDF p. 17):**
  - **"Each letter can be an integer between 1 and 20"** (`1 <= val <= 20` for every variable in every task).
  - Uppercase letters: **`A, B`** (Low), **`A, B, C`** (Medium), **`A, B, C, D`** (High).
- **Equation Syntax (PDF pp. 17–19):**
  - Explicit arithmetic symbols `×` and `÷` (never `5B` implicit multiplication, never `x²`, never parentheses in the given equation lines).
  - Clean equalities like:
    - Low (2 vars, 2 eqs): `A + A + A = 12` / `A × B = 20` (Ex. 1), or `B ÷ 2 = A` / `B − A = 7` (Ex. 2).
    - Medium (3 vars, 3 eqs): `3 × C = A` / `2 × B = 4 × C` / `A + B + C = 18` (Ex. 3), or `A ÷ C = 3` / `B − C = 5` / `A + B + C = 15` (Ex. 4).
    - High (4 vars, 4 eqs): `A − B + C − D = 2` / `2 × B = C` / `3 × B = A` / `4 × D = B + C` (Ex. 5), or `2 × B = A − C` / `C ÷ 3 = D` / `A − 3 = C + 4` / `B + 2 × D = A − 7` (Ex. 6).
- **Question Target:**
  - Asks for the integer value of a specified unknown variable (e.g., *"What number does A correspond to?"* — or the final unknown solved from the system).
  - Note for CBT compatibility: Keep **5 distinct integer options (`A–E`, all in `1..20`)** for the target variable so `PracticeWorkspace`, `ExamRunner`, `ExamQuestionView`, and grading retain unified 5-choice CBT mechanics while 100% matching the PDF's equation style, variable domain (`1..20`), variable count (`2 / 3 / 4`), and step-by-step substitution explanations.
- **Solution Style (PDF pp. 20–22):**
  - Explains **substitution into equation 1** (or solving the isolating equation first, expressing remaining variables in terms of one anchor variable `∈ {1..20}`, substituting to find the anchor, and back-substituting to obtain every letter).

#### 3. Target Alignment Changes (Phase 2)
1. **`src/lib/math-equations/expr.ts` & `types.ts`:**
   - Support uppercase letters `A, B, C, D`, explicit `×` and `÷` formatting (`5 × B` rather than `5B` if `mul(c(5), v("B"))`), and clean fraction-free integer arithmetic (`pow2` retired from standard Core templates).
   - Update `MathEquationQuestion` domain note to `"Each letter represents a whole number from 1 to 20."` and `targetVar` metadata.
2. **`src/lib/math-equations/rules.ts`:**
   - Replace/rewrite all templates into authentic PDF-aligned families:
     - **Low (`easy`, 2 vars `A, B`, 2 eqs):** direct repeated-sum/product + relation, quotient + difference, scalar ratio + sum/difference (`1 <= A, B <= 20`).
     - **Medium (`medium`, 3 vars `A, B, C`, 3 eqs):** scaled ratio + sum (`3 × C = A`, `2 × B = 4 × C`, `A + B + C = S`), quotient + offset + total, product pair + linear sum/difference (`1 <= A, B, C <= 20`).
     - **High (`hard`, 4 vars `A, B, C, D`, 4 eqs):** 4-equation substitution cascades matching Ex. 5 & Ex. 6 style where 3 structural equations express `A, C, D` (or `A, B, C`) via an anchor variable or pair, substituting into the balancing equation (`A − B + C − D = k`, `A + B − C = D + m`, etc.), solving uniquely over `{1..20}^4`.
   - Generate 4 plausible distractors strictly within `1..20` (e.g., off-by-one, swapped variable values `B`/`C`/`D`, sign-flip error during substitution, wrong factor).
3. **`src/lib/math-equations/verifier.ts`:**
   - Verify bounded uniqueness directly over **`[1..20]^n`** (`n ∈ {2, 3, 4}` — `20^2 = 400`, `20^3 = 8,000`, `20^4 = 160,000` tuples, fast exact verification or algebraic reduction + domain scan!) confirming:
     - Every variable satisfies `1 <= val <= 20`.
     - Division in any equation yields an exact integer without division by zero.
     - No parentheses or `²` appear in the rendered equations.
     - All solutions in `[1..20]^n` yield a **unique** target value, and all 5 options are distinct integers in `1..20`.
4. **UI (`EquationDisplay.tsx`, `PracticeWorkspace.tsx`, `ResultsSummary.tsx`, `ExamQuestionView.tsx`):**
   - Update prompt copy (`"Each letter represents an integer from 1 to 20. What number does X correspond to?"`).
   - Clean bold serif/math typography for uppercase `A, B, C, D` and explicit `×`, `÷`, `+`, `−`, `=` symbols; remove negative-sign option formatting workaround where unneeded (keep safe handling).

---

### Section C: Figure Sequences (Phase 3 — Third to Implement)

**PDF Source:** Pages 7–16 (Instructions, General Rules, 6 Exercises across Low/Medium/High, Solutions).

#### 1. Current Codebase Logic (`src/lib/figure-sequences/`)
- **Sequence & Options (`types.ts`):**
  - 5 frames total; 1 frame replaced by `?` (index `2`, `3`, or `4`).
  - 5 answer choices (`A–E`), each a single figure.
- **Visual Model:**
  - 4 unrelated visual schemas (`orbit` clock, centered `transform`, `collection` of 1–6 shapes, `grid_cells` 3×3 fill tiles), rendered in monochrome ink + accent blue.
  - Allows shape addition/removal, size changes, and overlapping elements.

#### 2. Official PDF Specification (CRITICAL STRUCTURAL CHANGE)
1. **Canvas:** Always a **4×4 grid matrix (16 cells: rows `0..3`, cols `0..3`)**.
2. **Sequence Layout:**
   - **4 given matrices** (Steps 1, 2, 3, 4) from left to right.
   - Followed by **2 missing target matrices** labeled **`?`** (`Image 1` = Step 5) and **`?`** (`Image 2` = Step 6).
3. **Answer Format (Two Paired 3-Option Vertical Columns):**
   - Directly beneath Target `?` (Image 1): **3 candidate 4×4 matrices** stacked vertically (`Matrix 1`, `Matrix 2`, `Matrix 3`).
   - Directly beneath Target `?` (Image 2): **3 candidate 4×4 matrices** stacked vertically (`Matrix 1`, `Matrix 2`, `Matrix 3`).
   - The user selects **one option for Image 1 (`1 | 2 | 3`) AND one option for Image 2 (`1 | 2 | 3`)**.
   - Scoring: A question is **correct only when BOTH Image 1 and Image 2 match the unique correct matrices** (matching dMAT exam logic; partial selection keeps the question incomplete until both are chosen in untimed practice, and can be recorded cleanly in exam mode).
4. **Hard Physical Rules (PDF p. 8):**
   - Figures **never disappear**, **never overlap** (no two figures may occupy the same cell in *any* of the 6 matrices `t = 0..5`, and also must remain distinct in distractors!), and **never change size**.
   - Movements: horizontal, vertical, diagonal, or 4-direction cyclic walk (`1` cell step cycling directions, e.g., left -> up -> right -> down). Figures cannot swap between diagonal and orthogonal motion.
   - Boundary handling:
     - **Bounce:** reverse direction upon reaching a grid edge (reflection along axis/diagonal).
     - **Outer-perimeter travel:** move along the 12-cell outer rim clockwise or counterclockwise (`1`, `2`, or `x + 1` steps per frame).
   - Progression speeds:
     - Constant step (`1` or `2` fields per frame), or
     - **Accelerating `x + 1` step** (`+1, +2, +3, +4, +5` fields from frame `t` to `t+1`).
   - Attributes:
     - **Colour cycling:** palette of distinct colours (`black`, `pink`, `yellow`, `green`, `orange`, `blue`, `white`) in 2-color alternation (`A-B-A-B-A-B`) or 3-color cycles (`A-B-C-A-B-C`) or `x + 1` color shifts.
     - **Orientation / rotation:** rotation around own axis (`+90°` CW, `-90°` CCW, `180°` flip, or `x + 1` × `90°` rotations) on directional shapes (e.g., chevron/triangle, L-hook/flag, semicircle/bowl, split square, arrow).
5. **Difficulty Scaling (PDF pp. 9–16):**
   - **Low:** **1 figure** in the 4×4 matrix following a clean movement rule + simple color/rotation alternation (e.g., horizontal bounce + 2-color flip, or outer-boundary loop).
   - **Medium:** **2–3 figures** moving independently with non-overlapping trajectories, mixing orthogonal/diagonal bounces, perimeter travel, 2–3 color alternations, and `90°` rotations.
   - **High:** **3–4 figures** combining `x + 1` accelerating moves/rotations, multi-color cycles, and tight outer-rim/diagonal interactions with **zero collisions across all 6 frames** and surgical near-miss distractors (e.g., wrong `x+1` step count, wrong color phase, wrong rotation on 1 of the 3–4 figures, or right Image 2 shifted by 1 step).

#### 3. Target Alignment Changes (Phase 3)
1. **Data Model (`src/lib/figure-sequences/types.ts`):**
   - Replace old 5-option single-frame types with `MatrixFigure` (`kind`, `row`, `col`, `color`, `angle`), `MatrixSpec` (`figures: MatrixFigure[]`), `FigureChoiceIndex = 0 | 1 | 2`, `FigurePairAnswer = { image1: FigureChoiceIndex; image2: FigureChoiceIndex }`.
   - `FigureSequenceQuestion` holds `sequence: MatrixSpec[]` (length 4: frames 1–4), `targets: [MatrixSpec, MatrixSpec]` (frames 5–6), `image1Options: [MatrixSpec, MatrixSpec, MatrixSpec]`, `image2Options: [MatrixSpec, MatrixSpec, MatrixSpec]`, `correctAnswer: FigurePairAnswer`, `ruleBreakdown: string[]`, `explanation: string`.
2. **Engine (`rules.ts`, `generator.ts`, `serialize.ts`):**
   - Build deterministic `4×4` simulation primitives:
     - `bounceAxis(pos, vel, steps)` (1D reflect on `[0..3]`)
     - `bounceDiag(row, col, dr, dc, steps)` (2D corner/edge reflect on `4×4`)
     - `stepPerimeter(idx, dir, steps)` (clockwise/counterclockwise around 12 outer cells)
     - `step4DirCycle(row, col, dirs, stepIndex)`
     - `applyAcceleration(t)` (`steps = t + 1` for transition `t -> t+1`)
   - Enforce global **strict collision rejection**: across all 6 frames (`0..5`), no two figures may share `(row, col)`.
   - Generate 2 plausible distractors independently for `Image 1` and 2 plausible distractors for `Image 2` by mutating a single rule parameter (step `x` vs `x+1`, color phase, rotation by 90°, perimeter bounce direction), ensuring distinct serialized matrices within each 3-option column.
3. **UI & Exam Integration:**
   - Update `FigureSvg.tsx` -> clean, crisp **4×4 grid SVG** with PDF-authentic high-contrast palette colours (`#18181b` black, `#ec4899` pink, `#eab308` yellow, `#16a34a` green, `#f97316` orange, `#2563eb` blue, `#ffffff` white with dark stroke) and crisp geometric symbols (triangle, quarter-ring/arc, circle/dot, square, split-diamond, arrow, bar-circle).
   - Update `SequenceStrip.tsx`: display the **4 given matrices** + **2 missing `?` targets** (`Image 1`, `Image 2`), with the **3 candidate matrices (`Matrix 1`, `Matrix 2`, `Matrix 3`) rendered directly beneath each `?`** on desktop (clean responsive two-column / tabbed stacked view on narrow mobile screens).
   - Update `PracticeWorkspace.tsx`, `ResultsSummary.tsx`, `FigureSequences` storage serialization, and `src/lib/exam/*` (`types.ts`, `generator.ts`, `grading.ts`, `ExamQuestionView.tsx`, `ExamRunner.tsx`, `ExamResults.tsx`) so answers for `figure-sequences` cleanly store serialized pair selections (e.g. `"1-2"` meaning Image 1 = Matrix 1, Image 2 = Matrix 2) with exact grading and clear review display.

---

### Section D: Exam Blueprint, Timer, & Public Guides (Phase 4 — Fourth to Implement)

1. **`src/lib/exam/timer.ts`:**
   - Update `CORE_MODULE_BLUEPRINT.breakAfterMinutes` from `15` to **`30`** (official 30-minute break between Core and Subject modules).
   - Add `25` minutes as the highlighted official subtest preset in timed-practice setup (keeping user-configurable durations `15`, `20`, `25`, `30`, plus custom), noting PDF's `25 minutes per 20 tasks` subtest structure inside the 90-minute Core Module.
2. **Guides & Copy (`src/app/dmat-guide/page.tsx`, `src/lib/modules.ts`, `src/app/exam/page.tsx`, `src/components/exam/MockExamWorkspace.tsx`):**
   - Document the official rules cleanly:
     - Core Module: 90 minutes total (20 tasks × 3 subtests, 25 min nominal subtest guide).
     - Break: 30 minutes between Core Module and Subject Module.
     - No notes allowed during the exam; unanswered items should be guessed.
     - Update practice descriptions for Figure Sequences (4×4 matrices, 4 given + 2 missing, 3 options per missing image), Mathematical Equations (`A–D ∈ {1..20}`), and Latin Squares (`α–ε` × `1–5` step-by-step logic).

---

## 3. Phased Rollout Order

1. **Phase 1 — Latin Squares:** Solver step trace (`α–ε`, `1–5`) -> Difficulty calibration (`10–11` clue deduction depth) -> Vertical `A–E` option column + coordinate grid UI -> Unit tests.
2. **Phase 2 — Mathematical Equations:** Domain `1..20` & uppercase `A–D` AST/rules (`2 / 3 / 4` vars by difficulty) -> Exhaustive `[1..20]^n` verifier -> UI & explanations -> Unit tests.
3. **Phase 3 — Figure Sequences:** 4×4 colored matrix model & non-overlapping simulator -> `4 given + 2 missing (3 options each)` UI + Exam runner/grading support -> Unit tests.
4. **Phase 4 — Exam Blueprint & Guides + Full E2E Verification:** `timer.ts` + `/dmat-guide` + `/exam` rules copy -> `npm test` + `npm run lint` + `npm run build` + browser verification of all modules & 90-min mock exam.

---

## 4. Section E: Subject Module / General Academic Module Specification (Archive for Future Implementation — DO NOT IMPLEMENT NOW)

> Source: `public/dMAT_Preparatoy-Materials.pdf` pages 3, 6, and 33–136.
> Retained here so future implementation requires no re-parsing of the 137-page PDF.

### E.1 Overview & Exam Placement
- **Exam Position:** Taken **after** the 90-minute Core Module and a **30-minute break**.
- **Official Duration:** **90 minutes** total.
- **Official Rule:** No notes allowed; if unsure, guess.
- **APS / India vs Engineering Subject Modules (PDF p. 6):**
  - The PDF notes official Subject Modules offered by g.a.s.t. / TestDaF-Institut (developed with Universities of Ulm and Kassel, funded by DAAD):
    - *General Academic Module* (required for the Indian **APS** certificate route — academic reading, quantitative/data interpretation, scientific reasoning across disciplines)
    - *Electrical Engineering*
    - *Mechanical Engineering*
    - *Chemistry*
    - *Physics*
    - *Computer Science*
    - *(Sample booklet title in PDF pp. 33–136: **Battery Science and Technology in Engineering**, combining Basic + Advanced tasks across all 5 STEM domains)*

### E.2 Question Format & UI Requirements
- **Stimulus-Based Task Sets:** Each unit opens with a rich stimulus passage containing:
  - Explanatory prose, definitions, or scenario context
  - Technical diagrams (chemical structures, circuit schematics, plots/spectra, mechanical stress-strain diagrams, logic-gate networks)
  - Data tables, algebraic formulas, piecewise functions, truth tables, or pseudocode blocks
- **Question Format:**
  - Multiple questions (`~3–7` questions per stimulus passage, or standalone applied tasks in Advanced Tasks) referencing the shared stimulus.
  - **4 answer options (`a, b, c, d`)** (note: **4 options**, unlike Latin Squares / Math Equations which use 5 `A–E` options!).
  - Single unambiguous correct option + full analytical solution explanation.
- **UI Layout Needed When Built:**
  - Split-pane desktop layout (scrollable stimulus passage/diagrams on left, active question `a–d` on right; stacked/collapsible stimulus drawer on mobile).
  - Shared `ExamModuleBlockBlueprint` integration (`id: "subject"`, `durationMinutes: 90`, `breakAfterMinutes: 30` after Core block) in `src/lib/exam/timer.ts`.

### E.3 Content Taxonomy Recorded from PDF Pages 34–136

#### Part 1: Basic Tasks (PDF pp. 34–65) — 30 Questions across 5 Disciplines
1. **Chemistry — Redox Reactions (pp. 34–39, 7 Qs):**
   - Topic: Oxidation numbers (`+I`, `-II`, etc.), half-reactions (reduction/oxidation), electron balance, galvanisation, standard electrode potentials, Daniell cell (`Zn/Cu`), voltage calculation (`E°cell = E°cathode − E°anode`).
   - Question types: Determine oxidation states; identify oxidizing/reducing agent; balance electron stoichiometry; read electrode reaction direction and cell voltage from tables/schematics.
2. **Physics — The Electric Circuit (pp. 40–47, 7 Qs):**
   - Topic: Charge & current (`I = ΔQ / Δt`), Ohm's law (`U = R × I`), resistance (`R = ρ · l / A`), thermal dependence, series vs. parallel circuits (nodes/meshes), Kirchoff rules, capacitor charging curves (`U(t)`, exponential asymptote `U0`).
   - Question types: Calculate charge/current; compare wire resistance by geometry/material; equivalent series/parallel combinations; analyze `U(t)` exponential charging plots.
3. **Computer Science — Datatypes (pp. 48–52, 6 Qs):**
   - Topic: Binary / two's-complement signed integers, range bounds (`[-2^(n-1), 2^(n-1)-1]`), unsigned vs. signed bit interpretation, IEEE-style mantissa/exponent floating point precision concepts, ASCII / array / struct memory sizing.
   - Question types: Bit-width representation limits; convert binary/hex/two's complement; identify overflow conditions; calculate memory footprint of composite data structures.
4. **Electrical Engineering — Fourier Series (pp. 53–61, 5 Qs):**
   - Topic: Periodic signals, DC offset (`a0`), fundamental frequency & harmonics (`kω0`), even (`cos`) vs. odd (`sin`) symmetry, spectral amplitude plots, reconstructing wave shapes from harmonic coefficients.
   - Question types: Match periodic time-domain plot (square, sawtooth, triangle) to amplitude spectrum or symmetry condition; determine fundamental period/frequency; evaluate harmonic behavior.
5. **Mechanical Engineering — Synthetic Materials / Polymers (pp. 62–65, 5 Qs):**
   - Topic: Thermoplastics, thermosets, elastomers; polymer chain cross-linking vs. linear chains; stress-strain curves (`σ–ε`), Young's modulus, glass transition (`Tg`) and melting temperature (`Tm`) behavior.
   - Question types: Classify material type from thermal/mechanical behavior; read elastic vs. plastic regimes and fracture points from stress-strain diagrams.

#### Part 2: Advanced Tasks (PDF pp. 66–136)
1. **Chemistry (pp. 66–76):**
   - *Acid-Base Chemistry (Titration & pH):* Brønsted-Lowry conjugates, `pH = −log[H3O+]`, `pKa` & Henderson-Hasselbalch buffer region, equivalence point on titration curves, weak vs. strong acid curves.
   - *IR Spectroscopy:* Molecular bond stretching frequencies, wavenumber (`cm⁻¹`) interpretation of O–H broad peaks, C=O sharp peaks (~1700 cm⁻¹), C–H bands, identifying functional groups from IR transmittance spectra.
2. **Physics (pp. 77–87):**
   - *Oscillations and Waves:* Harmonic oscillator (`ω = 2πf`, phase shift, amplitude), wave equation (`c = λf`), interference (constructive/destructive path difference `nλ` vs `(n+½)λ`), standing waves in pipes/strings.
   - *Solids and Lattice Structures:* Crystal lattices (SC, BCC, FCC), coordination number, packing efficiency, Bragg diffraction (`nλ = 2d sin θ`), conductors vs. semiconductors vs. insulators (band gap).
3. **Computer Science (pp. 88–102):**
   - *Combinational Logic:* Boolean algebra, truth tables, AND/OR/NOT/NAND/XOR gates, De Morgan's laws, simplifying gate networks, half-adder / multiplexer logic circuits.
   - *Linear Transformations & Matrices:* 2×2 / 3×3 matrix transformations (scaling, rotation, reflection, shear), matrix multiplication composition, determinant (area scaling / invertibility), vector image calculation.
4. **Electrical Engineering (pp. 103–125):**
   - *Resistors in Series and Parallel:* Complex ladder networks, voltage divider & current divider formulas, Norton/Thevenin equivalent resistance, power dissipation (`P = I²R = U²/R`).
   - *System Analysis (Signals & LTI Systems):* Transfer behavior, impulse/step response, linearity & time-invariance checks, block-diagram feedback gain, bode/frequency attenuation interpretation.
5. **Mechanical Engineering (pp. 126–136):**
   - *Mathematics II (Calculus & ODEs / Vector Mechanics):* Derivatives & extrema, definite integrals (work/area under curve), first-order linear/separable differential equations, vector dot/cross product in statics/moments.
   - *Rankine Cycle (Thermodynamics):* `T–s` diagram of vapor power cycles (pump -> boiler isobaric heating -> turbine isentropic expansion -> condenser heat rejection), thermal efficiency `η = Wnet / Qin`, dryness fraction / superheating effects.

### E.4 Implementation Notes for Future Phase (Subject / General Academic Module)
- Keep all Subject Module logic modular under `src/lib/subject-module/` (or `src/lib/general-academic/`) with:
  - Structured domain-verified parameterized question generators (where calculations like circuit equivalence, pH, binary overflow, Fourier harmonics, matrix transforms, thermodynamics efficiency, titration curves are computed dynamically rather than static trivia) + clean SVG diagram generators (circuits, `U(t)`/`σ-ε`/`T-s`/titration plots, logic gates, spectra).
  - Full integration into `ExamModuleBlockBlueprint` (`id: "subject"`, `durationMinutes: 90`) plus a dedicated Full dMAT Simulator flow: **Core Module (90 min) -> 30-min Break (or Skip Break) -> Subject Module (90 min)**.
