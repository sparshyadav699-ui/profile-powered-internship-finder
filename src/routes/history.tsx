import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { History, Loader2, RotateCcw } from "lucide-react";
import { AppShell, EmptyState } from "@/components/app/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/lib/app-store";
import { getSearchHistory, rerunSearch } from "@/lib/search/search.functions";

export const Route = createFileRoute("/history")({
  head: () => ({ meta: [{ title: "Search history — Internship Finder" }, { name: "description", content: "Your previous internship searches." }, { property: "og:title", content: "Search history — Internship Finder" }, { property: "og:description", content: "Your previous internship searches." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: HistoryPage,
});

const modeLabel: Record<string, string> = { discover: "Discover for me", targets: "My target companies", hybrid: "Hybrid search" };

function HistoryPage() {
  const { clientId } = useAppStore();
  const fn = useServerFn(getSearchHistory);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const rerun = useServerFn(rerunSearch);
  const mutation = useMutation({
    mutationFn: (searchId: string) => rerun({ data: { clientId, searchId } }),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ["history", clientId] });
      if (!result.error) await navigate({ to: "/results", search: { id: result.searchId } });
    },
  });
  const q = useQuery({ queryKey: ["history", clientId], queryFn: () => fn({ data: { clientId } }), enabled: !!clientId });
  return (
    <AppShell title="Search history" subtitle="Your previous searches, saved in the cloud for this browser.">
      {q.isError && <p role="alert" className="mb-4 text-destructive">Could not load search history. <button onClick={() => q.refetch()}>Try again</button></p>}
      {(mutation.isError || mutation.data?.error) && <p role="alert" className="mb-4 text-destructive">The saved search could not be rerun. Try again.</p>}
      {mutation.isPending && <p role="status" className="mb-4">Running a fresh live search using the saved profile and settings. This can take up to a minute.</p>}
      {q.isLoading || !clientId ? <Loader2 className="animate-spin text-primary" /> : !q.data?.length ? (
        <EmptyState icon={History} title="No previous searches" text="Run a search from the dashboard and it will appear here.">
          <Button asChild variant="outline"><Link to="/dashboard">Start a search</Link></Button>
        </EmptyState>
      ) : (
        <ul className="grid gap-3">{q.data.map((s) => (
          <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card p-4">
            <div className="min-w-0">
              <div className="font-medium">{modeLabel[s.mode] ?? s.mode} <Badge variant="outline" className="ml-2">{s.status}</Badge></div>
              <p className="truncate text-sm text-muted-foreground">{new Date(s.created_at).toLocaleString()} · {s.result_count} results{s.targets.length ? " · " + s.targets.join(", ") : ""}</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button size="sm" variant="outline" disabled={mutation.isPending} onClick={() => mutation.mutate(s.id)}>
                {mutation.isPending && mutation.variables === s.id ? <Loader2 className="animate-spin" /> : <RotateCcw />} Rerun
              </Button>
              <Button asChild size="sm" variant="outline"><Link to="/results" search={{ id: s.id }}>View</Link></Button>
            </div>
          </li>))}</ul>
      )}
    </AppShell>
  );
}
