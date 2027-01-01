import {boundedText,permitted,publicUrl,robotsAllowed} from './policy.mjs';
// No result page is visited. Retain only independently advertised public
// sitemap URLs from the publisher's own robots file for pending review.
export async function publisherMaps(urls,plan,mappedHosts=[]){
 if(!plan.countryCodeVerified||!/^[A-Z]{2}$/.test(plan.countryCode))return [];
 const origins=new Set(),known=new Set(mappedHosts);
 for(const value of urls){
  const clean=publicUrl(value);if(!clean)continue;
  const u=new URL(clean);
  if(known.has(u.hostname))continue;
  if(!/\.(?:org|edu|gov)$/.test(u.hostname)&&!u.hostname.endsWith('.'+plan.countryCode.toLowerCase()))continue;
  if(!/^[a-z0-9.-]{3,140}$/.test(u.hostname)||/(?:^|\.)(?:connpass\.com|openagenda\.com|foundercal\.com)$/.test(u.hostname))continue;
  origins.add(u.origin);if(origins.size===3)break;
 }
 const mapped=await Promise.all([...origins].map(async origin=>{
  try{
   const r=await fetch(origin+'/robots.txt',{redirect:'error',signal:AbortSignal.timeout(5000),
    headers:{'User-Agent':'MajorMapBot/1.0 (https://majormap.duckdns.org)'}});
   if(!r.ok||!/^text\/plain\b/i.test(r.headers.get('content-type')||'')||
      /\b(?:none|noindex|nosnippet)\b/i.test(r.headers.get('x-robots-tag')||'')){
    await r.body?.cancel();return;
   }
   const rules=await boundedText(r,32768);
   if(!robotsAllowed(rules,origin+'/'))return;
   for(const m of rules.matchAll(/^\s*Sitemap:\s*(https:\/\/[a-z0-9.-]+\/[a-z0-9/_-]{0,150}sitemap[a-z0-9_-]*\.xml)\s*$/gim)){
    if(new URL(m[1]).origin===origin&&robotsAllowed(rules,m[1]))return m[1];
   }
  }catch{ /* A failed or restricted origin supplies no candidate. */ }
 }));
 return mapped.filter(Boolean);
}
// Retain only publisher-owned canonical URLs independently fetched from reviewed sources.
// Never persist Brave snippets, titles, rankings, or unverified result URLs.
export async function verifiedPublishers(urls,sources){
 const found=[];
 for(const url of urls){
  const source=(sources || []).find(s=>s.trustedOfficial && s.allowChildren && permitted(url,s));if(!source)continue;
  try{
   const options={redirect:'error',signal:AbortSignal.timeout(10000),headers:{'User-Agent':'MajorMapBot/1.0 (https://majormap.duckdns.org)'}};
   const robots=await fetch(new URL('/robots.txt',url),options);
   if(robots.status!==404 && !robots.ok){await robots.body?.cancel();continue;}
   const rules=robots.status===404?'':await boundedText(robots,16384);if(!robotsAllowed(rules,url))continue;
   const page=await fetch(url,options);if(!page.ok){await page.body?.cancel();continue;}
   const html=await boundedText(page);
   const canonical=[...html.matchAll(/<link\b[^>]*>/gi)].find(m=>/rel\s*=\s*["']canonical["']/i.test(m[0]));
   const href=canonical?.[0].match(/href\s*=\s*["']([^"']+)["']/i)?.[1];
   const verified=href?publicUrl(new URL(href,page.url || url).href):null;
   if(verified && permitted(verified,source))found.push({sourceId:source.id,url:verified});
  }catch{ /* No permission, no canonical evidence or inaccessible page: do not retain. */ }
  // Keep publisher verification bounded to one candidate per discovery job.
  break;
 }
 return found;
}
