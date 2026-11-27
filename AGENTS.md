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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- The visitor flow lives in `src/parque/visit-engine.ts` (framework-free state machine); React screens in `src/parque/ParqueApp.tsx` only subscribe and call its actions. Why: timing, audio and navigation must stay in one place, as in the original app.
- Screens are selected by the URL hash (`/#evento`, `/#ruta`, ...) on the `/` route, not by separate routes. Why: printed access QR codes point at these hash addresses.
- All images, maps, audio and fonts are uploaded assets (`src/assets/parque/*.asset.json`) read only through `src/parque/media.ts`. Why: keeps binaries out of the repository.
- App styles are scoped under `.pb` in `src/styles.css` and use the brand tokens defined there. Why: the original global element styles must not leak into other pages.
- Crowd-level rules live in `src/lib/crowd.ts`; the detector POSTs counts to `/api/crowd` (or `/api/public/crowd`) with the `CROWD_WRITE_TOKEN` bearer token, the latest reading is stored in `crowd_readings`, and GET `/api/crowd` serves it (or proxies `CROWD_API_URL` when set). No fresh reading means "not available", never simulated numbers. Why: one source for thresholds and one shared live value for every visitor.
- Visit state and reviews stay in the visitor's browser storage. Why: the app is anonymous by design and collects no personal data.
- Access QR links are `<address>/?evento=<event id>#evento`, built and parsed only in `src/parque/access-link.ts`; the engine applies the link once at start-up and removes the parameter. `/acceso` builds one code per event from `publicAddress()` (the page's own origin, or `PUBLISHED_ADDRESS` on local and preview hosts). Why: printed codes must open the right event regardless of earlier visits and must never point at an editor preview.
- `crowd_readings` has no browser-facing read access; only server code reads and writes it (admin client in `src/lib/crowd.server.ts`). Why: the table must not be queryable directly from outside the app.
