import type { LucideIcon } from "lucide-react";
import { AlertTriangle, ExternalLink, Info } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { SolarLoader } from "@/components/SolarLoader";
import { cn } from "@/lib/utils";

export function PageHeader({ Icon, title, description, iconTint }: { Icon: LucideIcon; title: string; description: string; iconTint: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <span className={cn("mx-auto grid size-14 place-items-center rounded-2xl", iconTint)}><Icon className="size-7" /></span>
      <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-3 text-lg text-muted">{description}</p>
    </div>
  );
}

export function ToolShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-cream via-white to-white">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-[-14rem] h-[30rem] w-[30rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,226,122,.55),rgba(255,255,255,0)_70%)]" />
      <div className="relative mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">{children}</div>
    </div>
  );
}

export function ProcessingPanel({ messages, index }: { messages: string[]; index: number }) {
  return (
    <Card className="flex flex-col items-center px-6 py-14 text-center" role="status" aria-live="polite">
      <SolarLoader />
      <p className="mt-5 text-lg font-semibold">{messages[index % messages.length]}</p>
      <p className="mt-1 text-sm text-muted">This can take a few seconds.</p>
    </Card>
  );
}

export function ErrorNotice({ message, onRetry, requestId }: { message: string; onRetry?: () => void; requestId?: string }) {
  return (
    <div role="alert" className="flex gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-900">
      <AlertTriangle className="mt-0.5 size-5 shrink-0" />
      <div className="text-sm">
        <p className="font-semibold">{message}</p>
        {requestId && <p className="mt-1 text-xs opacity-70">Reference: {requestId}</p>}
        {onRetry && (
          <button type="button" onClick={onRetry} className="mt-2 font-semibold underline underline-offset-2">Try again</button>
        )}
      </div>
    </div>
  );
}

export function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-7">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">{title}</h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function Limitations({ items }: { items: string[] }) {
  return (
    <div className="mt-7 rounded-2xl border border-line bg-cream p-4">
      <p className="flex items-center gap-2 text-sm font-semibold"><Info className="size-4 text-gold" /> Limitations</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">{items.map((l) => <li key={l}>{l}</li>)}</ul>
    </div>
  );
}

export function ExternalLinkText({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 font-semibold text-ink underline decoration-gold decoration-2 underline-offset-4 hover:text-gold">
      {children}<ExternalLink className="size-3.5" />
    </a>
  );
}
