import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const VARIANT_CLASS: Record<Variant, string> = {
  primary: "bg-teal text-[#08201e] hover:brightness-110 dark:text-[#06201d] font-medium",
  secondary: "bg-elev text-fg border border-line hover:bg-row-hover",
  ghost: "text-muted hover:text-fg hover:bg-row-hover",
  danger: "bg-danger text-white hover:brightness-110 font-medium",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export function Button({ variant = "secondary", className, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm shadow-soft transition disabled:cursor-not-allowed disabled:opacity-50",
        variant === "ghost" && "shadow-none",
        VARIANT_CLASS[variant],
        className,
      )}
      {...props}
    />
  );
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  "aria-label": string;
  tone?: "default" | "danger";
}

export function IconButton({ className, tone = "default", type = "button", ...props }: IconButtonProps) {
  return (
    <button
      type={type}
      title={props["aria-label"]}
      className={cn(
        "inline-flex size-7 items-center justify-center rounded-md text-muted transition hover:bg-row-hover disabled:opacity-40",
        tone === "danger" ? "hover:text-danger" : "hover:text-fg",
        className,
      )}
      {...props}
    />
  );
}
