import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={cn("size-9", className)}>
      <defs>
        <radialGradient id="tl-sun" cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#FFE27A" />
          <stop offset="1" stopColor="#F5A623" />
        </radialGradient>
      </defs>
      <g stroke="#F5A623" strokeWidth="3" strokeLinecap="round">
        <path d="M32 3v7M32 54v7M3 32h7M54 32h7M11.5 11.5l5 5M47.5 47.5l5 5M11.5 52.5l5-5M47.5 16.5l5-5" />
      </g>
      <circle cx="32" cy="32" r="16" fill="url(#tl-sun)" />
      <circle cx="32" cy="32" r="9" fill="#fff" fillOpacity=".9" />
      <circle cx="32" cy="32" r="4.5" fill="#67B7F7" />
      <circle cx="30" cy="30" r="1.6" fill="#fff" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="text-xl font-bold tracking-tight text-ink">
        Truth<span className="text-gold">Lens</span>
      </span>
    </span>
  );
}
