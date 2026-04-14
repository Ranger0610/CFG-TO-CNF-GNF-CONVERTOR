/**
 * CNF (Chomsky Normal Form) Converter Module
 * 
 * Produces minimal CNF:
 * - Only introduces terminal variables when actually needed (mixed productions)
 * - Reuses existing single-terminal productions instead of creating new variables
 * - Breaks long productions into minimal binary chains
 * - Deduplicates all productions
 * - Removes unreachable variables at the end
 */

import { Grammar, ConversionStep } from "./types";
import { cloneGrammar } from "./parser";

const EPSILON = "ε";

export function convertToCNF(grammar: Grammar): ConversionStep[] {
  const steps: ConversionStep[] = [];
  const g = cloneGrammar(grammar);

  // Step 1: Replace terminals in productions of length >= 2
  const terminalVarMap = new Map<string, string>();
  let varCounter = 1;

  // Check if any existing variable already serves as a terminal alias (V -> a only)
  for (const v of g.variables) {
    const prods = g.productions.get(v) || [];
    if (prods.length === 1 && prods[0].length === 1 && g.terminals.includes(prods[0][0])) {
      const t = prods[0][0];
      if (!terminalVarMap.has(t)) {
        terminalVarMap.set(t, v);
      }
    }
  }

  function getTerminalVar(terminal: string): string {
    if (terminalVarMap.has(terminal)) return terminalVarMap.get(terminal)!;
    let name = `T${varCounter++}`;
    while (g.variables.includes(name)) name = `T${varCounter++}`;
    terminalVarMap.set(terminal, name);
    g.variables.push(name);
    g.productions.set(name, [[terminal]]);
    return name;
  }

  let needsTermStep = false;
  for (const v of [...g.variables]) {
    const prods = g.productions.get(v) || [];
    const newProds: string[][] = [];
    for (const prod of prods) {
      if (prod.length <= 1) {
        newProds.push(prod);
        continue;
      }
      // Only replace terminals in productions with 2+ symbols
      let changed = false;
      const replaced = prod.map(sym => {
        if (g.terminals.includes(sym)) { changed = true; return getTerminalVar(sym); }
        return sym;
      });
      if (changed) needsTermStep = true;
      newProds.push(replaced);
    }
    g.productions.set(v, dedup(newProds));
  }

  if (needsTermStep) {
    const mappings = Array.from(terminalVarMap.entries())
      .filter(([, v]) => v.startsWith("T"))
      .map(([t, v]) => `${v} → ${t}`)
      .join(", ");
    if (mappings) {
      steps.push({
        title: "Replace Terminals in Mixed Productions",
        description: `Introduced new variables for terminals: ${mappings}`,
        grammar: cloneGrammar(g),
      });
    }
  }

  // Step 2: Break long productions into binary chains
  let chainCounter = 1;
  const originalVars = [...g.variables];
  let needsBreakStep = false;

  for (const v of originalVars) {
    const prods = g.productions.get(v) || [];
    const newProds: string[][] = [];

    for (const prod of prods) {
      if (prod.length <= 2) {
        newProds.push(prod);
        continue;
      }
      needsBreakStep = true;

      // Break A → B1 B2 ... Bn into binary chain
      let current = prod;
      const firstPair = [current[0]];
      let remainder = current.slice(1);

      // Build chain from right: last pair stays, rest get new vars
      let rightVar: string | null = null;
      // We need (n-2) new variables for n symbols
      const pairs: { newVar: string; left: string }[] = [];

      // Work from the end
      for (let i = current.length - 2; i >= 1; i--) {
        const newVar = `D${chainCounter++}`;
        g.variables.push(newVar);
        if (rightVar === null) {
          g.productions.set(newVar, [[current[i], current[i + 1]]]);
        } else {
          g.productions.set(newVar, [[current[i], rightVar]]);
        }
        rightVar = newVar;
      }
      newProds.push([current[0], rightVar!]);
    }
    g.productions.set(v, dedup(newProds));
  }

  // Clean up: remove unreachable variables
  removeUnreachable(g);

  steps.push({
    title: "Convert to Chomsky Normal Form",
    description: "All productions are now in CNF: A → BC or A → a.",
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
  // Update terminals
  const usedTerminals = new Set<string>();
  for (const prods of g.productions.values()) {
    for (const prod of prods) {
      for (const sym of prod) {
        if (sym !== EPSILON && !g.variables.includes(sym)) usedTerminals.add(sym);
      }
    }
  }
  g.terminals = Array.from(usedTerminals);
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
