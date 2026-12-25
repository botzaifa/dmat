import test from "node:test";
import assert from "node:assert/strict";
import {
  generateCompleteLatinSquare,
  generatePracticeSessionPuzzles,
  matchesDifficulty,
} from "../generator";
import {
  canCompleteWith,
  isTargetUniquelyDetermined,
  isValidCompleteLatinSquare,
} from "../solver";
import {
  GRID_SIZE,
  QUESTIONS_PER_SESSION,
  SYMBOLS,
  formatCellCoordinate,
  type Difficulty,
} from "../types";

test("generateCompleteLatinSquare produces valid 5x5 Latin Squares", () => {
  for (let i = 0; i < 100; i++) {
    const grid = generateCompleteLatinSquare();
    assert.equal(grid.length, 25);
    assert.equal(isValidCompleteLatinSquare(grid), true);
  }
});

test("isTargetUniquelyDetermined catches ambiguous puzzles", () => {
  // Empty grid except one row with 3 clues -> '?' is ambiguous (2 possible answers)
  const clues = new Array<number>(25).fill(-1);
  clues[0] = 0; // A
  clues[1] = 1; // B
  clues[2] = 2; // C
  // target at (0, 3): can be D (3) or E (4)
  assert.equal(isTargetUniquelyDetermined(clues, 3, 3), false);
  assert.equal(canCompleteWith(clues, 3, 3), true);
  assert.equal(canCompleteWith(clues, 3, 4), true);
});

for (const difficulty of ["easy", "medium", "hard"] as Difficulty[]) {
  test(`generatePracticeSessionPuzzles(${difficulty}) produces 20 unique, mathematically valid puzzles`, () => {
    const start = performance.now();
    const puzzles = generatePracticeSessionPuzzles(difficulty);
    const elapsedMs = performance.now() - start;

    assert.equal(puzzles.length, QUESTIONS_PER_SESSION);

    const seenSignatures = new Set<string>();
    let totalClues = 0;
    let totalInitialCands = 0;
    let totalWaves = 0;

    for (const puzzle of puzzles) {
      assert.equal(puzzle.difficulty, difficulty);
      assert.equal(seenSignatures.has(puzzle.signature), false);
      seenSignatures.add(puzzle.signature);

      // Verify target cell in grid is null
      assert.equal(puzzle.grid[puzzle.target.row][puzzle.target.col], null);

      // Verify solution is a valid 5x5 Latin Square
      const flatSolution = puzzle.solution
        .flat()
        .map((sym) => SYMBOLS.indexOf(sym));
      assert.equal(isValidCompleteLatinSquare(flatSolution), true);

      // Verify prefilled cells match the solution
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const cell = puzzle.grid[r][c];
          if (cell !== null) {
            assert.equal(cell, puzzle.solution[r][c]);
          }
        }
      }

      // Verify answer matches solution at target
      assert.equal(
        puzzle.answer,
        puzzle.solution[puzzle.target.row][puzzle.target.col]
      );

      // Verify mathematical uniqueness: answer is valid and all 4 other symbols are impossible
      const flatClues = puzzle.grid
        .flat()
        .map((sym) => (sym === null ? -1 : SYMBOLS.indexOf(sym)));
      const targetIdx = puzzle.target.row * GRID_SIZE + puzzle.target.col;
      const expectedIdx = SYMBOLS.indexOf(puzzle.answer);

      assert.equal(
        isTargetUniquelyDetermined(flatClues, targetIdx, expectedIdx),
        true
      );

      for (let sym = 0; sym < GRID_SIZE; sym++) {
        if (sym === expectedIdx) continue;
        assert.equal(canCompleteWith(flatClues, targetIdx, sym), false);
      }

      // Verify puzzle strictly matches requested difficulty parameters
      assert.equal(
        matchesDifficulty(flatClues, targetIdx, puzzle.analysis, difficulty),
        true,
        `Puzzle ${puzzle.signature} did not strictly match ${difficulty}: ${JSON.stringify(puzzle.analysis)}`
      );

      assert.ok(
        puzzle.analysis.steps.length >= 1,
        `Puzzle ${puzzle.signature} missing deduction steps`
      );
      const targetCoord = formatCellCoordinate(puzzle.target.row, puzzle.target.col);
      const finalStep = puzzle.analysis.steps[puzzle.analysis.steps.length - 1];
      assert.ok(
        finalStep.includes(targetCoord) && finalStep.includes(puzzle.answer),
        `Final step "${finalStep}" should mention target coordinate ${targetCoord} and answer ${puzzle.answer}`
      );

      totalClues += puzzle.analysis.clueCount;
      totalInitialCands += puzzle.analysis.initialTargetCandidates;
      totalWaves += puzzle.analysis.wavesToTarget;
    }

    const avgClues = (totalClues / puzzles.length).toFixed(1);
    const avgCands = (totalInitialCands / puzzles.length).toFixed(2);
    const avgWaves = (totalWaves / puzzles.length).toFixed(2);
    console.log(
      `  [${difficulty}] 20 puzzles in ${elapsedMs.toFixed(1)}ms | avgClues=${avgClues}, avgInitialCands=${avgCands}, avgWaves=${avgWaves}`
    );

    // Generation should be snappy (< 2 seconds per 20-puzzle set)
    assert.ok(elapsedMs < 2000, `Expected <2000ms, took ${elapsedMs}ms`);
  });
}

test("consecutive sessions do not repeat puzzles when passing seenSignatures", () => {
  const session1 = generatePracticeSessionPuzzles("medium");
  const seen = new Set(session1.map((p) => p.signature));
  const session2 = generatePracticeSessionPuzzles("medium", seen);

  assert.equal(session2.length, QUESTIONS_PER_SESSION);
  for (const p of session2) {
    assert.equal(seen.has(p.signature), false);
  }
});
