import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { WebsiteChecker } from "@/components/WebsiteChecker";
import { PageHeader, ToolShell } from "@/components/ToolUI";

export const metadata: Metadata = { title: "Website URL Checker", description: "Inspect URL structure and HTTPS use. No live threat database is connected." };

export default function Page() {
  return (
    <ToolShell>
      <PageHeader Icon={ShieldCheck} title="Website URL Checker" description="Inspect the address structure and HTTPS use. This heuristic cannot confirm that a site is safe." iconTint="bg-cyan-soft text-cyan-900" />
      <div className="mt-10"><WebsiteChecker /></div>
    </ToolShell>
  );
}

