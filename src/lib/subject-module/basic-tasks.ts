import {
  assembleUnitBundle,
  buildShuffledDiagramOptions,
  pick,
  randInt,
  type QuestionDraft,
} from "./helpers";
import type { SubjectUnitBundle } from "./types";

// ---------------------------------------------------------------------------
// BASIC TASK 1: CHEMISTRY - Redox Reactions (PDF pp. 34-39)
// ---------------------------------------------------------------------------
export function buildBasicChemistryRedox(): SubjectUnitBundle {
  const uid = `sm-basic-chem-${Math.random().toString(36).slice(2, 7)}`;

  const oxPairs = [
    {
      compound: "SO2 (sulfur dioxide)",
      element: "S",
      ox: "+4",
      wrong: ["+2", "+6", "-2"],
      reason:
        "Two oxygen atoms contribute 2 × (-2) = -4. Since SO2 is neutral, sulfur has oxidation number +4.",
    },
    {
      compound: "H2SO4 (sulfuric acid)",
      element: "S",
      ox: "+6",
      wrong: ["+4", "+2", "-2"],
      reason:
        "Hydrogen is +1 (2 × +1 = +2) and four oxygens give 4 × (-2) = -8. Solving +2 + x - 8 = 0 yields S = +6.",
    },
    {
      compound: "HNO3 (nitric acid)",
      element: "N",
      ox: "+5",
      wrong: ["+3", "+1", "-3"],
      reason:
        "Hydrogen is +1 and three oxygens give -6. Solving +1 + x - 6 = 0 gives nitrogen an oxidation number of +5.",
    },
    {
      compound: "Fe2O3 (iron(III) oxide)",
      element: "Fe",
      ox: "+3",
      wrong: ["+2", "+6", "-3"],
      reason:
        "Three oxygens contribute 3 × (-2) = -6, so two iron atoms share +6, giving +3 per Fe atom.",
    },
  ] as const;

  const chosenOx = pick(oxPairs);

  const synthPool = [
    {
      prompt: "What happens during the synthesis of water from hydrogen and oxygen (2 H2 + O2 -> 2 H2O)?",
      correct: "Hydrogen is oxidized and oxygen is reduced.",
      distractors: [
        "Hydrogen is reduced and oxygen is oxidized.",
        "Both hydrogen and oxygen are oxidized.",
        "Both hydrogen and oxygen are reduced.",
      ],
      explanation:
        "Hydrogen increases from oxidation number 0 to +1 (loses electrons, oxidation), while oxygen decreases from 0 to -2 (gains electrons, reduction).",
    },
    {
      prompt: "What happens when water is decomposed into hydrogen and oxygen by electrolysis (2 H2O -> 2 H2 + O2)?",
      correct: "Hydrogen is reduced and oxygen is oxidized.",
      distractors: [
        "Hydrogen is oxidized and oxygen is reduced.",
        "There is no redox reaction.",
        "Hydrogen shifts from 0 to -1 and oxygen shifts from -2 to +2.",
      ],
      explanation:
        "In water, H (+1) gains electrons to form H2 (0) (reduction), while O (-2) loses electrons to form O2 (0) (oxidation).",
    },
  ] as const;

  const chosenSynth = pick(synthPool);

  const nonRedoxCases = [
    {
      prompt:
        "What happens when two isolated nitrogen atoms (N) bond to form a nitrogen molecule (N2)?",
      correct: "There is no redox reaction.",
      distractors: [
        "One atom is reduced and the other is oxidized.",
        "Both nitrogen atoms are reduced.",
        "Both nitrogen atoms are oxidized.",
      ],
      explanation:
        "Both identical N atoms share bonding electrons equally in a covalent triple bond, keeping oxidation number 0 before and after.",
    },
    {
      prompt:
        "Sulfur dioxide (S: +4, O: -2) reacts with water (H: +1, O: -2) to form sulfurous acid H2SO3 (H: +1, S: +4, O: -2). How is this classified?",
      correct: "There is no redox reaction.",
      distractors: [
        "Sulfur is oxidized while hydrogen is reduced.",
        "Only reduction takes place.",
        "Only oxidation takes place.",
      ],
      explanation:
        "Every element keeps the same oxidation number before and after the reaction (+4 for S, +1 for H, -2 for O), so no electron transfer occurs.",
    },
  ] as const;
  const chosenNonRedox = pick(nonRedoxCases);

  const halfReactionsRed = [
    "Cu2+ + 2 e- -> Cu",
    "Cl2 + 2 e- -> 2 Cl-",
    "Ag+ + e- -> Ag",
  ];
  const halfReactionsOx = [
    "Fe -> Fe2+ + 2 e-",
    "Zn -> Zn2+ + 2 e-",
    "2 Na -> 2 Na+ + 2 e-",
  ];
  const chosenRed = pick(halfReactionsRed);
  const chosenOxEq = pick(halfReactionsOx);
  const altRed = halfReactionsRed.find((r) => r !== chosenRed)!;

  const drafts: QuestionDraft[] = [
    {
      key: `redox-synth-${chosenSynth.prompt.slice(0, 14)}`,
      prompt: chosenSynth.prompt,
      correctText: chosenSynth.correct,
      distractors: chosenSynth.distractors,
      explanation: chosenSynth.explanation,
    },
    {
      key: `redox-non-${chosenNonRedox.prompt.slice(0, 14)}`,
      prompt: chosenNonRedox.prompt,
      correctText: chosenNonRedox.correct,
      distractors: chosenNonRedox.distractors,
      explanation: chosenNonRedox.explanation,
    },
    {
      key: `ox-${chosenOx.element}-${chosenOx.ox}`,
      prompt: `What is the oxidation number of ${chosenOx.element} in ${chosenOx.compound}?`,
      correctText: chosenOx.ox,
      distractors: chosenOx.wrong,
      explanation: chosenOx.reason,
    },
    {
      key: `red-eq-${chosenRed}`,
      prompt: "Which half-reaction exclusively describes a reduction reaction?",
      correctText: chosenRed,
      distractors: [
        chosenOxEq,
        "2 H2 + O2 -> 2 H2O",
        "2 Na + Cl2 -> 2 Na+ + 2 Cl-",
      ],
      explanation: `In "${chosenRed}", electrons are gained on the reactant side and the oxidation state decreases, which defines a reduction half-reaction.`,
    },
    {
      key: `ox-eq-${chosenOxEq}`,
      prompt: "Which half-reaction exclusively describes an oxidation reaction?",
      correctText: chosenOxEq,
      distractors: [chosenRed, altRed, "2 H2 + O2 -> 2 H2O"],
      explanation: `In "${chosenOxEq}", the species loses electrons on the product side and its oxidation number increases, defining an oxidation half-reaction.`,
    },
  ];

  return assembleUnitBundle({
    id: uid,
    discipline: "chemistry",
    tier: "basic",
    topic: "Redox Reactions",
    title: "Basic Task: Redox Reactions",
    stimulus: [
      {
        kind: "paragraph",
        text: "When a substance combines with oxygen or loses electrons, it is oxidized. When a substance releases oxygen or gains electrons, it is reduced. Oxidation and reduction occur together as redox reactions:",
      },
      {
        kind: "formula",
        lines: [
          "Oxidation: A -> A+ + e-   |   Reduction: B + e- -> B-",
          "Oxidation numbers: single-element molecules = 0; oxygen in compounds = -2 (H = +1)",
        ],
      },
      {
        kind: "paragraph",
        text: "Oxidation numbers track electron bookkeeping across ionic and covalent compounds. A reaction is a redox reaction only when at least one atom changes oxidation state.",
      },
    ],
    questions: drafts,
  });
}

