/**
 * Unit Production Removal Module
 * 
 * A unit production is of the form A → B (single variable on RHS).
 * 
 * Algorithm:
 * 1. Find all unit pairs: (A, B) such that A derives B using only unit productions
 * 2. For each unit pair (A, B), add all non-unit productions of B to A
 * 3. Remove all unit productions
 * 
 * Why needed: CNF requires A → BC or A → a. A → B violates this.
 */

import { Grammar, ConversionStep } from "./types";
import { cloneGrammar } from "./parser";

export function removeUnitProductions(grammar: Grammar): ConversionStep[] {
  const steps: ConversionStep[] = [];
  const g = cloneGrammar(grammar);

  // Find unit pairs using transitive closure
  const unitPairs: [string, string][] = [];
  
  for (const v of g.variables) {
    // BFS/DFS to find all variables reachable via unit productions
    const visited = new Set<string>([v]);
    const queue = [v];
    
    while (queue.length > 0) {
      const current = queue.shift()!;
      const prods = g.productions.get(current) || [];
      
      for (const prod of prods) {
        if (prod.length === 1 && g.variables.includes(prod[0]) && !visited.has(prod[0])) {
          visited.add(prod[0]);
          queue.push(prod[0]);
          unitPairs.push([v, prod[0]]);
        }
      }
    }
  }

  if (unitPairs.length === 0) {
    steps.push({
      title: "Unit Production Removal",
      description: "No unit productions found.",
      grammar: cloneGrammar(g),
    });
    return steps;
  }

  steps.push({
    title: "Identify Unit Pairs",
    description: `Unit pairs found: ${unitPairs.map(([a, b]) => `(${a}, ${b})`).join(", ")}`,
    grammar: cloneGrammar(g),
  });

  // Build new productions
  const newProds = new Map<string, string[][]>();

  for (const v of g.variables) {
    const nonUnitProds: string[][] = [];
    
    // Get own non-unit productions
    const ownProds = g.productions.get(v) || [];
    for (const prod of ownProds) {
      if (!(prod.length === 1 && g.variables.includes(prod[0]))) {
        addUnique(nonUnitProds, prod);
      }
    }

    // Get non-unit productions from unit-reachable variables
    const reachable = unitPairs.filter(([a]) => a === v).map(([, b]) => b);
    for (const b of reachable) {
      const bProds = g.productions.get(b) || [];
      for (const prod of bProds) {
        if (!(prod.length === 1 && g.variables.includes(prod[0]))) {
          addUnique(nonUnitProds, prod);
        }
      }
    }

    newProds.set(v, nonUnitProds);
  }

  g.productions = newProds;

  steps.push({
    title: "Remove Unit Productions",
    description: "Replaced unit productions with non-unit productions from reachable variables.",
    grammar: cloneGrammar(g),
  });

  return steps;
}

function addUnique(list: string[][], prod: string[]) {
  const key = prod.join(",");
  if (!list.some(p => p.join(",") === key)) {
    list.push(prod);
  }
}
