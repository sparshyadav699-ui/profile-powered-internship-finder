import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ from: vi.fn(), fetch: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from } }));
import { rerunSavedSearch, runSearch } from "@/lib/search/pipeline.server";
import type { SearchInput } from "@/lib/search/types";

const input: SearchInput = { clientId: "00000000-0000-4000-8000-000000000001", mode: "discover", targets: [], profile: { skills: ["React"], roles: ["Frontend Developer"], domains: ["Software"], degree: "B.Tech", graduationYear: "2028", location: "Anywhere", workModes: ["Remote"], duration: "3 months", minStipend: "0", resume: "" } };
function builder(result: { data: unknown; error: unknown }) {
  const b: Record<string, unknown> = {};
  for (const method of ["select", "eq", "insert", "update", "order", "limit"]) b[method] = vi.fn(() => b);
  b["single"] = vi.fn(async () => result);
  b["maybeSingle"] = vi.fn(async () => result);
  b["then"] = (resolve: (r: unknown) => unknown) => Promise.resolve(result).then(resolve);
  return b;
}
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("TINYFISH_API_KEY", "test-key-not-real");
  vi.stubGlobal("fetch", mocks.fetch);
});
describe("saved searches and provider failures", () => {
  it("rejects another browser's search before provider calls or profile access", async () => {
    const b = builder({ data: null, error: null }); mocks.from.mockReturnValue(b);
    await expect(rerunSavedSearch(input.clientId, "search-id")).rejects.toThrow("not found for this browser");
    expect(b["eq"]).toHaveBeenCalledWith("client_id", input.clientId);
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it("reruns the stored profile and settings into a new search", async () => {
    const saved = builder({ data: { profile: input.profile, mode: "targets", targets: ["Acme"] }, error: null });
    const created = builder({ data: { id: "new-search" }, error: null });
    const updated = builder({ data: null, error: null });
    mocks.from.mockReturnValueOnce(saved).mockReturnValueOnce(created).mockReturnValue(updated);
    mocks.fetch.mockResolvedValue({ ok: true, json: async () => ({ results: [] }) });
    const result = await rerunSavedSearch(input.clientId, "old-search");
    expect(result.searchId).toBe("new-search");
    expect(created["insert"]).toHaveBeenCalledWith(expect.objectContaining({ profile: input.profile, mode: "targets", targets: ["Acme"] }));
  });
  it("marks the search failed when every provider search fails", async () => {
    const created = builder({ data: { id: "new-search" }, error: null });
    const updated = builder({ data: null, error: null });
    mocks.from.mockReturnValueOnce(created).mockReturnValue(updated);
    mocks.fetch.mockResolvedValue({ ok: false, status: 503 });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await runSearch(input);
    expect(result.error).toBeDefined();
    expect(updated["update"]).toHaveBeenCalledWith(expect.objectContaining({ status: "failed" }));
    log.mockRestore();
  });
  it("does not save unrelated employers in target-only mode", async () => {
    const created = builder({ data: { id: "new-search" }, error: null });
    const updated = builder({ data: null, error: null });
    mocks.from.mockReturnValueOnce(created).mockReturnValue(updated);
    mocks.fetch.mockImplementation(async (_url: string, init?: RequestInit) => ({ ok: true, json: async () => init?.method === "POST" ? { results: [{ url: "https://jobs.lever.co/other/123", text: "# Frontend Intern\nCompany: Other Employer\nApply now" }] } : { results: [{ url: "https://jobs.lever.co/other/123", title: "Frontend Intern" }] } }));
    const result = await runSearch({ ...input, mode: "targets", targets: ["Microsoft"] });
    expect(result.resultCount).toBe(0);
    expect(mocks.from).toHaveBeenCalledTimes(2);
    expect(updated["update"]).toHaveBeenCalledWith(expect.objectContaining({ failed_sources: [expect.objectContaining({ reason: "Employer did not match a requested target company" })] }));
  });
  it("persists failed sources without stopping other valid listings", async () => {
    const created = builder({ data: { id: "new-search" }, error: null });
    const inserted = builder({ data: null, error: null }); const updated = builder({ data: null, error: null });
    mocks.from.mockReturnValueOnce(created).mockReturnValueOnce(inserted).mockReturnValue(updated);
    mocks.fetch.mockImplementation(async (_url: string, init?: RequestInit) => ({ ok: true, json: async () => init?.method === "POST" ? { results: [{ url: "https://jobs.lever.co/acme/123", text: "# Frontend Intern\nCompany: Acme\nLocation: Remote\nApply now\nReact" }], errors: [{ url: "https://example.com/failed", error: "Access denied" }] } : { results: [{ url: "https://jobs.lever.co/acme/123", title: "Frontend Intern", snippet: "React" }] } }));
    const result = await runSearch(input);
    expect(result.resultCount).toBe(1);
    expect(result.failedCount).toBe(1);
    expect(inserted["insert"]).toHaveBeenCalledWith([expect.objectContaining({ company: "Acme", application_status: "OPEN", search_id: "new-search" })]);
    expect(updated["update"]).toHaveBeenCalledWith(expect.objectContaining({ status: "done", result_count: 1, failed_sources: [{ url: "https://example.com/failed", reason: "Access denied" }] }));
  });
});
