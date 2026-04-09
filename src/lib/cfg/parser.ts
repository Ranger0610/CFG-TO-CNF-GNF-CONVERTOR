/**
 * CFG Parser Module
 * 
 * Parses user input grammar text into a structured Grammar object.
 * Input format: "S -> AB | a" (one rule per line, | separates alternatives)
 * 
 * Variables: uppercase letters (A-Z) optionally followed by digits/primes
 * Terminals: lowercase letters, digits, special symbols
 * Epsilon: represented as 'ε' or 'eps' or 'epsilon'
 */

import { Grammar } from "./types";

const EPSILON = "ε";

export function parseGrammar(input: string): Grammar {
  const lines = input.trim().split("\n").filter(l => l.trim().length > 0);
  const productions = new Map<string, string[][]>();
  const variables = new Set<string>();
  const terminals = new Set<string>();
  let startSymbol = "";

  for (const line of lines) {
    // Split on -> or →
    const parts = line.split(/\s*(?:->|→)\s*/);
    if (parts.length !== 2) continue;

    const variable = parts[0].trim();
    if (!startSymbol) startSymbol = variable;
    variables.add(variable);

    const alternatives = parts[1].split(/\s*\|\s*/);
    const prods: string[][] = [];

    for (const alt of alternatives) {
      const trimmed = alt.trim();
      if (trimmed === "ε" || trimmed === "eps" || trimmed === "epsilon" || trimmed === "e" || trimmed === "ϵ") {
        prods.push([EPSILON]);
      } else {
        // Tokenize: uppercase letters (possibly followed by digits/') are variables, rest are terminals
        const symbols = tokenize(trimmed);
        prods.push(symbols);
      }
    }

    const existing = productions.get(variable) || [];
    productions.set(variable, [...existing, ...prods]);
  }

  // Determine terminals (symbols that appear in productions but are not variables)
  for (const prods of productions.values()) {
    for (const prod of prods) {
      for (const sym of prod) {
        if (sym !== EPSILON && !variables.has(sym)) {
          terminals.add(sym);
        }
      }
    }
  }

  return {
    variables: Array.from(variables),
    terminals: Array.from(terminals),
    productions,
    startSymbol,
  };
}

function tokenize(s: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  while (i < s.length) {
    if (s[i] === " ") { i++; continue; }
    // Uppercase letter = start of a variable (may be followed by digits or ')
    if (s[i] >= "A" && s[i] <= "Z") {
      let token = s[i];
      i++;
      while (i < s.length && (s[i] >= "0" && s[i] <= "9" || s[i] === "'")) {
        token += s[i]; i++;
      }
      tokens.push(token);
    } else {
      tokens.push(s[i]);
      i++;
    }
  }
  return tokens;
}

export function cloneGrammar(g: Grammar): Grammar {
  const prods = new Map<string, string[][]>();
  for (const [k, v] of g.productions) {
    prods.set(k, v.map(p => [...p]));
  }
  return {
    variables: [...g.variables],
    terminals: [...g.terminals],
    productions: prods,
    startSymbol: g.startSymbol,
  };
}

export function grammarToString(g: Grammar): string {
  const lines: string[] = [];
  // Start symbol first
  const ordered = [g.startSymbol, ...g.variables.filter(v => v !== g.startSymbol)];
  for (const v of ordered) {
    const prods = g.productions.get(v);
    if (!prods || prods.length === 0) continue;
    const rhs = prods.map(p => p.join("")).join(" | ");
    lines.push(`${v} → ${rhs}`);
  }
  return lines.join("\n");
}
