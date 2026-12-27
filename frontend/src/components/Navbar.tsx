"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { TOOLS } from "@/components/tools";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getHealth } from "@/lib/api";

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const toolsRef = useRef<HTMLDivElement>(null);
  const [apiUp, setApiUp] = useState<boolean | null>(null);

  useEffect(() => { setOpen(false); setToolsOpen(false); }, [pathname]);
  useEffect(() => {
    const check = () => { void getHealth().then(setApiUp); };
    check();
    const timer = window.setInterval(check, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!toolsRef.current?.contains(e.target as Node)) setToolsOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setToolsOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, []);

  const link = (href: string) =>
    cn("rounded-full px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-ink",
       pathname === href && "text-ink");

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white/80 backdrop-blur-md">
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" aria-label="TruthLens home" className="rounded-lg"><Logo /></Link>

        <div className="hidden items-center gap-1 md:flex">
          <Link href="/" className={link("/")}>Home</Link>
          <div className="relative" ref={toolsRef}>
            <button
              type="button" aria-expanded={toolsOpen} aria-haspopup="true" onClick={() => setToolsOpen((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm font-medium text-muted hover:text-ink"
            >
              Tools <ChevronDown className={cn("size-4 transition-transform", toolsOpen && "rotate-180")} />
            </button>
            {toolsOpen && (
              <div className="absolute left-0 top-full mt-2 w-72 rounded-2xl border border-line bg-white p-2 shadow-xl">
                {TOOLS.map(({ href, title, Icon, iconTint }) => (
                  <Link key={href} href={href} className="flex items-center gap-3 rounded-xl p-3 hover:bg-cream">
                    <span className={cn("grid size-9 place-items-center rounded-lg", iconTint)}><Icon className="size-5" /></span>
                    <span className="text-sm font-semibold">{title}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <Link href="/about" className={link("/about")}>About</Link>
          <Link href="/privacy" className={link("/privacy")}>Privacy</Link>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 text-xs text-muted sm:inline-flex" aria-live="polite">
            <span className={cn("size-2 rounded-full", apiUp === null ? "bg-slate-300" : apiUp ? "bg-emerald-500" : "bg-rose-500")} />
            {apiUp === null ? "API checking" : apiUp ? "API online" : "API offline"}
          </span>
          <Button asChild size="sm" className="hidden sm:inline-flex"><Link href="/#tools">Explore Tools</Link></Button>
          <button
            type="button" className="grid size-11 place-items-center rounded-full hover:bg-cream md:hidden"
            aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="border-t border-line bg-white px-4 pb-5 pt-3 md:hidden">
          <div className="flex flex-col">
            <Link href="/" className="rounded-xl px-3 py-3 font-medium">Home</Link>
            {TOOLS.map(({ href, title }) => (
              <Link key={href} href={href} className="rounded-xl px-3 py-3 font-medium text-muted">{title}</Link>
            ))}
            <Link href="/about" className="rounded-xl px-3 py-3 font-medium">About</Link>
            <Link href="/privacy" className="rounded-xl px-3 py-3 font-medium">Privacy</Link>
            <Button asChild className="mt-3"><Link href="/#tools">Explore Tools</Link></Button>
          </div>
        </div>
      )}
    </header>
  );
}

