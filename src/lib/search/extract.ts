import { applicationStatus, domainOf, normalizeDate, normalizeLocation, sourceTypeOf } from "./normalize";
import { NS, type ExtractedListing } from "./types";

export const SKILL_DICTIONARY = ["Python", "Java", "JavaScript", "TypeScript", "C++", "C#", "Go", "Rust", "Kotlin", "Swift", "SQL", "R", "MATLAB", "React", "Angular", "Vue", "Node.js", "Django", "Flask", "Spring", "HTML", "CSS", "Tailwind", "AWS", "Azure", "GCP", "Docker", "Kubernetes", "Git", "Linux", "Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "NLP", "Computer Vision", "Data Analysis", "Pandas", "NumPy", "Excel", "Power BI", "Tableau", "Statistics", "Figma", "UI/UX", "Photoshop", "Communication", "Marketing", "SEO", "Content Writing", "Sales", "Finance", "Accounting", "Android", "iOS", "Flutter", "Firebase", "MongoDB", "PostgreSQL", "MySQL", "REST", "GraphQL", "Spark", "Hadoop", "Embedded", "Verilog", "CAD", "AutoCAD", "SolidWorks"];

export interface FetchedPage { url: string; finalUrl: string; title: string | null; text: string }
export interface Hit { url: string; title: string; snippet: string; siteName: string }

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function hasWord(text: string, word: string) {
  return new RegExp(`(^|[^a-z0-9+#])${esc(word.toLowerCase())}($|[^a-z0-9+#])`).test(text);
}
function clean(s: string) { return s.replace(/[*_#`>]+/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\s+/g, " ").trim(); }
function labelled(text: string, labels: string): string | null {
  const m = text.match(new RegExp(`(?:^|\\n)\\s*[*#\\-\\s]*(?:${labels})\\s*[:*\\-–]+\\s*([^\\n]{2,160})`, "i"));
  const v = m ? clean(m[1]!) : "";
  return v.length >= 2 ? v : null;
}

export function isInternship(title: string): boolean {
  return /\b(intern|internship|interns|co-?op|trainee|apprentice(ship)?|summer analyst|industrial training)\b/i.test(title);
}

function companyFrom(page: FetchedPage, hit: Hit): string {
  const t = `${hit.title} ${page.title ?? ""}`;
  const at = t.match(/\bat\s+([A-Z][\w&.'\- ]{1,50}?)(?:\s*[|\-–(]|\s+in\s|$)/);
  if (at) return clean(at[1]!);
  const host = domainOf(page.finalUrl || page.url);
  const path = new URL(page.finalUrl || page.url).pathname.split("/").filter(Boolean);
  if (/greenhouse\.io|lever\.co|ashbyhq\.com|workable\.com|smartrecruiters\.com/.test(host) && path[0]!) return titleCase(path[0]);
  const wd = host.match(/^([a-z0-9-]+)\.wd\d+\.myworkdayjobs\.com/);
  if (wd) return titleCase(wd[1]!);
  if (sourceTypeOf(page.url) === "Official careers page" || sourceTypeOf(page.url) === "Other") {
    const parts = host.split(".");
    const base = parts.length > 2 && /^(careers?|jobs|www|en)$/.test(parts[0] ?? "") ? parts[1]! : parts[0]!;
    return titleCase(base);
  }
  return NS;
}
function titleCase(s: string) { return s.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()); }

function titleFrom(page: FetchedPage, hit: Hit) {
  const raw = [hit.title, page.title ?? ""].find(isInternship) ?? hit.title ?? page.title ?? "";
  return clean(raw.split(/\s+[|]\s+/)[0]!.replace(/\s+at\s+[A-Z].*$/, "").replace(/^Job Application for\s+/i, "")).slice(0, 140) || NS;
}

function workModeFrom(text: string, location: string): string {
  const s = `${location} ${text.slice(0, 6000)}`.toLowerCase();
  if (/\bhybrid\b/.test(s)) return "Hybrid";
  if (/\b(remote|work from home|wfh|work-from-home)\b/.test(s)) return "Remote";
  if (/\b(on-?site|in-office|in office|onsite)\b/.test(s)) return "On-site";
  return NS;
}

function durationFrom(text: string): { label: string; months: number | null } {
  const lab = labelled(text, "duration|internship duration|length");
  const src = lab ?? text;
  const m = src.match(/\b(\d{1,2})(?:\s*(?:-|to|–)\s*(\d{1,2}))?\s*(months?|weeks?)\b/i);
  if (!m) return { label: NS, months: null };
  const n = Number(m[1]!);
  const months = /week/i.test(m[3]!) ? Math.round((n / 4.345) * 10) / 10 : n;
  return { label: clean(m[0]!), months };
}

const USD_INR = 83;
function stipendFrom(text: string): { label: string; monthlyInr: number | null } {
  const lab = labelled(text, "stipend|salary|compensation|pay");
  const src = lab ?? text;
  if (lab && /\bunpaid\b/i.test(lab)) return { label: "Unpaid", monthlyInr: 0 };
  const m = src.match(/(₹|INR|Rs\.?|\$|USD)\s?([\d,]+(?:\.\d+)?)(?:\s*(?:-|to|–)\s*(?:₹|INR|Rs\.?|\$|USD)?\s?([\d,]+))?\s*(?:\/\s*|per\s+|a\s+)?(month|mo|hour|hr|week|year|yr|annum)?/i);
  if (!m) return { label: lab && /\d/.test(lab) ? lab : NS, monthlyInr: null };
  const amount = Number(m[2]!.replace(/,/g, ""));
  if (!amount) return { label: NS, monthlyInr: null };
  const rate = /\$|USD/i.test(m[1]!) ? USD_INR : 1;
  const per = (m[4]! ?? "").toLowerCase();
  const monthly = per.startsWith("h") ? amount * 160 : per.startsWith("w") ? amount * 4.345 : per.startsWith("y") || per === "annum" ? amount / 12 : per ? amount : null;
  return { label: clean(m[0]!), monthlyInr: monthly === null ? null : Math.round(monthly * rate) };
}

function deadlineFrom(text: string): { label: string; iso: string | null } {
  const m = text.match(/(?:apply by|application deadline|deadline|last date(?: to apply)?|applications? close[sd]?(?: on)?|closing date)\s*[:\-–]?\s*\**\s*([^\n]{4,40})/i);
  if (!m) return { label: NS, iso: null };
  const iso = normalizeDate(clean(m[1]!));
  return { label: iso ?? NS, iso };
}

function eligibilityFrom(text: string) {
  const lab = labelled(text, "eligibility|who can apply|basic qualifications|minimum qualifications|qualifications|requirements");
  if (lab) return lab.slice(0, 220);
  const m = text.match(/(?:^|\n)[^\n]*(?:currently (?:enrolled|pursuing)|pursuing a|students? (?:who|in|pursuing)|must be enrolled)[^\n]{0,200}/i);
  return m ? clean(m[0]!).slice(0, 220) : NS;
}

function degreeFrom(text: string) {
  const found = new Set<string>();
  const map: [RegExp, string][] = [[/\b(b\.?\s?tech|b\.?e\.?\b|bachelor'?s?|undergraduate|b\.?sc|bca|bba)\b/i, "Bachelor's"], [/\b(m\.?\s?tech|master'?s?|m\.?sc|mba|mca|graduate student)\b/i, "Master's"], [/\b(ph\.?d|doctoral)\b/i, "PhD"]];
  for (const [re, label] of map) if (re.test(text)) found.add(label);
  return found.size ? [...found].join(" / ") : NS;
}

function gradYearFrom(text: string) {
  const m = text.match(/(?:graduat\w*|class of|batch|passing out|expected to graduate)[^\n.]{0,60}?\b(20[2-3]\d)(?:\s*(?:,|or|and|-|\/|–)\s*(20[2-3]\d))?/i);
  return m ? [m[1], m[2]].filter(Boolean).join(", ") : NS;
}

export function extractListing(page: FetchedPage, hit: Hit, opts: { userSkills: string[]; today: string; isTarget: boolean }): ExtractedListing {
  const text = page.text.slice(0, 40000);
  const lower = text.toLowerCase();
  const location = normalizeLocation(labelled(text, "location|locations|job location|office location") ?? NS);
  const duration = durationFrom(text);
  const stipend = stipendFrom(text);
  const deadline = deadlineFrom(text);
  const skillPool = [...new Set([...SKILL_DICTIONARY, ...opts.userSkills])];
  const requiredSkills = skillPool.filter((s) => s.length > 1 && hasWord(lower, s)).slice(0, 15);
  const finalUrl = page.finalUrl || page.url;
  const redirectedAway = domainOf(finalUrl) !== domainOf(page.url) || (new URL(finalUrl).pathname.split("/").filter(Boolean).length < new URL(page.url).pathname.split("/").filter(Boolean).length - 1);
  const workMode = workModeFrom(text, location);
  const fields = [location, workMode, duration.label, stipend.label, deadline.label];
  const listing: ExtractedListing = {
    company: companyFrom(page, hit),
    title: titleFrom(page, hit),
    description: clean(text.replace(/^#.*$/m, "")).slice(0, 500),
    location, workMode,
    duration: duration.label, durationMonths: duration.months,
    stipend: stipend.label, stipendMonthlyInr: stipend.monthlyInr,
    eligibility: eligibilityFrom(text),
    degreeRequirement: degreeFrom(text),
    graduationRequirement: gradYearFrom(text),
    requiredSkills,
    deadline: deadline.label,
    applyUrl: page.url,
    sourceUrls: [page.url],
    sourceDomain: domainOf(page.url),
    sourceType: sourceTypeOf(page.url),
    retrievedAt: new Date().toISOString(),
    applicationStatus: applicationStatus(text, deadline.iso, opts.today, redirectedAway),
    confidence: 0,
    isTarget: opts.isTarget,
  };
  const stated = [...fields, listing.company, listing.eligibility].filter((f) => f !== NS).length + (requiredSkills.length ? 1 : 0);
  listing.confidence = Math.round((stated / 8) * 100);
  return listing;
}
