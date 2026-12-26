import type { Metadata } from "next";
import { FileSearch } from "lucide-react";
import { FactChecker } from "@/components/FactChecker";
import { PageHeader, ToolShell } from "@/components/ToolUI";

export const metadata: Metadata = { title: "AI Fact Checker", description: "Investigate online claims using relevant sources and AI-powered evidence analysis." };

export default function Page() {
  return (
    <ToolShell>
      <PageHeader Icon={FileSearch} title="AI Fact Checker" description="Investigate online claims using relevant sources and AI-powered evidence analysis." iconTint="bg-sky/30 text-sky-900" />
      <div className="mt-10"><FactChecker /></div>
    </ToolShell>
  );
}
