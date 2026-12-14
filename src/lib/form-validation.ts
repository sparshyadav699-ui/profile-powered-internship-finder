import { z } from "zod";
import type { Profile, SearchMode } from "@/lib/app-store";

const requiredList = (label: string, maxItems: number) =>
  z.array(z.string().trim().min(1).max(60, `Keep each ${label} under 60 characters.`))
    .min(1, `Add at least one ${label}.`)
    .max(maxItems, `Add no more than ${maxItems} ${label}s.`);

export const profileSchema = z.object({
  skills: requiredList("skill", 20),
  roles: requiredList("role", 10),
  degree: z.string().trim().min(2, "Enter your degree.").max(120, "Keep your degree under 120 characters."),
  graduationYear: z.string().regex(/^\d{4}$/, "Select your graduation year."),
  resume: z.string().max(20000, "Keep resume text under 20,000 characters."),
  location: z.string().trim().min(2, "Enter a preferred location or ‘Anywhere’.").max(120, "Keep the location under 120 characters."),
  workModes: z.array(z.enum(["Remote", "Hybrid", "On-site"])).min(1, "Select at least one work mode."),
  duration: z.string().min(1, "Select a minimum duration."),
  minStipend: z.string().trim()
    .min(1, "Enter a minimum stipend, or 0 if unpaid internships are acceptable.")
    .regex(/^\d+$/, "Use a whole number of rupees, without commas or symbols.")
    .refine((value) => Number(value) <= 1000000, "Enter a monthly stipend no greater than ₹10,00,000."),
  domains: requiredList("domain", 10),
});

export type ProfileErrors = Partial<Record<keyof Profile, string>>;

export function validateProfile(profile: Profile): ProfileErrors {
  const result = profileSchema.safeParse(profile);
  if (result.success) return {};

  const errors: ProfileErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && field in profile && !errors[field as keyof Profile]) {
      errors[field as keyof Profile] = issue.message;
    }
  }
  return errors;
}

export function parseTargets(text: string): string[] {
  return text.split(/[\n,]/).map((target) => target.trim()).filter(Boolean);
}

function isValidTarget(target: string): boolean {
  const looksLikeUrl = /^(https?:\/\/|www\.)/i.test(target) || /^[^\s]+\.[a-z]{2,}(\/|$)/i.test(target);
  if (!looksLikeUrl) return target.length >= 2;

  try {
    const url = new URL(/^https?:\/\//i.test(target) ? target : `https://${target}`);
    return (url.protocol === "http:" || url.protocol === "https:") && url.hostname.includes(".");
  } catch {
    return false;
  }
}

export const searchSettingsSchema = z.object({
  mode: z.enum(["discover", "targets", "hybrid"]),
  targets: z.array(z.string().trim().min(1).max(300, "Keep each company or URL under 300 characters."))
    .max(25, "Add no more than 25 companies or career pages."),
}).superRefine((settings, context) => {
  if (settings.mode !== "discover" && settings.targets.length === 0) {
    context.addIssue({ code: "custom", path: ["targets"], message: "Add at least one company name or career page URL." });
  }
  settings.targets.forEach((target, index) => {
    if (!isValidTarget(target)) {
      context.addIssue({ code: "custom", path: ["targets", index], message: `“${target}” is not a valid company name or career page URL.` });
    }
  });
});

export function validateSearch(mode: SearchMode, targetText: string): { targets?: string } {
  const result = searchSettingsSchema.safeParse({ mode, targets: mode === "discover" ? [] : parseTargets(targetText) });
  if (result.success) return {};
  const targetIssue = result.error.issues.find((issue) => issue.path[0] === "targets");
  return targetIssue ? { targets: targetIssue.message } : {};
}
