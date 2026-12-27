import type { Metadata } from "next";
import { FileSearch } from "lucide-react";
import { FactChecker } from "@/components/FactChecker";
import { PageHeader, ToolShell } from "@/components/ToolUI";

export const metadata: Metadata = { title: "AI Fact Checker", description: "Get a Gemini-only assessment of a claim with clear uncertainty and limitations." };

export default function Page() {
  return (
    <ToolShell>
      <PageHeader Icon={FileSearch} title="AI Fact Checker" description="Get a Gemini assessment based on model knowledge. No live web search or independent source verification is performed." iconTint="bg-sky/30 text-sky-900" />
      <div className="mt-10"><FactChecker /></div>
    </ToolShell>
  );
}

