import Image from "next/image";
import { cn } from "@/lib/utils";

/** Brand assets live in public/brand (sourced from assets/brand). */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    <Image
      src="/brand/semms-logo-mark.svg"
      alt={title ?? ""}
      aria-hidden={title ? undefined : true}
      width={36}
      height={36}
      unoptimized
      priority
      className={cn("logo-mark size-9", className)}
    />
  );
}

export function Logo({ className, compact, variant = "color" }: { className?: string; compact?: boolean; variant?: "color" | "white" }) {
  if (compact) {
    return (
      <span className={cn("inline-flex items-center", className)}>
        <LogoMark title="Senns" />
      </span>
    );
  }
  return (
    <Image
      src={variant === "white" ? "/brand/senns-logo-full-dark.svg" : "/brand/semms-logo-full.svg"}
      alt="Senns"
      width={112}
      height={36}
      unoptimized
      priority
      className={cn(variant === "color" && "logo-full", "h-9 w-auto", className)}
    />
  );
}
