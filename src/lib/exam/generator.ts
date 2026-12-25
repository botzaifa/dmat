import { generateFigureSessionQuestions } from "../figure-sequences/generator";
import {
  getSeenFigureSignatures,
  recordSeenFigureSignatures,
} from "../figure-sequences/storage";
import { generatePracticeSessionPuzzles } from "../latin-squares/generator";
import {
  getSeenPuzzleSignatures,
  recordSeenPuzzleSignatures,
} from "../latin-squares/storage";
import type { Difficulty } from "../latin-squares/types";
import { generateMathSessionQuestions } from "../math-equations/generator";
import {
  getSeenMathSignatures,
  recordSeenMathSignatures,
} from "../math-equations/storage";
import {
  generateSubjectSessionData,
  SUBJECT_MOCK_QUESTION_COUNT,
} from "../subject-module/generator";
import {
  getSeenSubjectSignatures,
  recordSeenSubjectSignatures,
} from "../subject-module/storage";
import {
  SUBJECT_DISCIPLINE_LABELS,
  type SubjectDisciplineFilter,
  type SubjectTaskUnit,
  type SubjectTierFilter,
} from "../subject-module/types";
import {
  CORE_MODULE_BLUEPRINT,
  SUBJECT_MOCK_DURATION_MINUTES,
  SUBJECT_MODULE_BLUEPRINT,
} from "./timer";
import type {
  ActiveExamSession,
  ExamDifficultyChoice,
  ExamModuleId,
  ExamQuestionItem,
  ExamSectionMeta,
} from "./types";

function getDifficultyCounts(
  choice: ExamDifficultyChoice,
  total: number
): { difficulty: Difficulty; count: number }[] {
  if (choice !== "mixed") {
    return [{ difficulty: choice, count: total }];
  }
  const easyCount = Math.round(total * 0.3);
  const hardCount = Math.round(total * 0.3);
  const mediumCount = total - easyCount - hardCount;
  return [
    { difficulty: "easy", count: easyCount },
    { difficulty: "medium", count: mediumCount },
    { difficulty: "hard", count: hardCount },
  ];
}

function generateSectionItems(
  moduleId: ExamModuleId,
  sectionTitle: string,
  difficultyChoice: ExamDifficultyChoice,
  count: number,
  globalOffset: number
): ExamQuestionItem[] {
  const breakdown = getDifficultyCounts(difficultyChoice, count);
  const items: ExamQuestionItem[] = [];
  let sectionIdx = 0;

  if (moduleId === "figure-sequences") {
    const seen = getSeenFigureSignatures();
    const newSigs: string[] = [];

    for (const part of breakdown) {
      if (part.count <= 0) continue;
      const generated = generateFigureSessionQuestions(
        part.difficulty,
        seen,
        part.count
      );
      for (const q of generated) {
        seen.add(q.signature);
        newSigs.push(q.signature);
        items.push({
          kind: "figure-sequences",
          id: `exam-fs-${globalOffset + sectionIdx}-${q.id}`,
          sectionId: "figure-sequences",
          sectionTitle,
          globalIndex: globalOffset + sectionIdx,
          sectionIndex: sectionIdx,
          correctAnswer: q.answer,
          payload: q,
        });
        sectionIdx++;
      }
    }
    recordSeenFigureSignatures(newSigs);
    return items;
  }

  if (moduleId === "mathematical-equations") {
    const seen = getSeenMathSignatures();
    const newSigs: string[] = [];

    for (const part of breakdown) {
      if (part.count <= 0) continue;
      const generated = generateMathSessionQuestions(
        part.difficulty,
        seen,
        part.count
      );
      for (const q of generated) {
        seen.add(q.signature);
        newSigs.push(q.signature);
        items.push({
          kind: "mathematical-equations",
          id: `exam-me-${globalOffset + sectionIdx}-${q.id}`,
          sectionId: "mathematical-equations",
          sectionTitle,
          globalIndex: globalOffset + sectionIdx,
          sectionIndex: sectionIdx,
          correctAnswer: q.answer,
          payload: q,
        });
        sectionIdx++;
      }
    }
    recordSeenMathSignatures(newSigs);
    return items;
  }

  // latin-squares
  const seen = getSeenPuzzleSignatures();
  const newSigs: string[] = [];

  for (const part of breakdown) {
    if (part.count <= 0) continue;
    const generated = generatePracticeSessionPuzzles(
      part.difficulty,
      seen,
      part.count
    );
    for (const p of generated) {
      seen.add(p.signature);
      newSigs.push(p.signature);
      items.push({
        kind: "latin-squares",
        id: `exam-ls-${globalOffset + sectionIdx}-${p.id}`,
        sectionId: "latin-squares",
        sectionTitle,
        globalIndex: globalOffset + sectionIdx,
        sectionIndex: sectionIdx,
        correctAnswer: p.answer,
        payload: p,
      });
      sectionIdx++;
    }
  }
  recordSeenPuzzleSignatures(newSigs);
  return items;
}

