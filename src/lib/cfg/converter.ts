/**
 * Main Converter - Orchestrates the full CFG → CNF / GNF pipeline.
 */

import { Grammar, ConversionStep, ConversionResult } from "./types";
import { cloneGrammar } from "./parser";
import { removeEpsilonProductions } from "./epsilonRemoval";
import { removeUnitProductions } from "./unitRemoval";
import { removeUselessSymbols } from "./uselessRemoval";
import { convertToCNF } from "./cnfConverter";
import { convertToGNF } from "./gnfConverter";

function getLastGrammar(steps: ConversionStep[], fallback: Grammar): Grammar {
  return steps.length > 0 ? cloneGrammar(steps[steps.length - 1].grammar) : cloneGrammar(fallback);
}

export function convertToCNFPipeline(grammar: Grammar): ConversionResult {
  const allSteps: ConversionStep[] = [];

  allSteps.push({
    title: "Original Grammar",
    description: "Input grammar as provided by the user.",
    grammar: cloneGrammar(grammar),
  });

  // Step 1: Remove epsilon
  const epsilonSteps = removeEpsilonProductions(grammar);
  allSteps.push(...epsilonSteps);
  let current = getLastGrammar(epsilonSteps, grammar);

  // Step 2: Remove unit productions
  const unitSteps = removeUnitProductions(current);
  allSteps.push(...unitSteps);
  current = getLastGrammar(unitSteps, current);

  // Step 3: Remove useless symbols
  const uselessSteps = removeUselessSymbols(current);
  allSteps.push(...uselessSteps);
  current = getLastGrammar(uselessSteps, current);

  // Step 4: Convert to CNF
  const cnfSteps = convertToCNF(current);
  allSteps.push(...cnfSteps);
  current = getLastGrammar(cnfSteps, current);

  return { steps: allSteps, finalGrammar: current };
}

export function convertToGNFPipeline(grammar: Grammar): ConversionResult {
  // First convert to CNF
  const cnfResult = convertToCNFPipeline(grammar);
  const allSteps = [...cnfResult.steps];

  // Then convert CNF to GNF
  const gnfSteps = convertToGNF(cnfResult.finalGrammar);
  allSteps.push(...gnfSteps);
  const finalGrammar = getLastGrammar(gnfSteps, cnfResult.finalGrammar);

  return { steps: allSteps, finalGrammar };
}
