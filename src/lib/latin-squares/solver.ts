import {
  COLUMN_LABELS,
  GRID_SIZE,
  ROW_LABELS,
  SYMBOLS,
  formatCellCoordinate,
  type DeductionMethod,
  type PuzzleAnalysis,
} from "./types";

export const TOTAL_CELLS = GRID_SIZE * GRID_SIZE;
export const ALL_MASK = (1 << GRID_SIZE) - 1; // 0b11111 = 31

const POPCOUNT_5 = new Uint8Array(32);
const BIT_TO_INDEX = new Int8Array(32).fill(-1);

for (let m = 0; m < 32; m++) {
  let count = 0;
  for (let b = 0; b < GRID_SIZE; b++) {
    if (m & (1 << b)) count++;
  }
  POPCOUNT_5[m] = count;
}

for (let b = 0; b < GRID_SIZE; b++) {
  BIT_TO_INDEX[1 << b] = b;
}

export function popcount5(mask: number): number {
  return POPCOUNT_5[mask & ALL_MASK];
}

export function singleBitToSymbol(mask: number): number {
  return BIT_TO_INDEX[mask & ALL_MASK];
}

/**
 * Validates that a complete 25-cell grid (values 0..4) is a true 5x5 Latin Square.
 */
export function isValidCompleteLatinSquare(cells: readonly number[]): boolean {
  if (cells.length !== TOTAL_CELLS) return false;

  for (let r = 0; r < GRID_SIZE; r++) {
    let rowMask = 0;
    let colMask = 0;
    for (let c = 0; c < GRID_SIZE; c++) {
      const rv = cells[r * GRID_SIZE + c];
      const cv = cells[c * GRID_SIZE + r];
      if (rv < 0 || rv >= GRID_SIZE || cv < 0 || cv >= GRID_SIZE) {
        return false;
      }
      const rBit = 1 << rv;
      const cBit = 1 << cv;
      if ((rowMask & rBit) !== 0 || (colMask & cBit) !== 0) {
        return false;
      }
      rowMask |= rBit;
      colMask |= cBit;
    }
    if (rowMask !== ALL_MASK || colMask !== ALL_MASK) {
      return false;
    }
  }
  return true;
}

/**
 * Checks whether a partial 25-cell grid (-1 for empty, 0..4 for filled)
 * has at least one valid 5x5 Latin Square completion when `targetIdx`
 * is assigned `forcedSymbol`.
 */
export function canCompleteWith(
  clues: readonly number[],
  targetIdx: number,
  forcedSymbol: number
): boolean {
  const grid = new Int8Array(TOTAL_CELLS);
  const rowMask = new Uint8Array(GRID_SIZE);
  const colMask = new Uint8Array(GRID_SIZE);

  for (let i = 0; i < TOTAL_CELLS; i++) {
    const val = i === targetIdx ? forcedSymbol : clues[i];
    grid[i] = val;
    if (val !== -1) {
      const r = (i / GRID_SIZE) | 0;
      const c = i % GRID_SIZE;
      const bit = 1 << val;
      if ((rowMask[r] & bit) !== 0 || (colMask[c] & bit) !== 0) {
        return false;
      }
      rowMask[r] |= bit;
      colMask[c] |= bit;
    }
  }

  function backtrack(): boolean {
    let bestIdx = -1;
    let bestCand = 0;
    let bestCount = GRID_SIZE + 1;

    for (let i = 0; i < TOTAL_CELLS; i++) {
      if (grid[i] !== -1) continue;
      const r = (i / GRID_SIZE) | 0;
      const c = i % GRID_SIZE;
      const cand = ALL_MASK & ~(rowMask[r] | colMask[c]);
      const cnt = POPCOUNT_5[cand];
      if (cnt === 0) return false;
      if (cnt < bestCount) {
        bestCount = cnt;
        bestIdx = i;
        bestCand = cand;
        if (cnt === 1) break;
      }
    }

    if (bestIdx === -1) return true;

    const r = (bestIdx / GRID_SIZE) | 0;
    const c = bestIdx % GRID_SIZE;

    for (let sym = 0; sym < GRID_SIZE; sym++) {
      const bit = 1 << sym;
      if ((bestCand & bit) === 0) continue;

      grid[bestIdx] = sym;
      rowMask[r] |= bit;
      colMask[c] |= bit;

      if (backtrack()) return true;

      grid[bestIdx] = -1;
      rowMask[r] &= ~bit;
      colMask[c] &= ~bit;
    }

    return false;
  }

  return backtrack();
}

