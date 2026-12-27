import { ScanEye } from "lucide-react";
import { Card } from "@/components/ui/card";

export function ImageDetector() {
  return <Card className="p-7 sm:p-9">
    <span className="grid size-14 place-items-center rounded-2xl bg-solar/25 text-amber-800"><ScanEye className="size-7" /></span>
    <h2 className="mt-5 text-xl font-bold">Image detection is unavailable</h2>
    <p className="mt-2 max-w-2xl leading-relaxed text-muted">TruthLens does not currently have a calibrated image detection model connected. We will not label an image as AI-generated or show a confidence score without a real detector.</p>
  </Card>;
}