function generateSubjectItems(params: {
  tier: SubjectTierFilter;
  discipline: SubjectDisciplineFilter;
  sectionTitle: string;
  count: number;
  globalOffset: number;
}): ExamQuestionItem[] {
  const { tier, discipline, sectionTitle, count, globalOffset } = params;
  const seen = getSeenSubjectSignatures();
  const generated = generateSubjectSessionData({
    tier,
    discipline,
    targetQuestionCount: count,
    seenSignatures: seen,
  });

  const unitMap = new Map<string, SubjectTaskUnit>();
  for (const u of generated.units) {
    unitMap.set(u.id, u);
  }

  // Order Basic Tasks before Advanced Tasks when running Combined tier
  const orderedQuestions =
    tier === "mixed"
      ? [
          ...generated.questions.filter((q) => q.tier === "basic"),
          ...generated.questions.filter((q) => q.tier === "advanced"),
        ]
      : generated.questions;

  recordSeenSubjectSignatures(orderedQuestions.map((q) => q.signature));

  return orderedQuestions.map((q, idx) => {
    const unit = unitMap.get(q.unitId)!;
    return {
      kind: "subject-module",
      id: `exam-sm-${globalOffset + idx}-${q.id}`,
      sectionId: "subject-module",
      sectionTitle,
      globalIndex: globalOffset + idx,
      sectionIndex: idx,
      correctAnswer: q.answer,
      payload: q,
      unit,
    };
  });
}

const MODULE_TITLES: Record<ExamModuleId, string> = {
  "figure-sequences": "Figure Sequences",
  "mathematical-equations": "Mathematical Equations",
  "latin-squares": "Latin Squares",
  "subject-module": "Subject Module",
};

/**
 * Creates a timed single-module practice session (configurable duration).
 */
export function createTimedModuleSession(params: {
  moduleId: ExamModuleId;
  difficulty: Difficulty;
  durationMinutes: number;
  questionCount?: number;
  subjectTier?: SubjectTierFilter;
  subjectDiscipline?: SubjectDisciplineFilter;
  now?: number;
}): ActiveExamSession {
  const {
    moduleId,
    difficulty,
    durationMinutes,
    questionCount = moduleId === "subject-module" ? 15 : 20,
    subjectTier,
    subjectDiscipline = "all",
    now = Date.now(),
  } = params;

  const title = MODULE_TITLES[moduleId];
  const questions =
    moduleId === "subject-module"
      ? generateSubjectItems({
          tier:
            subjectTier ??
            (difficulty === "easy"
              ? "basic"
              : difficulty === "hard"
              ? "advanced"
              : "mixed"),
          discipline: subjectDiscipline,
          sectionTitle: title,
          count: questionCount,
          globalOffset: 0,
        })
      : generateSectionItems(moduleId, title, difficulty, questionCount, 0);
  const durationMs = Math.max(1, Math.round(durationMinutes)) * 60 * 1000;

  return {
    id: `timed-${moduleId}-${now}-${Math.random().toString(36).slice(2, 7)}`,
    mode: "timed_module",
    title: `${title} · Timed Practice`,
    difficulty,
    moduleId,
    startedAt: now,
    durationMs,
    deadlineAt: now + durationMs,
    sections: [
      {
        id: moduleId,
        title,
        startIndex: 0,
        count: questions.length,
      },
    ],
    questions,
    currentIndex: 0,
    answers: {},
    markedIds: [],
  };
}

