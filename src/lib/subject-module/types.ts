export const SUBJECT_OPTION_LABELS = ["a", "b", "c", "d"] as const;

export type SubjectOptionLabel = (typeof SUBJECT_OPTION_LABELS)[number];

export type SubjectTier = "basic" | "advanced";
export type SubjectTierFilter = SubjectTier | "mixed";

export type SubjectDiscipline =
  | "chemistry"
  | "physics"
  | "computer-science"
  | "electrical-engineering"
  | "mechanical-engineering";

export type SubjectDisciplineFilter = SubjectDiscipline | "all";

export const SUBJECT_DISCIPLINE_LABELS: Record<SubjectDiscipline, string> = {
  chemistry: "Chemistry",
  physics: "Physics",
  "computer-science": "Computer Science",
  "electrical-engineering": "Electrical Engineering",
  "mechanical-engineering": "Mechanical Engineering",
};

export const SUBJECT_DISCIPLINES: readonly SubjectDiscipline[] = [
  "chemistry",
  "physics",
  "computer-science",
  "electrical-engineering",
  "mechanical-engineering",
];

export type SubjectDiagramSpec =
  | {
      kind: "fourier_wave";
      variant: "even_cos" | "odd_sin" | "square" | "sawtooth" | "pulse";
      periodLabel?: string;
      amplitudeLabel?: string;
      caption?: string;
    }
  | {
      kind: "fourier_multi";
      caption?: string;
    }
  | {
      kind: "circuit_parallel";
      resistors: number[];
      caption?: string;
    }
  | {
      kind: "resistor_network";
      segments: (
        | { type: "series"; value: number }
        | { type: "parallel"; values: number[] }
      )[];
      caption?: string;
    }
  | {
      kind: "logic_gate";
      topology: "and_not" | "or_not_out" | "or_and_not" | "two_and_or";
      inputs: string[];
      caption?: string;
    }
  | {
      kind: "potential_well";
      caption?: string;
    }
  | {
      kind: "crystal_axes";
      aLabel: string;
      bLabel: string;
      cLabel: string;
      anglesLabel: string;
      caption?: string;
    }
  | {
      kind: "control_loop";
      caption?: string;
    }
  | {
      kind: "nyquist_single";
      variant: "first_order" | "integrator" | "p_type" | "i2_type";
      cornerLabel?: string;
      caption?: string;
    }
  | {
      kind: "nyquist_multi";
      caption?: string;
    }
  | {
      kind: "pole_zero";
      zeros: [number, number][];
      poles: [number, number][];
      caption?: string;
    }
  | {
      kind: "rankine_ts";
      variant: "basic" | "reheat" | "superheat" | "isochoric";
      caption?: string;
    };

export type StimulusBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "bullets"; items: string[] }
  | { kind: "formula"; lines: string[]; label?: string }
  | { kind: "code"; lines: string[] }
  | { kind: "table"; headers: string[]; rows: string[][]; caption?: string }
  | { kind: "diagram"; spec: SubjectDiagramSpec };

export interface SubjectTaskUnit {
  id: string;
  discipline: SubjectDiscipline;
  tier: SubjectTier;
  topic: string;
  title: string;
  stimulus: StimulusBlock[];
}

export interface SubjectQuestion {
  id: string;
  signature: string;
  unitId: string;
  unitTitle: string;
  discipline: SubjectDiscipline;
  tier: SubjectTier;
  topic: string;
  prompt: string;
  extraBlocks?: StimulusBlock[];
  options: [string, string, string, string];
  optionDiagrams?:
    | [
        SubjectDiagramSpec,
        SubjectDiagramSpec,
        SubjectDiagramSpec,
        SubjectDiagramSpec
      ]
    | null;
  answer: SubjectOptionLabel;
  explanation: string;
}

export interface AnsweredSubjectQuestion {
  questionIndex: number;
  question: SubjectQuestion;
  selectedAnswer: SubjectOptionLabel;
  isCorrect: boolean;
  answeredAt: number;
}

export interface SubjectSessionState {
  id: string;
  tier: SubjectTierFilter;
  discipline: SubjectDisciplineFilter;
  startedAt: number;
  completedAt: number | null;
  units: SubjectTaskUnit[];
  questions: SubjectQuestion[];
  currentIndex: number;
  answers: AnsweredSubjectQuestion[];
}

export interface CompletedSubjectSessionSummary {
  id: string;
  tier: SubjectTierFilter;
  discipline: SubjectDisciplineFilter;
  completedAt: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  accuracy: number;
}

export interface SubjectUnitBundle {
  unit: SubjectTaskUnit;
  questions: SubjectQuestion[];
}
