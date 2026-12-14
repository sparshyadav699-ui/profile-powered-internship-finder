import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Building2, Check, Compass, Shuffle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAppStore, type SearchMode } from "@/lib/app-store";
import { parseTargets, validateSearch } from "@/lib/form-validation";

export const Route = createFileRoute("/search-mode")({
  head: () => ({ meta: [{ title: "Search mode — Internship Finder" }, { name: "description", content: "Choose how Internship Finder searches for you." }, { property: "og:title", content: "Search mode — Internship Finder" }, { property: "og:description", content: "Choose how Internship Finder searches for you." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: SearchModePage,
});

const options: { id: SearchMode; title: string; text: string; icon: typeof Compass }[] = [
  { id: "discover", title: "Discover for me", text: "Search broadly using only your profile and preferences. No companies needed.", icon: Compass },
  { id: "targets", title: "My target companies", text: "Search only the companies or career pages you provide.", icon: Building2 },
  { id: "hybrid", title: "Hybrid search", text: "Search your targets and also discover other internships that fit your profile.", icon: Shuffle },
];

function SearchModePage() {
  const { search, setSearch } = useAppStore();
  const [targetError, setTargetError] = useState<string>();
  const navigate = useNavigate();
  const needsTargets = search.mode !== "discover";

  const chooseMode = (mode: SearchMode) => {
    setSearch({ ...search, mode });
    setTargetError(undefined);
  };

  const save = () => {
    const errors = validateSearch(search.mode, search.targetText);
    setTargetError(errors.targets);
    if (errors.targets) {
      toast.error("Add a valid company or career page before continuing.");
      document.getElementById("targets")?.focus();
      return;
    }

    const targets = needsTargets ? parseTargets(search.targetText) : [];
    setSearch({ mode: search.mode, targets, targetText: needsTargets ? search.targetText : "" });
    toast.success("Search preferences saved");
    void navigate({ to: "/dashboard" });
  };

  return (
    <AppShell title="Search mode" subtitle="Choose where we should look for internships.">
      <form noValidate onSubmit={(event) => { event.preventDefault(); save(); }}>
        <div role="radiogroup" aria-label="Search mode" className="grid gap-4 md:grid-cols-3">
          {options.map(({ id, title, text, icon: Icon }) => {
            const selected = search.mode === id;
            return (
              <button key={id} type="button" role="radio" aria-checked={selected} onClick={() => chooseMode(id)}
                className={"relative rounded-xl border bg-card p-5 text-left transition-all " + (selected ? "border-primary ring-2 ring-primary/20 shadow-[var(--shadow-elegant)]" : "hover:border-primary/40")}>
                {selected && <span className="absolute right-4 top-4 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="size-3" /></span>}
                <div className={"grid size-10 place-items-center rounded-lg " + (selected ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}><Icon className="size-5" /></div>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </button>
            );
          })}
        </div>

        {needsTargets ? (
          <div className="mt-6 rounded-xl border bg-card p-6">
            <Label htmlFor="targets">Company names or career page URLs *</Label>
            <p id="targets-help" className="mt-1 text-sm text-muted-foreground">
              Add one per line or separate them with commas. URLs must start with http://, https:// or www.
              {search.mode === "hybrid" ? " We will search these targets and include broader discovery too." : " Only these targets will be included."}
            </p>
            <Textarea
              id="targets"
              className="mt-3 min-h-32 font-mono text-sm"
              value={search.targetText}
              maxLength={7500}
              onChange={(event) => {
                const targetText = event.target.value;
                setSearch({ ...search, targetText, targets: parseTargets(targetText) });
                setTargetError(undefined);
              }}
              placeholder={"Acme Labs\nhttps://example.com/careers"}
              aria-invalid={!!targetError}
              aria-describedby={`targets-help${targetError ? " targets-error" : ""}`}
            />
            <p className="mt-2 text-xs text-muted-foreground">Up to 25 targets. Company names must contain at least 2 characters.</p>
            {targetError && <p id="targets-error" role="alert" className="mt-2 text-sm text-destructive">{targetError}</p>}
          </div>
        ) : (
          <div className="mt-6 rounded-xl border bg-card p-6">
            <h2 className="font-semibold">No company input required</h2>
            <p className="mt-1 text-sm text-muted-foreground">Continue to the dashboard. Broad discovery will use the skills, education and preferences in your student profile.</p>
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">Your selection and company list are saved automatically on this device.</p>
          <Button type="submit">Continue to dashboard</Button>
        </div>
      </form>
    </AppShell>
  );
}
