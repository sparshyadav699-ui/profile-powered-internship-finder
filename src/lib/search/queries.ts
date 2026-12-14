import { domainOf } from "./normalize";
import type { SearchInput } from "./types";

export interface SearchQuery { query: string; target: string | null }
const ATS_QUERY = "(site:greenhouse.io OR site:lever.co OR site:myworkdayjobs.com OR site:ashbyhq.com OR site:smartrecruiters.com)";

/** Bounded queries rotate through roles/domains; never invent employer career URLs. */
export function buildQueries(input: SearchInput, year = new Date().getUTCFullYear()): SearchQuery[] {
  const p = input.profile;
  const roles = p.roles.length ? p.roles : p.skills;
  const loc = /^(anywhere|any)$/i.test(p.location.trim()) ? "" : ` ${p.location}`;
  const discover = Array.from({ length: Math.min(6, Math.max(2, roles.length, p.domains.length)) }, (_, i) => ({
    query: `${roles[i % roles.length] ?? ""} ${p.domains[i % p.domains.length] ?? ""} ${p.skills.slice(i % Math.max(1, p.skills.length), i % Math.max(1, p.skills.length) + 2).join(" ")} internship${loc} apply ${year}`.replace(/\s+/g, " ").trim(),
    target: null,
  }));
  const targeted = input.targets.slice(0, input.mode === "hybrid" ? 4 : 6).flatMap((t, i) => {
    const isUrl = /^(https?:\/\/|www\.)|\.[a-z]{2,}(\/|$)/i.test(t);
    const host = isUrl ? domainOf(t.startsWith("http") ? t : `https://${t}`) : "";
    const role = roles[i % roles.length] ?? "";
    const name = host || t;
    return [
      { query: `${host ? `site:${host}` : `"${t.replace(/"/g, "")}" careers`} ${role} internship apply ${year}`, target: t },
      { query: `"${name.replace(/"/g, "")}" ${roles[(i + 1) % roles.length] ?? role} internship ${ATS_QUERY}`, target: t },
    ];
  });
  const queries = input.mode === "discover" ? discover : input.mode === "targets" ? targeted : [...targeted, ...discover.slice(0, 4)];
  return [...new Map(queries.map((q) => [q.query, q])).values()];
}
