import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/app/AppShell";
import { TagInput } from "@/components/app/TagInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { emptyProfile, useAppStore, type WorkMode } from "@/lib/app-store";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "Student profile — Internship Finder" }, { name: "description", content: "Set your skills, degree and internship preferences." }, { property: "og:title", content: "Student profile — Internship Finder" }, { property: "og:description", content: "Set your skills, degree and internship preferences." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ProfilePage,
});

const years = Array.from({ length: 7 }, (_, i) => String(2024 + i));
const modes: WorkMode[] = ["Remote", "Hybrid", "On-site"];

function Section({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="grid gap-6 rounded-xl border bg-card p-6 md:grid-cols-[220px_1fr]">
      <div><h2 className="font-semibold">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{text}</p></div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function ProfilePage() {
  const { profile, setProfile } = useAppStore();
  const [p, setP] = useState(profile);
  useEffect(() => setP(profile), [profile]);
  const navigate = useNavigate();
  const set = <K extends keyof typeof p>(k: K, v: (typeof p)[K]) => setP({ ...p, [k]: v });

  const save = (next: boolean) => {
    if (p.skills.length === 0) { toast.error("Add at least one skill"); return; }
    setProfile(p);
    toast.success("Profile saved");
    if (next) void navigate({ to: "/search-mode" });
  };

  return (
    <AppShell title="Student profile" subtitle="This is what we match internships against.">
      <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); save(true); }}>
        <Section title="Skills & interests" text="Press Enter after each item.">
          <div><Label htmlFor="skills">Skills *</Label><div className="mt-1.5"><TagInput id="skills" value={p.skills} onChange={(v) => set("skills", v)} placeholder="e.g. React, Python, Figma" /></div></div>
          <div><Label htmlFor="roles">Preferred internship roles</Label><div className="mt-1.5"><TagInput id="roles" value={p.roles} onChange={(v) => set("roles", v)} placeholder="e.g. Frontend Developer" /></div></div>
          <div><Label htmlFor="domains">Preferred domains</Label><div className="mt-1.5"><TagInput id="domains" value={p.domains} onChange={(v) => set("domains", v)} placeholder="Type a domain" suggestions={["Software", "Data Science", "Design", "Marketing", "Finance", "AI / ML"]} /></div></div>
        </Section>
        <Section title="Education" text="Used for eligibility checks.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="degree">Degree</Label><Input id="degree" className="mt-1.5" value={p.degree} onChange={(e) => set("degree", e.target.value)} placeholder="e.g. B.Tech Computer Science" /></div>
            <div><Label htmlFor="year">Graduation year</Label>
              <Select value={p.graduationYear} onValueChange={(v) => set("graduationYear", v)}>
                <SelectTrigger id="year" className="mt-1.5 w-full"><SelectValue placeholder="Select year" /></SelectTrigger>
                <SelectContent>{years.map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div><Label htmlFor="resume">Resume text (optional)</Label><Textarea id="resume" className="mt-1.5 min-h-32" value={p.resume} onChange={(e) => set("resume", e.target.value)} placeholder="Paste your resume to improve matching" /></div>
        </Section>
        <Section title="Preferences" text="What a good internship looks like for you.">
          <div><Label htmlFor="location">Preferred location</Label><Input id="location" className="mt-1.5" value={p.location} onChange={(e) => set("location", e.target.value)} placeholder="e.g. Bengaluru, or Anywhere" /></div>
          <fieldset><legend className="text-sm font-medium">Work mode</legend>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {modes.map((m) => {
                const on = p.workModes.includes(m);
                return <button key={m} type="button" aria-pressed={on} onClick={() => set("workModes", on ? p.workModes.filter((x) => x !== m) : [...p.workModes, m])}
                  className={"rounded-lg border px-4 py-2 text-sm font-medium transition-colors " + (on ? "border-primary bg-secondary text-secondary-foreground" : "hover:bg-muted")}>{m}</button>;
              })}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="duration">Preferred duration</Label>
              <Select value={p.duration} onValueChange={(v) => set("duration", v)}>
                <SelectTrigger id="duration" className="mt-1.5 w-full"><SelectValue placeholder="Any duration" /></SelectTrigger>
                <SelectContent>{["1-2 months", "3 months", "6 months", "6+ months"].map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label htmlFor="stipend">Minimum stipend (per month)</Label><Input id="stipend" type="number" min={0} className="mt-1.5" value={p.minStipend} onChange={(e) => set("minStipend", e.target.value)} placeholder="e.g. 10000" /></div>
          </div>
        </Section>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={() => setP(emptyProfile)}>Reset</Button>
          <Button type="button" variant="outline" onClick={() => save(false)}>Save</Button>
          <Button type="submit">Save & continue</Button>
        </div>
      </form>
    </AppShell>
  );
}
