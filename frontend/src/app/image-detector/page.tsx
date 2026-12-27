import type { Metadata } from "next";
import { ScanEye } from "lucide-react";
import { ImageDetector } from "@/components/ImageDetector";
import { PageHeader, ToolShell } from "@/components/ToolUI";

export const metadata: Metadata = { title: "AI Image Detector", description: "Image classification is currently unavailable because no detector is configured." };

export default function Page() {
  return (
    <ToolShell>
      <PageHeader Icon={ScanEye} title="AI Image Detector" description="Image classification is unavailable until a real, calibrated detector is configured." iconTint="bg-solar/30 text-amber-800" />
      <div className="mt-10"><ImageDetector /></div>
    </ToolShell>
  );
}

