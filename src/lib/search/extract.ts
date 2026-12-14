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

function cleanCompany(value: string) {
  return clean(value).replace(/^(?:careers? at|jobs? at|hiring (?:at|for)|job application for)\s+/i, "").replace(/\s+(?:careers|jobs|job board)$/i, "").trim();
}

function companyFrom(page: FetchedPage, hit: Hit): string {
  const labelledName = labelled(page.text, "company|company name|employer|organization");
  if (labelledName) return cleanCompany(labelledName);
  const t = hit.title || page.title || "";
  const at = t.match(/\bat\s+([A-Z][\w&.'\- ]{1,50}?)(?:\s*[|–(]|\s+-\s+|\s+in\s|$)/);
  if (at?.[1] && !/\.\.\.|…/.test(at[1]) && !isInternship(at[1])) return cleanCompany(at[1]);
  const host = domainOf(page.finalUrl || page.url);
  const path = new URL(page.finalUrl || page.url).pathname.split("/").filter(Boolean);
  if (/greenhouse\.io|lever\.co|ashbyhq\.com|workable\.com|smartrecruiters\.com/.test(host)) {
    const slug = path[0];
    if (slug && !["jobs", "job", "embed", "j", "application"].includes(slug.toLowerCase()) && !/^\d+$/.test(slug)) return titleCase(slug);
    return NS;
  }
  const wd = host.match(/^([a-z0-9-]+)\.wd\d+\.myworkdayjobs\.com/);
  if (wd?.[1]) return titleCase(wd[1]);
  const companyTag = t.split(/\s+\|\s+/).slice(1).find((part) => part && !isInternship(part) && !/careers|jobs|greenhouse|lever/i.test(part));
  if (companyTag) return cleanCompany(companyTag);
  // A domain is not reliable evidence of an employer name.
  return NS;
}
function titleCase(s: string) { return s.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()); }

function titleFrom(page: FetchedPage, hit: Hit) {
  const heading = page.text.match(/^#\s+([^\n]+)/m)?.[1];
  const raw = heading || page.title || hit.title;
  return clean(raw.split(/\s+[|]\s+/)[0] ?? raw).replace(/\s+at\s+[A-Z].*$/, "").replace(/^Job Application for\s+/i, "").slice(0, 140) || NS;
}

/** Reject hubs instead of merging details from different openings into one listing. */
export function isListingHub(page: FetchedPage, hit: Hit): boolean {
  const title = page.title || hit.title;
  const mainHeading = page.text.match(/^#\s+([^\n]+)/m)?.[1] ?? "";
  if (/^(?:careers?(?: at .*)?|join (?:our|the) team|jobs|open positions|search results)$/i.test(mainHeading.trim())) return true;
  if (/\b(?:\d+\+?\s+internships?|internship listings|(?:latest|best|top)\s+(?:\w+\s+){0,3}internships?|internships? (?:in|near|for)|search (?:jobs|results)|job openings|open positions|all jobs|browse internships)\b/i.test(title)) return true;
  const headings = [...page.text.matchAll(/^#{1,3}\s+([^\n]+)/gm)].map((m) => m[1] ?? "").filter(isInternship);
  if (new Set(headings.map((h) => h.toLowerCase())).size > 1) return true;
  const path = new URL(page.finalUrl || page.url).pathname.replace(/\/$/, "");
  return /\/(?:careers|jobs|internships|search)$/.test(path) && !/^#\s+.*\b(?:intern|internship)\b/im.test(page.text);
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

// Fixed estimate for matching only, not a live exchange rate; displayed pay stays as stated.
const USD_INR = 83;
export function stipendFrom(text: string): { label: string; monthlyInr: number | null } {
  const lab = labelled(text, "stipend|salary|compensation|pay");
  const src = lab ?? text;
  if (/\b(?:unpaid|no stipend)\b/i.test(src)) return { label: "Unpaid", monthlyInr: 0 };
  const m = src.match(/(₹|INR\b|Rs\b\.?|\$|USD\b)\s*([\d,]+(?:\.\d+)?)\s*(k|lakh[s]?|lac[s]?)?(?:\s*(?:-|to|–)\s*(?:₹|INR\b|Rs\b\.?|\$|USD\b)?\s*([\d,]+(?:\.\d+)?)\s*(k|lakh[s]?|lac[s]?)?)?\s*(?:(?:\/\s*|per\s+|a\s+)?(LPA|month|mo\b|hour|hr\b|week|year|yr\b|annum))?/i);
  if (!m?.[2]) return { label: lab && /\d/.test(lab) ? lab : NS, monthlyInr: null };
  const per = (m[6] ?? "").toLowerCase();
  const scale = (m[3] ?? m[5] ?? "").toLowerCase();
  const multiplier = per === "lpa" || scale.startsWith("la") ? 100000 : scale === "k" ? 1000 : 1;
  const amount = Number(m[2].replace(/,/g, "")) * multiplier;
  const rate = /\$|USD/i.test(m[1] ?? "") ? USD_INR : 1;
  const monthly = per.startsWith("h") ? amount * 160 : per.startsWith("w") ? amount * 4.345 : per.startsWith("y") || per === "annum" || per === "lpa" ? amount / 12 : per.startsWith("mo") ? amount : null;
  return { label: clean(m[0]), monthlyInr: monthly === null ? null : Math.round(monthly * rate) };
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
    applyUrl: redirectedAway ? page.url : finalUrl,
    sourceUrls: [...new Set([page.url, finalUrl])],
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
