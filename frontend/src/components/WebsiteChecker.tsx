"use client";
import { useEffect, useRef, useState } from "react";
import { Eraser, ShieldCheck } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Block, ErrorNotice, Limitations, ProcessingPanel } from "@/components/ToolUI";
import { ApiError, checkWebsite } from "@/lib/api";
import type { WebsiteClassification, WebsiteResult } from "@/types/api";

const MESSAGES = ["Reading the address...", "Consulting the threat database...", "Preparing your safety report..."];
const CLASS_INFO: Record<WebsiteClassification, { label: string; tone: BadgeTone }> = {
  no_known_threat: { label: "No known threat detected", tone: "green" },
  suspicious: { label: "Suspicious indicators found", tone: "amber" },
  known_threat: { label: "Known threat detected", tone: "red" },
  inconclusive: { label: "Inconclusive", tone: "slate" },
};
const SEVERITY: Record<string, BadgeTone> = { low: "sky", medium: "amber", high: "red" };

export function WebsiteChecker() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [msgIndex, setMsgIndex] = useState(0);
  const [result, setResult] = useState<WebsiteResult | null>(null);
  const [error, setError] = useState<{ message: string; requestId?: string } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const value = url.trim();

  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setMsgIndex((i) => i + 1), 2000);
    return () => clearInterval(t);
  }, [loading]);

  const submit = async () => {
    if (!value || loading) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true); setMsgIndex(0); setError(null); setResult(null);
    try {
      setResult((await checkWebsite(value, controller.signal)).result);
    } catch (e) {
      if (controller.signal.aborted) return;
      const err = e instanceof ApiError ? e : null;
      setError({ message: err?.message ?? "Something went wrong. Please try again.", requestId: err?.requestId });
    } finally {
      setLoading(false);
    }
  };
  const clear = () => { abortRef.current?.abort(); setUrl(""); setResult(null); setError(null); setLoading(false); };

  return (
    <div>
      <Card className="p-5 sm:p-6">
        <label htmlFor="url" className="sr-only">Website address</label>
        <Input
          id="url" type="text" inputMode="url" autoComplete="off" spellCheck={false} value={url} maxLength={2048}
          onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
          placeholder="https://example.com"
        />
        <p className="mt-3 text-xs text-muted">
          Example:{" "}
          <button type="button" className="font-semibold underline decoration-gold underline-offset-2" onClick={() => setUrl("https://example.com")}>
            https://example.com
          </button>
          . TruthLens never opens the website; it only analyses the address.
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <Button size="lg" onClick={submit} disabled={!value || loading}><ShieldCheck /> Check Website</Button>
          <Button size="lg" variant="outline" onClick={clear} disabled={!url && !result && !error}><Eraser /> Clear</Button>
        </div>
      </Card>

      <div className="mt-6" aria-live="polite">
        {loading && <ProcessingPanel messages={MESSAGES} index={msgIndex} />}
        {error && !loading && <ErrorNotice message={error.message} requestId={error.requestId} onRetry={submit} />}
        {result && !loading && <WebsiteResultView r={result} />}
      </div>
    </div>
  );
}

function WebsiteResultView({ r }: { r: WebsiteResult }) {
  const info = CLASS_INFO[r.classification];
  const httpsTone: BadgeTone = r.https.is_https === true ? "sky" : r.https.is_https === false ? "amber" : "slate";
  return (
    <Card className="p-6 sm:p-8">
      <p className="text-sm font-semibold uppercase tracking-wide text-muted">Risk assessment</p>
      <Badge tone={info.tone} className="mt-2 px-4 py-1.5 text-base">{info.label}</Badge>
      <p className="mt-3 text-muted">{r.explanation}</p>
      <p className="mt-2 break-all text-xs text-muted">Analysed address: {r.normalized_url}</p>

      <Block title="HTTPS status">
        <Badge tone={httpsTone}>{r.https.is_https === true ? "HTTPS" : r.https.is_https === false ? "HTTP only" : "Unknown"}</Badge>
        <p className="mt-2 text-sm text-muted">{r.https.status}</p>
      </Block>

      <Block title="Domain information">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <Row k="Hostname" v={r.domain.hostname} />
          <Row k="Registered domain" v={r.domain.registered_domain ?? "—"} />
          <Row k="Subdomain" v={r.domain.subdomain ?? "none"} />
          <Row k="Domain ending" v={r.domain.suffix ? `.${r.domain.suffix}` : "—"} />
          <Row k="Raw IP address" v={r.domain.is_ip_address ? "yes" : "no"} />
          <Row k="Punycode (non-Latin letters)" v={r.domain.is_punycode ? "yes" : "no"} />
        </dl>
      </Block>

      <Block title="Known threat database">
        <p className="text-sm"><span className="font-semibold">{r.threat_check.provider}:</span> {r.threat_check.detail}</p>
        {r.threat_check.threat_types.length > 0 && (
          <p className="mt-1 text-sm text-rose-800">Listed as: {r.threat_check.threat_types.map((t) => t.replace(/_/g, " ").toLowerCase()).join(", ")}</p>
        )}
      </Block>

      <Block title="Suspicious URL characteristics">
        {r.indicators.length === 0 ? (
          <p className="text-sm text-muted">No suspicious characteristics found in the address itself.</p>
        ) : (
          <ul className="space-y-2.5">
            {r.indicators.map((i) => (
              <li key={i.code} className="flex items-start gap-3 text-sm">
                <Badge tone={SEVERITY[i.severity]} className="mt-0.5 capitalize">{i.severity}</Badge>
                <span>{i.description}</span>
              </li>
            ))}
          </ul>
        )}
      </Block>
      <Limitations items={r.limitations} />
    </Card>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted">{k}</dt>
      <dd className="break-all font-medium">{v}</dd>
    </div>
  );
}
