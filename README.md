# WorldEndurance

A bilingual endurance race calendar for runners. Explore a race by date, location, distance or discipline, compare editions side by side, and save a race to an athlete passport. Each detail page links to its source so a runner can check who published the listing and where to enter.

The React app has two deployment targets. Vercel runs the Next.js frontend, API and daily refresh. Supabase provides PostgreSQL and email sign-in for runners. The original private Sites installation runs Vinext on a Cloudflare Worker with D1. Both use the same catalog and race service.

## Deploy on Vercel

1. Open your Vercel project. Use the repository root (`.`), production branch `main`, **Next.js** and **Node.js 24.x**. Leave install, build and output overrides at their defaults. [vercel.json](vercel.json) selects the native Next.js build.
2. Create or select a **dedicated Supabase project**. Under **Connect**, copy the **Transaction pooler** PostgreSQL URI (port 6543). Use its database password in the URI, URL-encode special characters, and enable TLS. Under **Project Settings → API Keys**, copy the publishable key. Copy the project URL from the project’s Connect dialog.
3. In Supabase **Authentication**, enable the **Email** provider and allow new user sign-ups for public registration. Set the **Site URL** to the stable HTTPS production domain in Vercel. In the **Magic Link** and **Confirm signup** email templates, include `{{ .Token }}` in the body so runners receive a code to enter on the site. Configure your transactional email provider under **SMTP Settings** and verify its sender domain. Supabase’s default email service restricts recipients to team addresses. [Email sign-in guide](https://supabase.com/docs/guides/auth/auth-email-passwordless) · [Production SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
4. Add the following server-side variables to **Vercel → Settings → Environment Variables → Production**. Use a separate Supabase project and secrets for previews that need live writes.

| Variable | Value |
| --- | --- |
| `POSTGRES_URL` | The Supabase transaction pooler URI. The backend also accepts `DATABASE_URL`. |
| `SUPABASE_URL` | Supabase project URL, e.g. `https://YOUR-PROJECT.supabase.co` |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key for the same project |
| `ADMIN_EMAIL` | Email address of the intended administrator, verified via Supabase sign-in |
| `CRON_SECRET` | A random secret generated with `openssl rand -hex 32` for daily refresh |

5. Redeploy the latest `main` commit after saving the variables. The first database-backed request initializes the app schema and requires a database role that can create schemas, tables and indexes. Leave `worldendurance_private` outside Supabase’s Data API exposed schemas. Application queries go through the Vercel API.
6. Open `/en`, sign in with a real runner email, save a race, then reload the passport. Verify that a second signed-in user sees only their own saves. Migration 3 inserts the 438 source-linked editions into Supabase and preserves any newer database records. The production cron runs at **11:00 UTC** and refreshes supported official pages. Optional provider credentials are listed below.

The production runner identity belongs to Supabase Auth. Deployments moving existing accounts from an earlier login provider need a verified identity mapping for their private saves and history. Private Sites/D1 records and other databases require a separate data migration.

## Run the Vercel version locally

Use Node.js 24.x. Run `npm ci`, place your development settings in `.env.local`, then run `npm run dev:vercel` and open `http://localhost:3000/en`. Use your development Supabase project for email and storage. To exercise the production build, run `npm run build:vercel` and `npm run start:vercel`.

Run `node scripts/check-vercel-auth.mjs` for the authentication checks. To run the service suite on PostgreSQL, set `PG_TEST_ADMIN_URL` to a **test** Postgres connection with the `CREATEDB` privilege and run `npm run check:service -- --postgres`. The suite creates and removes a uniquely named test database.

## Run the Cloudflare version locally

Use Node.js 24.x and npm. From a fresh clone, build the app, apply the migrations in filename order to a local D1 database, then start the Worker. The following commands use a POSIX shell.

```sh
npm ci
npm run build
for migration in drizzle/*.sql; do
  npx --no-install wrangler d1 execute DB --local \
    --config dist/server/wrangler.json --persist-to .wrangler/state \
    --file "$migration" || exit 1
done
npm start
```

Open the local URL printed by Wrangler and visit `/en`. Apply these initial migrations once per fresh database. Use `npm run dev` for hot reload while changing the interface. Use `npm run check:service` for the isolated SQLite integration suite and `npx --no-install tsc --noEmit` for the TypeScript check.

Anonymous browsing works from the bundled catalog. The original deployment gets verified visitor identities from its hosting gateway. The Vercel version verifies runner identities with Supabase Auth. Set `ADMIN_EMAIL` to the intended review account.

## Where the races came from

The December 9, 2026 snapshot contains **438 distinct race editions across 77 countries**. On that date, 323 were upcoming or underway and 115 had ended. The table counts the publisher recorded in each edition's `source` field. A publisher can be an organizer, registration provider, governing body or directory. In particular, the Abbott figure counts listings in its broader race directory.

| Catalog source | Editions | Directory or example source page |
| --- | ---: | --- |
| Abbott World Marathon Majors | 398 | [Race directory](https://www.worldmarathonmajors.com/races) |
| GFNY | 13 | [Cycling calendar](https://gfny.com/) |
| UTMB World Series | 4 | [HOKA UTMB Mont-Blanc](https://utmb.world/news/Schedule-Mont-Blanc) |
| Whitewater | 4 | [Rocky Road](https://whitewater.org/race/rocky-road/) |
| Go Ahead Events | 3 | [Event directory](https://goaheadevents.com/event-directory/) |
| Race Roster | 3 | [Charlotte Running Company Trail Race](https://crctrailrace.raceroster.com/) |
| RunSignup | 2 | [Jingle Bell Run](https://runsignup.com/Race/JingleBellRunCharlotte/Page/Event-Details) |
| Start 2 Finish | 2 | [Run Run Rudolph](https://www.s2fevents.com/charlotteevents/run-run-rudolph-5k-10k-2) |
| World Triathlon | 2 | [World Triathlon Championship Finals Hamburg](https://triathlon.org/events/2027-wch-hamburg) |
| City of Charlotte | 1 | [Novant Health Charlotte Marathon](https://www.charlottenc.gov/City-News/Charlotte-Marathon-New-in-2026) |
| Grand Départ GB | 1 | [Tour de France Femmes – British Grand Départ](https://www.letourgb.com/resident-info/) |
| IRONMAN | 1 | [IRONMAN 70.3 North Carolina](https://in.usa.ironman.com/2027-ironman-703-north-carolina) |
| Tour de France | 1 | [Tour de France](https://www.letour.fr/en/) |
| Umstead 100 | 1 | [Umstead 100](https://umstead100.org/) |
| Uwharrie Mountain Run | 1 | [Uwharrie Mountain Run](https://www.uwharriemountainrun.com/) |
| World Athletics | 1 | [World Athletics Road Running Championships](https://worldathletics.org/competitions/world-athletics-road-running-championships/yangzhou27) |
| **Total** | **438** | |

Inspect any edition in [catalog.json](lib/world/catalog.json). Its `id` identifies the edition in this app, `sourceUrl` points to the cited listing, and `url` points to the event or registration site. Records can also carry a provider's `sourceId` and a separate `registerUrl`. For example, the Charlotte Jingle Bell Run cites RunSignup race **129258** and names the Arthritis Foundation as host.

### What Refresh checks

Seven allowlisted official event pages support a key-free refresh. When a page publishes usable evidence, the service updates the existing edition and records which facts changed. The event date and registration state are independent. A source that publishes a new date without a registration signal leaves the existing registration state intact. Other source-linked records retain their snapshot facts until an authorized import or a supported provider updates them.

The detail screen can request an individual check. On Vercel, the cron entry in `vercel.json` calls an authenticated route for supported upcoming events. The private Sites installation uses its own external schedule. [Official page mappings](lib/world/official.js) and the [private Sites installation’s signed external checker](public/official-source-check.py) show how pages are checked. The integration suite exercises an open-to-closed transition and checks the edition count after refresh. The partner sandbox serves separately labeled fictional fixtures.

## Optional integrations

Keep credentials in server-side secret settings. The bundled catalog and seven official-page checks require no third-party API key.

| Integration | Server settings | Access |
| --- | --- | --- |
| RunSignup registration lookup | `RSU_API_REG`, `RSU_API_REG_SECRET` | Register an API caller through [RunSignup API Keys](https://runsignup.com/API/ApiKeys). |
| Incumbent catalog import | `WORLDENDURANCE_PARTNER_KEY` | Request a partner key and authorized export scope from [WorldEndurance](https://worldendurance.ai/en/data/api). |
| Opt-in athlete email | `RESEND_API_KEY`, `ALERT_FROM` | Verify a [sending domain](https://resend.com/domains) and create a [Resend sending key](https://resend.com/api-keys). |
| Chinese translation drafts for moderation | `OPENAI_API_KEY`, optional `ENRICHMENT_MODEL` | Create a [project API key](https://platform.openai.com/api-keys). |

## Repository guide

| Path | Contents |
| --- | --- |
| [app/](app/) | Runner discovery, race details, passport, bilingual navigation and organizer and reviewer workspaces |
| [lib/world/](lib/world/) | Event model, catalog, refresh providers, moderation service and scoped partner API |
| [drizzle/](drizzle/) | Ordered D1 migrations |
| [components/ui/](components/ui/) | Shared interface components |
| [scripts/check-race-service.mjs](scripts/check-race-service.mjs) | Integration checks for authorization, private saves, moderation, imports, notifications and refresh |
| [public/](public/) | Poster artwork, map assets and attribution, sample import and external source checker |
| [worker/](worker/) | Worker entry point |

Source files include a file header and a comment before each function, including callbacks. JSON manifests and datasets use standard JSON syntax. The lockfile, binary artwork and license texts retain their original formats.

See the [operational handoff](public/launch-handoff.md) for contributor access, migration requirements, private workflow coverage and checks before a production cutover. The incumbent's complete catalog, accounts and organizer history require an authorized migration.

## WorldEndurance Cinema v2

Open the site root, `/en` or `/zh`. Next.js serves Cinema for public pages and keeps the API, static assets and staff admin routes separate. For a standalone preview run `python3 -m http.server 8080 --directory public` and visit http://localhost:8080/cinema-v2.html. Serve the entire public directory so the scripts, fonts, videos and map layers load.

Cinema uses a local snapshot of 438 race editions. Cinema checks the API for updated availability and pricing on matching editions. Email sign-in and account bookmarks require the configured Supabase service. Guest profiles, guest bookmarks and organizer previews use local browser storage. See the credits in the HTML for media and map attribution.
