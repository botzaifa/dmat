export type ModuleStatus = "available" | "upcoming";

export interface PlatformModule {
  id: string;
  slug: string;
  title: string;
  category: string;
  status: ModuleStatus;
  href: string | null;
  shortDescription: string;
  questionFormat: string;
  sessionLengthLabel: string;
}

export const PLATFORM_MODULES: readonly PlatformModule[] = [
  {
    id: "latin-squares",
    slug: "latin-squares",
    title: "Latin Squares",
    category: "Logical Deduction",
    status: "available",
    href: "/practice/latin-squares",
    shortDescription:
      "Deduce the missing symbol in a 5×5 grid of A–E where every symbol appears exactly once per row and column.",
    questionFormat: "5×5 Symbolic Grid · Single Target",
    sessionLengthLabel: "20 Questions · 3 Difficulty Levels",
  },
  {
    id: "figure-sequences",
    slug: "figure-sequences",
    title: "Figure Sequences",
    category: "Abstract Reasoning",
    status: "available",
    href: "/practice/figure-sequences",
    shortDescription:
      "Continue 4×4 coloured matrix sequences across 4 given frames by identifying both missing target matrices (Image 1 & Image 2).",
    questionFormat: "4×4 Matrix Sequence · 2 Targets (3 Options Each)",
    sessionLengthLabel: "20 Questions · 3 Difficulty Levels",
  },
  {
    id: "mathematical-equations",
    slug: "mathematical-equations",
    title: "Mathematical Equations",
    category: "Quantitative Reasoning",
    status: "available",
    href: "/practice/mathematical-equations",
    shortDescription:
      "Solve coupled systems of equations with unknowns A–D (integers 1–20) using substitution and elimination.",
    questionFormat: "Integer Systems (1–20) · 5 Options",
    sessionLengthLabel: "20 Questions · 3 Difficulty Levels",
  },
  {
    id: "general-academic",
    slug: "general-academic",
    title: "General Academic Module",
    category: "Academic Aptitude",
    status: "upcoming",
    href: null,
    shortDescription:
      "Practice structured academic reasoning, data interpretation, and analytical comprehension items.",
    questionFormat: "Analytical Comprehension",
    sessionLengthLabel: "Planned Module",
  },
] as const;

export interface RoadmapCapability {
  title: string;
  description: string;
}

export const UPCOMING_CAPABILITIES: readonly RoadmapCapability[] = [
  {
    title: "General Academic Module (90 Minutes)",
    description:
      "The Subject Module covering academic reasoning, data interpretation, and analytical comprehension.",
  },
  {
    title: "Complete Core + Subject Examination",
    description:
      "Full end-to-end dMAT simulation pairing the 90-minute Core Module with a 30-minute break and the 90-minute Subject Module.",
  },
  {
    title: "Cross-Attempt Analytics",
    description:
      "Expanded longitudinal tracking across difficulty tiers, module categories, and completion pacing.",
  },
] as const;
