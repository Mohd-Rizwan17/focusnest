import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "focus" | "danger";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-action text-white hover:opacity-90",
  focus: "bg-focus text-white hover:opacity-90",
  secondary: "border border-line bg-card text-ink hover:bg-ground",
  ghost: "text-action hover:underline",
  danger: "border border-danger bg-card text-danger hover:bg-ground",
};

export const buttonClasses = (variant: ButtonVariant = "primary", fullWidth = false) =>
  [
    "inline-flex h-11 items-center justify-center gap-2 rounded-button px-4 text-base font-medium",
    "transition-colors disabled:cursor-not-allowed disabled:opacity-60",
    VARIANTS[variant],
    fullWidth ? "w-full" : "",
  ].join(" ");

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
  loadingText?: string;
  fullWidth?: boolean;
}

export default function Button({
  variant = "primary",
  loading = false,
  loadingText = "Please wait...",
  fullWidth = false,
  disabled,
  children,
  className,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading}
      className={`${buttonClasses(variant, fullWidth)} ${className ?? ""}`}
    >
      {loading ? loadingText : children}
    </button>
  );
}