/**
 * Verifies mathematically that across ALL valid 5x5 Latin Square completions
 * matching `clues`, `targetIdx` MUST take `expectedAnswer` and no other symbol.
 */
export function isTargetUniquelyDetermined(
  clues: readonly number[],
  targetIdx: number,
  expectedAnswer: number
): boolean {
  if (clues[targetIdx] !== -1) return false;
  if (!canCompleteWith(clues, targetIdx, expectedAnswer)) return false;

  for (let sym = 0; sym < GRID_SIZE; sym++) {
    if (sym === expectedAnswer) continue;
    if (canCompleteWith(clues, targetIdx, sym)) {
      return false;
    }
  }
  return true;
}

const UNITS: number[][] = [];
for (let r = 0; r < GRID_SIZE; r++) {
  const row: number[] = [];
  for (let c = 0; c < GRID_SIZE; c++) row.push(r * GRID_SIZE + c);
  UNITS.push(row);
}
for (let c = 0; c < GRID_SIZE; c++) {
  const col: number[] = [];
  for (let r = 0; r < GRID_SIZE; r++) col.push(r * GRID_SIZE + c);
  UNITS.push(col);
}

/**
 * Counts how many clues are already placed in the target's row and column.
 */
export function getTargetRowColClueCounts(
  clues: readonly number[],
  targetIdx: number
): { rowClues: number; colClues: number } {
  const tr = (targetIdx / GRID_SIZE) | 0;
  const tc = targetIdx % GRID_SIZE;
  let rowClues = 0;
  let colClues = 0;
  for (let i = 0; i < GRID_SIZE; i++) {
    if (clues[tr * GRID_SIZE + i] !== -1) rowClues++;
    if (clues[i * GRID_SIZE + tc] !== -1) colClues++;
  }
  return { rowClues, colClues };
}

/**
 * Simulates human-style logical deduction on `(clues, targetIdx)` to measure
 * deductive depth and classify whether the puzzle is solved via simple singles,
 * naked/hidden subsets, or deeper contradiction/lookahead reasoning.
 */
