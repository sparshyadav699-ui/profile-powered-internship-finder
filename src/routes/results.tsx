import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, CalendarClock, Clock, ExternalLink, Inbox, MapPin, Wallet } from "lucide-react";
import { AppShell, EmptyState } from "@/components/app/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppStore, type Internship } from "@/lib/app-store";

export const Route = createFileRoute("/results")({
  head: () => ({ meta: [{ title: "Internship results — Internship Finder" }, { name: "description", content: "Matched internships with scores, skills and sources." }, { property: "og:title", content: "Internship results — Internship Finder" }, { property: "og:description", content: "Matched internships with scores, skills and sources." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Results,
});

function ResultCard({ r }: { r: Internship }) {
  return (
    <article className="rounded-xl border bg-card p-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-4">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{r.company}</p>
          <h3 className="truncate text-lg font-semibold">{r.title}</h3>
        </div>
        <div className="shrink-0 rounded-lg bg-secondary px-3 py-2 text-center">
          <p className="text-xl font-bold text-secondary-foreground">{r.matchScore}%</p><p className="text-xs text-muted-foreground">match</p>
        </div>
      </div>
      <div className="mt-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
        <span className="flex items-center gap-2"><MapPin className="size-4" />{r.location} · {r.workMode}</span>
        <span className="flex items-center gap-2"><Clock className="size-4" />{r.duration}</span>
        <span className="flex items-center gap-2"><Wallet className="size-4" />{r.stipend}</span>
        <span className="flex items-center gap-2"><CalendarClock className="size-4" />Apply by {r.deadline}</span>
      </div>
      <p className="mt-3 text-sm"><span className="font-medium">Eligibility:</span> {r.eligibility}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {r.matchedSkills.map((s) => <Badge key={s} className="bg-success/15 text-success hover:bg-success/15">{s}</Badge>)}
        {r.missingSkills.map((s) => <Badge key={s} variant="outline" className="text-muted-foreground">Missing: {s}</Badge>)}
      </div>
      <div className="mt-4 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          Source: {r.source}
          {r.verified ? <span className="flex items-center gap-1 text-success"><BadgeCheck className="size-3.5" />Verified</span> : <span>Unverified</span>}
        </span>
        <Button asChild size="sm"><a href={r.applyUrl} target="_blank" rel="noreferrer">Apply <ExternalLink /></a></Button>
      </div>
    </article>
  );
}

function Results() {
  const { results } = useAppStore();
  return (
    <AppShell title="Internship results" subtitle="Each result shows match score, skills, source and verification.">
      {results.length === 0 ? (
        <EmptyState icon={Inbox} title="No internships to show" text="Run a search from the dashboard. Results will appear here once live search is connected.">
          <Button asChild><Link to="/dashboard">Go to dashboard</Link></Button>
        </EmptyState>
      ) : (
        <div className="grid gap-4">{results.map((r) => <ResultCard key={r.id} r={r} />)}</div>
      )}
    </AppShell>
  );
}
