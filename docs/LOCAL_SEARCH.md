# Local opportunity search (legacy)

The scheduled aggregator replaces per-user web searches. Follow [OPPORTUNITY_AGGREGATOR.md](OPPORTUNITY_AGGREGATOR.md) for new deployments. The compatibility endpoint now reads the shared catalog and does not call Brave. The instructions below describe the earlier integration, not the current collection pipeline.

Local uses the signed-in account's saved country and city. The PocketBase route searches Brave on the server, broadens from city to country when results are sparse, and caches successful responses for six hours. It supports country names without a fixed country allowlist. Account location requires migration `1796428800_account_opportunity_preferences.js`.

Web results are discovery links, not verified active listings. The UI asks users to check location, dates and eligibility. Obvious old/closed titles are removed, but search snippets cannot prove that an opportunity is still open. The curated feed continues to apply its deadline filters independently.

## Activate on the server

1. Create your own Brave Search API subscription and key at https://api-dashboard.search.brave.com/. Review the provider's pricing before subscribing.
2. Copy `pb_hooks/local-search.js` and `pb_hooks/local-opportunities.pb.js` into `/home/ubuntu/pocketbase/pb_hooks/`.
3. Create `/home/ubuntu/pocketbase/search.env` privately on the server, owned by the service administrator and readable only as needed by systemd (mode `600`):

   ```dotenv
   BRAVE_SEARCH_API_KEY=your-key-here
   ```

4. Install the updated `pocketbase.service`, which references that environment file. Run `sudo systemctl daemon-reload` and restart the MajorMap PocketBase service using its installed unit name.
5. Sign in, save country/city in Settings, and open Opportunities > Local. A successful response from `GET /api/majormap/local-opportunities` has `status: "ok"` and source links. Change location and confirm the new search. An unsigned request must be rejected.

Never put this key in an `EXPO_PUBLIC_` variable, client code, Git, or chat. PocketBase does not automatically load the frontend `.env`. For local development, set `BRAVE_SEARCH_API_KEY` in the backend process environment before starting PocketBase.

Without the key, the route returns `unavailable`; provider failures return `error`. Neither is presented as an empty country. Each uncached request makes up to three provider calls, with a one-minute per-account/location cooldown. Configure a spending limit on the provider account; this cooldown is not a substitute for a billing cap. Cached results are shared by location, contain only public search snippets, and reset when the backend restarts.

Live activation requires the user's provider account/key and server deployment. It is not enabled merely by adding these files to the app repository.

## Deployment status (December 11, 2026)

The location field and search hooks are deployed. The live service loads `search.env` through `/etc/systemd/system/pocketbase.service.d/location-search.conf`. A database backup was taken before deployment. The Brave key is still required; add it to the protected server file and restart `pocketbase`.
