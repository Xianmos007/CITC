# Church in the City (CITC) — thechurchinthecity.org

A network site for local churches in Titusville / North Brevard, FL. Ministries
post volunteer needs; people from partner churches sign up. Owner: Pastor
Cristian Moscoso (Trinity Church). He is not a full-time developer — explain
anything he must do himself in plain steps; don't narrate work already done.

## Stack
- React 19 + Vite 8, React Router 7, react-helmet-async (per-page OG tags)
- Supabase (project `xsdnopfsmrabhhqwlmyr`): Postgres + RLS, Storage (gallery
  images), Auth (admin only), Edge Function `send-signup-emails` (Resend)
- Hosted on GitHub Pages via `.github/workflows/deploy.yml` on every push to
  `main`. Custom domain is configured in the repo's Pages settings.
  `public/404.html` + the script in `index.html` handle SPA deep links.
- Env (baked at build): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
  (publishable key). Local: `.env.local`.

## Commands
- `npm run dev` — local dev
- `npm run build` — Vite build + `scripts/prerender.mjs` (writes
  `dist/<page>/index.html` and `dist/blog/<slug>/index.html` with per-page
  title + OG tags from `src/data/pageMeta.js` and the blog data)
- `npm run lint`

## Layout
- `src/App.jsx` — routing + public frame. Admin renders at `/#admin`.
- `src/components/Chrome.jsx` — floating menu (logo and links are two pieces
  of glass) and footer
- `src/styles/public.css` — the look of the public site, all inside `.public`.
  `site.css` holds the shared base, the photo layouts and motion, and the hero
  drawing. The admin panel and `/serve-day` keep their own older look.
- `src/styles/deck.css` + `src/components/OppDeck.jsx` — the stack of cards on
  Ways to help. Card color is per organization (`partners.card_color`, set in
  admin under Partners); a card's photo and short line are `card_image_url`
  and `card_text` on the opportunity, kept apart from `image_url` so nothing
  lands on a card unless someone chose it.
- `src/pages/` — public pages; `volunteer/` has BrowseTab + OppModal
- `src/pages/admin/` — admin panel, lazy-loaded at `#admin`: `AdminPage.jsx`
  (auth gate + tabs), one file per view (`OpportunitiesView`, `OppEditor`,
  `RosterDrawer`, `PartnersView`, `GalleryView`, `SignupsView`), shared
  pieces in `components/` (`Drawer`, `ChipInput`, `PhotoDropzone`)
- `src/pages/serve-day/` — private Serve Day planning app at `/serve-day`
  (admins, plus a name-and-code phone view for team leaders). Holds neighbors'
  addresses: keep it admin-only, and never let `leaderView()` in
  `supabase/functions/serve-day-leader/logic.js` return another team's people
  or homes. `demo/` runs it with made-up people:
  `npx vite build --config demo/vite.config.js`
- `src/components/OppCard.jsx` — one row of the list on Home, also used by the
  admin editor's live preview (as are `DeckCard`, `OppModalHead` and
  `OppDetailsBody`)
- `src/lib/` — `supabase.js` (public client, no session), `supabaseAdmin.js`
  (admin client, persisted session), `content.js` (public reads + row
  mappers), `format.js` (`formatWhen`), `share.js` (links, text message,
  calendar), `signups.js`, `admin.js` (admin CRUD), `galleryUpload.js`
- `src/hooks/useContent.js` — loads DB content once; if the DB is
  unreachable, pages say so and give the team's email (no made-up listings)
- `src/data/` — editable copy for each page (headings, nav, footer).
  `pagePhotos.js` and `homePhotos.js` pick the photos: no photo on two pages
- `src/content/blog/*.md` + `src/data/blog.js` — blog is a **static markdown
  pipeline**, not Supabase. Migration "0008_blog.sql" was never run; ignore it.
- `supabase/migrations/` — only 0007+ are in the repo; earlier schema lives in
  `supabase/schema.sql` once Cristian exports it. Read it before writing SQL.

## How we work
Cristian wants Claude to carry work end to end, not hand him steps. Do the
work yourself; only stop for him where marked **ask first**.

- **Database:** use the Supabase connector (project `xsdnopfsmrabhhqwlmyr`).
  Still write each migration as a numbered, idempotent file in
  `supabase/migrations/` (`if not exists`, `drop policy if exists`,
  `begin; … commit;`), commit it, then apply it yourself with
  `apply_migration`. Get the order right relative to merging code (additive
  changes before the deploy that needs them; closing/dropping after).
- **Data:** add or edit opportunities, partners, gallery rows yourself with
  `execute_sql` when Cristian gives you the details. Read back what you wrote.
- **Spots filled outside the site:** when Cristian says a need is full or
  that N people signed up elsewhere, don't lower `total_spots`. Add confirmed
  signups from the placeholder volunteers "Filled elsewhere 1"–"10"
  (`filled-elsewhere-N@placeholder.invalid`; add more numbers if ever
  needed). Insert them with SQL so no email is sent. Anything that emails or
  exports a roster must skip `@placeholder.invalid` addresses.
