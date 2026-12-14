import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Building2, Compass, Shuffle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAppStore, type SearchMode } from "@/lib/app-store";

export const Route = createFileRoute("/search-mode")({
  head: () => ({ meta: [{ title: "Search mode — Internship Finder" }, { name: "description", content: "Choose how Internship Finder searches for you." }, { property: "og:title", content: "Search mode — Internship Finder" }, { property: "og:description", content: "Choose how Internship Finder searches for you." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: SearchModePage,
});

const options: { id: SearchMode; title: string; text: string; icon: typeof Compass }[] = [
  { id: "discover", title: "Discover for me", text: "Search broadly for internships that fit your profile.", icon: Compass },
  { id: "targets", title: "My target companies", text: "Only look at the companies or career pages you list.", icon: Building2 },
  { id: "hybrid", title: "Hybrid search", text: "Your target companies first, plus broader discovery.", icon: Shuffle },
];

function SearchModePage() {
  const { search, setSearch } = useAppStore();
  const [mode, setMode] = useState(search.mode);
  const [text, setText] = useState(search.targets.join("\n"));
  const navigate = useNavigate();
  const needsTargets = mode !== "discover";

  const save = () => {
    const targets = text.split(/[\n,]/).map((t) => t.trim()).filter(Boolean);
    if (needsTargets && targets.length === 0) { toast.error("Add at least one company or career page"); return; }
    setSearch({ mode, targets: needsTargets ? targets : [] });
    void navigate({ to: "/dashboard" });
  };

  return (
    <AppShell title="Search mode" subtitle="Choose how we should look for internships.">
      <div role="radiogroup" aria-label="Search mode" className="grid gap-4 md:grid-cols-3">
        {options.map(({ id, title, text: t, icon: Icon }) => {
          const on = mode === id;
          return (
            <button key={id} type="button" role="radio" aria-checked={on} onClick={() => setMode(id)}
              className={"rounded-xl border bg-card p-5 text-left transition-all " + (on ? "border-primary ring-2 ring-primary/20 shadow-[var(--shadow-elegant)]" : "hover:border-primary/40")}>
              <div className={"grid size-10 place-items-center rounded-lg " + (on ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}><Icon className="size-5" /></div>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{t}</p>
            </button>
          );
        })}
      </div>
      {needsTargets && (
        <div className="mt-6 rounded-xl border bg-card p-6">
          <Label htmlFor="targets">Company names or career page URLs</Label>
          <p className="mt-1 text-sm text-muted-foreground">One per line, or separated by commas.</p>
          <Textarea id="targets" className="mt-3 min-h-32 font-mono text-sm" value={text} onChange={(e) => setText(e.target.value)} placeholder={"Company name\nhttps://company.com/careers"} />
        </div>
      )}
      <div className="mt-6 flex justify-end"><Button onClick={save}>Continue to dashboard</Button></div>
    </AppShell>
  );
}
