import type { Profile } from "@/lib/app-store";
import { NS, type ExtractedListing, type ScoredListing } from "./types";

const lc = (s: string) => s.toLowerCase();
const words = (s: string) => lc(s).split(/[^a-z0-9+#]+/).filter((w) => w.length > 2 && !["and", "the", "for", "intern", "internship"].includes(w));

/**
 * Transparent 0–100 score. Weights: skills 35, role 15, degree 10, graduation year 5,
 * location 10, work mode 10, domain 5, duration 5, stipend 5. A detail the listing does
 * not state earns half its weight, and the explanation says so.
 */
export function scoreListing(l: ExtractedListing, p: Profile): ScoredListing {
  const parts: string[] = [];
  let score = 0;
  const text = lc(`${l.title} ${l.description} ${l.requiredSkills.join(" ")}`);

  const required = l.requiredSkills.map(lc);
  const userSkills = p.skills.map((s) => s.trim()).filter(Boolean);
  const matchedSkills = userSkills.filter((s) => required.includes(lc(s)) || text.includes(lc(s)));
  const missingSkills = l.requiredSkills.filter((r) => !userSkills.some((s) => lc(s) === lc(r)));
  if (required.length) {
    const ratio = Math.min(1, matchedSkills.length / Math.min(required.length, Math.max(3, userSkills.length)));
    score += 35 * ratio;
    parts.push(`${matchedSkills.length} of ${required.length} listed skills match`);
  } else { score += 17.5; parts.push("skills not stated"); }

  const roleHit = p.roles.some((r) => words(r).some((w) => lc(l.title).includes(w)));
  if (roleHit) { score += 15; parts.push("title fits a preferred role"); }

  if (l.degreeRequirement === NS) score += 5;
  else if (degreeFits(p.degree, l.degreeRequirement)) { score += 10; parts.push(`degree fits (${l.degreeRequirement})`); }
  else parts.push(`asks for ${l.degreeRequirement}`);

  if (l.graduationRequirement === NS) score += 2.5;
  else if (l.graduationRequirement.includes(p.graduationYear)) { score += 5; parts.push(`graduation ${p.graduationYear} accepted`); }
  else parts.push(`graduation ${l.graduationRequirement} required`);

  const anywhere = /anywhere|any/i.test(p.location);
  if (anywhere) score += 10;
  else if (l.location === NS) score += 5;
  else if (p.location.split(/[,/]/).some((c) => c.trim() && lc(l.location).includes(lc(c.trim())))) { score += 10; parts.push(`in ${p.location}`); }
  else if (l.workMode === "Remote" && p.workModes.includes("Remote")) score += 10;

  if (l.workMode === NS) score += 5;
  else if ((p.workModes as string[]).includes(l.workMode)) { score += 10; parts.push(`${l.workMode} as preferred`); }
  else parts.push(`${l.workMode}, not a preferred mode`);

  if (p.domains.some((d) => words(d).some((w) => text.includes(w)))) { score += 5; parts.push("in a preferred domain"); }

  const minMonths = Number.parseInt(p.duration, 10) || 0;
  if (l.durationMonths === null) score += 2.5;
  else if (l.durationMonths >= minMonths) score += 5;
  else parts.push(`shorter than ${p.duration}`);

  const minStipend = Number(p.minStipend) || 0;
  if (l.stipendMonthlyInr === null) score += 2.5;
  else if (l.stipendMonthlyInr >= minStipend) { score += 5; if (minStipend > 0) parts.push("stipend meets your minimum"); }
  else parts.push("stipend below your minimum");

  const matchScore = Math.max(0, Math.min(100, Math.round(score)));
  return { ...l, matchScore, matchedSkills, missingSkills: missingSkills.slice(0, 8), matchExplanation: capitalize(parts.join("; ")) + "." };
}

function degreeFits(degree: string, req: string) {
  const d = lc(degree);
  const level = /ph\.?d|doctor/.test(d) ? "PhD" : /m\.?tech|master|m\.?sc|mba|mca|\bms\b|\bma\b/.test(d) ? "Master's" : "Bachelor's";
  return req.includes(level) || (level !== "Bachelor's" && req.includes("Bachelor's") === false ? false : req.includes("Bachelor's") && level !== "Bachelor's" ? false : req.includes(level));
}
function capitalize(s: string) { return s.charAt(0).toUpperCase() + s.slice(1); }

export function rankListings(ls: ScoredListing[], prioritiseTargets: boolean): ScoredListing[] {
  return [...ls].sort((a, b) =>
    (prioritiseTargets ? Number(b.isTarget) - Number(a.isTarget) : 0) ||
    (b.applicationStatus === "CLOSED" ? -1 : 0) - (a.applicationStatus === "CLOSED" ? -1 : 0) ||
    b.matchScore - a.matchScore);
}
