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

## Invitation page
- The home page is a ported single-file invitation: static markup in `src/invitation/markup.html` (injected by `src/routes/index.tsx`) driven by the vanilla DOM script `src/invitation/invitation-script.js`, loaded client-only. Edit those two files rather than rewriting the page in React, so it stays identical to the owner's original design.
- Guest responses go through server functions in `src/lib/rsvp.functions.ts`; the tables have no client access. Owner-only functions check the management password in `src/lib/admin.server.ts`: the hashed password in `admin_settings` once the owner has changed it in the app, otherwise the `ADMIN_KEY` secret.
- The shared guest list lives in the `guests` table and is the source of truth once it has rows; the original card's encrypted list (`src/lib/legacy-guests.server.ts`, server-only so it cannot be downloaded and attacked offline) is only the fallback while it is empty: the browser derives a key from the typed code and the server returns a guest only if that key opens a record. Sheet parsing and list merging are pure functions in `src/lib/guest-import.ts` so they stay testable outside the DOM script.
- Ceremony details, contact numbers and the two owner-changeable pictures live in the single `event_settings` row (pictures in the private `invitation` bucket, served by long-lived signed links); browser storage is only a cache. Contact numbers leave the server only with a valid invitation code or the management password (`src/lib/event.shared.ts`). Why: owner edits must reach every guest and phone numbers must not be scrapeable.
- The code box makes one call, `openInvitation` in `src/lib/event.functions.ts`, which answers for both guests and the owner. Why: each call is a slow round trip on the Vercel copy.

## Hosting outside Lovable
- The repo must also build and run on Vercel straight from GitHub, so page images live in `public/images/` (not Lovable Assets) and no `vercel.json` overrides the build. Why: asset URLs and database keys exist only on Lovable hosting.
- On Vercel (`VERCEL` set) or where `SUPABASE_SERVICE_ROLE_KEY` is missing, the request middleware in `src/start.ts` forwards every server-function call to the Lovable-published app (`src/lib/hosted-backend.ts`). Keep that app published, and keep server-function file and export names stable between publishes, since the forwarded call is matched by them. A new or renamed server function needs a Lovable publish before the Vercel copy can use it.
