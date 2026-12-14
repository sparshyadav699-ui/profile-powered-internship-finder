import { createFileRoute, Link } from "@tanstack/react-router";
import { History } from "lucide-react";
import { AppShell, EmptyState } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/history")({
  head: () => ({ meta: [{ title: "Search history — Internship Finder" }, { name: "description", content: "Your previous internship searches." }, { property: "og:title", content: "Search history — Internship Finder" }, { property: "og:description", content: "Your previous internship searches." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: HistoryPage,
});

function HistoryPage() {
  return (
    <AppShell title="Search history" subtitle="Previous searches will be listed here.">
      <EmptyState icon={History} title="No previous searches" text="Search history will be saved once searches run against a real backend.">
        <Button asChild variant="outline"><Link to="/dashboard">Start a search</Link></Button>
      </EmptyState>
    </AppShell>
  );
}
