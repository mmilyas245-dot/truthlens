import type { Metadata } from "next";
import { ScanEye } from "lucide-react";
import { ImageDetector } from "@/components/ImageDetector";
import { PageHeader, ToolShell } from "@/components/ToolUI";

export const metadata: Metadata = { title: "AI Image Detector", description: "Discover whether an image may contain AI-generated characteristics." };

export default function Page() {
  return (
    <ToolShell>
      <PageHeader Icon={ScanEye} title="AI Image Detector" description="Discover whether an image may contain AI-generated characteristics." iconTint="bg-solar/30 text-amber-800" />
      <div className="mt-10"><ImageDetector /></div>
    </ToolShell>
  );
}
