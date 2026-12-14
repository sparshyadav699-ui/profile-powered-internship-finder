import { describe, expect, it } from "vitest";
import type { Profile } from "@/lib/app-store";
import { parseTargets, validateProfile, validateSearch } from "@/lib/form-validation";

const validProfile: Profile = {
  skills: ["React"],
  roles: ["Frontend Developer"],
  degree: "B.Tech Computer Science",
  graduationYear: "2028",
  resume: "",
  location: "Bengaluru",
  workModes: ["Remote"],
  duration: "3 months",
  minStipend: "10000",
  domains: ["Software"],
};

describe("student profile validation", () => {
  it("accepts a complete profile with optional resume text left empty", () => {
    expect(validateProfile(validProfile)).toEqual({});
  });

  it("requires skills, roles and domains", () => {
    const errors = validateProfile({ ...validProfile, skills: [], roles: [], domains: [] });
    expect(errors.skills).toBe("Add at least one skill.");
    expect(errors.roles).toBe("Add at least one role.");
    expect(errors.domains).toBe("Add at least one domain.");
  });

  it("requires degree, graduation year and location", () => {
    const errors = validateProfile({ ...validProfile, degree: "", graduationYear: "", location: "" });
    expect(errors.degree).toBe("Enter your degree.");
    expect(errors.graduationYear).toBe("Select your graduation year.");
    expect(errors.location).toBe("Enter a preferred location or ‘Anywhere’.");
  });

  it("requires a work mode and minimum duration", () => {
    const errors = validateProfile({ ...validProfile, workModes: [], duration: "" });
    expect(errors.workModes).toBe("Select at least one work mode.");
    expect(errors.duration).toBe("Select a minimum duration.");
  });

  it("accepts zero as the minimum monthly stipend", () => {
    expect(validateProfile({ ...validProfile, minStipend: "0" })).toEqual({});
  });

  it("rejects negative, decimal and non-numeric stipends", () => {
    for (const minStipend of ["-1", "10.5", "10,000"]) {
      expect(validateProfile({ ...validProfile, minStipend }).minStipend).toBe("Use a whole number of rupees, without commas or symbols.");
    }
  });

  it("requires a minimum stipend", () => {
    expect(validateProfile({ ...validProfile, minStipend: "" }).minStipend).toBe("Enter a minimum stipend, or 0 if unpaid internships are acceptable.");
  });
});

describe("search mode validation", () => {
  it("allows discovery without company input", () => {
    expect(validateSearch("discover", "")).toEqual({});
  });

  it("requires a company or career page for target-company search", () => {
    expect(validateSearch("targets", "")).toEqual({ targets: "Add at least one company name or career page URL." });
  });

  it("requires a company or career page for hybrid search", () => {
    expect(validateSearch("hybrid", "")).toEqual({ targets: "Add at least one company name or career page URL." });
  });

  it("accepts company names and HTTP career URLs for target and hybrid searches", () => {
    for (const mode of ["targets", "hybrid"] as const) {
      expect(validateSearch(mode, "Acme Labs\nhttps://example.com/careers")).toEqual({});
    }
  });

  it("rejects malformed career page URLs", () => {
    expect(validateSearch("targets", "https://").targets).toContain("not a valid company name or career page URL");
  });

  it("parses comma and newline separated targets", () => {
    expect(parseTargets("Acme Labs, Example Inc\nhttps://example.com/careers")).toEqual([
      "Acme Labs",
      "Example Inc",
      "https://example.com/careers",
    ]);
  });
});
