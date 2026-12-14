import { NS, type AppStatus } from "./types";

const ATS = ["greenhouse.io", "lever.co", "myworkdayjobs.com", "workday.com", "ashbyhq.com", "smartrecruiters.com", "icims.com", "jobvite.com", "bamboohr.com", "recruitee.com", "workable.com", "successfactors", "taleo.net", "oraclecloud.com", "eightfold.ai"];
const PLATFORMS = ["internshala.com", "unstop.com", "prosple.com", "wellfound.com", "angel.co", "naukri.com", "shine.com", "foundit.in", "indeed.", "glassdoor.", "linkedin.com", "ziprecruiter", "handshake", "simplify.jobs", "skillindiadigital.gov.in", "letsintern", "internships.com", "theinterngroup.com", "monster", "cutshort.io", "instahyre", "hirist"];
/** Sites that hide listings behind sign-in or block automated reads; they are skipped, not bypassed. */
export const LOGIN_WALLED = ["linkedin.com", "glassdoor.", "indeed.", "ziprecruiter"];

export function domainOf(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; }
}

export function sourceTypeOf(url: string): "Official careers page" | "Employer ATS" | "Internship platform" | "Other" {
  const d = domainOf(url);
  if (!d) return "Other";
  if (ATS.some((a) => d.includes(a))) return "Employer ATS";
  if (PLATFORMS.some((p) => d.includes(p))) return "Internship platform";
  if (/(^|\.)(careers?|jobs)\.|\/(careers?|jobs)(\/|$)/i.test(d + new URL(url).pathname)) return "Official careers page";
  return "Other";
}

export function sourcePriority(url: string): number {
  return { "Official careers page": 3, "Employer ATS": 2, "Internship platform": 1, Other: 0 }[sourceTypeOf(url)];
}

export function normalizeCompany(name: string): string {
  return name.toLowerCase().replace(/&/g, " and ")
    .replace(/\b(inc|llc|ltd|limited|pvt|private|corp|corporation|co|company|technologies|technology|labs|group|gmbh|plc)\b\.?/g, "")
    .replace(/[^a-z0-9]+/g, " ").trim();
}

export function normalizeTitle(t: string): string {
  return t.toLowerCase().replace(/\b(20\d\d|summer|winter|fall|spring|autumn|internship|intern|-|–)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
}

export function dedupeKey(company: string, title: string): string {
  return `${normalizeCompany(company)}|${normalizeTitle(title)}`;
}

const MONTHS = "jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec";
/** Turns a stated date into YYYY-MM-DD; returns null when it cannot be read reliably. */
export function normalizeDate(raw: string): string | null {
  const s = raw.trim().replace(/(\d)(st|nd|rd|th)\b/g, "$1").replace(/'(\d{2})\b/, "20$1");
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return iso(+m[1]!, +m[2]! - 1, +m[3]!);
  m = s.match(new RegExp(`^(\\d{1,2})\\s+(${MONTHS})[a-z]*,?\\s+(\\d{4})`, "i"));
  if (m) return iso(+m[3]!, monthIdx(m[2]!), +m[1]!);
  m = s.match(new RegExp(`^(${MONTHS})[a-z]*\\.?\\s+(\\d{1,2}),?\\s+(\\d{4})`, "i"));
  if (m) return iso(+m[3]!, monthIdx(m[1]!), +m[2]!);
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); // day/month/year, as used on Indian platforms
  if (m) return iso(+m[3]!, +m[2]! - 1, +m[1]!);
  return null;
}
function monthIdx(m: string) { return ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(m.slice(0, 3).toLowerCase()); }
function iso(y: number, mo: number, d: number) {
  if (mo < 0 || mo > 11 || d < 1 || d > new Date(Date.UTC(y, mo + 1, 0)).getUTCDate()) return null;
  return `${y}-${String(mo + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function normalizeLocation(loc: string): string {
  if (loc === NS) return loc;
  return loc.replace(/\s+/g, " ").replace(/\bBengaluru\b/i, "Bangalore").replace(/\bGurugram\b/i, "Gurgaon")
    .replace(/\b(Work from home|WFH)\b/i, "Remote").replace(/[|•·]+/g, ",").replace(/\s*,\s*/g, ", ").replace(/^,\s*|,\s*$/g, "").slice(0, 120);
}

const CLOSED_RE = /(no longer accepting|not accepting applications|position (has been )?filled|job (is |has been )?closed|this (job|position|posting|internship) (is |has )?(closed|expired|no longer)|posting (has )?expired|no longer available|applications? (are |is )?(now )?closed|job not found|page not found|the job you are looking for)/i;
const OPEN_RE = /(apply now|apply for this (job|position|role|internship)|submit (your )?application|applications? (are |is )?(now )?open|accepting applications|start application|apply here|easy apply)/i;

/** OPEN only when the page itself invites applications; CLOSED only when it says so or the deadline passed. */
export function applicationStatus(text: string, deadlineIso: string | null, today: string, redirectedAway: boolean): AppStatus {
  if (redirectedAway || /captcha|verify (?:that )?you are human|sign in to (?:view|apply)|access denied/i.test(text)) return "UNVERIFIED";
  if (CLOSED_RE.test(text)) return "CLOSED";
  if (deadlineIso && deadlineIso < today) return "CLOSED";
  if (OPEN_RE.test(text)) return "OPEN";
  return "UNVERIFIED";
}

/** Query provenance alone is not evidence that a listing belongs to a target company. */
export function matchesTarget(company: string, urls: string[], target: string): boolean {
  const isUrl = /^(https?:\/\/|www\.)|\.[a-z]{2,}(\/|$)/i.test(target);
  if (isUrl) {
    const host = domainOf(target.startsWith("http") ? target : `https://${target}`);
    return !!host && urls.some((url) => { const d = domainOf(url); return d === host || d.endsWith(`.${host}`); });
  }
  const expected = normalizeCompany(target).replace(/\s+/g, "");
  const actual = company === NS ? "" : normalizeCompany(company).replace(/\s+/g, "");
  return !!expected && !!actual && expected === actual;
}
