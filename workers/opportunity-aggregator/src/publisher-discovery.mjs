import {boundedText,permitted,publicUrl,robotsAllowed} from './policy.mjs';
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
