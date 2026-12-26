import * as React from "react";
import { cn } from "@/lib/utils";

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn("min-h-36 w-full resize-y rounded-2xl border border-line bg-white px-4 py-3 text-base text-ink placeholder:text-muted/70 focus-visible:border-solar focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-solar/25", className)}
      {...props}
    />
  );
}
