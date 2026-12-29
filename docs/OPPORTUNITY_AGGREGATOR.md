# MajorMap opportunity aggregator

See the [December 28 production review](DISCOVERY_PRODUCTION_2026-12-28.md) for current scheduling, CPU, capacity, translation checks and rollback. The [December 22 staged rollout](DISCOVERY_CAPACITY_2026-12-22.md) describes the host dependencies. Earlier reports cover [automatic discovery on December 22](AUTOMATIC_DISCOVERY_2026-12-22.md), [saved cities on December 18](NEW_CITY_DISCOVERY_2026-12-18.md), [English details on December 17](OPPORTUNITY_DETAILS_2026-12-17.md) and [exact-city checks on December 16](EXACT_CITY_DISCOVERY_2026-12-16.md). The dated notes below describe earlier deployments and budgets.

Updated on **2026-12-13**. The user confirmed **Workers Free**; `ENABLED=true` and `FREE_PLAN_CONFIRMED=true` remain deployed with the existing 15-minute cron. Brave remains disabled. PocketBase still hosts the shared queue. No paid service, subscription or dependency was added.

## Student-quality update

The earlier two cultural listings described below are now archived. OpenAgenda searches no longer include exhibition/conference keywords. Automatic publication requires a supported opportunity type in the title, a student audience and participation instructions in the source text. Existing approved-source AI extraction also requires source-evidenced student eligibility. Missing evidence stays unpublished; no facts or deadlines are inferred.

Native query generation now disables reasoning for the translation-only call and requests a strict JSON schema. The model and 500-token cap are unchanged. German and Japanese plans have been generated successfully by the actual Cloudflare AI binding and cached in production. The first Brazil run exposed invalid JSON structure; a Portuguese retry is covered in the production results below. Country ISO codes continue to be checked independently with Wikidata.

