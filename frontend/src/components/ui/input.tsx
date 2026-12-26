import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn("h-12 w-full rounded-2xl border border-line bg-white px-4 text-base text-ink placeholder:text-muted/70 focus-visible:border-solar focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-solar/25", className)}
      {...props}
    />
  );
}
