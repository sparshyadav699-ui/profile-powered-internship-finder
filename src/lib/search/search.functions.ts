import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { profileSchema, validateSearch } from "@/lib/form-validation";

const clientId = z.string().uuid();

export const startSearch = createServerFn({ method: "POST" })
  .inputValidator((d) => {
    const v = z.object({ clientId, mode: z.enum(["discover", "targets", "hybrid"]), profile: profileSchema, targets: z.array(z.string().max(300)).max(25) }).parse(d);
    const err = validateSearch(v.mode, v.targets.join("\n"));
    if (err.targets) throw new Error(err.targets);
    return v;
  })
  .handler(async ({ data }) => {
    const { runSearch } = await import("./pipeline.server");
    return runSearch(data as never);
  });

export const getSearchHistory = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ clientId }).parse(d))
  .handler(async ({ data }) => (await import("./pipeline.server")).listSearches(data.clientId));

export const getSearchResults = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ clientId, searchId: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => (await import("./pipeline.server")).getResults(data.clientId, data.searchId));

export const rerunSearch = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ clientId, searchId: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => (await import("./pipeline.server")).rerunSavedSearch(data.clientId, data.searchId));
