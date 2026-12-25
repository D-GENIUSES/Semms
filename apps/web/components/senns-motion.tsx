"use client";

import { type CSSProperties, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * The Senns S in motion. Each file is a self-contained animated SVG, so it plays without JavaScript.
 * "loading" and "look" repeat. "streak" plays once and rests on the logo.
 * People who turn motion off see the still logo. In dark mode app/dark.css shows the matching "-dark" file.
 */
export function SennsMotion({ name, className }: { name: "loading" | "look" | "streak"; className?: string }) {
  // A cached one-shot can appear already finished, so give each showing its own address.
  const [run] = useState(() => (name === "streak" ? `?run=${Date.now()}` : ""));
  const dark = { "--logo-motion-dark": `url("/brand/motion/senns-${name}-dark.svg${run}")` } as CSSProperties;
  return (
    <picture aria-hidden="true">
      <source media="(prefers-reduced-motion: reduce)" srcSet="/brand/motion/senns-still.svg" />
      {/* eslint-disable-next-line @next/next/no-img-element -- next/image does not optimise animated SVG. */}
      <img src={`/brand/motion/senns-${name}.svg${run}`} alt="" width={160} height={160} decoding="async" style={dark} className={cn("logo-motion mx-auto block size-40", className)} />
    </picture>
  );
}
