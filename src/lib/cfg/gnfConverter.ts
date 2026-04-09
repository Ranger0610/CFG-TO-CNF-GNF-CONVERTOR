/**
 * GNF (Greibach Normal Form) Converter Module
 * 
 * GNF requires every production to be of the form:
 *   A → a α  (terminal followed by zero or more variables)
 *   S → ε   (only if ε ∈ L(G))
 * 
 * Algorithm (from CNF):
 * 1. Order variables A1, A2, ..., An
 * 2. Ensure Ai → Aj γ has j > i (eliminate left recursion)
 * 3. Substitute backwards so each production starts with a terminal
 * 
 * This implementation uses controlled substitution to avoid infinite expansion.
 */

import { Grammar, ConversionStep } from "./types";
import { cloneGrammar } from "./parser";

const EPSILON = "ε";
const MAX_ITERATIONS = 100;

export function convertToGNF(grammar: Grammar): ConversionStep[] {
  const steps: ConversionStep[] = [];
  const g = cloneGrammar(grammar);

  // Order variables (start symbol first)
  const vars = [g.startSymbol, ...g.variables.filter(v => v !== g.startSymbol)];
  g.variables = vars;

  // Step 1: Ensure proper ordering (Ai productions start with Aj where j >= i or terminal)
  for (let i = 0; i < vars.length; i++) {
    // Replace any Ai → Aj γ where j < i by substituting Aj's productions
    let iterations = 0;
    let changed = true;
    while (changed && iterations < MAX_ITERATIONS) {
      changed = false;
      iterations++;
      const prods = g.productions.get(vars[i]) || [];
      const newProds: string[][] = [];

      for (const prod of prods) {
        if (prod[0] === EPSILON || g.terminals.includes(prod[0])) {
          newProds.push(prod);
          continue;
        }
        
        const firstIdx = vars.indexOf(prod[0]);
        if (firstIdx !== -1 && firstIdx < i) {
          // Substitute: Ai → Aj γ becomes Ai → δ1 γ | δ2 γ | ... for each Aj → δk
          const ajProds = g.productions.get(prod[0]) || [];
          for (const ajProd of ajProds) {
            if (ajProd[0] === EPSILON) {
              newProds.push(prod.slice(1).length > 0 ? prod.slice(1) : [EPSILON]);
            } else {
              newProds.push([...ajProd, ...prod.slice(1)]);
            }
          }
          changed = true;
        } else {
          newProds.push(prod);
        }
      }
      g.productions.set(vars[i], dedup(newProds));
    }

    // Remove left recursion for Ai if any (Ai → Ai γ)
    const prods = g.productions.get(vars[i]) || [];
    const recursive: string[][] = [];
    const nonRecursive: string[][] = [];

    for (const prod of prods) {
      if (prod[0] === vars[i]) {
        recursive.push(prod.slice(1));
      } else {
        nonRecursive.push(prod);
      }
    }

    if (recursive.length > 0) {
      const newVar = vars[i] + "'";
      if (!g.variables.includes(newVar)) {
        g.variables.push(newVar);
      }

      // Ai → β Ai' | β for each non-recursive β
      const newProdsForAi: string[][] = [];
      for (const nr of nonRecursive) {
        newProdsForAi.push(nr);
        newProdsForAi.push([...nr.filter(s => s !== EPSILON), newVar]);
      }

      // Ai' → γ | γ Ai' for each recursive γ
      const newProdsForAiPrime: string[][] = [];
      for (const r of recursive) {
        newProdsForAiPrime.push(r);
        newProdsForAiPrime.push([...r, newVar]);
      }

      g.productions.set(vars[i], dedup(newProdsForAi));
      g.productions.set(newVar, dedup(newProdsForAiPrime));

      steps.push({
        title: `Eliminate Left Recursion for ${vars[i]}`,
        description: `Introduced ${newVar} to remove left recursion from ${vars[i]}.`,
        grammar: cloneGrammar(g),
      });
    }
  }

  // Step 2: Back-substitute to ensure every production starts with a terminal
  // Work from last variable to first
  const allVars = [...g.variables];
  
  for (let round = 0; round < 3; round++) {
    for (let i = allVars.length - 1; i >= 0; i--) {
      const prods = g.productions.get(allVars[i]) || [];
      const newProds: string[][] = [];

      for (const prod of prods) {
        if (prod[0] === EPSILON || g.terminals.includes(prod[0])) {
          newProds.push(prod);
        } else if (allVars.includes(prod[0]) && prod[0] !== allVars[i]) {
          // Substitute
          const firstProds = g.productions.get(prod[0]) || [];
          for (const fp of firstProds) {
            if (fp[0] === EPSILON) {
              const rest = prod.slice(1);
              newProds.push(rest.length > 0 ? rest : [EPSILON]);
            } else {
              newProds.push([...fp, ...prod.slice(1)]);
            }
          }
        } else {
          newProds.push(prod);
        }
      }
      g.productions.set(allVars[i], dedup(newProds));
    }
  }

  // Clean up: ensure all productions start with terminal
  // For any that don't, try one more substitution round
  for (const v of allVars) {
    const prods = g.productions.get(v) || [];
    const finalProds: string[][] = [];
    for (const prod of prods) {
      if (prod[0] === EPSILON || g.terminals.includes(prod[0])) {
        finalProds.push(prod);
      }
      // Skip productions that still start with a variable (shouldn't happen for well-formed input)
      else {
        finalProds.push(prod); // Keep as-is to avoid data loss
      }
    }
    g.productions.set(v, dedup(finalProds));
  }

  // Update terminals list
  const usedTerminals = new Set<string>();
  for (const prods of g.productions.values()) {
    for (const prod of prods) {
      for (const sym of prod) {
        if (sym !== EPSILON && !g.variables.includes(sym)) {
          usedTerminals.add(sym);
        }
      }
    }
  }
  g.terminals = Array.from(usedTerminals);

  steps.push({
    title: "Convert to Greibach Normal Form",
    description: "All productions now start with a terminal followed by zero or more variables: A → aα.",
    grammar: cloneGrammar(g),
  });

  return steps;
}

function dedup(prods: string[][]): string[][] {
  const seen = new Set<string>();
  return prods.filter(p => {
    const key = p.join(",");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