/**
 * Creates a 90-minute Subject Module Mock Examination (Basic + Advanced STEM tasks).
 */
export function createSubjectMockExamSession(params?: {
  tier?: SubjectTierFilter;
  discipline?: SubjectDisciplineFilter;
  questionCount?: number;
  mode?: "subject_mock" | "full_exam";
  title?: string;
  now?: number;
}): ActiveExamSession {
  const tier = params?.tier ?? "mixed";
  const discipline = params?.discipline ?? "all";
  const questionCount = params?.questionCount ?? SUBJECT_MOCK_QUESTION_COUNT;
  const now = params?.now ?? Date.now();
  const durationMs = SUBJECT_MOCK_DURATION_MINUTES * 60 * 1000;
  const sectionTitle =
    discipline === "all"
      ? SUBJECT_MODULE_BLUEPRINT.sections[0].title
      : `Subject Module · ${SUBJECT_DISCIPLINE_LABELS[discipline]}`;

  const questions = generateSubjectItems({
    tier,
    discipline,
    sectionTitle,
    count: questionCount,
    globalOffset: 0,
  });

  const difficulty: ExamDifficultyChoice =
    tier === "basic" ? "easy" : tier === "advanced" ? "hard" : "mixed";

  return {
    id: `mock-subject-${now}-${Math.random().toString(36).slice(2, 7)}`,
    mode: params?.mode ?? "subject_mock",
    title: params?.title ?? SUBJECT_MODULE_BLUEPRINT.title,
    difficulty,
    moduleId: "subject-module",
    startedAt: now,
    durationMs,
    deadlineAt: now + durationMs,
    sections: [
      {
        id: "subject-module",
        title: sectionTitle,
        startIndex: 0,
        count: questions.length,
      },
    ],
    questions,
    currentIndex: 0,
    answers: {},
    markedIds: [],
  };
}

/**
 * Creates a full 90-minute Core Module Mock Examination combining:
 * 1. Figure Sequences
 * 2. Mathematical Equations
 * 3. Latin Squares
 * sharing one unified 90-minute countdown timer.
 */
export function createCoreMockExamSession(params?: {
  difficulty?: ExamDifficultyChoice;
  mode?: "core_mock" | "full_exam";
  title?: string;
  now?: number;
}): ActiveExamSession {
  const difficulty = params?.difficulty ?? "mixed";
  const now = params?.now ?? Date.now();
  const durationMs = CORE_MODULE_BLUEPRINT.durationMinutes * 60 * 1000;

  const sections: ExamSectionMeta[] = [];
  const allQuestions: ExamQuestionItem[] = [];

  for (const sec of CORE_MODULE_BLUEPRINT.sections) {
    const startIndex = allQuestions.length;
    const items = generateSectionItems(
      sec.moduleId,
      sec.title,
      difficulty,
      sec.questionCount,
      startIndex
    );
    sections.push({
      id: sec.moduleId,
      title: sec.title,
      startIndex,
      count: items.length,
    });
    allQuestions.push(...items);
  }

  return {
    id: `mock-core-${now}-${Math.random().toString(36).slice(2, 7)}`,
    mode: params?.mode ?? "core_mock",
    title: params?.title ?? CORE_MODULE_BLUEPRINT.title,
    difficulty,
    startedAt: now,
    durationMs,
    deadlineAt: now + durationMs,
    sections,
    questions: allQuestions,
    currentIndex: 0,
    answers: {},
    markedIds: [],
  };
}
