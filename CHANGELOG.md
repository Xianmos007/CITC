# CITC change log

Everything changed on the site, the database, and the services around it —
including manual changes that don't show up in git. Newest first.
Claude Code: add an entry at the end of every phase or manual change.

---

## 2026-12-27 — Flame icon when saved to a phone

Cristian asked for the CITC flame as the icon when he saves the app to his
phone. It applies to `/serve-day` and every other page.

### Code
- `public/apple-touch-icon.png`: the gold flame on the brand's ink, 180 px.
- `index.html`: points phones to it.

### Notes
- A shortcut saved before this keeps its old icon until it's removed and
  added again.

---

## 2026-12-24 — Partners' contact details are private

Cristian: "Make them private". Contact names and emails of partners were
never shown on a page, but anyone could read them through the site's public
data.

### Code
- `src/lib/content.js`: the public pages ask for named partner columns
  (`PARTNER_COLUMNS`) instead of all of them.
- `CLAUDE.md`: a new public column on `partners` needs a grant and a place in
  that list.

### Database
- Migration `0021_partner_contacts_private.sql`, run after the code was live:
  the public role can read only the columns the site shows, and a signed-in
  account that isn't an admin can't read partners at all. No data changed.
  Sign-up emails are unaffected (they use the service role).
- To undo: `grant select on public.partners to anon;`

### Notes
- One partner's contact details were also written in this file; taken out.
  Don't write partners' contact details here: the repo is public.

---

## 2026-12-23 — Ways to help is a stack of cards

Built from the mock-up Cristian approved ("Build it"). The old list looked
too much like a footer.

### Code
- `src/components/OppDeck.jsx` and `src/styles/deck.css` (new): the listings
  on Ways to help are a loose stack turned sideways by swiping, dragging,
  the names on top, Previous/Next or the arrow keys. With reduced motion the
  cards change without sliding. Home keeps its plain list.
- On a phone the page's three photos now come after the cards.
- Follow-up the same night: on a computer the edge of the stack cut off
  "Volunteer training"; names there now show whole.
- Admin: Partners has "Card color on Ways to help"; an opportunity has a
  short line and a photo for the card, and the preview shows the card.
- Shared texts and calendar entries no longer say "Church in the City Serve
  Day with Church in the City".
- `public/photos/serve-day-crew.jpg` (new): the photo on the Serve Day card,
  three adults, from Cristian's Drive.

### Database
- Migration `0020_ways_deck.sql`: `partners.card_color`,
  `opportunities.card_text`, `opportunities.card_image_url`, and a Church in
  the City row in `partners`, hidden from the Partners page.
- Colors: Church in the City gold, North Brevard Charities river blue,
  Better Together green, Hope for North Brevard black, Royal Oak clay. The
  churches have none yet, which shows as cream.
- Serve Day (`743bdcb9-241d-41f9-bed9-01d604e1f13a`): organization changed
  from North Brevard Charities (`7038032c-9186-4add-adb6-aefacdc300ca`) to
  Church in the City, plus a card line and photo. Thrift store shifts: a card
  line. The full descriptions didn't change.
- The training listing's own picture shows a child, so it is not on its card.
- Security advisors: nothing new.

**To go back:** revert this pull request's merge, then set Serve Day's
`partner_id` back to the North Brevard Charities id above.

---

## 2026-12-23 — Public copies of the hidden photo deleted

Cristian said yes to deleting both leftover public copies.

### Code
- Deleted the unused `src/assets/saturdays/young-volunteer.jpg`. Older
  commits and older branches still hold it.

### Storage and services
- Deleted the photo's file from the public `gallery` bucket. A copy checked
  as identical is in the private `serve-day` bucket under `held-photos/`.
- The row stays hidden, and its picture no longer loads in admin. Don't tick
  "Published" on it: the file has to go back in the `gallery` bucket first,
  and only when Cristian says so.
- Edge function `photo-takedown` did the copy and the delete. It is switched
  off (answers nothing useful) and can be deleted in the Supabase dashboard.

---

## 2026-12-23 — One photo hidden from the Photos page

### Database
- `gallery_photos` row `8580bbaf-02b1-4140-b7ea-37045f953b6a` set to
  `is_published = false`, on Cristian's word ("Take it off for now").
  Hidden, not deleted. The entry above says how it can go back.

---

## 2026-12-23 — Serve Day stories on Who we are

### Code
- `src/data/who.js`: one paragraph about homes helped on Serve Days, between
  the two "what we do" paragraphs. Cristian approved the wording. No names,
  on purpose. It can be changed in admin under Pages, Who we are, Paragraphs.

