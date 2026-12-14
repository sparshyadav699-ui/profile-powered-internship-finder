import { Link } from "@tanstack/react-router";
import { Briefcase, History, LayoutDashboard, ListChecks, Target, User } from "lucide-react";
import type { ReactNode } from "react";

const nav = [
  { to: "/profile", label: "Profile", icon: User },
  { to: "/search-mode", label: "Search mode", icon: Target },
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/results", label: "Results", icon: ListChecks },
  { to: "/history", label: "History", icon: History },
] as const;

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-bold text-foreground">
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
        <Briefcase className="size-4" />
      </span>
      Internship Finder
    </Link>
  );
}

export function AppShell({ title, subtitle, children, actions }: { title: string; subtitle?: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="min-h-screen bg-background md:grid md:grid-cols-[240px_1fr]">
      <aside className="hidden border-r bg-card p-5 md:block">
        <Logo />
        <nav className="mt-8 space-y-1">
          {nav.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              activeProps={{ className: "bg-secondary text-secondary-foreground" }}>
              <Icon className="size-4" />{label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="border-b bg-card px-4 py-3 md:hidden">
          <Logo />
          <nav className="mt-3 flex gap-1 overflow-x-auto">
            {nav.map(({ to, label }) => (
              <Link key={to} to={to} className="shrink-0 rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground"
                activeProps={{ className: "bg-secondary text-secondary-foreground" }}>{label}</Link>
            ))}
          </nav>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-8 md:px-8">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
              {subtitle && <p className="mt-1 text-muted-foreground">{subtitle}</p>}
            </div>
            {actions}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, children }: { icon: typeof User; title: string; text: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed bg-card px-6 py-14 text-center">
      <div className="mx-auto grid size-12 place-items-center rounded-full bg-secondary text-secondary-foreground"><Icon className="size-5" /></div>
      <h3 className="mt-4 font-semibold">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{text}</p>
      {children && <div className="mt-5 flex justify-center gap-2">{children}</div>}
    </div>
  );
}
