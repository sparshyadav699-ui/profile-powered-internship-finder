import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type WorkMode = "Remote" | "Hybrid" | "On-site";
export type SearchMode = "discover" | "targets" | "hybrid";

export interface Profile {
  skills: string[];
  roles: string[];
  degree: string;
  graduationYear: string;
  resume: string;
  location: string;
  workModes: WorkMode[];
  duration: string;
  minStipend: string;
  domains: string[];
}

export interface SearchSettings {
  mode: SearchMode;
  targets: string[];
  targetText: string;
}

/** Shape a real backend result must follow; no results are generated on the frontend. */
export interface Internship {
  id: string;
  company: string;
  title: string;
  location: string;
  workMode: string;
  duration: string;
  stipend: string;
  eligibility: string;
  deadline: string;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  applyUrl: string;
  source: string;
  verified: boolean;
}

export const emptyProfile: Profile = {
  skills: [], roles: [], degree: "", graduationYear: "", resume: "", location: "",
  workModes: [], duration: "", minStipend: "", domains: [],
};

interface Store {
  profile: Profile;
  setProfile: (p: Profile) => void;
  search: SearchSettings;
  setSearch: (s: SearchSettings) => void;
  results: Internship[];
  clientId: string;
}

const Ctx = createContext<Store | null>(null);
const KEY = "internship-finder:v1";
const emptySearch: SearchSettings = { mode: "discover", targets: [], targetText: "" };

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [search, setSearch] = useState<SearchSettings>(emptySearch);
  const [loaded, setLoaded] = useState(false);
  const [clientId, setClientId] = useState("");

  useEffect(() => {
    try {
      let id = localStorage.getItem(KEY + ":client");
      if (!id) { id = crypto.randomUUID(); localStorage.setItem(KEY + ":client", id); }
      setClientId(id);
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const data = JSON.parse(raw) as { profile?: Profile; search?: Partial<SearchSettings> };
        if (data.profile) setProfile({ ...emptyProfile, ...data.profile });
        if (data.search) {
          const targets = Array.isArray(data.search.targets) ? data.search.targets : [];
          setSearch({
            mode: data.search.mode ?? emptySearch.mode,
            targets,
            targetText: data.search.targetText ?? targets.join("\n"),
          });
        }
      }
    } catch { /* Ignore unavailable or malformed browser storage. */ }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify({ profile, search }));
  }, [profile, search, loaded]);

  return (
    <Ctx.Provider value={{ profile, setProfile, search, setSearch, results: [], clientId }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAppStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAppStore outside provider");
  return c;
}

export function profileCompleteness(p: Profile) {
  const checks = [p.skills.length > 0, p.roles.length > 0, !!p.degree, !!p.graduationYear,
    !!p.location, p.workModes.length > 0, !!p.duration, p.domains.length > 0];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}
