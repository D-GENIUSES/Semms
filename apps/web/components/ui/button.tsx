import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "ui-button inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-control border border-transparent font-semibold leading-5 transition-[background-color,border-color,color,opacity] duration-150 disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary [&_svg]:size-[18px] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-brand-primary text-ink-inverse hover:bg-brand-primary-hover active:bg-brand-primary-hover",
        secondary: "bg-surface-tint text-brand-primary-hover hover:bg-surface-tint-hover active:bg-surface-tint-hover",
        outline: "border-line-control bg-surface-card text-ink hover:border-line-strong hover:bg-surface-hover",
        ghost: "text-ink-muted hover:bg-surface-page hover:text-ink",
        danger: "bg-danger text-ink-inverse hover:bg-danger-fill-hover",
        "danger-outline": "border border-danger bg-surface-card text-danger hover:bg-danger-bg",
        link: "h-auto min-h-0 px-0 text-brand-primary underline-offset-4 hover:underline",
      },
      size: {
        md: "min-h-12 px-5 py-2.5 text-base",
        sm: "min-h-11 px-3.5 py-2 text-sm",
        lg: "min-h-13 px-6 py-3 text-base",
        icon: "size-11 p-0",
      },
      block: { true: "w-full" },
    },
    compoundVariants: [{ variant: "link", className: "min-h-0 rounded-none border-0 px-0 py-1 shadow-none" }],
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, block, asChild, loading, disabled, children, type, ...props }, ref) => {
    if (asChild) {
      return (
        <Slot ref={ref} className={cn(buttonVariants({ variant, size, block }), loading && "loading-shape", (disabled || loading) && "pointer-events-none opacity-45", className)} aria-disabled={disabled || loading || undefined} aria-busy={loading || undefined} {...props}>
          {children}
        </Slot>
      );
    }
    return (
      <button
        ref={ref}
        type={type ?? "button"}
        className={cn(buttonVariants({ variant, size, block }), loading && "loading-shape", className)}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";
