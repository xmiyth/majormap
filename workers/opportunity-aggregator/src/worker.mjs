import {present} from './presentation.mjs';
import { MODEL, publicUrl, permitted, robotsAllowed, boundedText, parseAI } from './policy.mjs';
import { documentData, EXTRACTION_PROMPT } from './extract.mjs';
import { discover } from './discovery.mjs';
import { collectCatalog } from './student-catalogs.mjs';
export { discover } from './discovery.mjs';

async function rpc(env, action, data) {
  const root = publicUrl(env.PB_URL);
  if (!root || !env.AGGREGATOR_SECRET || env.AGGREGATOR_SECRET.length < 32) throw new Error('configuration');
  const response = await fetch(new URL('/api/majormap/aggregator/' + action, root), {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
    headers: { 'Content-Type': 'application/json', 'X-Aggregator-Key': env.AGGREGATOR_SECRET }, body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('backend-' + response.status);
  return JSON.parse(await boundedText(response, 30000));
}
async function get(url, source, robotsText = '') {
  if (!permitted(url, source)) throw new Error('source-not-permitted');
  // Never follow redirects to an unapproved host, login wall or local address.
  for (let n = 0; n < 3; n++) {
    if (!robotsAllowed(robotsText, url)) throw new Error('robots-denied');
    const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'MajorMapBot/1.0', Accept: 'text/html,application/rss+xml,application/atom+xml,application/xml' } });
    if (response.status >= 300 && response.status < 400 && response.status !== 304) {
      const next = publicUrl(new URL(response.headers.get('location') || '', url).href);
      await response.body?.cancel();
      if (!next || !permitted(next, source)) throw new Error('redirect-not-permitted');
      url = next; continue;
    }
    return { response, url };
  }
  throw new Error('redirect-limit');
}
export async function collect(job, env) {
  const source = job.source;
  if(source.adapter)return collectCatalog(job);
  if (!permitted(source.url, source)) throw new Error('source-not-permitted');
  const robotsUrl = new URL('/robots.txt', source.url).href;
  const robots = await fetch(robotsUrl, { redirect: 'error', signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'MajorMapBot/1.0' } });
  if (robots.status !== 404 && !robots.ok) throw new Error('robots-denied');
  const robotsText = robots.status === 404 ? '' : await boundedText(robots, 16384);
  const {response, url} = await get(source.url, source, robotsText);
  if (!response.ok) throw new Error('source-http-' + response.status);
  if (!/html|xml|text\/plain|json/.test(response.headers.get('content-type') || '')) throw new Error('unsupported-content');
  const html = await boundedText(response);
  const page = documentData(html, {...source, url});
  if (!page.text) throw new Error('empty-document');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(page.text));
  const hash = [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, '0')).join('');
  let item;
  if (source.kind === 'event' && job.allowAI && job.previous?.hash !== hash) {
    const content = JSON.stringify({text: page.text, links: [page.url, ...page.links]});
    if (new TextEncoder().encode(content).length > 16000) throw new Error('prompt-too-large');
    // Fixed model and token cap. No alternate model, gateway or paid fallback.
    const response = await env.AI.run(MODEL, { messages: [
      {role: 'system', content: EXTRACTION_PROMPT},
      {role: 'user', content},
    ], max_completion_tokens: 1400, temperature: 0, response_format: {type: 'json_object'} });
    item = parseAI(response);
    const application = publicUrl(item.officialUrl);
    if (application === page.url) page.applicationCheckedUrl = application;
    else if (application && page.links.includes(application) && (source.officialHosts || []).includes(new URL(application).hostname)) {
      const prefix = [source.permittedPrefix, ...(source.applicationPrefixes || [])].find(permittedPrefix => permitted(application, {...source, permittedPrefix}));
      if (prefix) {
        try {
          const applicationSource = {...source, permittedPrefix:prefix};
          const rules = await fetch(new URL('/robots.txt', application), {redirect:'error',signal:AbortSignal.timeout(10000),headers:{'User-Agent':'MajorMapBot/1.0'}});
          if (rules.status === 404 || rules.ok) {
            const checked = await get(application,applicationSource,rules.status === 404 ? '' : await boundedText(rules,16384));
            if (checked.response.ok) page.applicationCheckedUrl = application;
            await checked.response.body?.cancel();
          }
        } catch { /* Keep the extraction as a draft when the application cannot be checked. */ }
      }
    }
  }
  return {token: job.token, page, hash, item, etag: response.headers.get('etag') || ''};
}
export async function run(env) {
  if (env.ENABLED !== 'true' || env.FREE_PLAN_CONFIRMED !== 'true') return 'disabled';
  const {job, reason} = await rpc(env, 'claim', {discoveryEnabled:true,braveEnabled:env.ALLOW_BRAVE_DISCOVERY === 'true' && env.BRAVE_FREE_PLAN_CONFIRMED === 'true' && !!env.BRAVE_SEARCH_API_KEY});
  if (!job) return reason;
  let payload;
  try { payload = job.type === 'discover' ? await discover(job, env, (action,data)=>rpc(env,action,data)) : await collect(job, env); }
  catch (error) {
    // Do not log provider responses, page content, tokens or account information.
    const safe = String(error.message || 'collection-failed');
    payload = {token:job.token, error:/^[a-z0-9-]{1,80}$/.test(safe) ? safe : 'collection-failed'};
  }
  await present(payload,job,env);
  const result = await rpc(env, 'complete', payload);
  return result.status;
}
export default {
  async scheduled(_event, env) {
    try { console.log(JSON.stringify({pipeline:'opportunities',result:await run(env)})); }
    catch(error) { console.error(JSON.stringify({pipeline:'opportunities',error:/^[a-z0-9-]{1,80}$/.test(error.message || '')?error.message:'runtime-failure'})); throw error; }
  },
  async fetch() { return new Response('Not found', {status:404}); },
};
