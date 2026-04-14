/**
 * Useless Symbol Removal Module
 * 
 * Phase 1: Remove non-generating symbols (can't derive terminal strings)
 * Phase 2: Remove unreachable symbols (can't be reached from start)
 * Also removes duplicate productions throughout.
 */

import { Grammar, ConversionStep } from "./types";
import { cloneGrammar } from "./parser";

const EPSILON = "ε";

export function removeUselessSymbols(grammar: Grammar): ConversionStep[] {
  const steps: ConversionStep[] = [];
  let g = cloneGrammar(grammar);

  // Phase 1: Find generating symbols
  const generating = new Set<string>(g.terminals);
  generating.add(EPSILON);
  let changed = true;

  while (changed) {
    changed = false;
    for (const v of g.variables) {
      if (generating.has(v)) continue;
      const prods = g.productions.get(v) || [];
      for (const prod of prods) {
        if (prod.every(s => generating.has(s))) {
          generating.add(v);
          changed = true;
          break;
        }
      }
    }
  }

  const nonGenerating = g.variables.filter(v => !generating.has(v));

  if (nonGenerating.length > 0) {
    g.variables = g.variables.filter(v => generating.has(v));
    const newProds = new Map<string, string[][]>();
    for (const v of g.variables) {
      const prods = (g.productions.get(v) || []).filter(
        p => p.every(s => generating.has(s))
      );
      if (prods.length > 0) newProds.set(v, dedup(prods));
    }
    g.productions = newProds;

    steps.push({
      title: "Remove Non-Generating Symbols",
      description: `Non-generating symbols removed: {${nonGenerating.join(", ")}}`,
      grammar: cloneGrammar(g),
    });
  }

  // Phase 2: Find reachable symbols
  const reachable = new Set<string>([g.startSymbol]);
  const queue = [g.startSymbol];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const prods = g.productions.get(current) || [];
    for (const prod of prods) {
      for (const sym of prod) {
        if (!reachable.has(sym)) {
          reachable.add(sym);
          if (g.variables.includes(sym)) queue.push(sym);
        }
      }
    }
  }

  const unreachable = g.variables.filter(v => !reachable.has(v));

  if (unreachable.length > 0) {
    g.variables = g.variables.filter(v => reachable.has(v));
    for (const v of unreachable) g.productions.delete(v);
    g.terminals = g.terminals.filter(t => reachable.has(t));

    steps.push({
      title: "Remove Unreachable Symbols",
      description: `Unreachable symbols removed: {${unreachable.join(", ")}}`,
      grammar: cloneGrammar(g),
    });
  }

  if (nonGenerating.length === 0 && unreachable.length === 0) {
    steps.push({
      title: "Useless Symbol Removal",
      description: "No useless symbols found. All symbols are generating and reachable.",
      grammar: cloneGrammar(g),
    });
  }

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
