import { describe, expect, it } from "vitest";
import { buildQueries } from "@/lib/search/queries";
import { extractListing, isListingHub, stipendFrom, type FetchedPage } from "@/lib/search/extract";
import { applicationStatus, dedupeKey, matchesTarget, normalizeDate, sourcePriority } from "@/lib/search/normalize";
import type { Profile } from "@/lib/app-store";

const profile: Profile = { skills: ["React", "Python"], roles: ["Frontend Developer", "Data Analyst"], degree: "B.Tech", graduationYear: "2028", resume: "", location: "Anywhere", workModes: ["Remote"], duration: "3 months", minStipend: "0", domains: ["Software", "Finance"] };
const input = { clientId: "00000000-0000-4000-8000-000000000001", mode: "discover" as const, profile, targets: [] };
const hit = { url: "https://jobs.lever.co/acme/123", title: "Software Intern - Summer 2026 | Acme", snippet: "", siteName: "" };
const page: FetchedPage = { url: hit.url, finalUrl: hit.url, title: hit.title, text: "# Software Intern - Summer 2026\nLocation: Remote\nStipend: ₹15k–₹25k/month\nApply now\nRequirements: React" };

describe("bounded search queries", () => {
  it("covers multiple roles and domains and uses the supplied current year", () => {
    const queries = buildQueries(input, 2027);
    const text = queries.map((q) => q.query).join(" ");
    for (const value of [...profile.roles, ...profile.domains]) expect(text).toContain(value);
    expect(text).toContain("2027");
    expect(text).not.toContain("2026");
    expect(queries.every((q) => q.target === null)).toBe(true);
  });
  it("targets provided career hosts and ATS portals without invented URLs", () => {
    const queries = buildQueries({ ...input, mode: "targets", targets: ["Acme", "https://careers.example.com/jobs"] });
    expect(queries.some((q) => q.query.includes("site:careers.example.com"))).toBe(true);
    expect(queries.some((q) => q.query.includes("site:greenhouse.io"))).toBe(true);
    expect(queries.every((q) => q.target !== null)).toBe(true);
    expect(queries.map((q) => q.query).join(" ")).not.toContain("careers.acme.com");
  });
  it("hybrid combines target and broad discovery with a bounded budget", () => {
    const queries = buildQueries({ ...input, mode: "hybrid", targets: Array.from({ length: 25 }, (_, i) => `Company ${i}`) });
    expect(queries.some((q) => q.target === null)).toBe(true);
    expect(queries.some((q) => q.target !== null)).toBe(true);
    expect(queries.length).toBeLessThanOrEqual(12);
  });
});

describe("individual listing extraction", () => {
  it("rejects multi-listing directories", () => {
    expect(isListingHub({ ...page, title: "100 internships in Bangalore", text: "Apply now" }, hit)).toBe(true);
    expect(isListingHub({ ...page, text: "# Software Intern\nApply now\n## Data Analyst Intern\nApply now" }, hit)).toBe(true);
  });
  it("keeps a single ATS opening and removes trailing company tags", () => {
    expect(isListingHub(page, hit)).toBe(false);
    const listing = extractListing(page, hit, { userSkills: [], today: "2026-12-14", isTarget: false });
    expect(listing.company).toBe("Acme");
    expect(listing.title).toBe("Software Intern - Summer 2026");
    expect(listing.applicationStatus).toBe("OPEN");
  });
  it("uses the fetched job heading instead of a misleading internship search title", () => {
    const listing = extractListing({ ...page, text: "# Senior Software Engineer\nApply now\nSee other internships" }, hit, { userSkills: [], today: "2026-12-14", isTarget: false });
    expect(listing.title).toBe("Senior Software Engineer");
    expect(isListingHub({ ...page, text: "# Careers at Acme\nApply now" }, hit)).toBe(true);
  });
  it("cleans labelled employer prefixes without guessing from domains", () => {
    const listing = extractListing({ ...page, text: "# Software Intern\nCompany: Careers at Acme Labs\nApply now" }, hit, { userSkills: [], today: "2026-12-14", isTarget: false });
    expect(listing.company).toBe("Acme Labs");
    const unknown = extractListing({ ...page, url: "https://example.com/position/123", finalUrl: "https://example.com/position/123", title: "Software Intern", text: "# Software Intern\nApply now" }, { ...hit, title: "Software Intern" }, { userSkills: [], today: "2026-12-14", isTarget: false });
    expect(unknown.company).toBe("Not stated");
  });
  it.each([
    ["₹15k–₹25k/month", 15000], ["₹3.5 LPA", 29167], ["$25/hr", 332000], ["Unpaid", 0], ["₹25,000", null],
  ])("normalizes stated pay %s conservatively", (pay, expected) => {
    expect(stipendFrom(`Stipend: ${pay}`).monthlyInr).toBe(expected);
  });
});

describe("listing normalization", () => {
  it("deduplicates employer aliases and title formatting", () => {
    expect(dedupeKey("Acme Technologies Ltd", "Software Internship - Summer 2026")).toBe(dedupeKey("Acme", "Software Intern"));
    expect(dedupeKey("Acme", "Software Intern")).not.toBe(dedupeKey("Acme", "Data Analyst Intern"));
  });
  it("requires actual employer evidence for target labels", () => {
    expect(matchesTarget("Acme Technologies Ltd", [], "Acme")).toBe(true);
    expect(matchesTarget("Another Company", ["https://jobs.lever.co/another/123"], "Microsoft")).toBe(false);
    expect(matchesTarget("Not stated", ["https://careers.example.com/job/123"], "https://careers.example.com")).toBe(true);
    expect(matchesTarget("Not stated", [], "Microsoft")).toBe(false);
  });
  it("prefers employer application links to platform copies", () => {
    expect(sourcePriority("https://careers.example.com/job/123")).toBeGreaterThan(sourcePriority("https://internshala.com/internship/detail/123"));
  });
});

describe("application verification", () => {
  it("closed evidence overrides apply text", () => expect(applicationStatus("Apply now. No longer accepting applications", null, "2026-12-14", false)).toBe("CLOSED"));
  it("expired stated deadlines close an opening", () => expect(applicationStatus("Apply now", "2026-12-13", "2026-12-14", false)).toBe("CLOSED"));
  it("redirects and access controls remain unverified even with apply text", () => {
    expect(applicationStatus("Apply now", null, "2026-12-14", true)).toBe("UNVERIFIED");
    expect(applicationStatus("Sign in to apply. Apply now", null, "2026-12-14", false)).toBe("UNVERIFIED");
  });
  it("page loading alone never means open", () => expect(applicationStatus("Welcome to our careers site", null, "2026-12-14", false)).toBe("UNVERIFIED"));
  it("normalizes months after September correctly and rejects impossible dates", () => {
    expect(normalizeDate("14 October 2026")).toBe("2026-10-14");
    expect(normalizeDate("February 31, 2026")).toBeNull();
    expect(normalizeDate("2026-02-31")).toBeNull();
  });
});
