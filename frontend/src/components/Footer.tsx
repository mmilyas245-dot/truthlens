import Link from "next/link";
import { Logo } from "@/components/Logo";
import { TOOLS } from "@/components/tools";

export function Footer() {
  return (
    <footer className="border-t border-line bg-cream">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            TruthLens helps you investigate images, verify claims and spot potentially unsafe websites. It supports
            your judgement; it never replaces it.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold">Tools</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            {TOOLS.map((t) => (<li key={t.href}><Link className="hover:text-ink" href={t.href}>{t.title}</Link></li>))}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold">TruthLens</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            <li><Link className="hover:text-ink" href="/">Home</Link></li>
            <li><Link className="hover:text-ink" href="/about">About</Link></li>
            <li><Link className="hover:text-ink" href="/privacy">Privacy policy</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line py-5 text-center text-xs text-muted">
        © {new Date().getFullYear()} TruthLens. See Beyond the Content. Verify the Truth.
      </div>
    </footer>
  );
}
