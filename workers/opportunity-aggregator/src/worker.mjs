import {present} from './presentation.mjs';
import { MODEL, publicUrl, permitted, robotsAllowed, boundedText, parseAI } from './policy.mjs';
import { documentData, EXTRACTION_PROMPT } from './extract.mjs';
import { discover } from './discovery.mjs';
import { collectCatalog } from './student-catalogs.mjs';
export { discover } from './discovery.mjs';

import {rpc} from './scheduler.mjs';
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
export async function readSource(job) {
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
  return {token:job.token,page,hash,etag:response.headers.get('etag')||''};
}
export function extractionRequest(page) {
  const content=JSON.stringify({text:page.text,links:[page.url,...page.links]});
  if(new TextEncoder().encode(content).length>16000)throw Error('prompt-too-large');
  return {messages:[{role:'system',content:EXTRACTION_PROMPT},{role:'user',content}],
    max_completion_tokens:1400,temperature:0,response_format:{type:'json_object'}};
}
export async function collect(job,env,document) {
  const data=document||await readSource(job);
  if(job.source.adapter)return data;
  const {page,hash}=data,source=job.source;
  let item;
  if (source.kind === 'event' && job.allowAI && job.previous?.hash !== hash) {
    item = parseAI(await env.AI.run(MODEL,extractionRequest(page)));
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
  return {...data,item};
}
export async function run(env, urgentOnly=false) {
  if (env.ENABLED !== 'true' || env.FREE_PLAN_CONFIRMED !== 'true') return 'disabled';
  const {job, reason} = await rpc(env, 'claim', {urgentOnly,presentationEnabled:true,discoveryEnabled:true,braveEnabled:env.ALLOW_BRAVE_DISCOVERY === 'true' && env.BRAVE_FREE_PLAN_CONFIRMED === 'true' && !!env.BRAVE_SEARCH_API_KEY});
  if (!job) return reason;
  let payload,aiAttempts=0;
  const metered={...env,AI:env.AI?{run:async(...args)=>{if(aiAttempts>=Number(!!job.allowAI)+Number(!!job.allowPresentationAI))throw Error('ai-reservation-exhausted');aiAttempts++;return env.AI.run(...args);}}:undefined};
  try { payload = job.type === 'presentation' ? {token:job.token} : job.type === 'discover' ? await discover(job, metered, (action,data)=>rpc(env,action,data)) : await collect(job, metered); }
  catch (error) {
    // Do not log provider responses, page content, tokens or account information.
    const safe = String(error.message || 'collection-failed');
    payload = {token:job.token, error:/^[a-z0-9-]{1,80}$/.test(safe) ? safe : 'collection-failed'};
  }
  await present(payload,job,metered);payload.aiAttempts=aiAttempts;
  const result = await rpc(env, 'complete', payload);
  return result.status;
}
export {default} from './scheduler.mjs';
