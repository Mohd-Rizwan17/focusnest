import type { ReactNode } from "react";

interface AlertProps {
  variant: "error" | "success";
  children: ReactNode;
}

const STYLES = {
  error: "border border-danger bg-card text-danger",
  success: "bg-focus-tint text-focus-tint-text",
};

export default function Alert({ variant, children }: AlertProps) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`rounded-button px-3 py-2 text-sm ${STYLES[variant]}`}
    >
      {children}
    </div>
  );
}