// ---------------------------------------------------------------------------
// BASIC TASK 2: PHYSICS - The Electric Circuit (PDF pp. 40-47)
// ---------------------------------------------------------------------------
export function buildBasicPhysicsCircuit(): SubjectUnitBundle {
  const uid = `sm-basic-phys-${Math.random().toString(36).slice(2, 7)}`;

  const u1 = pick([10, 12, 15, 24] as const);
  const i1 = pick([0.2, 0.25, 0.5, 0.4] as const);
  const rAns1 = Math.round((u1 / i1) * 10) / 10;

  const rCircuit = pick([5, 8, 10, 15] as const);
  const rHeater = pick([35, 40, 45, 50] as const);
  const iHeat = pick([1.5, 2.0, 2.5, 3.0] as const);
  const vReq = Math.round(iHeat * (rCircuit + rHeater));

  const parallelPairs = [
    { r1: 4, r2: 12, rtot: "3 Ω", wrong: ["16 Ω", "8 Ω", "10 Ω"] },
    { r1: 6, r2: 12, rtot: "4 Ω", wrong: ["18 Ω", "9 Ω", "3 Ω"] },
    { r1: 4, r2: 6, rtot: "2.4 Ω", wrong: ["10 Ω", "5 Ω", "12 Ω"] },
    { r1: 10, r2: 15, rtot: "6 Ω", wrong: ["25 Ω", "12.5 Ω", "5 Ω"] },
    { r1: 6, r2: 30, rtot: "5 Ω", wrong: ["36 Ω", "18 Ω", "4.5 Ω"] },
  ] as const;
  const pp = pick(parallelPairs);

  const drafts: QuestionDraft[] = [
    {
      key: `ohm-${u1}-${i1}`,
      prompt: `A voltage of U = ${u1} V is applied to a circuit. What is the electrical resistance R when a current intensity of I = ${i1} A is measured?`,
      correctText: `${rAns1} Ω`,
      distractors: [
        `${Math.round(u1 * i1 * 10) / 10} Ω`,
        `${Math.round((rAns1 / 2) * 10) / 10} Ω`,
        `${rAns1 + 10} Ω`,
      ],
      explanation: `By Ohm's law, R = U / I = ${u1} V / ${i1} A = ${rAns1} Ω.`,
    },
    {
      key: `ohm-double-r-${u1}`,
      prompt: `By changing a circuit, its electrical resistance R is doubled while the voltage U = ${u1} V stays constant. What is the effect?`,
      correctText: "The current I becomes half as large.",
      distractors: [
        "Doubling electrical resistance has no effect on current.",
        "The current I doubles as well.",
        "A light bulb in the circuit shines brighter.",
      ],
      explanation:
        "Since I = U / R, keeping voltage U constant while doubling R divides the current I by 2.",
    },
    {
      key: `series-heat-${rCircuit}-${rHeater}-${iHeat}`,
      prompt: `An electrical resistance of R1 = ${rCircuit} Ω is present in a circuit. A heating wire with R2 = ${rHeater} Ω is connected in series. To reach a current of I = ${iHeat.toFixed(
        1
      )} A, what supply voltage U is required?`,
      correctText: `${vReq} V`,
      distractors: [
        `${Math.round(iHeat * rHeater)} V`,
        `${Math.round((rCircuit + rHeater) / iHeat)} V`,
        `${Math.round(iHeat * rCircuit)} V`,
      ],
      explanation: `Series resistances add: Rtot = ${rCircuit} + ${rHeater} = ${
        rCircuit + rHeater
      } Ω. Then U = I × Rtot = ${iHeat.toFixed(1)} × ${
        rCircuit + rHeater
      } = ${vReq} V.`,
    },
    {
      key: "wire-iron-copper",
      prompt:
        "The same circuit is built twice at equal voltage: once with an iron wire and once with a copper wire. A lower amperage is measured with the iron wire. What follows?",
      correctText:
        "The iron wire has a greater electrical resistance than the copper wire.",
      distractors: [
        "The electrical conductivity of copper is worse than that of iron.",
        "The density of iron is lower than the density of copper.",
        "Current speed is independent of the conductor material.",
      ],
      explanation:
        "At constant voltage, I = U / R implies lower current corresponds to higher electrical resistance.",
    },
    {
      key: `par-${pp.r1}-${pp.r2}`,
      prompt: `Two resistors R1 = ${pp.r1} Ω and R2 = ${pp.r2} Ω are connected in parallel. What is the resulting total resistance Rtot?`,
      extraBlocks: [
        {
          kind: "diagram",
          spec: { kind: "circuit_parallel", resistors: [pp.r1, pp.r2] },
        },
      ],
      correctText: pp.rtot,
      distractors: pp.wrong,
      explanation: `1 / Rtot = 1/${pp.r1} + 1/${pp.r2}. Adding the reciprocals and inverting yields Rtot = ${pp.rtot}.`,
    },
  ];

  return assembleUnitBundle({
    id: uid,
    discipline: "physics",
    tier: "basic",
    topic: "Electric Circuit",
    title: "Basic Task: The Electric Circuit",
    stimulus: [
      {
        kind: "paragraph",
        text: "An electric current is characterized by current intensity I in Amperes (A), voltage U in Volts (V), and electrical resistance R in Ohms (Ω). Ohm's law relates these quantities:",
      },
      {
        kind: "formula",
        lines: [
          "R = U / I   (equivalently U = I × R and I = U / R)",
          "Series connection: Rtot = R1 + R2 + R3 + ...",
          "Parallel connection: 1 / Rtot = 1 / R1 + 1 / R2 + 1 / R3 + ...",
        ],
      },
      {
        kind: "paragraph",
        text: "Adding resistors in parallel opens extra current paths, so Rtot is always strictly smaller than the smallest individual parallel branch resistance.",
      },
    ],
    questions: drafts,
  });
}

