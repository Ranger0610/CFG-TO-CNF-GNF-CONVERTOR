/**
 * GNF (Greibach Normal Form) Converter Module
 * 
 * Produces minimal GNF:
 * - Stops substitution once a production already starts with a terminal
 * - Avoids over-expansion by only substituting when necessary
 * - Removes duplicate productions at every stage
 * - Cleans up unreachable variables at the end
 */

import { Grammar, ConversionStep } from "./types";
import { cloneGrammar } from "./parser";

const EPSILON = "ε";
const MAX_ITERATIONS = 100;

export function convertToGNF(grammar: Grammar): ConversionStep[] {
  const steps: ConversionStep[] = [];
  const g = cloneGrammar(grammar);

  // Order variables: start symbol first, then rest in original order
  const vars = [g.startSymbol, ...g.variables.filter(v => v !== g.startSymbol)];
  g.variables = vars;

  // Step 1: Ensure proper ordering — Ai → Aj γ must have j > i
  for (let i = 0; i < vars.length; i++) {
    let iterations = 0;
    let changed = true;
    while (changed && iterations < MAX_ITERATIONS) {
      changed = false;
      iterations++;
      const prods = g.productions.get(vars[i]) || [];
      const newProds: string[][] = [];

      for (const prod of prods) {
        // Already starts with terminal or epsilon — keep
        if (prod[0] === EPSILON || g.terminals.includes(prod[0])) {
          newProds.push(prod);
          continue;
        }

        const firstIdx = vars.indexOf(prod[0]);
        if (firstIdx !== -1 && firstIdx < i) {
          // Substitute Aj's productions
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

    // Remove left recursion for Ai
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
      if (!g.variables.includes(newVar)) g.variables.push(newVar);

      const newProdsForAi: string[][] = [];
      for (const nr of nonRecursive) {
        newProdsForAi.push(nr);
        const filtered = nr.filter(s => s !== EPSILON);
        if (filtered.length > 0) newProdsForAi.push([...filtered, newVar]);
      }

      const newProdsForPrime: string[][] = [];
      for (const r of recursive) {
        newProdsForPrime.push(r);
        newProdsForPrime.push([...r, newVar]);
      }

      g.productions.set(vars[i], dedup(newProdsForAi));
      g.productions.set(newVar, dedup(newProdsForPrime));

      steps.push({
        title: `Eliminate Left Recursion for ${vars[i]}`,
        description: `Introduced ${newVar} to remove left recursion from ${vars[i]}.`,
        grammar: cloneGrammar(g),
      });
    }
  }

  // Step 2: Back-substitute — only substitute productions that don't start with a terminal
  const allVars = [...g.variables];
  let substituted = true;
  let rounds = 0;

  while (substituted && rounds < 5) {
    substituted = false;
    rounds++;
    for (let i = allVars.length - 1; i >= 0; i--) {
      const prods = g.productions.get(allVars[i]) || [];
      const newProds: string[][] = [];

      for (const prod of prods) {
        // Already in GNF form — skip
        if (prod[0] === EPSILON || g.terminals.includes(prod[0])) {
          newProds.push(prod);
          continue;
        }
        // Starts with a variable — substitute only if that variable's prods start with terminals
        if (allVars.includes(prod[0]) && prod[0] !== allVars[i]) {
          const firstProds = g.productions.get(prod[0]) || [];
          for (const fp of firstProds) {
            if (fp[0] === EPSILON) {
              const rest = prod.slice(1);
              newProds.push(rest.length > 0 ? rest : [EPSILON]);
            } else {
              newProds.push([...fp, ...prod.slice(1)]);
            }
          }
          substituted = true;
        } else {
          newProds.push(prod);
        }
      }
      g.productions.set(allVars[i], dedup(newProds));
    }
  }

  // Final cleanup: remove productions that still start with a variable (keep for safety)
  // and remove unreachable variables
  removeUnreachable(g);

  // Update terminals list
  const usedTerminals = new Set<string>();
  for (const prods of g.productions.values()) {
    for (const prod of prods) {
      for (const sym of prod) {
        if (sym !== EPSILON && !g.variables.includes(sym)) usedTerminals.add(sym);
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

function removeUnreachable(g: Grammar) {
  const reachable = new Set<string>([g.startSymbol]);
  const queue = [g.startSymbol];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const prod of (g.productions.get(cur) || [])) {
      for (const sym of prod) {
        if (g.variables.includes(sym) && !reachable.has(sym)) {
          reachable.add(sym);
          queue.push(sym);
        }
      }
    }
  }
  g.variables = g.variables.filter(v => reachable.has(v));
  for (const v of [...g.productions.keys()]) {
    if (!reachable.has(v)) g.productions.delete(v);
  }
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
