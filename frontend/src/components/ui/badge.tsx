import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold", {
  variants: {
    tone: {
      neutral: "border-line bg-cream text-ink",
      amber: "border-amber-300 bg-amber-50 text-amber-900",
      orange: "border-orange-300 bg-orange-50 text-orange-900",
      sky: "border-sky/50 bg-sky-50 text-sky-900",
      green: "border-emerald-300 bg-emerald-50 text-emerald-900",
      red: "border-rose-300 bg-rose-50 text-rose-900",
      slate: "border-slate-300 bg-slate-50 text-slate-800",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export type BadgeTone = NonNullable<VariantProps<typeof badgeVariants>["tone"]>;

export function Badge({ className, tone, ...props }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
