<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Internship Finder
- Profile and search settings live in a React context (src/lib/app-store.tsx) saved to localStorage; frontend-only until a backend is added.
- Never generate or hardcode internship results; `results` stays empty until real search data is wired in.
- Keep profile and search-mode rules in src/lib/form-validation.ts so form checks and unit tests use the same validation logic.

- Keep bounded, client-safe query generation in src/lib/search/queries.ts so discovery rules can be tested without server credentials.
- Saved-search reruns must verify both search ID and the browser capability ID before reading the stored profile; do not return that profile to the caller.
- Reject unisolated listing hubs and leave unsupported employer names unstated to avoid composite or invented internships.
- Target labels require employer-name or supplied-host evidence, never just a result from a target query; target-only mode excludes unconfirmed employers.
