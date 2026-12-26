import Link from "next/link";
import { ArrowRight, BadgeCheck, BookOpenCheck, Brain, EyeOff, Image as ImageIcon, KeyRound, Link2, Lock, MousePointerClick, Scale, Sparkles, Text, Upload } from "lucide-react";
import { Reveal } from "@/components/Reveal";
import { SunOrb } from "@/components/SunOrb";
import { TOOLS } from "@/components/tools";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STEPS = [
  { Icon: MousePointerClick, title: "Choose a verification tool", text: "Pick the image detector, the fact checker or the website safety checker." },
  { Icon: Upload, title: "Submit an image, claim, or website URL", text: "Upload a file, type a claim or paste a link. No account needed." },
  { Icon: BookOpenCheck, title: "Review the analysis and evidence", text: "Read the result, the sources behind it and the limits of the method." },
];

const WHY = [
  { Icon: Sparkles, title: "Easy to use", text: "Three focused tools, one clear report each." },
  { Icon: KeyRound, title: "No mandatory registration", text: "Open the site and start. There are no accounts." },
  { Icon: Brain, title: "AI-assisted analysis", text: "Models help read images and weigh evidence for you." },
  { Icon: BadgeCheck, title: "Evidence-based verification", text: "Fact checks cite real sources retrieved from search, never invented ones." },
  { Icon: Scale, title: "Transparent limitations", text: "Every result explains what it cannot tell you. We never claim 100% accuracy." },
  { Icon: Lock, title: "Privacy-conscious processing", text: "Images are analysed in memory and not kept; no history is stored." },
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-b from-cream to-white">
        <SunOrb />
        <div className="relative mx-auto max-w-4xl px-4 pb-24 pt-20 text-center sm:px-6 sm:pt-28">
          <p className="inline-flex items-center gap-2 rounded-full border border-solar/60 bg-white/80 px-4 py-1.5 text-sm font-medium backdrop-blur">
            <span className="size-2 rounded-full bg-gold" /> See Beyond the Content. Verify the Truth.
          </p>
          <h1 className="mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl">
            Don&apos;t Believe Everything You See. <span className="bg-gradient-to-r from-gold to-solar bg-clip-text text-transparent">Verify It.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted">
            TruthLens uses AI and trusted information sources to help you investigate images, verify claims, and identify
            potentially unsafe websites.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg"><Link href="/fact-checker">Start Verifying <ArrowRight /></Link></Button>
            <Button asChild size="lg" variant="outline"><Link href="/#tools">Explore Tools</Link></Button>
          </div>
          <ul className="mt-12 flex flex-wrap justify-center gap-3 text-sm text-muted">
            <li className="inline-flex items-center gap-2 rounded-full border border-line bg-white/80 px-4 py-2 backdrop-blur"><ImageIcon className="size-4 text-gold" /> Images</li>
            <li className="inline-flex items-center gap-2 rounded-full border border-line bg-white/80 px-4 py-2 backdrop-blur"><Text className="size-4 text-sky" /> Claims</li>
            <li className="inline-flex items-center gap-2 rounded-full border border-line bg-white/80 px-4 py-2 backdrop-blur"><Link2 className="size-4 text-gold" /> Websites</li>
          </ul>
        </div>
      </section>

      <section id="tools" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Everything You Need to Verify.</h2>
          <p className="mt-3 text-lg text-muted">Three powerful tools. One mission: a more informed internet.</p>
        </Reveal>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {TOOLS.map(({ href, title, description, cta, Icon, tint, iconTint }, i) => (
            <Reveal key={href} delay={i * 0.08}>
              <Link href={href} className={cn("group flex h-full flex-col rounded-3xl border border-line bg-gradient-to-b p-7 shadow-[0_8px_30px_-14px_rgba(23,32,51,.15)] transition-all duration-300 hover:-translate-y-1.5 hover:border-solar hover:shadow-[0_20px_40px_-18px_rgba(245,166,35,.5)]", tint)}>
                <span className={cn("grid size-14 place-items-center rounded-2xl", iconTint)}><Icon className="size-7" /></span>
                <h3 className="mt-6 text-xl font-bold">{title}</h3>
                <p className="mt-2 flex-1 leading-relaxed text-muted">{description}</p>
                <span className="mt-6 inline-flex items-center gap-2 font-semibold">{cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="bg-cream py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal className="text-center"><h2 className="text-3xl font-bold tracking-tight sm:text-4xl">How it works</h2></Reveal>
          <ol className="mt-12 grid gap-8 md:grid-cols-3">
            {STEPS.map(({ Icon, title, text }, i) => (
              <Reveal key={title} delay={i * 0.08}>
                <li className="relative rounded-3xl border border-line bg-white p-7">
                  <span className="absolute -top-4 left-7 grid size-8 place-items-center rounded-full bg-gradient-to-b from-solar to-gold text-sm font-bold">{i + 1}</span>
                  <Icon className="size-8 text-gold" />
                  <h3 className="mt-4 text-lg font-bold">{title}</h3>
                  <p className="mt-2 text-muted">{text}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Why TruthLens?</h2>
        </Reveal>
        <div className="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {WHY.map(({ Icon, title, text }, i) => (
            <Reveal key={title} delay={(i % 3) * 0.06}>
              <div className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-solar/25 text-amber-800"><Icon className="size-5" /></span>
                <div><h3 className="font-bold">{title}</h3><p className="mt-1 text-sm leading-relaxed text-muted">{text}</p></div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="px-4 pb-24 sm:px-6">
        <Reveal>
          <div className="mx-auto max-w-4xl rounded-[2rem] border border-solar/40 bg-gradient-to-br from-solar/15 via-white to-cyan-soft/40 p-8 sm:p-12">
            <div className="flex items-center gap-3"><EyeOff className="size-6 text-gold" /><h2 className="text-2xl font-bold sm:text-3xl">Privacy, plainly</h2></div>
            <ul className="mt-6 space-y-3 text-muted">
              <li>• No account is required, and TruthLens has no user database.</li>
              <li>• Uploaded images are processed in memory for the analysis and are not saved by TruthLens.</li>
              <li>• Claims and URLs you submit are sent to external providers (search, AI and threat-database services) to produce results.</li>
              <li>• Please avoid submitting sensitive personal information.</li>
            </ul>
            <Button asChild variant="outline" className="mt-7"><Link href="/privacy">Read the privacy policy</Link></Button>
          </div>
        </Reveal>
      </section>
    </>
  );
}
