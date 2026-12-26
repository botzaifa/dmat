<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

---

# AGENTS.md

Context and engineering guidelines for working on **dMAT Practice** (built by Huzaifa Khan / `botzaifa.com`).

## Overview

**dMAT Practice** is a free Next.js (App Router, Next.js 16.5.2, React 19, TypeScript strict, Tailwind CSS v4) web application for preparing for the Digital Master Test (dMAT).

- All practice questions (Figure Sequences, Mathematical Equations, Latin Squares, and Subject Module) are generated programmatically in the browser with mathematical verification and SVG diagram rendering.
- Supports three study modes: **Untimed Practice** (immediate feedback + step-by-step solutions), **Timed Practice** (configurable countdown per module), and **Mock Examinations** (90-minute Core Module, 90-minute Subject Module, and Full dMAT Exam with 30-minute inter-module break).
- No user accounts or database are used; active sessions, seen question signatures, and history persist in browser `localStorage`. Only `/api/feedback` touches the network (Resend API).

## Strict Copy, Title & Design Guidelines

1. **Never use em dashes (`—`).** Use periods, commas, colons, normal hyphens (`-`), or parentheses instead across all UI text, metadata, docs, comments, tests, and generated explanations. (Only the Next.js auto-generated header above is left untouched.)
2. **Keep page `<title>` and navbar branding minimal.**
   - Home (`/`) title is `"dMAT Practice"` (`absoluteTitle: true`).
   - Subpages use `"<Page> | dMAT Practice"` via the root `template: "%s | dMAT Practice"`.
   - Navbar shows clean single-line `dMAT Practice` next to the 2x2 favicon mark without extra subtitle lines.
