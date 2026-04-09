import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { parseGrammar, grammarToString } from "@/lib/cfg/parser";
import { convertToCNFPipeline, convertToGNFPipeline } from "@/lib/cfg/converter";
import { ConversionResult } from "@/lib/cfg/types";
import { ArrowRight, BookOpen, CheckCircle2, Sparkles, AlertCircle } from "lucide-react";

const EXAMPLE_GRAMMAR = `S -> AB | a
A -> aA | b | ε
B -> bB | a`;

const Index = () => {
  const [input, setInput] = useState(EXAMPLE_GRAMMAR);
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [mode, setMode] = useState<"cnf" | "gnf" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleConvert = (targetMode: "cnf" | "gnf") => {
    try {
      setError(null);
      const grammar = parseGrammar(input);
      if (grammar.variables.length === 0) {
        setError("Please enter a valid grammar. Use format: S -> AB | a");
        return;
      }
      const res = targetMode === "cnf" 
        ? convertToCNFPipeline(grammar) 
        : convertToGNFPipeline(grammar);
      setResult(res);
      setMode(targetMode);
    } catch (e) {
      setError("Error parsing grammar. Please check the format.");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-primary p-2">
              <BookOpen className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">CFG to CNF / GNF Converter</h1>
              <p className="text-sm text-muted-foreground">
                Theory of Computation — Context-Free Grammar Transformations
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-8">
        {/* Input Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Input Grammar
            </CardTitle>
            <CardDescription>
              Enter your CFG productions (one per line). Use <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">→</code> or <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">-&gt;</code> for arrows, <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">|</code> for alternatives, and <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">ε</code> or <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">eps</code> for epsilon.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="S -> AB | a&#10;A -> aA | b&#10;B -> bB | a"
              className="font-mono text-base min-h-[140px] bg-muted/40"
              rows={6}
            />
            {error && (
              <div className="flex items-center gap-2 text-destructive text-sm">
                <AlertCircle className="h-4 w-4" />
                {error}
              </div>
            )}
            <div className="flex gap-3 flex-wrap">
              <Button onClick={() => handleConvert("cnf")} size="lg">
                Convert to CNF
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button onClick={() => handleConvert("gnf")} variant="secondary" size="lg">
                Convert to GNF
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Results */}
        {result && (
          <div className="space-y-6">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-semibold text-foreground">
                Step-by-Step Conversion to {mode === "cnf" ? "CNF" : "GNF"}
              </h2>
              <Badge variant="secondary">{result.steps.length} steps</Badge>
            </div>

            <div className="space-y-4">
              {result.steps.map((step, idx) => (
                <Card key={idx} className="overflow-hidden">
                  <CardHeader className="bg-muted/30 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                        {idx + 1}
                      </span>
                      <CardTitle className="text-base">{step.title}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-3">
                    <p className="text-sm text-muted-foreground">{step.description}</p>
                    <pre className="rounded-lg bg-muted/50 p-4 font-mono text-sm leading-relaxed overflow-x-auto border border-border">
                      {grammarToString(step.grammar)}
                    </pre>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Separator />

            {/* Final Result */}
            <Card className="border-2 border-accent">
              <CardHeader className="bg-accent/10">
                <CardTitle className="flex items-center gap-2 text-accent">
                  <CheckCircle2 className="h-5 w-5" />
                  Final {mode === "cnf" ? "CNF" : "GNF"} Grammar
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <pre className="rounded-lg bg-muted/50 p-4 font-mono text-sm leading-relaxed border border-border">
                  {grammarToString(result.finalGrammar)}
                </pre>
              </CardContent>
            </Card>

            {/* Info Cards */}
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    What is CNF?
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-foreground">
                  <p>Chomsky Normal Form requires all productions to be:</p>
                  <ul className="mt-2 list-disc pl-5 space-y-1">
                    <li><strong>A → BC</strong> (two non-terminals)</li>
                    <li><strong>A → a</strong> (single terminal)</li>
                    <li><strong>S → ε</strong> (only for start symbol)</li>
                  </ul>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    What is GNF?
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-foreground">
                  <p>Greibach Normal Form requires all productions to be:</p>
                  <ul className="mt-2 list-disc pl-5 space-y-1">
                    <li><strong>A → aα</strong> (terminal followed by variables)</li>
                    <li><strong>S → ε</strong> (only for start symbol)</li>
                  </ul>
                  <p className="mt-2">Useful for constructing PDA from CFG.</p>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-border bg-card mt-12">
        <div className="container mx-auto px-4 py-4 text-center text-sm text-muted-foreground">
          Theory of Computation — CFG to CNF/GNF Converter | Academic Project
        </div>
      </footer>
    </div>
  );
};

export default Index;
