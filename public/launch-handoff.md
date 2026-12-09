# WorldEndurance replacement handoff

## Installation

This is a separate, owner-private installation. Its catalog contains 438 source-linked event records in 77 countries at launch. On December 9, 2026, 323 were upcoming or ongoing and 115 had ended. The incumbent's public home page reported 21,789 records in 126 countries. The incumbent's database, user directory and domain have not been migrated.

## Feature inventory

| Area | Available in this installation | Dependency for cutover |
| --- | --- | --- |
| Discovery | City and worldwide discovery, text and discipline search, dates, course and difficulty, price in 14 display currencies, certification, altitude, registration, format, sorting, timeline, list, calendar and pagination | Historical catalog and metadata export |
| Map | Country geometry, race points and density, zoom, drag, filters, selectable grouped markers, event list, mobile layout | Better coordinates for rows with missing or approximate locations |
| Race detail | Dates, venue, distance, organizer, official registration handoff, provenance, last checked time, transparent eight-part quality calculation, save, calendar download, share, alerts, reporting | Upstream ownership, media, historical signals and registration coverage |
| Race decision tools | Explainable personal matching, with country, month, sport, format, budget and difficulty. Shareable comparison for two or three races | Import absent cost, difficulty and course attributes to increase coverage |
| Runner passport | Hosted sign-in, account-scoped saved races, alerts, preferences, personal bests, change feed and race-week reminders | Existing athlete accounts and verified identity mapping. The original email/phone account sign-in requires the company's identity service or an agreed migration |
| Community | Reviewed comments, ratings that open after the event ends, archive sorting, duplicate-rating protection and private problem reports | Historical community records and moderation policy |
| Organizers | Separate organization verification and per-race claims, evidence link and private attachment, bilingual new submissions and changes, approval workflow and views, saves and official link counts for claimed races | Bring over existing verified organizations, account owners and race claims |
| Platform operations | Owner-only review desk, audit trail, source refresh, stable-ID JSON batch import, optional reviewed AI translation and source checks | Incumbent crawler inventory, queue definitions, provider agreements, quality rules, credentials and approved historical imports |
| Data partners | Pilot request, hashed one-time bearer keys, sandbox fixtures, production data scope, read/export permissions, request IDs, daily quotas, revocation, audit history, OpenAPI, JSON and CSV | External partner distribution permissions and public gateway. The current host is owner-private. Production exports only include records explicitly marked as authorized |
| Company | About, mission, organizer services, API docs, source credits, copyright requests and careers role listings linking to the official applications | Approved company copy, legal contacts and recruitment destinations for a domain cutover |

The public site describes paid placements and billing as future organizer products. This installation has no active billing. Exact behavior behind the incumbent administrator and organizer sign-ins remains unverified.

## Race sources

The catalog includes organizer and series listings from World Athletics, Abbott World Marathon Majors, GFNY, UTMB, IRONMAN, World Triathlon, Start 2 Finish, Whitewater and other official organizers and registration providers. Facts retain source URLs. Missing prices and registration states remain unknown. Registration availability, event dates and cancellation are different signals. A race date or a registration button alone does not establish availability.

Seven allowlisted official event pages support a key-free check. A direct fetch updates the same race ID, logs staged changes and retains an independent registration check time. Some organizers publish dates without providing entry availability. The source check then preserves the prior registration state. A source error preserves the last published record. A signed external source worker can verify the same official pages independently and deliver field updates to the database when direct hosted requests fail. First-party coverage can be extended by adding and testing source-specific mappings. Map pins can indicate city centers. The illustrations are original platform artwork.

## Credentials and ownership

Configure actual credentials in the site's server environment. Keep them out of chat messages, source files and front-end code.

| Purpose | Server setting | How to obtain it |
| --- | --- | --- |
| Connect the startup's catalog | WORLDENDURANCE_PARTNER_KEY | Ask the startup administrator for a sandbox or production partner bearer key and an approved data-export scope at https://worldendurance.ai/en/data/api. Request events.read and dataset.export when an export is authorized. The owner can also supply a complete licensed data export. An API key does not include users or internal systems. |
| Live RunSignup entry check | RSU_API_REG and RSU_API_REG_SECRET | Sign into https://runsignup.com/API/ApiKeys, select Register as an API caller, describe the public race-calendar lookup, review the developer contract and create the caller. Copy the caller token and one-time secret into the server settings. Use explicit publication and redistribution rights before including licensed provider data in downstream feeds. |
| Email digests and reminders | RESEND_API_KEY and ALERT_FROM | Add and verify the startup's sending domain at https://resend.com/domains. Create a Sending access key at https://resend.com/api-keys and choose a From address on that verified domain. Runners must opt in on their own passport. |
| AI-assisted Chinese drafts | OPENAI_API_KEY and optional ENRICHMENT_MODEL | The startup's API project owner can create a project-scoped key at https://platform.openai.com/api-keys. Public event fields are sent for a translation draft only when an administrator requests one. A reviewer must approve it before publication. |
| Owner review access | ADMIN_EMAIL | Already configured for the owner of this private installation. Hosted identity is verified at the edge. |

## Data migration

First obtain a schema or anonymized sample, the incumbent's stable IDs and locale fields, and an inventory of source rights. Get the private account export, organizer approvals, claim relations, reviews and notification preferences separately from the published race export. Reconcile a small batch before any production cutover.

The review desk accepts an authorized JSON array of up to 250 events per batch. Download /import-example.json for the public-event shape. Each event requires id, title, ISO date, city, ISO country code and official URL. Re-importing the same ID updates the existing event. The importer validates the entire batch before writing. A partially completed import can be retried with the same IDs. Rights to serve public listings and rights to redistribute data through the partner API are separate flags. Reconcile counts, source IDs, status transitions, bilingual fidelity and ownership before routing the production domain.

## Verification

Run npm run check:service for isolated SQLite-backed integration checks covering identity boundaries, private favorites, moderation, ownership, evidence, repeated imports, status alerts, scoped API exports and one-time keys. The official refresh test simulates a provider status change without adding a duplicate. A real live source check can also be run from a supported race's detail screen. Upstream API contracts that require credentials need an additional sandbox test once those credentials are supplied.

A production decision still requires reconciliation against the startup's data and private workflows, real authentication and mail-provider checks, accessibility and load testing at production scale, and explicit domain-cutover authorization.