// ---------------------------------------------------------------------------
// BASIC TASK 3: COMPUTER SCIENCE - Datatypes (PDF pp. 48-52)
// ---------------------------------------------------------------------------
export function buildBasicCsDatatypes(): SubjectUnitBundle {
  const uid = `sm-basic-cs-${Math.random().toString(36).slice(2, 7)}`;

  const sVal = randInt(2, 8);
  const baseAdd = randInt(2, 5);
  const divVal = randInt(3, 5);
  const intDivRes = Math.floor(sVal / divVal);
  const expr1Ans = baseAdd + intDivRes;
  const exactFloat = Math.round((baseAdd + sVal / divVal) * 100) / 100;

  const varCount = pick([500, 1000, 2000, 4000] as const);
  const memType = pick([
    { name: "short", bits: 16 },
    { name: "float", bits: 32 },
    { name: "double", bits: 64 },
  ] as const);
  const totalBits = varCount * memType.bits;
  const totalBytes = totalBits / 8;

  const iVal = pick([2, 3, 4] as const);
  const addConst = pick([1, 2, 3] as const);
  // (-i) * (1 / i) + addConst -> since 1 / i is integer division = 0, result = addConst!
  const expr2Ans = addConst;

  const drafts: QuestionDraft[] = [
    {
      key: "types-married-age-name",
      prompt:
        'You need variables for "married" (yes/no), "age" (whole years), and "name" (text). Which types are most appropriate and memory-efficient?',
      correctText: "boolean married; short age; string name;",
      distractors: [
        "boolean married; float age; string name;",
        "int married; float age; string name;",
        "short married; short age; double name;",
      ],
      explanation:
        "boolean fits true/false (1 bit), short cleanly stores small whole-number ages without wasting 32/64 bits, and string stores text characters.",
    },
    {
      key: "promo-float-float",
      prompt:
        "In this language model, two float variables are added together. In which type is the calculation performed?",
      correctText: "double",
      distractors: ["float", "int", "boolean"],
      explanation:
        "Arithmetic operations implicitly widen float operands to double and short operands to int.",
    },
    {
      key: `eval-short-div-${sVal}-${divVal}-${baseAdd}`,
      prompt: "What is the value of variable x after the following statements execute?",
      extraBlocks: [
        {
          kind: "code",
          lines: [
            `short s = ${sVal};`,
            `float x = ${baseAdd} + s / ${divVal};`,
          ],
        },
      ],
      correctText: `${expr1Ans}`,
      distractors: [
        `${exactFloat}`,
        `${baseAdd}`,
        `${expr1Ans + 1}`,
      ],
      explanation: `Both s and ${divVal} are integers (short widens to int), so integer division truncates ${sVal} / ${divVal} = ${intDivRes}. Thus x = ${baseAdd} + ${intDivRes} = ${expr1Ans}.`,
    },
    {
      key: `mem-${varCount}-${memType.name}`,
      prompt: `You allocate ${varCount} variables of type ${memType.name}. How much memory do they require in total?`,
      correctText: `${totalBits} Bit = ${totalBytes} Byte`,
      distractors: [
        `${totalBits / 2} Bit = ${totalBytes / 2} Byte`,
        `${totalBits * 2} Bit = ${totalBytes * 2} Byte`,
        `${varCount} Bit = ${varCount / 8} Byte`,
      ],
      explanation: `Each ${memType.name} variable uses ${memType.bits} bits. ${varCount} × ${memType.bits} = ${totalBits} bits, and dividing by 8 bits/byte gives ${totalBytes} bytes.`,
    },
    {
      key: `eval-int-trunc-${iVal}-${addConst}`,
      prompt: "What is the value of variable d after the following statements run?",
      extraBlocks: [
        {
          kind: "code",
          lines: [
            `int i = ${iVal};`,
            `double d = (-i) * (1 / i) + ${addConst}f;`,
          ],
        },
      ],
      correctText: `${expr2Ans}`,
      distractors: [`${addConst - 1}`, `0`, `${addConst + 2}`],
      explanation: `Because both 1 and i (${iVal}) are int, 1 / ${iVal} performs integer division and evaluates to 0. Therefore (-${iVal}) × 0 + ${addConst} = ${expr2Ans}.`,
    },
  ];

  return assembleUnitBundle({
    id: uid,
    discipline: "computer-science",
    tier: "basic",
    topic: "Datatypes & Type Conversion",
    title: "Basic Task: Datatypes",
    stimulus: [
      {
        kind: "paragraph",
        text: "Typed programming languages associate each variable with a memory footprint and valid value range:",
      },
      {
        kind: "table",
        headers: ["Type", "Description", "Memory Size"],
        rows: [
          ["boolean", "Logical values false and true", "1 bit"],
          ["short", "Signed integers (-2^15 to 2^15 - 1)", "16 bit"],
          ["int", "Signed integers (-2^31 to 2^31 - 1)", "32 bit"],
          ["float", "Single-precision decimal numbers (~±10^38)", "32 bit"],
          ["double", "Double-precision decimal numbers (~±10^308)", "64 bit"],
          ["string", "Character sequence of variable length", "Variable"],
        ],
      },
      {
        kind: "paragraph",
        text: "Arithmetic calculations are performed only in int and double: short implicitly converts to int, and float converts to double. Integer division in int discards any fractional remainder (truncates toward zero).",
      },
    ],
    questions: drafts,
  });
}

