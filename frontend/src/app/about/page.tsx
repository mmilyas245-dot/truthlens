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
        <section><h2>Our mission</h2><p>TruthLens helps people investigate potentially AI-generated images, verify online claims and identify potentially unsafe websites through accessible verification tools.</p></section>
        <section><h2>The sun</h2><p>The sun is our symbol for clarity and visibility: sunlight reveals what is really there. The small lens at its centre stands for looking closer before you believe or share.</p></section>
        <section><h2>How the tools work</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li><strong className="text-ink">AI Image Detector:</strong> a pretrained image classifier plus a look at file metadata. It produces a probabilistic signal, never proof.</li>
            <li><strong className="text-ink">AI Fact Checker:</strong> searches the web, then an AI model compares the retrieved evidence with your claim. Every source shown comes from the search results.</li>
            <li><strong className="text-ink">Website Safety Checker:</strong> analyses the URL itself and checks Google Safe Browsing. TruthLens never opens the site.</li>
          </ul>
        </section>
        <section><h2>Honest limits</h2><p>No tool here is 100% accurate. Detectors miss new generators and can flag real photos; search results can be incomplete; a clean website result is not a guarantee of safety. Use TruthLens as one input to your own judgement.</p></section>
      </div>
    </ToolShell>
  );
}
