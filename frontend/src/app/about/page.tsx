import type { Metadata } from "next";
import { LogoMark } from "@/components/Logo";
import { ToolShell } from "@/components/ToolUI";

export const metadata: Metadata = { title: "About", description: "Why TruthLens exists and what it can and cannot do." };

export default function AboutPage() {
  return (
    <ToolShell>
      <div className="text-center">
        <LogoMark className="mx-auto size-16" />
        <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">About TruthLens</h1>
        <p className="mt-3 text-lg text-muted">See Beyond the Content. Verify the Truth.</p>
      </div>
      <div className="mt-10 space-y-6 leading-relaxed text-muted [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink">
        <section><h2>Our mission</h2><p>TruthLens helps people assess claims with Gemini and inspect website address characteristics, while making the limits of those checks clear.</p></section>
        <section><h2>The sun</h2><p>The sun is our symbol for clarity and visibility: sunlight reveals what is really there. The small lens at its centre stands for looking closer before you believe or share.</p></section>
        <section><h2>How the tools work</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li><strong className="text-ink">AI Image Detector:</strong> unavailable until a real, calibrated image model is configured.</li>
            <li><strong className="text-ink">AI Fact Checker:</strong> Gemini assesses a claim from model knowledge. It does not search the web or provide verified citations.</li>
            <li><strong className="text-ink">Website URL Checker:</strong> inspects address characteristics and HTTPS only. No threat database is connected.</li>
          </ul>
        </section>
        <section><h2>Honest limits</h2><p>Gemini can be wrong or out of date, and URL heuristics cannot confirm whether a site is safe. Use TruthLens as one input to your own judgement.</p></section>
      </div>
    </ToolShell>
  );
}

