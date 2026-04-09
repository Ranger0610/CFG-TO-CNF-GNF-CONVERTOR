/**
 * CNF (Chomsky Normal Form) Converter Module
 * 
 * CNF requires every production to be of the form:
 *   A → BC  (two variables)
 *   A → a   (single terminal)
 *   S → ε   (only if ε ∈ L(G), and S doesn't appear on RHS)
 * 
 * Algorithm (after epsilon/unit/useless removal):
 * 1. Replace terminals in mixed productions with new variables (e.g., Ta for 'a')
 * 2. Break productions with >2 symbols into chains of binary productions
 */

import { Grammar, ConversionStep } from "./types";
import { cloneGrammar } from "./parser";

const EPSILON = "ε";

export function convertToCNF(grammar: Grammar): ConversionStep[] {
  const steps: ConversionStep[] = [];
  const g = cloneGrammar(grammar);
  
  // Step 1: Replace terminals in productions of length >= 2
  const terminalVarMap = new Map<string, string>(); // terminal -> new variable name
  let varCounter = 1;

  function getTerminalVar(terminal: string): string {
    if (terminalVarMap.has(terminal)) return terminalVarMap.get(terminal)!;
    let finalName = `T${varCounter++}`;
    while (g.variables.includes(finalName)) {
      finalName = `T${varCounter++}`;
    }
    terminalVarMap.set(terminal, finalName);
    g.variables.push(finalName);
    g.productions.set(finalName, [[terminal]]);
    return finalName;
  }

  for (const v of [...g.variables]) {
    const prods = g.productions.get(v) || [];
    const newProds: string[][] = [];

    for (const prod of prods) {
      if (prod.length === 1) {
        newProds.push(prod); // A → a or A → ε is fine
        continue;
      }

      // Replace terminals with terminal variables
      const replaced = prod.map(sym => {
        if (g.terminals.includes(sym)) return getTerminalVar(sym);
        return sym;
      });
      newProds.push(replaced);
    }
    g.productions.set(v, newProds);
  }

  if (terminalVarMap.size > 0) {
    const mappings = Array.from(terminalVarMap.entries())
      .map(([t, v]) => `${v} → ${t}`)
      .join(", ");
    steps.push({
      title: "Replace Terminals in Mixed Productions",
      description: `Introduced new variables for terminals: ${mappings}`,
      grammar: cloneGrammar(g),
    });
  }

  // Step 2: Break long productions into binary
  let chainCounter = 1;
  const originalVars = [...g.variables];

  for (const v of originalVars) {
    const prods = g.productions.get(v) || [];
    const newProds: string[][] = [];

    for (const prod of prods) {
      if (prod.length <= 2) {
        newProds.push(prod);
        continue;
      }

      // Break A → B1 B2 B3 ... Bn into chain
      let current = v;
      const symbols = [...prod];
      
      const chainProds: { variable: string; production: string[] }[] = [];
      
      for (let i = 0; i < symbols.length - 2; i++) {
        const newVar = `D${chainCounter++}`;
        g.variables.push(newVar);
        
        if (i === 0) {
          chainProds.push({ variable: current, production: [symbols[i], newVar] });
        } else {
          chainProds.push({ variable: current, production: [symbols[i], newVar] });
        }
        current = newVar;
      }
      
      // Last two symbols
      g.productions.set(current, [[symbols[symbols.length - 2], symbols[symbols.length - 1]]]);

      if (chainProds.length > 0) {
        // First one replaces original
        newProds.push(chainProds[0].production);
        // Rest are new variables
        for (let i = 1; i < chainProds.length; i++) {
          g.productions.set(chainProds[i].variable, [chainProds[i].production]);
        }
      }
    }
    g.productions.set(v, newProds);
  }

  steps.push({
    title: "Convert to Chomsky Normal Form",
    description: "All productions are now in CNF form: A → BC or A → a.",
    grammar: cloneGrammar(g),
  });

  return steps;
}
