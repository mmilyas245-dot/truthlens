"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ImageUp, RotateCcw, ScanSearch, X } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Block, ErrorNotice, Limitations, ProcessingPanel } from "@/components/ToolUI";
import { analyzeImage, ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { ImageClassification, ImageResult } from "@/types/api";

type Phase = "idle" | "selected" | "processing" | "result" | "error";
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
const MAX_MB = Number(process.env.NEXT_PUBLIC_MAX_IMAGE_MB ?? 10);
const MESSAGES = ["Analyzing image...", "Examining image characteristics...", "Preparing your verification report..."];

const CLASS_INFO: Record<ImageClassification, { label: string; tone: BadgeTone }> = {
  likely_ai: { label: "Likely AI-generated", tone: "orange" },
  possible_manipulation: { label: "Possible manipulation", tone: "amber" },
  no_strong_indicators: { label: "No strong synthetic indicators detected", tone: "green" },
  inconclusive: { label: "Inconclusive", tone: "slate" },
};

function formatBytes(n: number) {
  return n > 1_048_576 ? `${(n / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

export function ImageDetector() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<ImageResult | null>(null);
  const [error, setError] = useState<{ message: string; requestId?: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [msgIndex, setMsgIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => {
    if (phase !== "processing") return;
    const t = setInterval(() => setMsgIndex((i) => i + 1), 2500);
    return () => clearInterval(t);
  }, [phase]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setFile(null); setPreview(null); setResult(null); setError(null); setPhase("idle"); setMsgIndex(0);
    if (inputRef.current) inputRef.current.value = "";
  }, []);

  const select = useCallback((f: File | undefined) => {
    if (!f) return;
    if (!ACCEPTED.includes(f.type)) {
      setError({ message: "Unsupported file type. Please choose a JPG, PNG or WebP image." }); setPhase("error"); return;
    }
    if (f.size > MAX_MB * 1024 * 1024) {
      setError({ message: `That image is larger than ${MAX_MB} MB. Please choose a smaller one.` }); setPhase("error"); return;
    }
    setFile(f); setPreview(URL.createObjectURL(f)); setResult(null); setError(null); setPhase("selected");
  }, []);

  const analyze = async () => {
    if (!file) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("processing"); setMsgIndex(0); setError(null);
    try {
      const res = await analyzeImage(file, controller.signal);
      setResult(res.result); setPhase("result");
    } catch (e) {
      if (controller.signal.aborted) return;
      const err = e instanceof ApiError ? e : null;
      setError({ message: err?.message ?? "Something went wrong. Please try again.", requestId: err?.requestId });
      setPhase("error");
    }
  };

  return (
    <div>
      <input
        ref={inputRef} type="file" accept={ACCEPTED.join(",")} className="sr-only" tabIndex={-1} aria-label="Choose an image"
        onChange={(e) => select(e.target.files?.[0])}
      />

      {(phase === "idle" || (phase === "error" && !file)) && (
        <div className="space-y-4">
          <div
            role="button" tabIndex={0} aria-label="Upload an image. Drag and drop or press Enter to browse."
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); inputRef.current?.click(); } }}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); select(e.dataTransfer.files?.[0]); }}
            className={cn(
              "flex cursor-pointer flex-col items-center rounded-3xl border-2 border-dashed bg-white px-6 py-14 text-center transition-colors",
              dragging ? "border-gold bg-solar/10" : "border-solar/60 hover:border-gold hover:bg-cream",
            )}
          >
            <span className="grid size-16 place-items-center rounded-2xl bg-solar/25 text-amber-800"><ImageUp className="size-8" /></span>
            <p className="mt-5 text-lg font-semibold">Drag and drop an image here</p>
            <p className="mt-1 text-sm text-muted">or</p>
            <Button type="button" variant="outline" className="mt-3" tabIndex={-1}>Browse files</Button>
            <p className="mt-5 text-xs text-muted">JPG, JPEG, PNG or WebP · up to {MAX_MB} MB</p>
          </div>
          {error && <ErrorNotice message={error.message} />}
        </div>
      )}

      {file && (phase === "selected" || phase === "error") && (
        <Card className="p-5 sm:p-6">
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Selected image preview" className="mx-auto max-h-96 w-auto max-w-full rounded-2xl border border-line object-contain" />
          )}
          <p className="mt-4 truncate text-center text-sm text-muted">{file.name} · {formatBytes(file.size)}</p>
          {error && <div className="mt-4"><ErrorNotice message={error.message} requestId={error.requestId} /></div>}
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <Button onClick={analyze} size="lg"><ScanSearch /> {error ? "Try again" : "Analyze Image"}</Button>
            <Button onClick={reset} variant="outline" size="lg"><X /> Remove image</Button>
          </div>
        </Card>
      )}

      {phase === "processing" && <ProcessingPanel messages={MESSAGES} index={msgIndex} />}

      {phase === "result" && result && (
        <Card className="p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row">
            {preview && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Analyzed image" className="h-36 w-36 shrink-0 rounded-2xl border border-line object-cover" />
            )}
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-muted">Classification</p>
              <Badge tone={CLASS_INFO[result.classification].tone} className="mt-2 px-4 py-1.5 text-base">
                {CLASS_INFO[result.classification].label}
              </Badge>
              <p className="mt-3 text-muted">{result.explanation}</p>
            </div>
          </div>

          {result.ai_score !== null && (
            <Block title="Model confidence">
              <div className="flex items-baseline justify-between text-sm">
                <span>Model score for “{result.model_label}”</span>
                <span className="text-2xl font-bold">{Math.round(result.ai_score * 100)}%</span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-line" role="presentation">
                <div className="h-full rounded-full bg-gradient-to-r from-solar to-gold" style={{ width: `${result.ai_score * 100}%` }} />
              </div>
              <p className="mt-2 text-xs text-muted">
                This is how confident the model is in its own label. It is not the probability that the image is fake.
                Model: {result.model_id}.
              </p>
            </Block>
          )}

          {result.indicators.length > 0 && (
            <Block title="Detected indicators">
              <ul className="list-disc space-y-1.5 pl-5 text-sm">{result.indicators.map((i) => <li key={i}>{i}</li>)}</ul>
            </Block>
          )}

          <Block title="Image & metadata">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
              <Meta k="Format" v={result.image.format} />
              <Meta k="Dimensions" v={`${result.image.width} × ${result.image.height}`} />
              <Meta k="Size" v={formatBytes(result.image.size_bytes)} />
              {Object.entries(result.metadata).map(([k, v]) => (
                <Meta key={k} k={k.replace(/_/g, " ")} v={String(v)} />
              ))}
            </dl>
          </Block>

          <Limitations items={result.limitations} />
          <Button onClick={reset} variant="outline" className="mt-6"><RotateCcw /> Analyze another image</Button>
        </Card>
      )}
    </div>
  );
}

function Meta({ k, v }: { k: string; v: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs capitalize text-muted">{k}</dt>
      <dd className="truncate font-medium">{v}</dd>
    </div>
  );
}
