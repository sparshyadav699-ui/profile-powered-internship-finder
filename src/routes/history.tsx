import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { History, Loader2 } from "lucide-react";
import { AppShell, EmptyState } from "@/components/app/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/lib/app-store";
import { getSearchHistory } from "@/lib/search/search.functions";

export const Route = createFileRoute("/history")({
  head: () => ({ meta: [{ title: "Search history — Internship Finder" }, { name: "description", content: "Your previous internship searches." }, { property: "og:title", content: "Search history — Internship Finder" }, { property: "og:description", content: "Your previous internship searches." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: HistoryPage,
});

const modeLabel: Record<string, string> = { discover: "Discover for me", targets: "My target companies", hybrid: "Hybrid search" };

function HistoryPage() {
  const { clientId } = useAppStore();
  const fn = useServerFn(getSearchHistory);
  const q = useQuery({ queryKey: ["history", clientId], queryFn: () => fn({ data: { clientId } }), enabled: !!clientId });
  return (
    <AppShell title="Search history" subtitle="Your previous searches, saved in the cloud for this browser.">
      {q.isLoading || !clientId ? <Loader2 className="animate-spin text-primary" /> : !q.data?.length ? (
        <EmptyState icon={History} title="No previous searches" text="Run a search from the dashboard and it will appear here.">
          <Button asChild variant="outline"><Link to="/dashboard">Start a search</Link></Button>
        </EmptyState>
      ) : (
        <ul className="grid gap-3">{q.data.map((s) => (
          <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card p-4">
            <div className="min-w-0">
              <p className="font-medium">{modeLabel[s.mode] ?? s.mode} <Badge variant="outline" className="ml-2">{s.status}</Badge></p>
              <p className="truncate text-sm text-muted-foreground">{new Date(s.created_at).toLocaleString()} · {s.result_count} results{s.targets.length ? " · " + s.targets.join(", ") : ""}</p>
            </div>
            <Button asChild size="sm" variant="outline"><Link to="/results" search={{ id: s.id }}>View</Link></Button>
          </li>))}</ul>
      )}
    </AppShell>
  );
}
