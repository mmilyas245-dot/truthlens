"use client";
import { useEffect, useRef, useState } from "react";
import { Eraser, Search } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Block, ErrorNotice, Limitations, ProcessingPanel } from "@/components/ToolUI";
import { ApiError, checkClaim } from "@/lib/api";
import type { FactResult, Verdict } from "@/types/api";

const EXAMPLES = [
  "The Great Wall of China is visible from space with the naked eye.",
  "Humans only use 10% of their brains.",
  "Lightning never strikes the same place twice.",
];
const MESSAGES = ["Checking available evidence...", "Preparing the assessment...", "Finalizing the result..."];
const MAX = 1000;

const VERDICTS: Record<Verdict, { label: string; tone: BadgeTone }> = {
  supported: { label: "Supported", tone: "green" },
  contradicted: { label: "Contradicted", tone: "red" },
  misleading: { label: "Misleading", tone: "amber" },
  insufficient_evidence: { label: "Insufficient evidence", tone: "slate" },
};
const STRENGTH = { low: "Low", moderate: "Moderate", strong: "Strong" } as const;

export function FactChecker() {
  const [claim, setClaim] = useState("");
  const [loading, setLoading] = useState(false);
  const [msgIndex, setMsgIndex] = useState(0);
  const [result, setResult] = useState<FactResult | null>(null);
  const [error, setError] = useState<{ message: string; requestId?: string } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const trimmed = claim.trim();

  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setMsgIndex((i) => i + 1), 2500);
    return () => clearInterval(t);
  }, [loading]);

  const submit = async () => {
    if (trimmed.length < 10 || loading) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true); setMsgIndex(0); setError(null); setResult(null);
    try {
      setResult((await checkClaim(trimmed, controller.signal)).result);
    } catch (e) {
      if (controller.signal.aborted) return;
      const err = e instanceof ApiError ? e : null;
      setError({ message: err?.message ?? "Something went wrong. Please try again.", requestId: err?.requestId });
    } finally {
      setLoading(false);
    }
  };

  const clear = () => { abortRef.current?.abort(); setClaim(""); setResult(null); setError(null); setLoading(false); };

  return (
    <div>
      <Card className="p-5 sm:p-6">
        <label htmlFor="claim" className="sr-only">Claim to investigate</label>
        <Textarea
          id="claim" value={claim} maxLength={MAX} onChange={(e) => setClaim(e.target.value)}
          placeholder="Enter a news headline, statement, or claim you want to investigate..."
        />
        <div className="mt-1 text-right text-xs text-muted">{claim.length}/{MAX}</div>
        <div className="mt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Try an example</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <button key={ex} type="button" onClick={() => setClaim(ex)}
                className="rounded-full border border-line bg-cream px-3 py-1.5 text-left text-xs text-ink transition-colors hover:border-solar hover:bg-solar/15">
                {ex}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <Button size="lg" onClick={submit} disabled={trimmed.length < 10 || loading}><Search /> Verify Claim</Button>
          <Button size="lg" variant="outline" onClick={clear} disabled={!claim && !result && !error}><Eraser /> Clear</Button>
        </div>
        {trimmed.length > 0 && trimmed.length < 10 && <p className="mt-3 text-xs text-muted">Please enter at least 10 characters.</p>}
      </Card>

      <div className="mt-6" aria-live="polite">
        {loading && <ProcessingPanel messages={MESSAGES} index={msgIndex} />}
        {error && !loading && <ErrorNotice message={error.message} requestId={error.requestId} onRetry={submit} />}
        {result && !loading && <FactResultView result={result} />}
      </div>
    </div>
  );
}

function FactResultView({ result }: { result: FactResult }) {
  const v = VERDICTS[result.verdict];
  return (
    <Card className="p-6 sm:p-8">
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone={v.tone} className="px-4 py-1.5 text-base">{v.label}</Badge>
        <Badge tone="neutral">Confidence: {STRENGTH[result.confidence]}</Badge>
      </div>

      <Block title="AI interpretation">
        <p>{result.explanation}</p>
        <p className="mt-2 text-xs text-muted">
          {result.analysis_basis}
        </p>
      </Block>

      <Block title="What this means"><p>{result.analysis_basis} Treat this as an assessment, not a guarantee; review any linked pages yourself.</p></Block>
      {(result.sources?.length ?? 0) > 0 && (
        <Block title="Sources used">
          <ul className="space-y-3">
            {result.sources?.map((source, index) => (
              <li key={`${source.url}-${index}`}>
                <a href={source.url} target="_blank" rel="noreferrer" className="font-semibold text-solar underline">
                  {source.title}
                </a>
                <p className="mt-1 text-sm">{source.stance === "supporting" ? "Supporting" : "Contradicting"}: {source.note}</p>
              </li>
            ))}
          </ul>
        </Block>
      )}
      <Limitations items={result.limitations} />
    </Card>
  );
}
