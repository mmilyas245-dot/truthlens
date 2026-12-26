import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-3xl border border-line bg-white shadow-[0_8px_30px_-12px_rgba(23,32,51,.12)]", className)} {...props} />;
}
