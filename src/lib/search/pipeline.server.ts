import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { extractListing, isListingHub, isInternship, type FetchedPage, type Hit } from "./extract";
import { rankListings, scoreListing } from "./match";
import { dedupeKey, domainOf, LOGIN_WALLED, matchesTarget, sourcePriority } from "./normalize";
import type { ExtractedListing, FailedSource, SearchInput } from "./types";
import { buildQueries } from "./queries";
import { profileSchema, validateSearch } from "@/lib/form-validation";
import { z } from "zod";

const SEARCH_URL = "https://api.search.tinyfish.ai";
const FETCH_URL = "https://api.fetch.tinyfish.ai";
const MAX_FETCH = 12;

function apiKey() {
  const k = process.env["TINYFISH_API_KEY"];
  if (!k) throw new Error("TinyFish is not configured");
  return k;
}

async function tinySearch(query: string): Promise<Hit[]> {
  const res = await fetch(`${SEARCH_URL}?query=${encodeURIComponent(query)}`, { headers: { "X-API-Key": apiKey() }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`search ${res.status}`);
  const data = (await res.json()) as { results?: { url: string; title?: string; snippet?: string; site_name?: string }[] };
  return (data.results ?? []).map((r) => ({ url: r.url, title: r.title ?? "", snippet: r.snippet ?? "", siteName: r.site_name ?? "" }));
}

async function tinyFetch(urls: string[]): Promise<{ pages: FetchedPage[]; errors: FailedSource[] }> {
  try {
    const res = await fetch(FETCH_URL, { method: "POST", headers: { "X-API-Key": apiKey(), "content-type": "application/json" }, body: JSON.stringify({ urls }), signal: AbortSignal.timeout(45000) });
    if (!res.ok) return { pages: [], errors: urls.map((url) => ({ url, reason: `Fetch failed (${res.status})` })) };
    const data = (await res.json()) as { results?: { url: string; final_url?: string; title?: string | null; text?: string }[]; errors?: { url?: string; error?: string; message?: string }[] };
    return {
      pages: (data.results ?? []).filter((r) => r.text).map((r) => ({ url: r.url, finalUrl: r.final_url ?? r.url, title: r.title ?? null, text: r.text ?? "" })),
      errors: (data.errors ?? []).map((e) => ({ url: e.url ?? "", reason: e.error ?? e.message ?? "Could not read page" })),
    };
  } catch {
    return { pages: [], errors: urls.map((url) => ({ url, reason: "Timed out reading page" })) };
  }
}

export async function runSearch(input: SearchInput) {
  const queries = buildQueries(input);
  const { data: row, error } = await supabaseAdmin.from("searches").insert({ client_id: input.clientId, mode: input.mode, profile: input.profile as never, targets: input.targets, status: "running", queries: queries.map((q) => q.query) }).select("id").single();
  if (error || !row) throw new Error("Could not save the search");
  const failed: FailedSource[] = input.mode === "discover" ? [] : input.targets.slice(input.mode === "hybrid" ? 4 : 6).map((url) => ({ url, reason: "Target deferred: this search is limited to four hybrid or six target companies" }));
  try {
    const hitSets: { hit: Hit; target: string | null }[][] = [];
    // Limit concurrent provider calls for the deployed server.
    for (let i = 0; i < queries.length; i += 3) {
      hitSets.push(...await Promise.all(queries.slice(i, i + 3).map(async (q) => {
        try { return (await tinySearch(q.query)).map((h) => ({ hit: h, target: q.target })); }
        catch { failed.push({ url: q.query, reason: "Search request failed" }); return []; }
      })));
    }
    if (queries.length && failed.filter((f) => f.reason === "Search request failed").length === queries.length) throw new Error("All provider search requests failed");
    const seen = new Set<string>();
    const picked: { hit: Hit; target: string | null }[] = [];
    // Round-robin across queries so every target gets a share of the fetch budget.
    for (let i = 0; picked.length < MAX_FETCH && hitSets.some((s) => s[i]); i++) {
      for (const s of hitSets) {
        const h = s[i];
        if (!h || picked.length >= MAX_FETCH || seen.has(h.hit.url)) continue;
        seen.add(h.hit.url);
        if (!/^https?:\/\//i.test(h.hit.url) || !domainOf(h.hit.url)) { failed.push({ url: h.hit.url, reason: "Invalid source URL; skipped" }); continue; }
        if (LOGIN_WALLED.some((d) => domainOf(h.hit.url).includes(d))) { failed.push({ url: h.hit.url, reason: "Requires sign-in; skipped" }); continue; }
        if (!isInternship(`${h.hit.title} ${h.hit.snippet}`)) continue;
        picked.push(h);
      }
    }
    const batches: string[][] = [];
    for (let i = 0; i < picked.length; i += 4) batches.push(picked.slice(i, i + 4).map((p) => p.hit.url));
    const fetched = await Promise.all(batches.map(tinyFetch));
    const pages = new Map<string, FetchedPage>();
    for (const f of fetched) { f.pages.forEach((p) => pages.set(p.url, p)); failed.push(...f.errors); }

    const today = new Date().toISOString().slice(0, 10);
    const byKey = new Map<string, ExtractedListing>();
    for (const { hit } of picked) {
      const page = pages.get(hit.url);
      if (!page) { if (!failed.some((f) => f.url === hit.url)) failed.push({ url: hit.url, reason: "No readable content returned" }); continue; }
      if (isListingHub(page, hit)) { failed.push({ url: hit.url, reason: "Listing directory skipped: an individual opening could not be isolated" }); continue; }
      const l = extractListing(page, hit, { userSkills: input.profile.skills, today, isTarget: false });
      l.isTarget = input.targets.some((t) => matchesTarget(l.company, l.sourceUrls, t));
      if (input.mode === "targets" && !l.isTarget) { failed.push({ url: hit.url, reason: "Employer did not match a requested target company" }); continue; }
      if (!isInternship(l.title)) { failed.push({ url: hit.url, reason: "The fetched opening is not an internship" }); continue; }
      const key = l.company === "Not stated" ? l.applyUrl : dedupeKey(l.company, l.title);
      const prev = byKey.get(key);
      if (!prev) { byKey.set(key, l); continue; }
      const keep = sourcePriority(l.applyUrl) > sourcePriority(prev.applyUrl) ? l : prev;
      keep.sourceUrls = [...new Set([...prev.sourceUrls, ...l.sourceUrls])];
      keep.isTarget = prev.isTarget || l.isTarget;
      byKey.set(key, keep);
    }
    const ranked = rankListings([...byKey.values()].map((l) => scoreListing(l, input.profile)), input.mode !== "discover");
    if (ranked.length) {
      const { error: insErr } = await supabaseAdmin.from("internships").insert(ranked.map((l) => ({
        search_id: row.id, company: l.company, title: l.title, description: l.description, location: l.location, work_mode: l.workMode,
        duration: l.duration, stipend: l.stipend, eligibility: l.eligibility, degree_requirement: l.degreeRequirement,
        graduation_requirement: l.graduationRequirement, required_skills: l.requiredSkills, deadline: l.deadline, apply_url: l.applyUrl,
        source_urls: l.sourceUrls, source_domain: l.sourceDomain, source_type: l.sourceType, retrieved_at: l.retrievedAt,
        match_score: l.matchScore, match_explanation: l.matchExplanation, matched_skills: l.matchedSkills, missing_skills: l.missingSkills,
        application_status: l.applicationStatus, confidence: l.confidence, is_target: l.isTarget,
      })));
      if (insErr) throw new Error(insErr.message);
    }
    const { error: updateError } = await supabaseAdmin.from("searches").update({ status: "done", result_count: ranked.length, failed_sources: failed as never }).eq("id", row.id);
    if (updateError) throw new Error("Could not save completed search status");
    return { searchId: row.id, resultCount: ranked.length, failedCount: failed.length };
  } catch (e) {
    console.error("[search] failed", e);
    await supabaseAdmin.from("searches").update({ status: "failed", error: "Search failed", failed_sources: failed as never }).eq("id", row.id);
    return { searchId: row.id, resultCount: 0, failedCount: failed.length, error: "The search service could not complete this search." };
  }
}

export async function listSearches(clientId: string) {
  const { data, error } = await supabaseAdmin.from("searches").select("id, mode, targets, status, result_count, created_at").eq("client_id", clientId).order("created_at", { ascending: false }).limit(50);
  if (error) throw new Error("Could not load search history");
  return data ?? [];
}

export async function getResults(clientId: string, searchId: string) {
  const { data: s, error: searchError } = await supabaseAdmin.from("searches").select("id, mode, status, result_count, failed_sources, created_at, error").eq("id", searchId).eq("client_id", clientId).maybeSingle();
  if (searchError) throw new Error("Could not load search");
  if (!s) return null;
  const { data: rows, error: resultsError } = await supabaseAdmin.from("internships").select("*").eq("search_id", searchId).order("match_score", { ascending: false });
  if (resultsError) throw new Error("Could not load results");
  return { search: { ...s, failed_sources: (s.failed_sources ?? []) as unknown as FailedSource[] }, internships: rows ?? [] };
}

/** clientId is the browser's private capability; both IDs must match before reading a profile. */
export async function rerunSavedSearch(clientId: string, searchId: string) {
  const { data, error } = await supabaseAdmin.from("searches").select("profile, mode, targets").eq("id", searchId).eq("client_id", clientId).maybeSingle();
  if (error) throw new Error("Could not load the saved search");
  if (!data) throw new Error("Saved search not found for this browser");
  const profile = profileSchema.parse(data.profile);
  const mode = z.enum(["discover", "targets", "hybrid"]).parse(data.mode);
  const targets = z.array(z.string().max(300)).max(25).parse(data.targets);
  const invalid = validateSearch(mode, targets.join("\n"));
  if (invalid.targets) throw new Error(invalid.targets);
  return runSearch({ clientId, profile, mode, targets });
}
