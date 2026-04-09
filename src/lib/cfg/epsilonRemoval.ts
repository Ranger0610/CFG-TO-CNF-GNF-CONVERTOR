/**
 * Epsilon Production Removal Module
 * 
 * Algorithm:
 * 1. Find all nullable variables (variables that can derive ε)
 * 2. For each production containing nullable variables, generate all
 *    combinations with and without those variables
 * 3. Remove all ε-productions (except possibly from start symbol)
 * 
 * Why needed: CNF and GNF require no ε-productions (except possibly S → ε
 * if ε is in the language, handled by adding new start symbol).
 */

import { Grammar, ConversionStep } from "./types";
import { cloneGrammar } from "./parser";

const EPSILON = "ε";

export function removeEpsilonProductions(grammar: Grammar): ConversionStep[] {
  const steps: ConversionStep[] = [];
  const g = cloneGrammar(grammar);

  // Step 1: Find nullable variables
  const nullable = findNullable(g);
  
  if (nullable.size === 0) {
    steps.push({
      title: "Epsilon Removal",
      description: "No epsilon productions found. Grammar is already epsilon-free.",
      grammar: cloneGrammar(g),
    });
    return steps;
  }

  steps.push({
    title: "Identify Nullable Variables",
    description: `Nullable variables (can derive ε): {${Array.from(nullable).join(", ")}}`,
    grammar: cloneGrammar(g),
  });

  // Step 2: Generate new productions
  const newProds = new Map<string, string[][]>();
  
  for (const v of g.variables) {
    const prods = g.productions.get(v) || [];
    const newRules: string[][] = [];

    for (const prod of prods) {
      if (prod.length === 1 && prod[0] === EPSILON) continue; // Skip ε-productions
      
      // Find positions of nullable symbols
      const nullablePositions: number[] = [];
      for (let i = 0; i < prod.length; i++) {
        if (nullable.has(prod[i])) nullablePositions.push(i);
      }

      // Generate all subsets of nullable positions (include/exclude each)
      const subsets = 1 << nullablePositions.length;
      for (let mask = 0; mask < subsets; mask++) {
        const newProd: string[] = [];
        for (let i = 0; i < prod.length; i++) {
          const nullIdx = nullablePositions.indexOf(i);
          if (nullIdx === -1 || (mask & (1 << nullIdx)) === 0) {
            newProd.push(prod[i]);
          }
        }
        if (newProd.length > 0) {
          // Avoid duplicates
          const key = newProd.join(",");
          if (!newRules.some(r => r.join(",") === key)) {
            newRules.push(newProd);
          }
        }
      }
    }

    newProds.set(v, newRules);
  }

  // If start symbol is nullable, we may need S' → S | ε
  const startNullable = nullable.has(g.startSymbol);

  g.productions = newProds;

  if (startNullable) {
    const newStart = g.startSymbol + "'";
    g.variables = [newStart, ...g.variables];
    g.productions.set(newStart, [
      [g.startSymbol],
      [EPSILON],
    ]);
    g.startSymbol = newStart;
  }

  steps.push({
    title: "Remove Epsilon Productions",
    description: `Generated all combinations by including/excluding nullable variables.${startNullable ? ` Added new start symbol ${g.startSymbol} since original start was nullable.` : ""}`,
    grammar: cloneGrammar(g),
  });

  return steps;
}

function findNullable(g: Grammar): Set<string> {
  const nullable = new Set<string>();
  let changed = true;

  while (changed) {
    changed = false;
    for (const v of g.variables) {
      if (nullable.has(v)) continue;
      const prods = g.productions.get(v) || [];
      for (const prod of prods) {
        if (prod.length === 1 && prod[0] === EPSILON) {
          nullable.add(v);
          changed = true;
          break;
        }
        if (prod.every(s => nullable.has(s))) {
          nullable.add(v);
          changed = true;
          break;
        }
      }
    }
  }

  return nullable;
}
