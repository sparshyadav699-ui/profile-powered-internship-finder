import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { CalendarClock, Clock, ExternalLink, Inbox, Loader2, MapPin, Wallet } from "lucide-react";
import { AppShell, EmptyState } from "@/components/app/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/lib/app-store";
import { getSearchResults } from "@/lib/search/search.functions";

export const Route = createFileRoute("/results")({
  validateSearch: z.object({ id: z.string().optional() }),
  head: () => ({ meta: [{ title: "Internship results — Internship Finder" }, { name: "description", content: "Matched internships with scores, skills and sources." }, { property: "og:title", content: "Internship results — Internship Finder" }, { property: "og:description", content: "Matched internships with scores, skills and sources." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Results,
});

type Row = NonNullable<Awaited<ReturnType<typeof getSearchResults>>>["internships"][number];
const statusStyle = { OPEN: "bg-success/15 text-success", CLOSED: "bg-destructive/15 text-destructive", UNVERIFIED: "bg-warning/15 text-warning" } as Record<string, string>;
const statusLabel = { OPEN: "Open", CLOSED: "Closed", UNVERIFIED: "Unverified" } as Record<string, string>;

function ResultCard({ r }: { r: Row }) {
  return (
    <article className="rounded-xl border bg-card p-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-4">
        <div className="min-w-0">
          <div className="text-sm text-muted-foreground">{r.company}{r.is_target && <Badge variant="outline" className="ml-2">Target</Badge>}</div>
          <h3 className="text-lg font-semibold">{r.title}</h3>
        </div>
        <div className="shrink-0 rounded-lg bg-secondary px-3 py-2 text-center">
          <p className="text-xl font-bold text-secondary-foreground">{r.match_score}%</p><p className="text-xs text-muted-foreground">match</p>
        </div>
      </div>
      <div className="mt-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
        <span className="flex items-center gap-2"><MapPin className="size-4 shrink-0" />{r.location} · {r.work_mode}</span>
        <span className="flex items-center gap-2"><Clock className="size-4 shrink-0" />{r.duration}</span>
        <span className="flex items-center gap-2"><Wallet className="size-4 shrink-0" />{r.stipend}</span>
        <span className="flex items-center gap-2"><CalendarClock className="size-4 shrink-0" />Apply by {r.deadline}</span>
      </div>
      <p className="mt-3 text-sm"><span className="font-medium">Eligibility:</span> {r.eligibility}</p>
      <p className="mt-2 text-sm text-muted-foreground"><span className="font-medium text-foreground">Why this score:</span> {r.match_explanation}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {r.matched_skills.map((s) => <Badge key={s} className="bg-success/15 text-success hover:bg-success/15">{s}</Badge>)}
        {r.missing_skills.map((s) => <Badge key={s} variant="outline" className="text-muted-foreground">Missing: {s}</Badge>)}
      </div>
      <div className="mt-4 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
        <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className={`rounded px-2 py-0.5 font-medium ${statusStyle[r.application_status] ?? ""}`}>{statusLabel[r.application_status] ?? r.application_status}</span>
          {r.source_type} · {r.source_domain} · details found: {r.confidence}%
        </span>
        <Button asChild size="sm"><a href={r.apply_url} target="_blank" rel="noreferrer">Apply <ExternalLink /></a></Button>
      </div>
    </article>
  );
}

function Results() {
  const { id } = Route.useSearch();
  const { clientId } = useAppStore();
  const fn = useServerFn(getSearchResults);
  const q = useQuery({ queryKey: ["results", clientId, id], queryFn: () => fn({ data: { clientId, searchId: id! } }), enabled: !!clientId && !!id });
  const rows = q.data?.internships ?? [];
  const failed = q.data?.search.failed_sources ?? [];
  return (
    <AppShell title="Internship results" subtitle="Live listings with match score, skills, source and application status.">
      {id && (q.isLoading || !clientId) ? <Loader2 className="animate-spin text-primary" /> : rows.length === 0 ? (
        <EmptyState icon={Inbox} title="No internships to show" text={id ? "This search found no internship listings that could be read. Try a broader role or more skills." : "Run a search from the dashboard, or open one from your history."}>
          <Button asChild><Link to="/dashboard">Go to dashboard</Link></Button>
        </EmptyState>
      ) : (
        <div className="grid gap-4">{rows.map((r) => <ResultCard key={r.id} r={r} />)}</div>
      )}
      {failed.length > 0 && (
        <details className="mt-6 rounded-xl border bg-card p-4 text-sm">
          <summary className="cursor-pointer font-medium">{failed.length} sources could not be read</summary>
          <ul className="mt-2 space-y-1 text-muted-foreground">{failed.map((f, i) => <li key={i} className="break-all">{f.url} — {f.reason}</li>)}</ul>
        </details>
      )}
    </AppShell>
  );
}
