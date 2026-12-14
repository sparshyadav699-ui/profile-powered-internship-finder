import type { Profile, SearchMode } from "@/lib/app-store";

export type AppStatus = "OPEN" | "CLOSED" | "UNVERIFIED";
export const NS = "Not stated";

/** A listing extracted from a fetched page; every field comes from the page text or is "Not stated". */
export interface ExtractedListing {
  company: string;
  title: string;
  description: string;
  location: string;
  workMode: string;
  duration: string;
  durationMonths: number | null;
  stipend: string;
  stipendMonthlyInr: number | null;
  eligibility: string;
  degreeRequirement: string;
  graduationRequirement: string;
  requiredSkills: string[];
  deadline: string;
  applyUrl: string;
  sourceUrls: string[];
  sourceDomain: string;
  sourceType: "Official careers page" | "Employer ATS" | "Internship platform" | "Other";
  retrievedAt: string;
  applicationStatus: AppStatus;
  confidence: number;
  isTarget: boolean;
}

export interface ScoredListing extends ExtractedListing {
  matchScore: number;
  matchExplanation: string;
  matchedSkills: string[];
  missingSkills: string[];
}

export interface FailedSource { url: string; reason: string }

export interface SearchInput { clientId: string; mode: SearchMode; profile: Profile; targets: string[] }
