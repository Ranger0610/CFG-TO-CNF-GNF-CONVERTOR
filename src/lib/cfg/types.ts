/**
 * Types for Context-Free Grammar (CFG) processing.
 * 
 * A CFG is defined as G = (V, T, P, S) where:
 * - V = set of variables (non-terminals)
 * - T = set of terminals
 * - P = set of production rules
 * - S = start symbol
 */

export type Grammar = {
  variables: string[];
  terminals: string[];
  productions: Map<string, string[][]>; // variable -> list of productions (each production is array of symbols)
  startSymbol: string;
};

export type ConversionStep = {
  title: string;
  description: string;
  grammar: Grammar;
};

export type ConversionResult = {
  steps: ConversionStep[];
  finalGrammar: Grammar;
};