// ---------------------------------------------------------------------------
// BASIC TASK 4: ELECTRICAL ENGINEERING - Fourier Series (PDF pp. 53-61)
// ---------------------------------------------------------------------------
export function buildBasicEeFourier(): SubjectUnitBundle {
  const uid = `sm-basic-ee-${Math.random().toString(36).slice(2, 7)}`;

  const periodChoices = [
    { label: "3π / 2", wrong: ["π", "π / 2", "2π"] },
    { label: "2π", wrong: ["π", "3π / 2", "4π"] },
    { label: "π", wrong: ["π / 2", "2π", "3π / 2"] },
  ] as const;
  const pChoice = pick(periodChoices);

  const highAmp = pick([2, 4, 6, 8] as const);
  const meanExpected = highAmp / 2;
  const a0Value = highAmp; // Since DC mean is a0 / 2 = highAmp / 2 => a0 = highAmp!

  const drafts: QuestionDraft[] = [
    {
      key: "fourier-periodic-select",
      prompt: "Which graph displays a repeating periodic signal?",
      extraBlocks: [
        { kind: "diagram", spec: { kind: "fourier_multi" } },
      ],
      correctText: "Graph 1",
      distractors: ["Graph 2", "Graph 3", "Graph 4"],
      explanation:
        "Graph 1 repeats identically across equal regular intervals along the horizontal axis (satisfying f(t + p) = f(t)), unlike decaying or non-repeating curves.",
    },
    {
      key: `fourier-period-${pChoice.label}`,
      prompt: `What is the fundamental period p of the periodic waveform shown below (one complete cycle marks ${pChoice.label})?`,
      extraBlocks: [
        {
          kind: "diagram",
          spec: {
            kind: "fourier_wave",
            variant: "sawtooth",
            periodLabel: pChoice.label,
          },
        },
      ],
      correctText: pChoice.label,
      distractors: pChoice.wrong,
      explanation: `The waveform completes one full repeating cycle over the horizontal span ${pChoice.label}, so p = ${pChoice.label}.`,
    },
    {
      key: `fourier-a0-${highAmp}`,
      prompt: `A rectangular pulse spends half of each period at +${highAmp} and half of each period at 0. What value does the Fourier coefficient a0 take?`,
      extraBlocks: [
        {
          kind: "diagram",
          spec: {
            kind: "fourier_wave",
            variant: "pulse",
            amplitudeLabel: String(highAmp),
          },
        },
      ],
      correctText: `a0 = ${a0Value}`,
      distractors: [
        `a0 = 0`,
        `a0 = ${meanExpected}`,
        `a0 = ${a0Value * 2}`,
      ],
      explanation: `The mean value a0 / 2 is the average (${highAmp} + 0) / 2 = ${meanExpected}. Multiplying by 2 gives a0 = ${a0Value}.`,
    },
    {
      key: "fourier-odd-symmetry",
      prompt:
        "An alternating signal satisfies f(-t) = -f(t) with zero DC offset. Which coefficients can be non-zero in its Fourier series?",
      correctText: "Only sine coefficients bn (while a0 = 0 and all an = 0).",
      distractors: [
        "Only cosine coefficients an (while bn = 0).",
        "Both a0 and cosine coefficients an must be non-zero.",
        "Only the constant term a0 / 2 remains non-zero.",
      ],
      explanation:
        "An odd function is symmetric through the origin, so its Fourier expansion contains only odd sine terms bn · sin(nπt / L).",
    },
  ];

  return assembleUnitBundle({
    id: uid,
    discipline: "electrical-engineering",
    tier: "basic",
    topic: "Fourier Series",
    title: "Basic Task: The Fourier Series",
    stimulus: [
      {
        kind: "paragraph",
        text: "Periodic signals satisfy f(t + p) = f(t) with fundamental period p = 2L. A periodic signal can be decomposed into a sum of cosine and sine harmonics:",
      },
      {
        kind: "formula",
        lines: [
          "f(t) = (a0 / 2) + Σ [ an · cos(nπt / L) + bn · sin(nπt / L) ]",
          "Mean value = a0 / 2   |   Even symmetry f(-t) = f(t) => bn = 0",
          "Odd symmetry f(-t) = -f(t) => a0 = 0 and an = 0",
        ],
      },
      {
        kind: "diagram",
        spec: {
          kind: "fourier_wave",
          variant: "even_cos",
          caption: "Figure 1: Symmetric even periodic wave (bn = 0)",
        },
      },
    ],
    questions: drafts,
  });
}

