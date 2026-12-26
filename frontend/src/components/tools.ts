import { FileSearch, ScanEye, ShieldCheck, type LucideIcon } from "lucide-react";

export interface Tool {
  href: string; title: string; description: string; cta: string; Icon: LucideIcon; tint: string; iconTint: string;
}

export const TOOLS: Tool[] = [
  {
    href: "/image-detector", title: "AI Image Detector", cta: "Analyze Image", Icon: ScanEye,
    description: "Analyze images for potential AI-generated content and suspicious visual patterns.",
    tint: "from-solar/25 to-white", iconTint: "bg-solar/30 text-amber-800",
  },
  {
    href: "/fact-checker", title: "AI Fact Checker", cta: "Check a Claim", Icon: FileSearch,
    description: "Investigate claims using relevant online sources and AI-powered evidence analysis.",
    tint: "from-sky/20 to-white", iconTint: "bg-sky/30 text-sky-900",
  },
  {
    href: "/website-checker", title: "Website Safety Checker", cta: "Check Website", Icon: ShieldCheck,
    description: "Inspect website addresses and check for known malicious-domain indicators.",
    tint: "from-cyan-soft/50 to-white", iconTint: "bg-cyan-soft text-cyan-900",
  },
];
