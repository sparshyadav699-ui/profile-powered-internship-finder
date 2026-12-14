import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Gauge, ShieldCheck, Sparkles, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/app/AppShell";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Internship Finder — Find the right internship" }, { name: "description", content: "Find the right internship, not just any internship. Match internships to your skills, degree and preferences." }, { property: "og:title", content: "Internship Finder" }, { property: "og:description", content: "Find the right internship, not just any internship." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Index,
});

const features = [
  { icon: Sparkles, title: "Profile-based matching", text: "Tell us your skills, degree, graduation year and preferences once." },
  { icon: Target, title: "Your target companies", text: "Point the search at companies or career pages you care about." },
  { icon: Gauge, title: "Clear match scores", text: "See which skills match and which ones you still need." },
  { icon: ShieldCheck, title: "Source and verification", text: "Every result shows where it came from and if it was verified." },
];

function Index() {
  return (
    <div className="min-h-screen bg-background" style={{ backgroundImage: "var(--gradient-hero)" }}>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <Button asChild variant="ghost"><Link to="/dashboard">Open dashboard</Link></Button>
      </header>
      <section className="mx-auto max-w-3xl px-6 pb-16 pt-16 text-center md:pt-24">
        <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
          <Sparkles className="size-3.5 text-primary" /> Built for college students
        </span>
        <h1 className="mt-6 text-4xl font-extrabold tracking-tight md:text-6xl">
          Find the <span className="text-primary">right</span> internship, not just any internship.
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">
          Internship Finder matches openings to your skills, education, graduation year and preferences, so you spend time applying, not scrolling.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="shadow-[var(--shadow-elegant)]">
            <Link to="/profile">Get Started <ArrowRight /></Link>
          </Button>
          <Button asChild size="lg" variant="outline"><Link to="/search-mode">Choose search mode</Link></Button>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-4 px-6 pb-24 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-xl border bg-card p-5">
            <div className="grid size-10 place-items-center rounded-lg bg-accent text-accent-foreground"><Icon className="size-5" /></div>
            <h3 className="mt-4 font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
