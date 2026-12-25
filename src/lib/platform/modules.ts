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
    id: "subject-module",
    slug: "subject-module",
    title: "Subject Module",
    category: "Subject Aptitude",
    status: "available",
    href: "/practice/subject-module",
    shortDescription:
      "Passage-based and diagram-supported tasks (options a–d) with multidisciplinary Basic Tasks and Bachelor-level Advanced Tasks across Chemistry, Physics, Computer Science, Electrical Engineering, and Mechanical Engineering.",
    questionFormat: "Stimulus Passage & Diagrams · 4 Options (a–d)",
    sessionLengthLabel: "5 Disciplines · Basic & Advanced",
  },
] as const;
