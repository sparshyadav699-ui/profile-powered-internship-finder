import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/app/AppShell";
import { TagInput } from "@/components/app/TagInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { emptyProfile, useAppStore, type Profile, type WorkMode } from "@/lib/app-store";
import { validateProfile, type ProfileErrors } from "@/lib/form-validation";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "Student profile — Internship Finder" }, { name: "description", content: "Set your skills, degree and internship preferences." }, { property: "og:title", content: "Student profile — Internship Finder" }, { property: "og:description", content: "Set your skills, degree and internship preferences." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ProfilePage,
});

const currentYear = new Date().getFullYear();
const years = Array.from({ length: 9 }, (_, index) => String(currentYear - 1 + index));
const modes: WorkMode[] = ["Remote", "Hybrid", "On-site"];
const durations = ["1 month", "2 months", "3 months", "6 months", "12 months"];
const fieldIds: Record<keyof Profile, string> = {
  skills: "skills",
  roles: "roles",
  degree: "degree",
  graduationYear: "year",
  resume: "resume",
  location: "location",
  workModes: "workModes",
  duration: "duration",
  minStipend: "stipend",
  domains: "domains",
};

function Section({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="grid gap-6 rounded-xl border bg-card p-6 md:grid-cols-[220px_1fr]">
      <div><h2 className="font-semibold">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{text}</p></div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function FieldError({ id, message }: { id: string; message: string | undefined }) {
  if (!message) return null;
  return <p id={id} role="alert" className="mt-1.5 text-sm text-destructive">{message}</p>;
}

function ProfilePage() {
  const { profile, setProfile } = useAppStore();
  const [errors, setErrors] = useState<ProfileErrors>({});
  const navigate = useNavigate();

  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => {
    setProfile({ ...profile, [key]: value });
    if (errors[key]) {
      const nextErrors = { ...errors };
      delete nextErrors[key];
      setErrors(nextErrors);
    }
  };

  const save = (continueToSearch: boolean) => {
    const nextErrors = validateProfile(profile);
    setErrors(nextErrors);
    const firstInvalidField = Object.keys(nextErrors)[0] as keyof Profile | undefined;
    if (firstInvalidField) {
      toast.error("Please fix the highlighted fields before continuing.");
      document.getElementById(fieldIds[firstInvalidField])?.focus();
      return;
    }

    toast.success("Profile saved");
    if (continueToSearch) void navigate({ to: "/search-mode" });
  };

  return (
    <AppShell title="Student profile" subtitle="Tell us what you know and what you are looking for.">
      <form className="space-y-6" noValidate onSubmit={(event) => { event.preventDefault(); save(true); }}>
        <div className="flex flex-col gap-1 rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>Fields marked * are required. Resume text is optional.</span>
          <span>Your changes are saved automatically on this device.</span>
        </div>

        <Section title="Skills & interests" text="Add items one at a time. Press Enter or comma after each, or choose a suggestion.">
          <div>
            <Label htmlFor="skills">Skills *</Label>
            <p id="skills-help" className="mt-1 text-sm text-muted-foreground">Include technical, creative or professional skills you want to use.</p>
            <div className="mt-1.5"><TagInput id="skills" value={profile.skills} onChange={(value) => set("skills", value)} placeholder="e.g. React, Python, Figma" invalid={!!errors.skills} describedBy={`skills-help${errors.skills ? " skills-error" : ""}`} /></div>
            <FieldError id="skills-error" message={errors.skills} />
          </div>
          <div>
            <Label htmlFor="roles">Preferred internship roles *</Label>
            <p id="roles-help" className="mt-1 text-sm text-muted-foreground">Add the job titles or roles you want to apply for.</p>
            <div className="mt-1.5"><TagInput id="roles" value={profile.roles} onChange={(value) => set("roles", value)} placeholder="e.g. Frontend Developer" invalid={!!errors.roles} describedBy={`roles-help${errors.roles ? " roles-error" : ""}`} /></div>
            <FieldError id="roles-error" message={errors.roles} />
          </div>
          <div>
            <Label htmlFor="domains">Preferred domains *</Label>
            <p id="domains-help" className="mt-1 text-sm text-muted-foreground">Choose the industries or areas that interest you.</p>
            <div className="mt-1.5"><TagInput id="domains" value={profile.domains} onChange={(value) => set("domains", value)} placeholder="Type a domain" suggestions={["Software", "Data Science", "Design", "Marketing", "Finance", "AI / ML"]} invalid={!!errors.domains} describedBy={`domains-help${errors.domains ? " domains-error" : ""}`} /></div>
            <FieldError id="domains-error" message={errors.domains} />
          </div>
        </Section>

        <Section title="Education" text="This information can be used to check internship eligibility.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="degree">Degree *</Label>
              <Input id="degree" className="mt-1.5" value={profile.degree} maxLength={120} onChange={(event) => set("degree", event.target.value)} placeholder="e.g. B.Tech Computer Science" aria-invalid={!!errors.degree} aria-describedby={errors.degree ? "degree-error" : undefined} />
              <FieldError id="degree-error" message={errors.degree} />
            </div>
            <div>
              <Label htmlFor="year">Graduation year *</Label>
              <Select value={profile.graduationYear} onValueChange={(value) => set("graduationYear", value)}>
                <SelectTrigger id="year" className="mt-1.5 w-full" aria-invalid={!!errors.graduationYear} aria-describedby={errors.graduationYear ? "year-error" : undefined}><SelectValue placeholder="Select year" /></SelectTrigger>
                <SelectContent>{years.map((year) => <SelectItem key={year} value={year}>{year}</SelectItem>)}</SelectContent>
              </Select>
              <FieldError id="year-error" message={errors.graduationYear} />
            </div>
          </div>
          <div>
            <Label htmlFor="resume">Resume text (optional)</Label>
            <p id="resume-help" className="mt-1 text-sm text-muted-foreground">Paste plain text from your resume if you want it included in your profile. Maximum 20,000 characters.</p>
            <Textarea id="resume" className="mt-1.5 min-h-32" value={profile.resume} maxLength={20000} onChange={(event) => set("resume", event.target.value)} placeholder="Paste your resume text here" aria-invalid={!!errors.resume} aria-describedby={`resume-help${errors.resume ? " resume-error" : ""}`} />
            <FieldError id="resume-error" message={errors.resume} />
          </div>
        </Section>

        <Section title="Preferences" text="Set the conditions an internship must meet for you.">
          <div>
            <Label htmlFor="location">Preferred location *</Label>
            <p id="location-help" className="mt-1 text-sm text-muted-foreground">Enter a city or region, or “Anywhere” if location does not matter.</p>
            <Input id="location" className="mt-1.5" value={profile.location} maxLength={120} onChange={(event) => set("location", event.target.value)} placeholder="e.g. Bengaluru, or Anywhere" aria-invalid={!!errors.location} aria-describedby={`location-help${errors.location ? " location-error" : ""}`} />
            <FieldError id="location-error" message={errors.location} />
          </div>
          <fieldset aria-describedby={`work-mode-help${errors.workModes ? " work-mode-error" : ""}`}>
            <legend className="text-sm font-medium">Work mode *</legend>
            <p id="work-mode-help" className="mt-1 text-sm text-muted-foreground">Select every arrangement you would accept.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {modes.map((mode, index) => {
                const selected = profile.workModes.includes(mode);
                return <button key={mode} id={index === 0 ? "workModes" : undefined} type="button" aria-pressed={selected} onClick={() => set("workModes", selected ? profile.workModes.filter((item) => item !== mode) : [...profile.workModes, mode])}
                  className={"rounded-lg border px-4 py-2 text-sm font-medium transition-colors " + (selected ? "border-primary bg-secondary text-secondary-foreground" : "hover:bg-muted")}>{mode}</button>;
              })}
            </div>
            <FieldError id="work-mode-error" message={errors.workModes} />
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="duration">Minimum duration *</Label>
              <p id="duration-help" className="mt-1 text-sm text-muted-foreground">The shortest internship you would accept.</p>
              <Select value={profile.duration} onValueChange={(value) => set("duration", value)}>
                <SelectTrigger id="duration" className="mt-1.5 w-full" aria-invalid={!!errors.duration} aria-describedby={`duration-help${errors.duration ? " duration-error" : ""}`}><SelectValue placeholder="Select minimum duration" /></SelectTrigger>
                <SelectContent>{durations.map((duration) => <SelectItem key={duration} value={duration}>{duration}</SelectItem>)}</SelectContent>
              </Select>
              <FieldError id="duration-error" message={errors.duration} />
            </div>
            <div>
              <Label htmlFor="stipend">Minimum stipend per month (₹) *</Label>
              <p id="stipend-help" className="mt-1 text-sm text-muted-foreground">Use a whole number. Enter 0 if unpaid internships are acceptable.</p>
              <Input id="stipend" type="number" inputMode="numeric" min={0} max={1000000} step={1} className="mt-1.5" value={profile.minStipend} onChange={(event) => set("minStipend", event.target.value)} placeholder="e.g. 10000" aria-invalid={!!errors.minStipend} aria-describedby={`stipend-help${errors.minStipend ? " stipend-error" : ""}`} />
              <FieldError id="stipend-error" message={errors.minStipend} />
            </div>
          </div>
        </Section>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={() => { setProfile(emptyProfile); setErrors({}); }}>Reset</Button>
          <Button type="button" variant="outline" onClick={() => save(false)}>Save profile</Button>
          <Button type="submit">Continue to search mode</Button>
        </div>
      </form>
    </AppShell>
  );
}