---

## 2026-12-23 — New look and plain wording across the public site

Built from the preview Cristian approved ("Change all of them except 7",
"I like it", "Use Two-piece", "You could go ahead and make the changes
live"). Admin, the Serve Day app, the sign-up path and the yard help form
work the way they did.

**To go back to the old site:** revert this pull request's merge on `main`
(the version before it is commit `37adeb4`), then put the old database
values below back.

### Code
- `src/styles/public.css` (new): the look of the public site, all inside
  `.public`. Jost headings, the real logo, white pages, plain rows instead
  of cards, square buttons. `site.css` keeps the photo layouts, motion,
  tint and grain and the hero drawing, which don't change.
- Menu: the logo and the links are two floating pieces of glass. Over the
  dark Serve Day block they turn dark, and after scrolling the logo shrinks
  to the flame. The blog is out of the menu until there are three posts;
  `/blog` and the post's link still work.
- Every page rewritten in plain words. Gone: numbered labels, italic gold
  words, slogans, arrows, the invented "letter" and Saturday language.
- Home shows the next Serve Day with date, time, place and a direct sign-up
  button, then other ways to help, photos, yard help and the partners.
- Photos: 21 new ones from the Serve Day folders in Drive
  (`src/assets/photos/`, `public/photos/`), none used twice, none with a
  child you can recognize.
- `useContent.js`: when the database can't be reached, pages say so and give
  an email address. They used to show made-up listings.
- Pages editor in admin: fields and labels match the new pages, and there is
  a Spanish label for each menu link. Two changes saved earlier (the "06 ·
  Serve Days" label and the old footer place) point at fields that are gone,
  so they do nothing. The rows are still there.
- `/links` and pages made in admin follow the new look.
- The admin panel and `/serve-day` no longer open blank in a browser that
  still holds the page from before an update: the page reloads itself once.
- Old photo and hero files are left in the repo, unused.

### Database (applied with the deploy)
Old values, in case they need to go back:
- Serve Day `743bdcb9`: location was empty; description was "Churches across
  our city are coming together to love our neighbors in practical ways.
  We'll go out into the community to help neighbors with yard work and the
  jobs around their homes they can't take care of themselves, then spend
  time together in fellowship."
- Training `92f96c3f`: title "Volunteer Training"; description "Join us
  virtually as we share about the mission of Better Together."; not marked
  online.
- Trinity `7ca67e06`: "Trinity Community Church is a welcoming church family
  in Titusville, Florida, gathering each Sunday at 10:00 AM to worship God
  through singing, prayer, and the clear, expositional preaching of His
  Word. / We are committed to glorifying the Father, exalting Jesus Christ,
  and depending on the Holy Spirit as we grow together in faith and serve
  one another." (two paragraphs)
- Crosswalk `0528a6fc`: "Local church in North Titusville."
- North Brevard Charities `7038032c`: "Our mission is to provide hope and
  help — empowering individuals to overcome hardships and rebuild stable,
  healthy lives."
- Better Together `25c20e43`: "Our volunteer host families provide
  short-term care for children, job fairs offer meaningful work
  opportunities, and mentors guide and encourage. Uplifting long-term
  relationships form, economic self-sufficiency becomes attainable, and
  families remain united."
- Hope `680288e0`: name "Hope For North Brevard"; "The mission of Hope for
  North Brevard, Inc. is to be “a catalyst for restoring hope and unity to
  youth and families in our community”. Hope for North Brevard will
  accomplish this mission by supporting 3 main areas of emphasis: Youth
  Services, Counseling Center, and Community Development."
- Royal Oak `cbe68a24`: "A Christ-centered ministry in Titusville that walks
  with single mothers and their families: teaching and mentoring moms as
  parents and leaders, helping restore broken relationships, and restoring a
  local property for community use, with job training and education to
  follow. Open to anyone in the community."
- Websites were empty for all partners but Royal Oak.
- Photos: five rows added (addresses under `thechurchinthecity.org/photos/`);
  the praying photo `2f846df4` moved from sort order 0 to -6.

### Services
- `send-signup-emails` redeployed: the email the team gets about a new
  sign-up now points to the admin panel instead of saying the panel is
  coming. Volunteers' emails are the same.

---

## 2026-12-23 — Serve Day: tools, shirt sizes and churches without the file

### Code
- `supabase/functions/serve-day-pull/answers.js`: Planning Center's API has
  no sign-up answers, but a People list can be built on one answer and the
  API says who is on it. The pull refreshes our lists ("Serve Day Jan 2027:
  size M", one per answer; the names are in that file), reads them, and
  sends each person's answers along with the names. Without the lists it
  works as before.
- `planningCenter.js`: a pull now fills in tools, sizes and churches, only
  when the answers changed, so edits made in the app stay. The attendee file
  still works and still gives the exact words and counts people typed.

### Services (Cristian's yes, Dec 23)
- Planning Center People: 25 lists named "Serve Day Jan 2027: ...", one per
  answer on the January 23 sign-up. Keep their names as they are. New
  choices on the form need a list here and a line in `answers.js`. The next
  Serve Day needs its own set.
- Redeployed `serve-day-pull` with the new `answers.js`, JWT checking off as
  before (it checks for an admin itself).

---

## 2026-12-23 — Serve Day planning app at /serve-day

Built Dec 22, put live Dec 23 on Cristian's yes.

### Code
- New private app at `/serve-day` (not in the menu, `noindex`, its own
  bundle). Signed-in admins get the planning side: people, teams, a page per
  property (pictures, map, needs), tools matched to jobs, PDF team sheets, a
  roster with shirt sizes, leader codes, settings. Everyone else gets the
  team leader sign-in, and sees nothing until it succeeds.
- `src/pages/serve-day/`: `PlanApp.jsx` and `views/` (admin), `LeaderApp.jsx`
  and `LeaderTeam.jsx` (phone view), `useServeDay.js` and `changes.js` (saves
  only the rows that changed; Undo), `backend.js` (Supabase),
  `planningCenter.js` (attendee CSV and name pulls), `pdf.js`. Styles in
  `src/styles/serve-day.css`, every class prefixed `sd-`.
- The rules (tool matching, what a leader may see) are in
  `supabase/functions/serve-day-leader/logic.js`, shared with the site.
- The CSV is read in the browser. Birthdates, medical notes and home
  addresses in it are never read or saved.
- `demo/`: the same app with made-up people and no database, for previews.
- Admin bar links to it. `serve-day` is a reserved page address.
- New packages, agreed Dec 22: `jspdf`, `jspdf-autotable` (loaded only when
  someone makes a PDF).

### Database (applied Dec 23)
- `0019_serve_day.sql`: `sd_events`, `sd_teams`, `sd_households`,
  `sd_people`, `sd_homes`, `sd_photos`, `sd_loans`, `sd_asks`,
  `sd_leader_codes`, `sd_leader_sessions`. Admins only through `is_admin()`;
  the public role has no access. Private storage bucket `serve-day`.
  `sd_leader_login` can only be called by the service role.
- Security advisors after: one new info note, `sd_leader_sessions` has row
  level security on and no policies. That is intended: only the edge
  function (service role) may touch leader sessions.

### Services
- Deployed edge functions `serve-day-leader` and `serve-day-pull`, both with
  JWT checking off (each does its own check).
- Secrets `PCO_APP_ID` and `PCO_SECRET` (a Planning Center access token)
  entered by Cristian Dec 23. First pull brought in all the sign-ups.
- 30 days after Serve Day: Settings > Erase neighbors' details.

---

## 2026-12-04 — Links to the yard help page

### Code
- Menu (desktop and phone): new "Yard help" entry after The Saturdays,
  pointing to `/help`. Added at the end of `site.navLinks` so menu wording
  saved in the admin Pages tab keeps lining up.
- Footer, "The city" column: new "Ask for yard help" link (added last in
  the column for the same reason).
- Home page: new yard help band between "This week's open hands" and the
  vision section, with an "Ask for yard help" button and an "En español"
  link (`/help?lang=es`). Words in `src/data/home.js` (`yardHelp`); it can
  be switched off in the admin Pages tab ("Home: sections" > Yard help).

### Database / services
- None.

---

## 2026-12-03 — Yard help request page at /help

### Code
- New page at `/help` where a neighbor can put their name on the yard help
  list (the QR code on the yard help cards points here). English and
  Spanish (`?lang=es`, or the "En español" link). Says plainly above the
  form that it isn't a promise: help depends on volunteers and dates, and
  needs are looked at in order of urgency. Fields: name, phone or email
  (one is required), street address, kind of help, details, best time,
  how they heard about us (includes city code enforcement). Honeypot plus
  a 3 second minimum, like the other public forms. Words live in
  `src/data/help.js`.
- `src/lib/helpRequests.js` inserts with a client UUID and no `.select()`,
  then calls the `notify-help-request` edge function (fire and forget).
- Share preview for `/help` in `pageMeta.js`; `help` added to reserved slugs.
- `scripts/yard-help-sheet.gs`: Apps Script for the "Yard help requests"
  Google Sheet. It adds each web request as a row and skips repeats.

### Database / services
- Migration `0018_help_requests.sql`: new `help_requests` table. RLS on;
  the public may insert a new request only; reading and updating need
  `is_admin()`. `notified_at` makes the alert run once per request.
- New edge function `notify-help-request`: emails ADMIN_EMAIL the request
  and posts it to the sheet's Apps Script web app when `HELP_SHEET_URL`
  and `HELP_SHEET_TOKEN` are set. Never emails the neighbor.
- Google Sheet "Yard help requests" made in Cristian's Drive, in the
  Church in the City folder: Requests tab (status dropdown, filters) and
  a Summary tab with counts by status and by how people heard about us.
- Applied migration 0018 and deployed `notify-help-request` (verify_jwt off,
  like `send-signup-emails`) on Cristian's yes, Dec 3. Security advisors:
  nothing new (only the known, accepted warnings).
- `npm audit --omit=dev`: 0 vulnerabilities.
- Still to do: Cristian's one-time Apps Script deploy, then set the
  `HELP_SHEET_URL` and `HELP_SHEET_TOKEN` secrets so requests reach the sheet.

---

## 2026-12-03 — Link-in-bio page at /links (branch `claude/project-thread-hpudkt`)

### Code
- New standalone page at `/links` for the Instagram and Facebook bios: the
  name, "Seek the welfare of the city.", and two choices, "What's Church in
  the City?" (opens /who) and "Serve now" (opens /volunteer), over the
  homepage's Titusville sunrise scene. No menu or footer. Words live in
  `src/data/links.js`.
- Share preview title and description for `/links` in `pageMeta.js`, so
  the prerender writes `dist/links/index.html`.
- `links` added to the reserved slugs for custom pages.

### Database / services
- None.

---

## 2026-12-03 — Partner sign-up links on opportunities (branch `claude/project-thread-47vybl`)

### Code
- Opportunities can carry a partner's own sign-up page. When set, the card
  and home row say "Sign-up is through <partner>" instead of the spots bar,
  and the opened need shows a "Sign up on their site" button that opens the
  partner's page in a new tab ("Sign-up is through <partner>" in its
  footer). CITC's signup form and spots count are hidden.
- Admin editor: new "Partner's sign-up page (optional)" field under
  Settings (https only); the opportunities list shows "Partner's site" in
  place of the count. The share text message drops the spots-left line.
- Works before the migration: the field is only sent when used.

### Database (`apply_migration`, after Cristian's yes)
- `supabase/migrations/0017_opportunity_signup_url.sql`: nullable
  `opportunities.signup_url`, https-only check. Existing RLS covers it.

### Data (after Cristian's yes)
- Two North Brevard Charities needs (Amanda Cazzolla OK'd posting, Dec 2):
  "Toys for Kids: holiday elves" (Dec 8 and 9, Melbourne) and "Thrift store
  shifts" (ongoing, Mon to Sat), each linking to NBC's sign-up page.

---

## 2026-11-30 — New pages from templates (branch `claude/project-thread-u5ajob`)

### Code
- Pages tab → **+ New page**: choose a template, name the page, set its
  address (thechurchinthecity.org/<address>), show or hide it, and add it
  to the menu with its own label. Delete is in the same editor (asks first).
- Two templates (`src/data/pageTemplates.js`): **Simple page** (heading,
  wide photo, paragraphs, optional invitation) and **Sections page**
  (heading, photo-and-text blocks that alternate sides, invitation).
- `src/pages/CustomPage.jsx` draws them with the site's existing styles;
  `App.jsx` serves `/:slug` from published pages, otherwise "not found".
  Pages and menu links load with the page text before the first render.
- Button links accept only a site path, an https address or mailto.

### Database (`apply_migration`)
- `supabase/migrations/0016_custom_pages.sql`: table `custom_pages`. RLS on;
  public reads published rows only; writes require `is_admin()`. Address
  format and reserved names checked in the database. Advisors: nothing new.

---

## 2026-11-30 — Pages tab in the admin panel (branch `claude/project-thread-u5ajob`)

### Code
- New **Pages** tab in the admin panel (`src/pages/admin/PagesView.jsx`).
  Pick a page (Home sections, Home text, Who we are, Partners, Find a need,
  The Saturdays, Field notes, Page photos, Menu and footer), edit labeled
  boxes, choose the gold headline word, switch home sections on or off, and
  pick page photos from the gallery or upload one. Save goes live at once.
- Only changed fields are stored. Everything else keeps the wording in
  `src/data/*.js`, so copy changed in code (e.g. the open de-slop PR) still
  shows wherever nothing was edited. Saved fields whose path no longer
  exists, or whose type doesn't match, are ignored.
- `src/lib/pageContent.js` loads the changes before the first render
  (`src/main.jsx`), giving up after 2 seconds and showing the code's
  wording if the database is slow or down.
- `src/data/homeSections.js` + `HomePage.jsx`: home sections can be hidden.
- Not editable here (on purpose): link addresses, page titles/link previews
  (`pageMeta.js`, used at build time), blog posts (markdown files).

### Database (`apply_migration`)
- `supabase/migrations/0015_page_content.sql`: table `page_content`
  (page key, `overrides` jsonb, `updated_at`). RLS on; public read; writes
  require `is_admin()`. Size and format checks. Security advisors: nothing
  new (only the known accepted warnings).

### Checks
- `npm run lint`, `npm run build` pass; `npm audit --omit=dev`: 0.

---

## 2026-11-12 — Featured volunteer needs listed first (branch `claude/project-thread-r382yy`)

### Code
- `compareOpportunities` in `src/lib/format.js` now puts featured
  opportunities (`is_featured`) ahead of the rest, even when their date is
  later. Within each group the order is unchanged: dated needs soonest
  first, then ongoing / undated. This sets the order on the volunteer page,
  the homepage hero tags and the homepage list.
- Homepage "This week's open hands" (`pickPreview` in `HomePage.jsx`): upcoming
  featured needs now lead the three-item list whatever their date, then the
  usual next-two-weeks needs fill the rest.
- Admin panel unchanged.

---

## 2026-11-12 — Volunteer data updates (database only, no code)

### Database (via `execute_sql`)
- Nov 14 "Boy Scout Food Drive" and "Titusville Turkey Giveaway" marked full
  with confirmed "Filled elsewhere" placeholder signups; placeholder
  volunteers "Filled elsewhere 11"–"17" added
  (`filled-elsewhere-N@placeholder.invalid`). No emails sent.
- New opportunity: "Church in the City Serve Day", Jan 23, 2027, 8 AM,
  4 hours, 50 spots, North Brevard Charities partner, featured. Location left
  blank for now.

## 2026-11-12 — Hero landscape exported for email (branch `export/hero-landscape`)

### Code
- New `scripts/export-hero-scene.mjs`: builds the homepage hero landscape from
  `src/components/HeroScene.jsx` as a static, standalone image (animations
  frozen at rest, windows lit, no site CSS needed). Run
  `node scripts/export-hero-scene.mjs` again if the scene changes; the PNG
  step needs `rsvg-convert`.
- New `public/assets/email/hero-landscape.svg` (1440x618, transparent) and
  `public/assets/email/hero-landscape.png` (1200x515, on paper `#FAF7F0`, for
  display at 600px wide in email). Once deployed the PNG is at
  `https://thechurchinthecity.org/assets/email/hero-landscape.png`.
- No change to the site itself.

---

## 2026-11-11 — New link preview image (branch `claude/project-thread-rs09bx`)

### Code
- `public/og-default.jpg` replaced with a 1200x630 preview in the redesign's
  look: the Titusville sunrise scene from the homepage hero (frozen with the
  windows lit), the flame and "Church in the City", the hero headline
  "Seek the welfare of the city." in Fraunces with "welfare" in gold, and the
  line "A network of local churches · Titusville, FL" in Figtree.
- The preview URL is now `og-default.jpg?v=2` in `index.html`,
  `src/data/pageMeta.js` (used by `Seo.jsx` and the prerender script) and
  `src/pages/BlogPost.jsx`, so Facebook, iMessage and others fetch the new
  file instead of a cached copy. Blog posts with their own cover keep it.

### Manual
- After deploy, rescrape the homepage in Facebook's Sharing Debugger.

---

## 2026-11-10 — Security hardening (branch `security/hardening`)

From a security review of the site, database, and hosting.

### Database (applied to Supabase)
- **Migration 0014** (`0014_tighten_gallery_and_functions.sql`): gallery
  tables and the `gallery` storage folder now require `is_admin()` to
  write (were open to any signed-in user); the folder accepts only JPEG /
  PNG / WebP up to 10 MB; `search_path` pinned on `is_admin`,
  `get_opportunity_signup_count`, `lookup_my_signups`, `touch_updated_at`.
  Verified: a non-admin signed-in user changes 0 gallery rows; admin and
  public reads unchanged. Supabase advisors: search-path warnings cleared.

### Code (GitHub)
- `npm audit fix`: react-router-dom 7.18.5, vite 8.3.7 (and dev tools).
  Packages the site ships: 0 known vulnerabilities. Remaining: 4 moderate
  in eslint's `minimatch` (lint tool only, needs a breaking upgrade).
- CLAUDE.md: standing rule to run `npm audit` and the Supabase security
  advisors with every update, and the permission rules to keep.

### Manual (Cristian, dashboards)
- GitHub → Settings → Pages → **Enforce HTTPS** (http:// was not
  redirecting).
- Supabase → Authentication → **Leaked password protection** on.
- Kept: second admin email `cristianmoscoso7@gmail.com` (Cristian's backup;
  no account yet; safe while public signups stay disabled).

## 2026-11-10 — Photos on inner pages (branch `design/inner-pages`)

### Code (GitHub)
- Who we are, Partners and Find a need headers now show a collage of three
  overlapping, slowly drifting Saturdays photos (`PhotoCollage`).
- Who we are gets a wide photo band between Mission and Origin (the former
  homepage hero photo of the boy with a rake).
- Sections on Who we are and Partners fade in as they scroll into view
  (shared `src/hooks/useReveal.js`, also used by the homepage).
- Three more gallery photos bundled in `src/assets/saturdays/`; which photo
  goes on which page is set in `src/data/pagePhotos.js`.

## 2026-11-10 — Fix: Partners page "How we serve together" list

### Code (GitHub)
- The redesign's hero tags used the class `.need`, which the Partners page
  already used for each "How we serve together" item, so those items were
  absolutely positioned and stacked on top of each other on the live site.
  Hero tags are now `.scene-tag`.
- Partners page shows one partner per row (the two-up layout squeezed
  each card's two columns).

## 2026-11-10 — Visual redesign (branch `redesign/calm-refresh`)

### Code (GitHub)
- **Visual redesign, no behaviour changes.** New look across all public
  pages: warm paper / ink / one gold accent, Fraunces + Figtree (the
  monospace label font is retired), rounded cards, pill buttons, floating
  pill nav, light footer. The dark top info bar and the scrolling word
  ticker are removed.
- **Homepage hero** is an animated illustration of Titusville at sunrise
  (`src/components/HeroScene.jsx`): Indian River, the Max Brewer Bridge,
  the beach, 1960s ranch homes, mid-century churches, and a shuttle on the
  pad across the river. Upcoming needs appear as small tags rising from
  buildings one at a time (display only). Motion stops for visitors who
  ask for reduced motion.
- **Homepage photos**: six Saturdays gallery photos bundled in
  `src/assets/saturdays/` (`src/data/homePhotos.js`) for a new "Real
  Saturdays" strip and behind the "From an event to a culture" panel, so
  edits to the gallery can't leave holes on the homepage. The previous
  hero photo (`hero-1600/900.webp`) is no longer shown.
- Merged with everything on `main` through Nov 9 (routing, accessibility
  pass, shared OppCard, admin split): all of main's markup, links, heading
  levels and logic are kept; only styles and layout changed. Main's colour
  tokens `--accent-text`, `--accent-display`, `--ok-text` are kept.

## 2026-11-09

### Database
- **Food Pantry Donation Sorting** (Nov 16) marked full. First done by
  lowering spots 4 → 2; switched the same day to the placeholder method:
  spots back to 4, plus 2 placeholder signups for volunteers who signed up
  outside the site. Shows 4 of 4.
- Created 10 reusable placeholder volunteers, "Filled elsewhere 1"–"10"
  (`filled-elsewhere-N@placeholder.invalid`, church "Placeholder").

## 2026-11-05 (evening)

### Database
- Added partner **Royal Oak Ministries** (ministry, Active, "Partner since
  2026", visible), from royaloakministries.org: single mothers & families,
  705 Harrison Street, Titusville. Contact details are in the admin.
  No logo yet.

## 2026-11-05 (evening) — Phase 4 and lookup_my_signups

### Code (GitHub)
- **PR #3 — Close `lookup_my_signups`** (merged). Adds
  `supabase/migrations/0012_close_lookup_my_signups.sql`; the spec's Phase 6
  storage migration is renumbered to `0013_inbox_uploads.sql`.
- **PR #4 — Audit Phase 4: admin opportunities** (merged, **not yet live** —
  see Deploy below). Admin panel split into `src/pages/admin/` and loaded
  only at `#admin`; admins stay signed in across refreshes. Opportunities
  list with Upcoming / Ongoing / Past / Drafts, real signup counts, and Edit,
  Duplicate, Roster, Copy link, Unpublish. Two-column editor with a live
  preview of the public card and popup; date picker, start time, duration
  presets, Ongoing, Online/location, what-to-bring and tag chips, partner
  defaults, Repeat (weekly / every 2 weeks / monthly). Roster with copy
  emails, CSV, move between confirmed and waitlist, copy text message.
  Public popup: Add to calendar (Google + .ics) is back.
- Checked before merging: build and lint clean; admin and public flows in a
  browser at 375px and 1280px against test data; the public pages against
  the live database (read-only, no signups); the combined code with PR #5.

### Database (Supabase connector)
- Applied `0012_close_lookup_my_signups` with `apply_migration`. Verified:
  `anon` and `authenticated` can no longer run `lookup_my_signups`;
  `submit_signup` and `get_signup_counts` still work for the public.
- Read back the three NBC needs added earlier: each has a start time and no
  text overrides, so they show the automatic date and calendar times.

### Deploy (GitHub Pages)
- The deploy for PR #4 (`886d4a9`) built fine but timed out on GitHub's side,
  and GitHub Pages still holds it as "in progress". Every later deploy
  (including PR #5, `ae7efbb`) is rejected with "due to in progress
  deployment". The live site is still on the PR #3 build. Retried 3 times;
  the proxy in Claude's session blocks the Pages API needed to cancel it.

### Settings & services
- New personal cloud environment **citc** for this repository, allowing
  `thechurchinthecity.org` and the Supabase API host, so sessions can
  smoke-test the live site.

### Still to do
- [ ] Unstick the GitHub Pages deploy, then smoke-test Phase 4 live
- [ ] Phase 5 — admin partners
- [ ] Phase 6 — inbox and public forms

---

## 2026-11-05

### Code (GitHub)
- **PR #5 — Accessibility fixes from ai-design-check** (merged). Ran the
  open-source ai-design-check scanner (enmerasoftware, MIT) on the live site
  and the repo, then fixed: low-contrast text (muted text now 0.68 ink;
  gold text uses a darker gold step `--citc-gold-650` for small text and
  `--citc-gold-600` for headline accent words; darker sage for small
  "full" labels; brighter muted text on dark grounds), minimum text size
  raised to 12 px, keyboard focus rings restored on inputs, cards and
  dialogs, form fields at 16 px so iPhones don't zoom, heading order
  (cards h3, footer and filter headings h2, partner names h2). Added
  `ai-design-check.json` (proper nouns). Live scan: 0 contrast, size or
  heading-order findings; code check: 0 errors. Deployed after
  re-running a Pages deploy that GitHub had stuck behind PR #4's.
- **PR #7 — Volunteer list heading** (merged). "Open this week & next"
  is now an h2 (the live scan caught h1 → h3 when the filter sidebar is
  hidden).

### Code (GitHub)
- **PR #1 — Audit Phase 1** (merged). Nav cleanup (removed duplicate
  "Volunteer Now"; "Find a need" is the single entry point; sentence-case
  labels), fixed literal `don’t`, hid empty modal sections, signup form
  validation, waitlist copy, dead buttons → mailto or hidden, hid zero-count
  filters, gallery alt text, hero image 5.1 MB → WebP (314 KB / 153 KB),
  hero spacing, modal accessibility, fixed pre-existing lint error.
- **PR #2 — Audit Phases 2–3** (merged). Real URLs for every page
  (`/who`, `/partners`, `/volunteer`, `/volunteer/:id`, `/gallery`, `/blog`),
  per-page share previews, past needs auto-hide, real signup counts, signups
  through `submit_signup` (server decides confirmed/waitlist), on-device
  form memory replaces email auto-fill, home page partners/stats from the
  database, waitlist email subject + Google Calendar link in confirmations,
  fixed home "open hands" layout and blank blog tab titles.

### Database (Supabase SQL editor)
- Ran `0010_audit.sql` — new opportunity fields (start_time, location,
  is_virtual, is_ongoing), partner fields (logo_url, website_url,
  default_location, is_visible), `inbox` table, `get_signup_counts()`,
  `submit_signup()`.
- Ran `0011_close_volunteers.sql` — volunteers table closed to the public.
  Verified with curl: returns `[]`.
- Set **Volunteer Training** `is_ongoing = true` (it was hidden as a past need).
- Added 3 North Brevard Charities needs by SQL:
  Boy Scout Food Drive (Sat Nov 14, 8 AM, The Grove Church, 10 spots),
  Titusville Turkey Giveaway (Sat Nov 14, 8 AM–5 PM, Isaac Campbell Park,
  17 spots), Food Pantry Donation Sorting (Mon Nov 16, 10 AM, United for
  Brevard Food Pantry, 4 spots). *(Confirm the SQL returned 3 rows.)*

### Settings & services (manual)
- Supabase → Authentication: **"Allow new users to sign up" turned OFF.**
  Only admin account: cristian.m@trinityfla.org.
- Supabase → Edge Functions: `send-signup-emails` redeployed from the
  dashboard with the PR #2 code.
- `supabase/schema.sql` committed (summary of tables, constraints,
  policies, functions).
- `CLAUDE.md` and `SPEC-audit-fixes.md` added to the repo.
- **Resend:** domain `thechurchinthecity.org` was **Failed** — confirmation
  emails were not sending (likely since launch). Added DNS records in
  Namecheap → Advanced DNS:
  - TXT `resend._domainkey` (DKIM)
  - TXT `send` → `v=spf1 include:amazonses.com ~all`
  - TXT `_dmarc` → `v=DMARC1; p=none;`
  - Mail Settings → Custom MX; MX `send` → `feedback-smtp.us-east-1.amazonses.com`, priority 10
  - GitHub Pages A/CNAME records left unchanged.
  Clicked Restart in Resend. Domain verified; confirmation email tested and
  received the same day.

### Still to do
- [x] Resend verified + confirmation email tested
- [x] Phase 4 — admin opportunities (also close `lookup_my_signups`) — see the evening entry

---

## Before 2026-11-05 — the original build (May–Aug 2026)

Reconstructed from the git history and earlier project notes. Database steps
from this period (migrations 0001–0006, Supabase setup, Resend setup) weren't
logged at the time; `supabase/schema.sql` shows the resulting state.

### August 2026
- **Aug 13** — Optional photo on opportunities, shown only when a need is
  opened (migration `0009_opportunity_image.sql`). Added build specs
  (`SPEC-prelaunch.md`, `SPEC-opportunity-image.md`).
- **Aug 12** — Mobile navigation menu; responsive fixes; site no longer
  crashes if Supabase keys are missing (falls back to built-in content).

### July 2026
- **Jul 31** — Pre-launch changes: volunteer needs shown as cards, partner
  churches section (partner `kind`: ministry / church, migration
  `0008_partner_kind.sql`), "New partner" form in the admin panel.

### June 2026
- **Jun 11** — Visual pass: removed mockup/placeholder content, fixed
  partner cards, improved volunteer layout.
- **Jun 8** — Home page partner cards updated to the real partners (North
  Brevard Charities, Better Together, Hope for North Brevard). Blog: real
  post featured, placeholder posts removed, cover image and layout fixes.
- **Jun 5** — First blog post published: "Let justice roll down."

### May 2026
- **May 28** — Blog rebuilt as a static markdown pipeline (markdown files in
  `src/content/blog`, cover images, share previews prerendered at build).
  Default share image added. Note: a Supabase-backed blog migration was
  drafted but never run.
- **May 27** — Per-page share/SEO tags (react-helmet-async); blog routing
  with React Router and the GitHub Pages deep-link fallback (`404.html`).
- **May 26** — Gallery: managed categories (migration
  `0007_gallery_categories.sql`) and batch photo upload with drag-and-drop
  and compression.
- **May 22–23** — Live volunteer signups: signup form, confirmation emails
  through the `send-signup-emails` edge function (Resend), live spot counts.
  Fixed: signup insert failing under RLS (client-generated id, no read-back);
  edge function 401 with new-format Supabase keys (explicit `apikey` /
  `Authorization` headers). Admin account created (cristian.m@trinityfla.org).
  Who We Are copy written.
- **May 21** — Site launched from the Claude Design handoff: React + Vite,
  GitHub Pages deploy, Supabase connected (Stage 2 env vars), custom domain
  `thechurchinthecity.org` (Namecheap DNS → GitHub Pages), admin panel at
  `/#admin`, flame logo, home / who / partners / volunteer / gallery pages.
