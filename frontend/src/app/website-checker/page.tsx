import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { WebsiteChecker } from "@/components/WebsiteChecker";
import { PageHeader, ToolShell } from "@/components/ToolUI";

export const metadata: Metadata = { title: "Website Safety Checker", description: "Check website addresses for known security threats and suspicious characteristics." };

export default function Page() {
  return (
    <ToolShell>
      <PageHeader Icon={ShieldCheck} title="Website Safety Checker" description="Check website addresses for known security threats and suspicious characteristics." iconTint="bg-cyan-soft text-cyan-900" />
      <div className="mt-10"><WebsiteChecker /></div>
    </ToolShell>
  );
}
