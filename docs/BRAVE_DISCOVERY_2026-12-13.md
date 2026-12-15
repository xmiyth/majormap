# Brave discovery deployment — 13 December 2026

Worker version: `022b79ce-0bd6-471f-8334-6981af224d77`.
Brave discovery and the user-confirmed free-credit flag are enabled. Cloudflare secrets remain in Cloudflare. No paid service, fallback or auto-reload was enabled.

## Limits and scheduling

- PocketBase atomically reserves each standard search attempt in `brave-month:YYYY-MM`, before the HTTP request. Maximum 900 per UTC calendar month, shared across locations and executions. Failed attempts count; no refunds and no automatic HTTP retries. A retry in a subsequent job needs another permit.
- A lease can reserve once. An unresolved permit blocks subsequent searches rather than risking an uncounted attempt. Exhausted-credit/quota or authentication responses block searches for the rest of the month. Rate limiting applies a backoff.
- The 900-request ceiling replaces the former two-search daily Brave guard. Existing four normal discovery jobs/day, 80 total jobs/day, 16 AI calls/day, 15-minute cron and source refresh scheduling remain unchanged. Consequently 900 is a ceiling, not promised monthly throughput.
- City discovery uses the existing native-language plan; shared country discovery follows city discovery. No country-specific production configuration was added.
- Provider credit exhaustion stops Brave; existing free feeds can continue. The application counter cannot observe use of the same Brave account by other applications or distinguish purchased balance from free balance. Keep auto-reload off and the provider spending limit at the free allowance. The user confirmed free credits and disabled auto-reload; billing settings were not independently accessed.

## Actual checks

At 10:35 UTC, four explicit read-only validation jobs ran the deployed code in Cloudflare remote execution with inherited Cloudflare secrets and the production PocketBase budget. Each used a manually reviewed native-language test plan (Japanese, German, Portuguese, Kazakh); these checks did not test AI translation generation.

| City | Search status | Returned hits | New publications from this check |
|---|---|---:|---:|
| Tokyo | ok | 10 | 0 |
| Berlin | ok | 10 | 0 |
| São Paulo | ok | 10 | 0 |
| Almaty | ok | 10 | 0 |

Persistent counter afterward: 4/900, no unresolved attempt, no provider block. These explicit validation jobs count toward the monthly search and total-job budgets; they do not reset or consume the already exhausted normal daily discovery allowance. Normal location jobs remain queued for scheduled processing.

23 Worker tests pass, including permission checks, native queries, credit exhaustion and no provider calls after budget denial. The isolated PocketBase integration test passed concurrent permit reservation, failed-attempt charging, request 900, denial of request 901, blocked-provider and unresolved-permit checks.

Production publication counts after validation: seven aggregated Global listings, nine records marked Local (the app's stricter geographic/remote filtering still applies). No listings were altered by the validation jobs. Remote preview was stopped and server-side temporary helpers removed.

## Remaining publication limitation

This deployment enables real search, but does **not** demonstrate automatic publication of new Brave-discovered opportunities. The production registry has **zero** approved publisher parents with both `trustedOfficial` and `allowChildren`. Therefore current Brave hits cannot enter the publisher extraction path until collection permission for suitable publishers is reviewed. Existing approved feed collection continues independently.

Brave's [data retention and third-party content rules](https://api-dashboard.search.brave.com/documentation/resources/help-feedback) prohibit retaining API response data without a separate arrangement and do not confer publisher collection rights. Search responses are transient. The implementation only retains operational status/counts and canonical URLs independently retrieved from already permission-reviewed publishers. It does not store snippets or automatically approve unfamiliar websites. Matching reviewed publishers feed the existing extraction, verification and publication pipeline.

Remaining work: review appropriate publisher/API permissions and populate compatible approved registry entries, then run an end-to-end scheduled discovery-to-publication check. Four successful searches alone are not evidence of verified opportunities appearing in the app.