3. **Avoid AI-template UI and verbose copy.**
   - Remove uppercase tracking-wider eyebrows everywhere across the site (no tiny uppercase label lines above headings, cards, form labels, or footer columns); use sentence-case hierarchy, font weight, subtle borders, or inline highlights instead.
   - Keep the homepage concise and low-text: short single-line hero subtext (no multi-line hero paragraphs), no `<dl>` hero stat strips, no 3-column "How it works" marketing grids, no duplicate mock-exam promo banners, and no `"Digital Master Test"` inside the visible homepage hero copy.
   - Always keep module ordering consistent with the official dMAT sequence across navigation, footer, module list, and exam sections: **1. Figure Sequences**, **2. Mathematical Equations**, **3. Latin Squares**, **4. Subject Module**.
   - Highlight the core guarantees prominently in the hero (`Completely free`, `No sign-up`, `Zero user data stored`) using direct, user-facing language.
   - Use compact `i` info buttons inside [ModuleGrid.tsx](file:///home/huzi/Code/personal/Exams/dMAT/src/components/landing/ModuleGrid.tsx) so optional module descriptions stay hidden until clicked.
   - Do not use pulsing/colored status-dot pills (`rounded-full` status chips), fake `"STEP 01"` labels, or filler buzzwords ("seamless", "effortless", "rigorous", "calm").
   - **Always update `AGENTS.md`** after any structural, copy, design, or rule change.
4. **Theme Palette (`src/app/globals.css`, `icon.svg`, `opengraph-image.tsx`).**
   - Brand accent matches the official dMAT preparatory PDF (`public/dMAT_Preparatoy-Materials.pdf`):
     - `--accent: #9e005d`
     - `--accent-hover: #7d0049`
     - `--accent-soft: #f9eef4`
     - `--accent-border: #e6bfd4`
   - Do not reintroduce blue (`#1d3b8b`, `blue-*`, `indigo-*`) UI accents.
   - Neutral paper surface palette: `--background: #f8f8f6`, `--surface: #ffffff`, `--foreground: #14181f`.
5. **Footer Attribution.**
   - Link `Huzaifa Khan (botzaifa)` to `https://botzaifa.com` cleanly without duplicating links, and keep `Developed by botzaifa.com` at the bottom right alongside `/privacy` and `/terms`.

## Project Structure

```text
public/
└── dMAT_Preparatoy-Materials.pdf        # Official dMAT prep PDF reference (137 pages)
src/
├── app/
│   ├── api/feedback/route.ts            # POST /api/feedback (honeypot + Resend email delivery)
│   ├── dmat-guide/page.tsx              # Study guide & FAQ (`/dmat-guide`)
│   ├── exam/page.tsx                    # Core Mock, Subject Mock & Full dMAT Exam simulator (`/exam`)
│   ├── feedback/page.tsx                # Feedback & bug report page (`/feedback`)
│   ├── practice/
│   │   ├── figure-sequences/page.tsx    # Figure Sequences practice (`/practice/figure-sequences`)
│   │   ├── latin-squares/page.tsx       # Latin Squares practice (`/practice/latin-squares`)
│   │   ├── mathematical-equations/page.tsx # Mathematical Equations practice (`/practice/mathematical-equations`)
│   │   └── subject-module/page.tsx      # Subject Module practice (`/practice/subject-module`)
│   ├── privacy/page.tsx                 # Privacy Policy (`/privacy`, covers web & mobile apps)
│   ├── terms/page.tsx                   # Terms & Conditions (`/terms`, covers web & mobile apps)
│   ├── globals.css                      # Tailwind v4 theme variables & animation
│   ├── icon.svg                         # 48x48 2x2 brand favicon (#9e005d)
│   ├── icon.png                         # 192x192 PNG favicon for Google Search & browsers
│   ├── apple-icon.png                   # 180x180 Apple touch icon
│   ├── favicon.ico                      # Multi-size ICO (16/32/48) matching brand mark
│   ├── layout.tsx                       # Root layout, Geist fonts, metadata template
│   ├── opengraph-image.tsx              # Dynamic OG social image (1200x630)
│   ├── twitter-image.tsx                # Re-exports opengraph-image
│   ├── page.tsx                         # Landing page (`/`)
│   ├── robots.ts                        # /robots.txt
│   └── sitemap.ts                       # /sitemap.xml
├── components/
│   ├── exam/                            # ExamRunner, ExamQuestionView, ExamResults, MockExamWorkspace, ExamHistoryPanel, TimedModeControls
│   ├── feedback/FeedbackForm.tsx        # Client form with query prefill (?topic=bug|feedback)
│   ├── landing/                         # HeroPreviewGrid (animated 4-module preview), ModuleGrid
│   ├── layout/                          # Header (desktop nav + mobile burger menu), Footer
│   ├── practice/
│   │   ├── figure-sequences/            # FigureSvg (4x4 canvas), SequenceStrip, PracticeWorkspace, ResultsSummary
│   │   ├── latin-squares/               # LatinSquareGrid (alpha-epsilon / 1-5), PracticeWorkspace, ResultsSummary
│   │   ├── math-equations/              # EquationDisplay, PracticeWorkspace, ResultsSummary
│   │   └── subject-module/              # StimulusRenderer, SubjectDiagramSvg, PracticeWorkspace, ResultsSummary
│   └── seo/JsonLd.tsx                   # JSON-LD script injector
└── lib/
    ├── exam/                            # blueprint, wall-clock timer, Core/Subject/Full generator, grading, localStorage, tests
    ├── feedback/                        # validation schema, email template, tests
    ├── figure-sequences/                # 4x4 colored matrix rules (4 given + 2 missing, 3 options each), serializer, tests
    ├── latin-squares/                   # 5x5 A-E solver, causal step trace, generator, storage, tests
    ├── math-equations/                  # A-D in [1..20] AST, rule families, RREF + bounded verifier, tests
    ├── platform/modules.ts              # Landing module directory (4 live modules)
    ├── seo/                             # site URL resolution, metadata helper, Schema.org builders
    └── subject-module/                  # 15 parameterized Basic + Advanced STEM task units across 5 disciplines, storage, tests
```

## Core Module Specifications & Invariants

### 1. Latin Squares (`src/lib/latin-squares/`)
- **Format**: 5x5 grid with symbols `A, B, C, D, E` appearing once per row and once per column, with column headers `α, β, γ, δ, ε` and row headers `1–5` (e.g. `γ3`).
- **Uniqueness**: `isTargetUniquelyDetermined` proves across all valid completions that only `answer` fits `?`.
- **Difficulty tiers** (differentiated primarily by causal deduction depth, aligned with PDF pp. 25–32):
  - `easy`: `10–12` clues, `1–2` deduction steps to `?`.
  - `medium`: `9–11` clues, `3–5` causal deduction steps across intersecting rows/columns (`wavesToTarget >= 2`).
  - `hard`: `8–11` clues, `initialTargetCandidates >= 3`, deep multi-wave chains (`>= 5` causal steps), subset logic, or lookahead.
- **Storage keys**: `dmat_ls_seen_signatures_v1`, `dmat_ls_session_history_v1`, `dmat_ls_active_session_v1`.

### 2. Mathematical Equations (`src/lib/math-equations/`)
- **Domain & notation**: Uppercase variables (`A, B` for Easy, `A, B, C` for Medium, `A, B, C, D` for Hard), each strictly an integer in `1..20`. Explicit `×` and `÷` operators, no exponents (`²`), no parentheses in given equation lines.
- **Verifier (`verifier.ts`)**: Independently checks systems via exact rational RREF or constrained `[1..20]^n` search, rejecting ambiguous or out-of-range systems and verifying all 5 integer options lie in `1..20`.
- **Storage keys**: `dmat_me_seen_signatures_v1`, `dmat_me_session_history_v1`, `dmat_me_active_session_v1`.

### 3. Figure Sequences (`src/lib/figure-sequences/`)
- **Format (aligned with PDF pp. 7–16)**: 4 given `4x4` colored matrices followed by 2 missing targets (`Image 1` and `Image 2`). Each target `?` has 3 vertically stacked candidate matrices (`Matrix 1`, `Matrix 2`, `Matrix 3`). Answer strings use `"<1|2|3>-<1|2|3>"` (`FigurePairCode`).
- **Physics invariants**: Figures never disappear, never change size, and never occupy the same `(row, col)` cell across any of the 6 frames (`hasOverlap === false`). Rules include horizontal/vertical/diagonal bounces, outer-perimeter travel, `x + 1` step acceleration, 4-direction cycles, 90° rotations, and 2–5 color cycles (`1` figure in Easy, `2–3` in Medium, `3–4` in Hard).
- **Storage keys**: `dmat_fs_seen_signatures_v2`, `dmat_fs_session_history_v1`, `dmat_fs_active_session_v2`. Legacy v1 active sessions are safely ignored.

### 4. Examination Simulator & Timer (`src/lib/exam/`)
- **Blueprints (`timer.ts`)**: `CORE_MOCK_DURATION_MINUTES = 90` shared across 3 sections x 20 questions (`60` total). `SUBJECT_MOCK_DURATION_MINUTES = 90` (`~30` Subject Module questions with Basic Tasks before Advanced Tasks when combined). `CORE_TO_SUBJECT_BREAK_MINUTES = 30` between Core and Subject in Full dMAT Exam mode. `DEFAULT_TIMED_PRACTICE_MINUTES = 25`.
- **Wall-clock persistence**: Timers compute remaining time from `deadlineAt - Date.now()` (including the 30-minute break clock) so reloads and inactive tabs cannot drift. `ExamRunner` persists changes cleanly via `useCallback` rather than during render (`MockExamWorkspace` / `storage.ts`).
- **Exam storage keys**: `dmat_exam_active_mock_v1`, `dmat_exam_active_full_v1`, `dmat_exam_active_timed_v1_<module>`, `dmat_exam_history_v1`, `dmat_exam_last_result_v1_<id>`.

### 5. Subject Module (`src/lib/subject-module/`)
- **Format (aligned with PDF pp. 6, 33-136)**: Stimulus-driven multi-question STEM units with split-pane stimulus + 4-option (`a-d`) answer cards and declarative SVG technical diagrams (`SubjectDiagramSvg.tsx`).
- **Coverage**: 15 parameterized unit builders across 5 STEM disciplines (`chemistry`, `physics`, `computer-science`, `electrical-engineering`, `mechanical-engineering`) in 2 tiers:
  - **Basic Tasks (5 units)**: Redox Reactions, The Electric Circuit, Datatypes, Fourier Series, Synthetic Materials.
  - **Advanced Tasks (10 units)**: Acid-Base Chemistry, IR Spectroscopy, Oscillations and Waves, Solids and Lattice Structures, Combinational Logic, Linear Transformations & Matrices, Resistors in Series and Parallel, System Analysis (Nyquist / Pole-Zero / Control Loop), Mathematics II, Rankine Cycle.
- **Storage keys**: `dmat_sm_seen_signatures_v1`, `dmat_sm_session_history_v1`, `dmat_sm_active_session_v1`.

## Environment Variables & Commands

- Optional env vars:
  - `RESEND_API_KEY`: enables `/api/feedback` email delivery via Resend.
  - `RESEND_FROM_EMAIL`: optional verified sender override.
  - `FEEDBACK_TO_EMAIL`: optional recipient override (defaults in `src/lib/feedback/schema.ts`).
  - `NEXT_PUBLIC_SITE_URL` / `SITE_URL`: optional canonical URL override (otherwise uses Vercel env vars or `http://localhost:3000`).
- Verification commands:
  - `npm test` (compiles and runs all 5 unit test suites in `node --test`, 28 tests)
  - `npm run lint` (ESLint)
  - `npm run build` (Next.js 16 production build with Cache Components)