export function analyzePuzzleDeduction(
  clues: readonly number[],
  targetIdx: number
): PuzzleAnalysis {
  const grid = new Int8Array(clues);
  const masks = new Uint8Array(TOTAL_CELLS);
  const rowUsed = new Uint8Array(GRID_SIZE);
  const colUsed = new Uint8Array(GRID_SIZE);

  let clueCount = 0;
  for (let i = 0; i < TOTAL_CELLS; i++) {
    const val = grid[i];
    if (val !== -1) {
      clueCount++;
      const r = (i / GRID_SIZE) | 0;
      const c = i % GRID_SIZE;
      rowUsed[r] |= 1 << val;
      colUsed[c] |= 1 << val;
      masks[i] = 1 << val;
    }
  }

  for (let i = 0; i < TOTAL_CELLS; i++) {
    if (grid[i] === -1) {
      const r = (i / GRID_SIZE) | 0;
      const c = i % GRID_SIZE;
      masks[i] = ALL_MASK & ~(rowUsed[r] | colUsed[c]);
    }
  }

  const initialTargetCandidates = POPCOUNT_5[masks[targetIdx]];

  function placeSymbol(idx: number, sym: number): void {
    grid[idx] = sym;
    const bit = 1 << sym;
    masks[idx] = bit;
    const r = (idx / GRID_SIZE) | 0;
    const c = idx % GRID_SIZE;
    rowUsed[r] |= bit;
    colUsed[c] |= bit;
    for (let k = 0; k < GRID_SIZE; k++) {
      const rowCell = r * GRID_SIZE + k;
      if (grid[rowCell] === -1) masks[rowCell] &= ~bit;
      const colCell = k * GRID_SIZE + c;
      if (grid[colCell] === -1) masks[colCell] &= ~bit;
    }
  }

  function applySubsets(): boolean {
    let changed = false;

    for (const unit of UNITS) {
      const unsolved = unit.filter((idx) => grid[idx] === -1);
      if (unsolved.length <= 2) continue;

      // Naked Pairs
      for (let a = 0; a < unsolved.length; a++) {
        const ia = unsolved[a];
        if (POPCOUNT_5[masks[ia]] !== 2) continue;
        for (let b = a + 1; b < unsolved.length; b++) {
          const ib = unsolved[b];
          if (masks[ia] === masks[ib]) {
            const pairMask = masks[ia];
            for (const other of unsolved) {
              if (other === ia || other === ib) continue;
              if ((masks[other] & pairMask) !== 0) {
                masks[other] &= ~pairMask;
                changed = true;
              }
            }
          }
        }
      }

      // Naked Triples
      if (unsolved.length >= 4) {
        for (let a = 0; a < unsolved.length; a++) {
          const ia = unsolved[a];
          if (POPCOUNT_5[masks[ia]] > 3 || masks[ia] === 0) continue;
          for (let b = a + 1; b < unsolved.length; b++) {
            const ib = unsolved[b];
            const ab = masks[ia] | masks[ib];
            if (POPCOUNT_5[ab] > 3 || masks[ib] === 0) continue;
            for (let c = b + 1; c < unsolved.length; c++) {
              const ic = unsolved[c];
              if (masks[ic] === 0) continue;
              const union = ab | masks[ic];
              if (POPCOUNT_5[union] === 3) {
                for (const other of unsolved) {
                  if (other === ia || other === ib || other === ic) continue;
                  if ((masks[other] & union) !== 0) {
                    masks[other] &= ~union;
                    changed = true;
                  }
                }
              }
            }
          }
        }
      }

      // Hidden Pairs
      for (let s1 = 0; s1 < GRID_SIZE; s1++) {
        const b1 = 1 << s1;
        const pos1 = unsolved.filter((idx) => (masks[idx] & b1) !== 0);
        if (pos1.length !== 2) continue;
        for (let s2 = s1 + 1; s2 < GRID_SIZE; s2++) {
          const b2 = 1 << s2;
          const pos2 = unsolved.filter((idx) => (masks[idx] & b2) !== 0);
          if (pos2.length === 2 && pos1[0] === pos2[0] && pos1[1] === pos2[1]) {
            const keepMask = b1 | b2;
            for (const idx of pos1) {
              if ((masks[idx] & ~keepMask) !== 0) {
                masks[idx] &= keepMask;
                changed = true;
              }
            }
          }
        }
      }
    }

    return changed;
  }

  interface DiscoveryRecord {
    idx: number;
    sym: number;
    reason: string;
    deps: number[];
  }

  function buildNakedSingleReason(idx: number, sym: number): DiscoveryRecord {
    const r = (idx / GRID_SIZE) | 0;
    const c = idx % GRID_SIZE;
    const coord = formatCellCoordinate(r, c);
    const colLabel = COLUMN_LABELS[c];
    const rowLabel = ROW_LABELS[r];
    const deps = new Set<number>();

    const rowSyms: string[] = [];
    const colSyms: string[] = [];

    for (let k = 0; k < GRID_SIZE; k++) {
      const rCell = r * GRID_SIZE + k;
      if (rCell !== idx && grid[rCell] !== -1) {
        rowSyms.push(SYMBOLS[grid[rCell]]);
        if (clues[rCell] === -1) deps.add(rCell);
      }
      const cCell = k * GRID_SIZE + c;
      if (cCell !== idx && grid[cCell] !== -1) {
        colSyms.push(SYMBOLS[grid[cCell]]);
        if (clues[cCell] === -1) deps.add(cCell);
      }
    }

    const parts: string[] = [];
    if (rowSyms.length > 0) parts.push(`row ${rowLabel} has ${rowSyms.join(", ")}`);
    if (colSyms.length > 0) parts.push(`column ${colLabel} has ${colSyms.join(", ")}`);

    return {
      idx,
      sym,
      reason: `Cell ${coord}: ${parts.join(" and ")}, leaving only ${SYMBOLS[sym]}.`,
      deps: [...deps],
    };
  }

  function buildHiddenSingleReason(
    idx: number,
    sym: number,
    unitType: "row" | "col"
  ): DiscoveryRecord {
    const r = (idx / GRID_SIZE) | 0;
    const c = idx % GRID_SIZE;
    const coord = formatCellCoordinate(r, c);
    const colLabel = COLUMN_LABELS[c];
    const rowLabel = ROW_LABELS[r];
    const symChar = SYMBOLS[sym];
    const deps = new Set<number>();

    if (unitType === "row") {
      const blockers: string[] = [];
      for (let k = 0; k < GRID_SIZE; k++) {
        if (k === c) continue;
        const cell = r * GRID_SIZE + k;
        if (grid[cell] !== -1) {
          if (clues[cell] === -1) deps.add(cell);
        } else {
          blockers.push(COLUMN_LABELS[k]);
          for (let rr = 0; rr < GRID_SIZE; rr++) {
            const colCell = rr * GRID_SIZE + k;
            if (grid[colCell] === sym && clues[colCell] === -1) {
              deps.add(colCell);
            }
          }
        }
      }
      const blockerNote =
        blockers.length > 0
          ? ` (blocked in column${blockers.length === 1 ? "" : "s"} ${blockers.join(", ")})`
          : "";
      return {
        idx,
        sym,
        reason: `In row ${rowLabel}, ${symChar} can only go in ${coord}${blockerNote}.`,
        deps: [...deps],
      };
    }

    const blockers: string[] = [];
    for (let k = 0; k < GRID_SIZE; k++) {
      if (k === r) continue;
      const cell = k * GRID_SIZE + c;
      if (grid[cell] !== -1) {
        if (clues[cell] === -1) deps.add(cell);
      } else {
        blockers.push(ROW_LABELS[k]);
        for (let cc = 0; cc < GRID_SIZE; cc++) {
          const rowCell = k * GRID_SIZE + cc;
          if (grid[rowCell] === sym && clues[rowCell] === -1) {
            deps.add(rowCell);
          }
        }
      }
    }
    const blockerNote =
      blockers.length > 0
        ? ` (blocked in row${blockers.length === 1 ? "" : "s"} ${blockers.join(", ")})`
        : "";
    return {
      idx,
      sym,
      reason: `In column ${colLabel}, ${symChar} can only go in ${coord}${blockerNote}.`,
      deps: [...deps],
    };
  }

  let wavesToTarget = 0;
  let cellsSolvedBeforeTarget = 0;
  let usedSubsets = false;
  let solvedBy: DeductionMethod = "contradiction";
  const recordsByCell = new Map<number, DiscoveryRecord>();
  const subsetNotes: string[] = [];

  while (grid[targetIdx] === -1) {
    // Collect all Naked Singles and Hidden Singles available in the current state
    const waveDiscoveries = new Map<number, DiscoveryRecord>();

    // Naked singles
    for (let i = 0; i < TOTAL_CELLS; i++) {
      if (grid[i] !== -1) continue;
      if (POPCOUNT_5[masks[i]] === 1) {
        waveDiscoveries.set(i, buildNakedSingleReason(i, BIT_TO_INDEX[masks[i]]));
      }
    }

    // Hidden singles in rows and columns
    for (let uIdx = 0; uIdx < UNITS.length; uIdx++) {
      const unit = UNITS[uIdx];
      const unitType: "row" | "col" = uIdx < GRID_SIZE ? "row" : "col";
      for (let sym = 0; sym < GRID_SIZE; sym++) {
        const bit = 1 << sym;
        let alreadyPlaced = false;
        let foundIdx = -1;
        let count = 0;

        for (const idx of unit) {
          if (grid[idx] === sym) {
            alreadyPlaced = true;
            break;
          }
          if (grid[idx] === -1 && (masks[idx] & bit) !== 0) {
            foundIdx = idx;
            count++;
            if (count > 1) break;
          }
        }

        if (!alreadyPlaced && count === 1 && foundIdx !== -1) {
          if (!waveDiscoveries.has(foundIdx)) {
            waveDiscoveries.set(
              foundIdx,
              buildHiddenSingleReason(foundIdx, sym, unitType)
            );
          }
        }
      }
    }

    if (waveDiscoveries.size > 0) {
      wavesToTarget++;
      const targetRec = waveDiscoveries.get(targetIdx);
      if (targetRec) {
        recordsByCell.set(targetIdx, targetRec);
        solvedBy = usedSubsets ? "subsets" : "singles";
        break;
      }
      for (const [idx, rec] of waveDiscoveries.entries()) {
        if (grid[idx] === -1) {
          placeSymbol(idx, rec.sym);
          recordsByCell.set(idx, rec);
          cellsSolvedBeforeTarget++;
        }
      }
      continue;
    }

    // Escalate to subset elimination if singles stalled
    if (applySubsets()) {
      usedSubsets = true;
      if (subsetNotes.length === 0) {
        subsetNotes.push(
          "After direct singles stall, eliminate candidates using naked/hidden pairs or triples within rows and columns."
        );
      }
      continue;
    }

    // Neither singles nor subsets resolved targetIdx -> requires contradiction / lookahead
    solvedBy = "contradiction";
    break;
  }

  // Extract minimal ordered causal chain leading to targetIdx
  const orderedSteps: string[] = [];
  const visited = new Set<number>();

  function collectChain(cellIdx: number): void {
    if (visited.has(cellIdx)) return;
    visited.add(cellIdx);
    const rec = recordsByCell.get(cellIdx);
    if (!rec) return;
    for (const dep of rec.deps) {
      collectChain(dep);
    }
    orderedSteps.push(rec.reason);
  }

  if (recordsByCell.has(targetIdx)) {
    if (usedSubsets && subsetNotes.length > 0) {
      orderedSteps.push(...subsetNotes);
    }
    collectChain(targetIdx);
  } else {
    // Contradiction / lookahead path: list deduced prerequisite cells then candidate test
    for (const rec of recordsByCell.values()) {
      orderedSteps.push(rec.reason);
    }
    if (usedSubsets && subsetNotes.length > 0) {
      orderedSteps.push(...subsetNotes);
    }
    const targetCoord = formatCellCoordinate(
      (targetIdx / GRID_SIZE) | 0,
      targetIdx % GRID_SIZE
    );
    const cands: number[] = [];
    for (let sym = 0; sym < GRID_SIZE; sym++) {
      if (masks[targetIdx] & (1 << sym)) cands.push(sym);
    }
    const valid = cands.filter((sym) => canCompleteWith(clues, targetIdx, sym));
    if (valid.length === 1) {
      const eliminated = cands
        .filter((s) => s !== valid[0])
        .map((s) => SYMBOLS[s])
        .join(", ");
      orderedSteps.push(
        `By lookahead on ${targetCoord}: testing ${eliminated} leads to a row/column contradiction, leaving ${SYMBOLS[valid[0]]} as the only valid symbol.`
      );
    }
  }

  return {
    clueCount,
    initialTargetCandidates,
    wavesToTarget,
    cellsSolvedBeforeTarget,
    deductionStepsToTarget: orderedSteps.length,
    usedSubsets,
    solvedBy,
    steps: orderedSteps,
  };
}