**New permitted adapter: Himalayas public jobs API.** [API documentation](https://himalayas.app/api) and [terms section 113](https://himalayas.app/terms) expressly permit display in an operator's own app with attribution and the unchanged `applicationLink`. No API key, payment or employer-page scraping is used. Search is country-filtered, excludes unrestricted worldwide matches and AI-training gigs, and requests Intern/Volunteer roles. The backend independently checks role titles, country restrictions, dates and provider URLs. Remote roles are explicitly online with no invented city. They are recommended for university/gap-year users; the eligibility text identifies Himalayas' 18+ requirement. These are provider-listed openings, not independent employer endorsements.

Only the first three complete job objects are read, cancelling within the existing **64 KB** fetch cap. Combined OpenAgenda/job publication remains at most three records per job. Full descriptions are bounded at 6,000 characters; HTML is removed. Apply links and provider attribution are retained in the app. Matching countries share the same source-ID record; only countries confirmed by a country-filtered API response are added to its app eligibility list. API expiry is retained as provider metadata, not mislabeled as an application deadline. Listings expire at the earlier of provider expiry or seven days since verification. No downstream syndication feed is provided.

The adapter replaces one university-homepage lookup with a student-job API request, keeping the existing maximum **eight discovery HTTP requests** with Brave disabled. Daily budgets remain **4 discovery, 80 total jobs, 16 AI, 0 Brave while disabled**. No budgets were reset for tests. New countries use the same adapter without country-specific source setup. City-first OpenAgenda search remains; remote job results are country-level, not proof of in-person city coverage.

Production publication verified through unauthenticated PocketBase reads and actual app Local filters:

| Location tested | Published student listings | Examples |
| --- | --- | --- |
| Tokyo/Japan | 2 | Compliance Engineer Intern; Talent Acquisition Intern |
| Germany | 3 | Cybersecurity & AI Intern / Working Student; radio-editor internship |
| Brazil | 3 | Central de Atendimento; Central de Operações; Benefícios internships |

These eight records came from real API responses, through the existing lease, budget and completion flow. Test inputs queued locations only: no country sources or fake opportunities were inserted. Three jobs were invoked on Cloudflare's remote scheduled preview against production PocketBase, not represented as autonomous cron invocations. The final scheduled retry is recorded below. **26 targeted tests and TypeScript passed.** App data filtering was tested, not visual mobile rendering.

Final deployed Worker: `5109cb66-72e5-4b80-a94c-940870aba7be`. The ordinary `*/15 * * * *` production cron completed at **2026-12-13 06:00:47 UTC**, with outcome `ok`, no exceptions, and three Brazil upserts. Its cached Portuguese plan contains `Brasil`, `universidade`, `bolsa de estudos`, `estágio` and `voluntariado`. The same three record IDs remained, with eight published records total and two generic events archived. Cloudflare reported 10,890 ms wall time and 11 ms CPU; this succeeded but is close to the Free CPU allowance, so no claim of unlimited workload headroom is made. There was no paid upgrade or cap increase.

Final daily reservations: **5/80 jobs, 4/4 discovery, 4/16 AI, 0 Brave**. New location discovery waits for the next UTC day; approved-source monitoring can continue. No budget was reset. Temporary test routes, preview processes and local secret files were removed after verification.

Coverage limitation: the newly expanded feed currently contributes remote internships/volunteering, not comprehensive high-school hackathons, scholarships, research or summer-program coverage. Those categories remain supported through approved sources and relevant OpenAgenda records. Hack Club was investigated, but its code licence alone does not establish permission to republish all third-party event submissions; no new scraper was enabled. No guarantee of opportunities in every city is made.

## Historical December 12 production incident

Cloudflare cron was firing, but `fetch(..., {redirect: 'error'})` threw before the first PocketBase claim under compatibility date 2026-12-01. That explains Tokyo remaining queued with zero attempts and no budget/lease records. The Worker now explicitly enables `fetch_redirect_error`. The existing shared secret was synchronized through Wrangler; backend authentication was checked through localhost and public HTTPS without exposing the value. Attempts now increment when a job is claimed, rather than only at completion.

Scheduled production processing on December 12 completed Tokyo at **13:45:55 UTC** (one attempt, one published event), then Japan at **14:15:43 UTC** (one attempt, two upserted events). No country-specific sources were manually added. On December 13 at 05:36 UTC, unauthenticated production catalog reads returned these two records, and both passed the app's actual `catalogRecord` and Tokyo/Japan Local filtering functions:

| Production ID | Specific event | Location | Published event dates |
| --- | --- | --- | --- |
| `0r3v6358umluth7` | Léo Berne photography exhibition | Chūō, Tokyo; Yaesu 2-2-1 | July 20–September 12, 2027 |
| `4yq73kl15ba4h2r` | Photographic heritage in the age of AI conference | Kyoto | June 19, 2027 |

These are licensed public event records, **not confirmed student applications, scholarships or internships**. Admission, cost and registration are explicitly unconfirmed where the publisher omits them. The API's source-language descriptions, source update dates and attribution are retained. App data visibility was verified; this was not a visual phone/browser test. Reload Expo or release the updated client bundle to recognize the new `Events` category.

Production native-language query generation failed in these runs; the recorded English fallback successfully collected the events. This was the pre-quality-fix result; native generation is corrected and retested above. OpenAgenda coverage is uneven and often cultural: automatic discovery accepts arbitrary country/city inputs, but cannot guarantee a relevant listing in every city. Existing daily caps remain unchanged. The temporary diagnostic cron was removed.

## What runs

- A Cloudflare Worker wakes every 15 minutes and leases **one** job from PocketBase. It has no public trigger, paid queues, KV, D1, R2, AI Gateway, or browser-rendering service.
- Source records become due 12 hours after successful checks. Failures back off to a maximum of seven days. A 10-minute lease prevents overlapping jobs; abandoned leases can be retried. Reservations count against the budget even if a job fails.
- Approved HTML indexes, RSS/Atom feeds, permitted public Telegram web pages, university/organizer pages and competition platforms yield candidate event URLs. A source's permitted URL prefix is an explicit crawl boundary, not merely a robots.txt allowance.
- Children inside an approved prefix can inherit permission **only** when `allowChildren` is explicitly enabled. Other discoveries enter the private registry as `pending`, never as published opportunities. Registry capacity is 500, automatic active-source capacity is 24.
- Event pages use Workers AI for multilingual extraction. Source-language text is preserved. The model cannot issue requests, approve a source, supply a different model, or decide publication status.
- PocketBase performs deterministic evidence checks, canonical URL/content deduplication and publication. Incomplete/ambiguous records become drafts, not fabricated listings. Missing titles/organizers/application URLs are rejected with a source diagnostic.
- The existing Opportunities screen merges published database records with curated data. Curated records win duplicate matches; bookmarks, authentication, location settings and existing card/detail UI are preserved.
- Expired collected records disappear through the database rule immediately and are archived hourly. Records not reverified for 30 days are archived; the client also filters stale records. Curated records are not modified by maintenance.

This is a bounded, conservative collector, not a promise of exhaustive worldwide coverage or guaranteed availability. “Verified” here means **required fields are supported by an approved official source**, not independently audited or guaranteed legitimate. Source permission/trust is a human decision. AI never grants it.

## Credentials and settings

| Setting | Where | Purpose |
| --- | --- | --- |
| Cloudflare account on **Workers Free** | Cloudflare dashboard | Platform-enforced no paid overages |
| Wrangler login | Your terminal/browser | Deploy the Worker; never store login tokens in Git |
| `AGGREGATOR_SECRET` | PocketBase environment and Worker secret | Same random 64-character hex value; permits only pipeline claims/completions |
| `PB_URL` | Worker variable | `https://majormap.duckdns.org` |
| `AI` | Worker binding (already in config) | Workers AI inference; no separate AI key |
| Approved source entries | Private PocketBase collection | URLs, permission evidence, country/city aliases and allowed official domains |
| `BRAVE_SEARCH_API_KEY` | Optional Worker secret only | Optional discovery, disabled by default |

The Worker receives **no PocketBase superuser credential**. A short-lived superuser token is needed only if you choose the local registry import script; the PocketBase admin UI can do the same job without that script.

### No paid overages

Use a dedicated **Workers Free** account. Do not upgrade it, attach prepaid AI Gateway credits, configure an AI Gateway, or enable a paid model. Cloudflare currently includes 10,000 AI neurons/day and rejects further operations on the Free plan rather than charging. [Official Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/).

Built-in limits, shared across all users and persisted in PocketBase:

| Resource | Limit |
| --- | --- |
| Worker jobs | 80/day (UTC) |
| AI invocations | 16/day, reserved before use, including failures |
| Model | Fixed `@cf/zai-org/glm-4.7-flash`; no fallback |
| AI user payload | 16 KB UTF-8 maximum; source text at most 8,000 characters |
| Completion | 1,400 extraction tokens; 500 query-translation tokens |
| Location discovery | 4 jobs/day, inside the existing 80-job limit |
| Optional Brave | 2 reserved fallback requests/day |
| Page / robots | 64 KB / 16 KB; timeout; max 3 permitted redirects |
| Candidate links | 24/document |
| Worker trigger | 96/day maximum under the configured cron; unused calls are cheap no-ops |

These are request/token caps, not a claimed exact neuron meter. The **Free account's platform quota is the final billing guard** and includes other workloads on that account. `FREE_PLAN_CONFIRMED=true` is your explicit acknowledgement, not an API check of your billing status. Switching that account to Paid defeats the platform's no-overage guarantee: disable the Worker first. No code here can prevent an account administrator from changing billing settings.

Workers Free has a 10 ms CPU limit per invocation. Jobs are intentionally small and have no in-process batching. Network/AI waits are not CPU work, but unusually expensive documents may fail and be retried/backed off. Check actual production CPU after deployment; **do not solve failures by upgrading to Paid**. Reduce page size or approved-source count instead. [Worker limits](https://developers.cloudflare.com/workers/platform/limits/).

## 1. Deploy the PocketBase additions

Back up the existing database using SQLite's backup API or a PocketBase backup. Do not copy a live WAL database with plain `cp`.

Required files:

```text
pb_migrations/1795478400_add_opportunities.js
pb_migrations/1796428800_account_opportunity_preferences.js
pb_migrations/1797000000_opportunity_aggregator.js
pb_migrations/1797070000_licensed_opportunity_events.js
pb_hooks/aggregator-policy.js
pb_hooks/aggregator-service.js
pb_hooks/licensed-events.js
pb_hooks/student-relevance.js
pb_hooks/student-jobs.js
pb_hooks/discovery-queue.js
pb_hooks/opportunity-aggregator.pb.js
pb_hooks/local-opportunities.pb.js
pb_hooks/local-search.js
```

Some migrations already exist on the server; copying these filenames again is harmless, but **do not reset migration history**. Copy only missing/new deployment files, not your local `pb_data`. Example from the repository on your computer (replace the SSH key path):

```powershell
scp -i <SSH_KEY_PATH> pb_migrations/1795478400_add_opportunities.js pb_migrations/1796428800_account_opportunity_preferences.js pb_migrations/1797000000_opportunity_aggregator.js pb_migrations/1797070000_licensed_opportunity_events.js ubuntu@majormap.duckdns.org:/home/ubuntu/pocketbase/pb_migrations/
scp -i <SSH_KEY_PATH> pb_hooks/aggregator-policy.js pb_hooks/aggregator-service.js pb_hooks/licensed-events.js pb_hooks/student-relevance.js pb_hooks/student-jobs.js pb_hooks/discovery-queue.js pb_hooks/opportunity-aggregator.pb.js pb_hooks/local-opportunities.pb.js pb_hooks/local-search.js ubuntu@majormap.duckdns.org:/home/ubuntu/pocketbase/pb_hooks/
ssh -i <SSH_KEY_PATH> ubuntu@majormap.duckdns.org
```

On the Ubuntu server, create the secret file without printing its contents:

```bash
cd /home/ubuntu/pocketbase
umask 077
test -f aggregator.env || python3 -c 'import secrets; open("aggregator.env", "x").write("AGGREGATOR_SECRET=" + secrets.token_hex(32) + "\n")'
chmod 600 aggregator.env
sudo mkdir -p /etc/systemd/system/pocketbase.service.d
printf '[Service]\nEnvironmentFile=/home/ubuntu/pocketbase/aggregator.env\n' | sudo tee /etc/systemd/system/pocketbase.service.d/aggregator.conf >/dev/null
./pocketbase migrate up
sudo systemctl daemon-reload
sudo systemctl restart pocketbase
sudo systemctl is-active pocketbase
```

Do not put the key in `.env` with an `EXPO_PUBLIC_` prefix. The existing `search.env` and user authentication are unchanged. Rotate this dedicated key in both locations if it is exposed.

## 2. Deploy the Worker while disabled (new installations)

For a new installation, first set `ENABLED=false` and `FREE_PLAN_CONFIRMED=false` in the config; the current checked-in values reflect the confirmed deployment above.

In Cloudflare's dashboard, confirm **Workers Free**, activate Workers AI's free allocation if prompted, and decline any paid-plan or payment-upgrade prompt. The selected model is listed as a free-plan-compatible multilingual model; if availability changes, leave the pipeline disabled rather than substitute a paid model. [Model documentation](https://developers.cloudflare.com/workers-ai/models/glm-4.7-flash/).

On your computer:

```powershell
cd C:\Users\Admin\MajorMap\workers\opportunity-aggregator
npm ci
npx wrangler login
npm test
npm run check
npm run deploy
npx wrangler secret put AGGREGATOR_SECRET
```

At Wrangler's hidden secret prompt, enter the exact value in the server's protected `aggregator.env`. Retrieve it privately through your trusted SSH session or SFTP client. **Do not paste it into chat, commit it, or put it directly in a shell command.** Wrangler stores it as a Worker secret. If your account has multiple accounts, select the dedicated Free account during login/deployment.

At this stage `ENABLED=false` and `FREE_PLAN_CONFIRMED=false`; scheduled calls do nothing. Do not add a public route or API token to the Worker config. `workers_dev=false` disables its public development hostname.

## 3. Approve your source registry

Open PocketBase's admin UI and create records in `opportunity_sources`. All source/state collections are superuser-only. Start with a few source URLs whose owners permit automated collection. Public accessibility or robots.txt alone is **not** permission.

Required source record:

```json
{
  "url": "https://YOUR-ORGANIZER-DOMAIN/events/",
  "urlKey": "SHA256_HEX_OF_CANONICAL_URL",
  "status": "approved",
  "config": {
    "kind": "listing",
    "permittedPrefix": "https://YOUR-ORGANIZER-DOMAIN/events/",
    "permissionNotes": "Permission or applicable policy URL, reviewer and review date",
    "trustedOfficial": true,
    "allowChildren": true,
    "officialHosts": ["YOUR-ORGANIZER-DOMAIN"],
    "scope": "local",
    "country": "Kazakhstan",
    "city": "Almaty",
    "language": "kk",
    "locationTerms": ["Алматы", "Almaty"],
    "linkTerms": ["event", "хакатон", "байқау"]
  }
}
```

Use `kind`: `listing`, `rss`, `telegram`, or `event`. `event` is a single opportunity page and can be extracted; the other types only discover event links. `locationTerms` must identify the event location, not just the website owner's address. For country-wide coverage set `city` to an empty string and use country names/aliases. Country names must match MajorMap's profile names. Dates and source text can be in any language; unsupported/ambiguous facts remain drafts.

`officialHosts` alone does not authorize crawling a separate application site. If an application URL is outside `permittedPrefix`, add explicitly reviewed `applicationPrefixes` to the source config; otherwise it remains unverified and the opportunity stays a draft. Redirects must remain inside the permitted application prefix.

For public Telegram channels, use a permitted `https://t.me/s/CHANNEL` page and prefix `https://t.me/s/CHANNEL/`. Only the channel's public web preview is accessed—no Telegram user account, private channel or API credential. A channel is not an official organizer by default: leave `trustedOfficial=false` unless reviewed. Shared official links on other domains become pending sources for separate approval.

For Devpost, a platform index and each event subdomain need appropriate permission/prefix records. No broad wildcard host permission is assumed. RSS feeds, organizer sites and university feeds use the same controls. Robots denial, crawl-delay directives, login walls, CAPTCHAs, oversized pages and unsupported JavaScript-only pages are not bypassed.

`source-registry.example.json` contains **pending, unapproved examples**, not an already-permitted or guaranteed-current production seed list. To import your own reviewed registry without calculating hashes:

```powershell
# Set PB_URL and a short-lived PB_ADMIN_TOKEN privately in this terminal.
node import-sources.mjs my-reviewed-sources.json
Remove-Item Env:PB_ADMIN_TOKEN
```

The importer never overwrites existing approvals. Start with 4–8 sources and keep the active set at or below 24. That is a practical free-tier capacity target, not a promise to monitor unlimited sources every 12 hours. Larger coverage is queued; a free budget cannot guarantee a couple of valid opportunities in every city.

## 4. Enable collection

After the migrations, shared secret and permissions are ready, set in `wrangler.jsonc`:

```json
"ENABLED": "true",
"FREE_PLAN_CONFIRMED": "true"
```

Then run `npm run deploy`. Keep both Brave variables `false` unless you deliberately configure a no-overage/free Brave plan. Cloudflare Cron changes can take up to 15 minutes to propagate. [Cron documentation](https://developers.cloudflare.com/workers/configuration/cron-triggers/).

A normal cycle: registry source -> robots check -> bounded fetch -> links or extraction -> evidence checks -> draft/published -> shared app catalog. The application needs the updated JS bundle to read the new catalog; Expo Go can reload, while installed builds need your normal release/update process.

## 5. Discovery, languages and verification

Discovery no longer depends on the 20 reviewed sources or a country allowlist. Account creation and profile updates enqueue a durable job in `opportunity_pipeline_state`, keyed by a normalized country/city hash. Repeated saves and other users in that location reuse the job. Existing accounts are backfilled in rotating batches of 100 during hourly maintenance; this is pagination, not a supported-country limit.

The Worker searches the **city first**. After that job completes, insufficient published coverage queues a separate **country** job shared by all cities in that country. City jobs, country jobs, discovered source URLs and published catalog records are shared across users. Queue completion uses the location in the server lease, not a submitted location. Discovery gets a turn even when approved sources are continually due.

Free discovery methods (reviewed 2026-12-12):

- **Wikipedia/Wikidata APIs:** native-language university-title search, followed by structured official-website claims (P856). This locates potential university/organizer sources, not verified opportunity pages. Wikidata structured data is CC0. Requests are serial, bounded, identified with a contact URL and use `maxlag`; no article text is republished. [Data access](https://www.wikidata.org/wiki/Wikidata:Data_access), [API etiquette](https://www.mediawiki.org/wiki/API:Etiquette).
- **OpenAgenda public open-data mirror:** the documented Opendatasoft Explore API searches the global dataset using independently resolved ISO country, city/native city or street address, future event dates, and multilingual terms. No key or paid subscription is used. Each job checks the dataset metadata still declares **Open License v1.0**, then imports at most three structured records through `licensed-events.js`. Scheduled in-person events require a canonical OpenAgenda URL, description, publisher, matching country, city, valid dates and source update time. Missing costs/eligibility remain unknown; generic cultural events are categorized as `Events`, not scholarships or workshops. Attribution, dataset and licence links are displayed in the app. No images or linked website content are scraped. UID/URL upserts avoid duplicates and preserve curated records. [Dataset/API](https://public.opendatasoft.com/explore/dataset/evenements-publics-openagenda/api/), [Licence](https://www.etalab.gouv.fr/wp-content/uploads/2014/05/Open_Licence.pdf).
- **Optional Brave fallback:** at most one request per eligible job, only when free discovery produces fewer than two candidate links, with both existing opt-in flags and a server-reserved allowance. Current Brave documentation offers monthly free credits rather than an unconditional standalone free plan. Keep prepaid spending at zero, automatic top-ups off, and verify the account limit before enabling. No account or billing changes are made by this implementation. [Brave free-credit details](https://api-dashboard.search.brave.com/documentation/resources/help-feedback).

Native query plans are generated once per location using the existing fixed Workers AI model, then cached and reused for the country fallback. The model only translates location/search terms; it cannot create candidate URLs, events, permissions or opportunity facts. Translation consumes one of the existing **16 daily AI reservations**, with a 500-token completion cap. Invalid/unavailable translations or an exhausted AI budget produce an explicit English fallback diagnostic and are not cached as a successful native plan. No country-specific dictionaries or configuration are required. Multilingual countries currently use one principal local language; linguistic accuracy is not guaranteed.

There are **four shared discovery jobs/day**, within the existing 80 jobs/day, and at most eight discovery HTTP requests/job with Brave disabled (two university website lookups, one search, dataset metadata and records, one student-jobs request, and two ISO-code lookups when uncached). Enabling optional Brave adds at most one request; Brave reservations remain at most two/day, including failed or unused reservations. Provider errors/429s are recorded; no immediate retry, anti-bot bypass or paid fallback is attempted. A longer `Retry-After` postpones the queued job. Low coverage retries daily; established coverage retries weekly. This bounded queue cannot promise immediate results for every location.

Discovered website URLs remain **pending** with blank collection permission and no automatic child approval. Existing approvals are preserved. The separately reviewed OpenAgenda dataset adapter can publish structured events automatically under its checked reuse licence; pending website URLs cannot. A source can have multiple discovery locations; search context does not prove eligibility. University homepages still need a suitable permitted event/feed URL during review. Neither method is a general web search replacement. Telegram/Instagram/Devpost are not scraped without permission.

Diagnostics are stored on the `discovery-location:*` state record (`status`, `nextRunAt`, `attempts`, `plan`, `diagnostics`, `candidates`). Missing results, provider failure, translation fallback and pending review are distinct from verified empty coverage. The 500-source registry and 24 automatically active-source limits remain unchanged; review/retire obsolete sources as it fills.

Validation:

```powershell
node --test workers/opportunity-aggregator/test/*.test.mjs tests/aggregator-backend.test.cjs
# Optional live, read-only smoke test. Uses reviewed language fixtures, no AI/Brave or database writes:
node workers/opportunity-aggregator/test/smoke-discovery.mjs
```

Recorded live results on 2026-12-12 (candidate URLs, **not published opportunities**):

| Test location | Native query | City candidates | Country candidates | Provider results |
| --- | --- | --- | --- | --- |
| Tokyo, Japan | Japanese | 2 | 3 | Wikidata and OpenAgenda succeeded |
| Berlin, Germany | German | 3 | 3 | Wikidata and OpenAgenda succeeded |
| Sao Paulo, Brazil | Portuguese | 3 | 3 | Wikidata and OpenAgenda succeeded |

Examples returned include Waseda, University of Tokyo, TU Berlin, FU Berlin and University of Sao Paulo. These are sources for further review, not promises of open applications. All 14 targeted tests passed, including real isolated PocketBase profile hooks, duplicate-location reuse, country fallback, lease-bound locations, nullable backfill initialization, provider throttling and daily budgets. Worker packaging/deployment succeeded; backend health returned HTTP 200. No production Workers AI translation run was used for these tests.

The smoke test exercises Tokyo/Japan, Berlin/Germany and Sao Paulo/Brazil, city then country, using the real free APIs. Its language plans are test fixtures, not a production country list. These earlier source-only checks are superseded for Tokyo by the scheduled publication results above. Native query generation failed in production; the successful local fixture tests do not establish production translation reliability.

Automatic publication of AI-extracted application listings requires copied evidence for title, organizer, description, eligibility, costs and activities; source-language location evidence; approved official application host/link that responds successfully; explicit open-application language; and a future, timezone-qualified ISO expiry present in the page/JSON-LD. Global entries additionally need explicit worldwide eligibility and source-level approval. Model-generated dates or inferred translations never count as verification. The licensed structured-event adapter uses the separate checks described above and never labels unknown admission as an open application.

Natural-language dates, missing costs/eligibility, ambiguous location, unsupported open-status phrasing, or a non-official Telegram repost become **drafts**. This deliberately trades recall for accuracy. Review `aggregatorMeta.reasons` and evidence in PocketBase; independently verify before manually publishing. Do not simply remove validation reasons. A malformed/irrelevant page may be rejected without creating a catalog record; see the source's `lastResult`.

## 6. Verify and operate

1. Check `opportunity_pipeline_state`: `budget` should show at most 80 jobs, 4 discovery jobs, 16 AI calls and 2 optional Brave calls per UTC day; `lease` should clear after successful completion.
2. Check each approved source's `lastAttemptAt`, `lastSuccessAt`, `nextRunAt`, `lastResult`, and failures. A missing success is not “no opportunities.”
3. Confirm a complete official event becomes `published`, appears in Local for the matching country, and opens the original application link. Confirm two accounts in that country see the same record ID.
4. Confirm an incomplete event stays `draft`, and duplicate syndication creates only one published record.
5. Confirm an expired record is absent from public reads, and pending source records cannot be read without superuser authorization.
6. Confirm switching location and restarting the app preserves account settings. New coverage can take a scheduled cycle, permission review and available budget; it is not an instant personalized web search.
7. Check Cloudflare CPU/errors and Workers AI neuron usage. A quota failure is recorded and backed off; there is no upgrade or paid fallback.

Local checks:

```powershell
# From repository root; backend integration uses a temporary .expo database.
node --require ./scripts/register.cjs --test tests/aggregator-backend.test.cjs tests/opportunity-catalog.test.cjs tests/opportunities-ui.test.cjs
node --test workers/opportunity-aggregator/test/*.test.mjs
npm run typecheck
cd workers/opportunity-aggregator
npm run check
```

The integration test needs the local PocketBase executable. It never uses the production database. Worker AI, provider permissions, actual Cloudflare CPU, source accessibility and production credentials still require deployment smoke tests.

Emergency stop: set `ENABLED=false` and redeploy or remove the Cron Trigger. Disable an individual source by setting `status=disabled`. Archive a collected opportunity to remove it from the feed. The existing curated feed continues working. Do not delete users or reset the database to stop the collector.

## High-school catalog expansion — 2026-12-13

Deployed Worker version `90efb62a-01d6-467c-8d58-232004afa886` and the matching PocketBase catalog adapters. The reviewed registry is `workers/opportunity-aggregator/sources.high-school-2026-12-13.json`; use the existing importer for new installations. Ten new approved feed configurations cover three providers:

- StudyMap: seven subject catalogs plus a shared international teen feed. Its documented public API supports reuse; the repository's MIT notice is preserved under `workers/opportunity-aggregator/licenses/StudyMap-MIT.txt`. Only recently reviewed records with explicit age ranges, confirmed future deadlines and valid official URLs pass. Estimated dates, previous-winner pages and contradictory eligibility fail closed. National competitions retain their ISO country restriction; international finals can require national qualification.
- Hackalendar: documented free public student-hackathon API. Requires explicit secondary-school participation and a future registration deadline. Its first production refresh returned no qualifying listings; no substitutes were invented.
- SciStarter: documented public search, CC BY-SA 4.0 data with attribution and licence links. Requires active status, ages 13–17 audience and coherent geography. Contact/editor metadata is discarded. Reads stop within the existing 64 KB cap after one complete project; this is deliberately partial coverage. No API key was needed for public search.

Permission references: https://www.studyymap.com/docs/competitions-api ; https://github.com/StudentSuite/StudyMap/blob/main/LICENSE ; https://hackalendar.com/api ; https://scistarter.org/api/key . Public accessibility alone was not used as permission. Unlicensed social posts and catalogs with uncertain eligibility were not imported.

### Geography and refresh

The existing location queue, native-language plan and city-before-country discovery remain in place, without a country allowlist. Shared catalog feeds add country-agnostic coverage. Local now requires matching country and city, or an explicitly national opportunity. Generic remote jobs are excluded; country-restricted remote jobs also cannot enter Global. They remain eligible for the corresponding country's For You feed. The app's PocketBase query includes catalog ISO country codes and eligible-country arrays. Remote jobs no longer count toward healthy local coverage when scheduling discovery.

Cron stays every 15 minutes; successful source refresh stays every 12 hours. Cursor pagination advances without skipping unprocessed accepted records. Existing limits remain: 80 jobs, 4 discovery jobs and 16 AI reservations per day; 3 publications per job; bounded provider responses. Brave stays disabled. No new dependencies, paid services, database resets or account changes.

### Actual production verification

The 06:30 UTC Cloudflare scheduled execution completed the first catalog refresh. Nine further due monitor jobs were exercised using the exact Worker catalog collector and the production claim/complete API over SSH. This second check was a backend/collector smoke test, not nine claimed Cloudflare cron executions. Production shared secrets stayed on the server. Source refresh records show success and next refresh approximately 18:30–18:35 UTC.

Public production API checks using the app query and filters verified seven new Global listings shared across Tokyo/Japan, Berlin/Germany and São Paulo/Brazil: ACSL, Diamond Challenge, International Brain Bee, ISAC Junior Music, Ocean Awareness Contest, Sony Youth Photography and EVE Project Discovery. The U.S.-specific MATHCOUNTS listing appears only in the U.S. Local test. These are source-licensed listings, not endorsements or guarantees of individual eligibility. Exact record IDs and URLs are in `docs/high-school-production-audit.json`.

Spot-checks found a stale picoCTF edition and a Davidson deadline conflicting with the organizer (February 17, 2027 versus the catalog's February 11). Both imported records were moved to draft, and deterministic guards reject those erroneous payloads until corrected. Curated entries were preserved.

Limitations: Tokyo, Berlin and São Paulo still have zero verified city-specific collected opportunities in this test. No current qualifying hackathon, scholarship or summer-program publication was established by this run. Research/citizen-science participation is not a formal internship. The system supports arbitrary locations but permitted feed coverage and daily quotas cannot guarantee useful local listings everywhere. Frontend changes are in the workspace; an installed release must be rebuilt through its existing release process to receive them.

Validation: TypeScript passed; 20 targeted app/backend/UI tests and 15 Worker tests passed. Isolated PocketBase tests cover leases, permissions, publication, deduplication, expiry and caps. No secret file remains from production testing.

Final production counters: 15/80 daily jobs, 4/4 discovery reservations, 4/16 AI reservations, Brave 0. Ten newly approved catalog feeds plus one existing approved source. Backend health HTTP 200.