// ---------------------------------------------------------------------------
// BASIC TASK 5: MECHANICAL ENGINEERING - Synthetic Materials (PDF pp. 62-65)
// ---------------------------------------------------------------------------
export function buildBasicMePolymers(): SubjectUnitBundle {
  const uid = `sm-basic-me-${Math.random().toString(36).slice(2, 7)}`;

  const thermoExamples = [
    {
      item: "Yoghurt cups",
      wrong: ["Frying pan handle", "Car headlight reflector", "Firefighter helmet"],
    },
    {
      item: "Clear drink bottles (PET)",
      wrong: ["Power wall socket", "Frying pan handle", "Cured epoxy insulator"],
    },
  ] as const;

  const thermosetExamples = [
    {
      item: "Power socket housing",
      wrong: ["Ballpoint pen casing", "Shower curtain", "Vinyl record"],
    },
    {
      item: "Baking pan handle (Bakelite)",
      wrong: ["Yoghurt cup", "Plastic grocery film", "Vinyl record"],
    },
  ] as const;

  const thEx = pick(thermoExamples);
  const tsEx = pick(thermosetExamples);

  const reactionVariant = pick([
    {
      prompt: "Which statement accurately describes polymerisation?",
      correct:
        "Energy splits multiple bonds in monomers so they link into long chains without splitting off byproducts.",
      distractors: [
        "Monomers join while splitting off water or other simple molecules.",
        "Individual ions exchange protons inside an aqueous solvent.",
        "Cross-linked chains melt smoothly above 100 °C.",
      ],
      explanation:
        "In chain polymerisation, heat or pressure opens double/multiple monomer bonds into single bonds linking monomers into polymers without side molecules.",
    },
    {
      prompt: "How does polycondensation differ from polymerisation?",
      correct:
        "Monomers join together while splitting off simple molecules such as water.",
      distractors: [
        "Monomers link additively with zero byproducts.",
        "Polycondensation produces only elastic rubber bands.",
        "Polycondensation destroys covalent chains permanently upon cooling.",
      ],
      explanation:
        "Polycondensation connects reactive monomers by eliminating small molecules (commonly H2O), whereas chain polymerisation does not split off byproducts.",
    },
  ] as const);

  const drafts: QuestionDraft[] = [
    {
      key: "poly-test-heat",
      prompt:
        "How can you distinguish a thermoset from a thermoplastic material directly?",
      correctText: "By heating it",
      distractors: [
        "By striking it with a hammer",
        "By cooling it below 0 °C",
        "By checking whether it conducts heat quickly",
      ],
      explanation:
        "Thermoplastics soften and melt between 80 °C and 160 °C, whereas densely cross-linked thermosets do not melt and decompose at high heat.",
    },
    {
      key: `poly-rxn-${reactionVariant.prompt.slice(0, 12)}`,
      prompt: reactionVariant.prompt,
      correctText: reactionVariant.correct,
      distractors: reactionVariant.distractors,
      explanation: reactionVariant.explanation,
    },
    {
      key: `poly-tp-${thEx.item}`,
      prompt: "Which everyday object is typically manufactured from a thermoplastic?",
      correctText: thEx.item,
      distractors: thEx.wrong,
      explanation: `${thEx.item} are molded from thermoplastics such as polypropylene or PET, which soften on heating for thermoforming.`,
    },
    {
      key: `poly-ts-${tsEx.item}`,
      prompt: "Which everyday object is typically made from a thermoset?",
      correctText: tsEx.item,
      distractors: tsEx.wrong,
      explanation: `${tsEx.item} require thermal stability and rigidity without melting under heat, making cross-linked thermosets essential.`,
    },
    {
      key: "poly-machining",
      prompt:
        "Which statement about the processing properties of synthetic materials is correct?",
      correctText:
        "Because of their rigid cross-linked network, cured thermosets can only be reshaped with cutting tools.",
      distractors: [
        "Thermosets can be repeatedly softened and remolded by heating and cooling.",
        "Thermoplastics always shatter brittly before bending.",
        "Elastomers melt cleanly and hold permanent plastic deformations.",
      ],
      explanation:
        "Once cured, thermosets cannot be melted or welded and must be machined mechanically, whereas thermoplastics soften repeatedly when heated.",
    },
  ];

  // Fallback diagram option helper kept imported for consistency
  void buildShuffledDiagramOptions;

  return assembleUnitBundle({
    id: uid,
    discipline: "mechanical-engineering",
    tier: "basic",
    topic: "Synthetic Materials",
    title: "Basic Task: Synthetic Materials",
    stimulus: [
      {
        kind: "paragraph",
        text: "Synthetic polymers are grouped into thermoplastics, thermosets, and elastomers based on chain bonding and thermal behavior:",
      },
      {
        kind: "bullets",
        items: [
          "Thermoplastics: soften between 80–160 °C, can be reshaped repeatedly, retain shape on cooling.",
          "Thermosets: densely cross-linked, remain hard until decomposing (cannot melt or weld; shaped by machining).",
          "Elastomers: stretch reversibly under temporary force, insoluble in common solvents, do not melt.",
        ],
      },
      {
        kind: "paragraph",
        text: "Synthesis routes include polymerisation (cleaving multiple monomer bonds into single chain links), polycondensation (splitting off simple molecules such as water), and polyaddition (additive linking without byproducts).",
      },
    ],
    questions: drafts,
  });
}

export const BASIC_UNIT_BUILDERS = [
  buildBasicChemistryRedox,
  buildBasicPhysicsCircuit,
  buildBasicCsDatatypes,
  buildBasicEeFourier,
  buildBasicMePolymers,
] as const;
