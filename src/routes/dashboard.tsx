import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertCircle, Loader2, Search, SearchX } from "lucide-react";
import { useState } from "react";
import { AppShell, EmptyState } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { profileCompleteness, useAppStore } from "@/lib/app-store";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Search dashboard — Internship Finder" }, { name: "description", content: "Run internship searches and follow their progress." }, { property: "og:title", content: "Search dashboard — Internship Finder" }, { property: "og:description", content: "Run internship searches and follow their progress." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Dashboard,
});

const modeLabel = { discover: "Discover for me", targets: "My target companies", hybrid: "Hybrid search" };
const steps = ["Reading your profile", "Checking search settings", "Connecting to search service"];

function Dashboard() {
  const { profile, search } = useAppStore();
  const pct = profileCompleteness(profile);
  const [status, setStatus] = useState<"idle" | "running" | "unavailable">("idle");
  const [step, setStep] = useState(0);
  const ready = profile.skills.length > 0;

  const run = () => {
    setStatus("running"); setStep(0);
    steps.forEach((_, i) => setTimeout(() => setStep(i + 1), (i + 1) * 700));
    setTimeout(() => setStatus("unavailable"), steps.length * 700 + 300);
  };

  return (
    <AppShell title="Search dashboard" subtitle="Run a search based on your profile and search mode."
      actions={<Button size="lg" onClick={run} disabled={!ready || status === "running"}>
        {status === "running" ? <Loader2 className="animate-spin" /> : <Search />} Search internships</Button>}>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">Profile completeness</p>
          <p className="mt-1 text-2xl font-bold">{pct}%</p>
          <Progress value={pct} className="mt-3" />
          <Link to="/profile" className="mt-3 inline-block text-sm font-medium text-primary">Edit profile</Link>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">Search mode</p>
          <p className="mt-1 text-lg font-semibold">{modeLabel[search.mode]}</p>
          <p className="mt-1 text-sm text-muted-foreground">{search.targets.length > 0 ? search.targets.length + " target(s)" : "No targets"}</p>
          <Link to="/search-mode" className="mt-3 inline-block text-sm font-medium text-primary">Change mode</Link>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">Skills on profile</p>
          <p className="mt-1 text-2xl font-bold">{profile.skills.length}</p>
          <p className="mt-1 truncate text-sm text-muted-foreground">{profile.skills.join(", ") || "None added yet"}</p>
        </div>
      </div>

      <h2 className="mb-3 mt-10 font-semibold">Search progress</h2>
      <div className="rounded-xl border bg-card p-6">
        {status === "idle" && <p className="text-sm text-muted-foreground">{ready ? "Press Search internships to start." : "Add at least one skill to your profile before searching."}</p>}
        {status !== "idle" && (
          <ol className="space-y-3">
            {steps.map((s, i) => (
              <li key={s} className="flex items-center gap-3 text-sm">
                {status === "unavailable" && i === steps.length - 1 ? <AlertCircle className="size-4 text-warning" />
                  : step > i ? <span className="size-4 rounded-full bg-success" /> : step === i ? <Loader2 className="size-4 animate-spin text-primary" /> : <span className="size-4 rounded-full border" />}
                <span className={step >= i ? "" : "text-muted-foreground"}>{s}</span>
              </li>
            ))}
          </ol>
        )}
        {status === "unavailable" && (
          <p className="mt-4 rounded-lg bg-muted p-3 text-sm text-muted-foreground">Live search isn't connected yet. Results will appear here once the search service is set up.</p>
        )}
      </div>

      <h2 className="mb-3 mt-10 font-semibold">Results</h2>
      <EmptyState icon={SearchX} title="No results yet" text="Internships found by a search will show here. Nothing is shown until real data is connected.">
        <Button asChild variant="outline"><Link to="/results">Open results page</Link></Button>
      </EmptyState>
    </AppShell>
  );
}
