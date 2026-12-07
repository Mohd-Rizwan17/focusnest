import type { ReactNode } from "react";
import { Link } from "react-router-dom";

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  headline?: string;
  children: ReactNode;
}

export default function AuthLayout({
  title,
  subtitle,
  headline = "A quiet room, always open.",
  children,
}: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-brand-panel p-12 text-white lg:flex">
        <Link to="/" className="text-lg font-semibold">
          FocusNest
        </Link>
        <div>
          <p className="text-5xl font-bold leading-tight">{headline}</p>
          <p className="mt-3 text-lg">Sign in and keep your streak going.</p>
        </div>
        <span aria-hidden="true" />
      </aside>

      <section className="flex flex-col items-center justify-center gap-6 p-4 sm:p-8">
        <Link to="/" className="text-lg font-semibold lg:hidden">
          FocusNest
        </Link>
        <div className="w-full max-w-md rounded-card border border-line bg-card p-6 sm:p-8">
          <h1 className="text-2xl font-semibold">{title}</h1>
          {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </section>
    </div>
  );
}
