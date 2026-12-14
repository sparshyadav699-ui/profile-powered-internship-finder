import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertCircle, Loader2, Search } from "lucide-react";
import { AppShell } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { profileCompleteness, useAppStore } from "@/lib/app-store";
import { validateProfile } from "@/lib/form-validation";
import { startSearch } from "@/lib/search/search.functions";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Search dashboard — Internship Finder" }, { name: "description", content: "Run internship searches and follow their progress." }, { property: "og:title", content: "Search dashboard — Internship Finder" }, { property: "og:description", content: "Run internship searches and follow their progress." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Dashboard,
});

const modeLabel = { discover: "Discover for me", targets: "My target companies", hybrid: "Hybrid search" };

function Dashboard() {
  const { profile, search, clientId } = useAppStore();
  const navigate = useNavigate();
  const pct = profileCompleteness(profile);
  const profileOk = Object.keys(validateProfile(profile)).length === 0;
  const run = useServerFn(startSearch);
  const m = useMutation({
    mutationFn: () => run({ data: { clientId, mode: search.mode, profile, targets: search.mode === "discover" ? [] : search.targets } }),
    onSuccess: (r) => { if (!r.error) navigate({ to: "/results", search: { id: r.searchId } }); },
  });
  const failMsg = m.error ? "The search could not start. Check your profile and search mode, then try again." : m.data?.error;

  return (
    <AppShell title="Search dashboard" subtitle="Run a live search based on your profile and search mode."
      actions={<Button size="lg" onClick={() => m.mutate()} disabled={!profileOk || !clientId || m.isPending}>
        {m.isPending ? <Loader2 className="animate-spin" /> : <Search />} Search internships</Button>}>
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
          <p className="mt-1 text-sm text-muted-foreground">{search.mode !== "discover" && search.targets.length > 0 ? search.targets.length + " target(s)" : "No targets"}</p>
          <Link to="/search-mode" className="mt-3 inline-block text-sm font-medium text-primary">Change mode</Link>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">Skills on profile</p>
          <p className="mt-1 text-2xl font-bold">{profile.skills.length}</p>
          <p className="mt-1 truncate text-sm text-muted-foreground">{profile.skills.join(", ") || "None added yet"}</p>
        </div>
      </div>

      <h2 className="mb-3 mt-10 font-semibold">Search progress</h2>
      <div className="rounded-xl border bg-card p-6 text-sm">
        {m.isPending ? (
          <p className="flex items-center gap-3"><Loader2 className="size-4 animate-spin text-primary" />Searching the web, reading listings and checking if they're open. This can take up to a minute.</p>
        ) : failMsg ? (
          <p className="flex items-center gap-3 text-destructive"><AlertCircle className="size-4" />{failMsg}</p>
        ) : m.data ? (
          <p>Search finished with {m.data.resultCount} internships. <Link to="/results" search={{ id: m.data.searchId }} className="font-medium text-primary">View results</Link></p>
        ) : (
          <p className="text-muted-foreground">{profileOk ? "Press Search internships to start." : "Complete the required profile fields before searching."}</p>
        )}
      </div>
    </AppShell>
  );
}
