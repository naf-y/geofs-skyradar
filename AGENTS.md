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
- Pilots appear on the radar only via `/api/public/report` with a per-account token from `pilot_tokens`; why: GeoFS runs on another site so it cannot use the browser session.
- Owner status is decided server-side by comparing the account email to the `OWNER_EMAIL` secret; why: the owner's email must never be in code or shown to visitors.
- Map tiles come from OpenStreetMap with attribution kept; why: free and licence-safe.
- Email-free pilot access uses hashed private capability tokens in radar_access; GeoFS IDs are self-reported, never identity proof or owner authorization.
- The public pilot directory contains only opted-in GeoFS IDs and callsigns; never copy GeoFS session data or private account fields.
- Persist report positions for selected-flight trails, clear on STOP or stale session, and prune after 12 hours; why: trails survive viewer reloads without joining separate flights.
- The uploaded 3DS aircraft is converted offline to a normalized GLB and rendered only in the client-only radar subtree; why: avoid runtime conversion and SSR WebGL access.