- **Edge functions:** deploy changed functions yourself with
  `deploy_edge_function`, then check `query_logs` for errors after a test.
- **Security check (every update):** before merging any change, run
  `npm audit --omit=dev` (packages the site ships). After any change to the
  database (tables, policies, functions, storage), the admin panel, auth, or
  an edge function, also run the Supabase security advisors
  (`get_advisors`, type `security`). Fix anything new before merging, or
  say why it's acceptable in the PR and CHANGELOG. Known, accepted
  advisor warnings (don't re-raise): the public site intentionally calls the
  SECURITY DEFINER functions `submit_signup`, `get_signup_counts`,
  `get_opportunity_signup_count` and `is_admin` (used by RLS policies).
  Rules to keep: partners' contact name and email are admin-only, so the
  public role can read only the `partners` columns granted in
  `0021_partner_contacts_private.sql` (a new public column needs a grant
  there and a place in `PARTNER_COLUMNS` in `content.js`);
  every table has RLS on; anything beyond public reads and
  the signup path requires `is_admin()` (never just "signed in"); new
  SECURITY DEFINER functions get `set search_path = public`; public signups
  in Supabase Auth stay **disabled** (admin rights come from the email list
  in `public.admins`).
- **Git:** work on a branch, commit in small steps, open a PR. When
  `npm run build` and `npm run lint` pass and the change is checked at 375px
  and 1280px, merge the PR yourself, wait for the GitHub Pages deploy, and
  smoke-test the live site.
- **Ask first** before: deleting rows or files, dropping tables/columns,
  removing or loosening RLS policies, touching auth settings or secrets,
  anything that emails real volunteers, or anything you can't undo.
- **CHANGELOG.md:** at the end of every phase or change, add a dated entry
  covering code, database, and any manual/service changes.
- Code must keep working **before** a migration runs where reasonable (see the
  `image_url` handling in `content.js`/`admin.js` for the pattern).
- If the Supabase connector isn't available in a session, say so and fall
  back to giving Cristian the SQL to paste.
- Things only Cristian can do (DNS at Namecheap, Resend dashboard, GitHub and
  Supabase account settings): tell him in plain, numbered steps.

## Known gotchas (already solved — don't regress)
- **RLS + RETURNING:** anon can insert into `signups` but not select, so
  inserts use a client-generated UUID and **no `.select()`**.
- **Edge function 401 with new-format keys:** pass `apikey` and
  `Authorization: Bearer <publishable key>` headers explicitly on
  `functions.invoke`.
- `vite.config.js` `base` comes from `BASE_PATH` (set to `/` for the custom domain).
- JSX text doesn't process `’`-style escapes — use the real character.

## Brand rules (non-negotiable)
(Public site, as Cristian approved it on Dec 23, 2026.)
- Fonts: Jost 600/700 for headings (`--serif` inside `.public`), Figtree
  (`--sans`) for everything else. No italic or gold words in headings, no
  small caps labels above them, no section numbers.
- The real logo (`src/assets/logo.png`, `logo-white.png`), not typed out.
- White pages, ink `#1C1A16` text, gold only for links' underline and
  the Serve Day button, river blue-green behind the yard help block. The hero
  keeps its sunrise colors. Tokens in `tokens.css` and at the top of
  `public.css`; no new colors.
- Sentence case for headings, buttons, nav. Never Title Case.
- Lists are plain rows with a line between them, no cards. The one exception
  is the stack on Ways to help (Cristian's choice, Dec 23, 2026): the work and
  the organization lead, the date stays small, the cards lie at slightly
  different angles, and photos carry the name on a soft fade, never a black
  bar. Buttons have a 4px radius; only the menu and those cards are rounded.
- Serve Day's organization is Church in the City (a row in `partners` that is
  hidden from the Partners page), not North Brevard Charities.
- Photos keep the layouts, motion, tint and grain in `site.css` (Cristian's
  choice), and the hero drawing and its animation stay.
- No emoji, no arrows in buttons. Motion gentle; honor
  `prefers-reduced-motion`.
- Voice: say the plain fact (who, what day, where). No slogans, no em-dashes,
  nothing about how people will feel, and nothing we can't back up.
- No photos where a child can be recognized unless Cristian says the
  parents agreed.
- The blog goes back in the menu when there are three posts.
- No new dependencies unless the spec names one or Cristian agrees.

## Current work
`SPEC-audit-fixes.md` — six phases (public fixes → DB migration → real URLs →
admin opportunities → admin partners → inbox/public forms). Do one phase per
PR, in order. Phase 0 and running the Phase 2 migration are Cristian's.
`SPEC-prelaunch.md` and `SPEC-opportunity-image.md` are earlier, completed specs.

## Confirmed partners
North Brevard Charities, Better Together, Hope for North Brevard.
