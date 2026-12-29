import {boundedText} from './policy.mjs';
import local from '../../../pb_hooks/local-events.js';
import series from '../../../pb_hooks/opportunity-series.js';
async function cityFeed(place,plan,limit,query,filters={},pageSize=20){
 const citySlug=local.slug(plan.cityEnglish || place.city);
 if(!/^[a-z0-9-]{1,100}$/.test(citySlug))return {provider:'hackathonmaxxing',status:'unsupported-city-name',records:[]};
 const url=new URL('https://www.hackathonmaxxing.com/'+citySlug+'.json');url.search=new URLSearchParams({limit:String(pageSize),sort:'soonest',...filters,...(query?{q:query}:{})});
 const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{'User-Agent':'MajorMapBot/1.0 (https://majormap.duckdns.org)',Accept:'application/json'}});
 if(response.status===404){await response.body?.cancel();return {provider:'hackathonmaxxing',status:'unsupported-city',records:[]};}
 if(!response.ok){const e=Error('provider-http-'+response.status),retry=response.headers.get('retry-after');if(retry)e.retryAt=/^\d+$/.test(retry)?Date.now()+Number(retry)*1000:Date.parse(retry);await response.body?.cancel();throw e;}
 const data=JSON.parse(await boundedText(response,262144));
 if(!data.city || !Array.isArray(data.events))throw Error('local-invalid-response');
 const bundle={provider:'hackathonmaxxing',city:data.city,cityAliases:[place.city,plan.city,plan.cityEnglish].filter(Boolean),updatedAt:data.last_refresh || data.generated_at,records:[],rejections:[],scanned:0,status:data.city.status==='live'?'checked':'coverage-pending'};
 if(data.city.status!=='live')return bundle;
 const keys=['id','title','organizer','country','city','mode','status','venue','location','start','end','reg_deadline','page_url','description','summary'];
 for(const row of data.events.slice(0,pageSize)){
  const clean=Object.fromEntries(keys.map(k=>[k,typeof row[k]==='string'?row[k].slice(0,6000):row[k]]));
  bundle.scanned++;
  const result=local.review(clean,bundle,place,Date.now());
  if(result.data)bundle.records.push(clean);
  else if(/^https:\/\/www\.hackathonmaxxing\.com\/event\/[a-z0-9-]{1,180}$/.test(clean.page_url||''))bundle.rejections.push({url:clean.page_url,reason:result.reason});
  if(bundle.records.length>=limit)break;
 }
 return bundle;
}

// Direct refreshes run on the backend. Rotate a third subject instead of
// filtering only the first chronological page of general networking events.
export async function filteredEvents(place,plan,cursor,known=[]){
 const queries=['','workshop','competition','internship','scholarship','summer','research','volunteer'];
 const first=await cityFeed(place,plan,48,'student',{mode:'in-person'},48);
 if(first.status!=='checked')return first;
 const seen=new Set(first.records.map(r=>r.id));
 const pages=[['',{kind:'hackathon',mode:'in-person'}],[queries[cursor%queries.length],{mode:'in-person'}]];
 for(const [query,filters] of pages){
  try{
   const page=await cityFeed(place,plan,48,query,filters,48);
   if(page.city?.slug!==first.city.slug||page.status!=='checked')continue;
   first.scanned+=page.scanned;
   for(const r of page.records)if(!seen.has(r.id)){first.records.push(r);seen.add(r.id);}
   first.rejections.push(...page.rejections);
  }catch(error){first.retryAt=error.retryAt||Date.now()+3600000;first.status='partial';break;}
 }
 // Recheck old listings first while reserving slots for unseen series.
 const records=first.records,byUrl=new Map(records.map(r=>[r.page_url,r]));
 const existing=known.map(url=>byUrl.get(url)).filter(Boolean);
 const fresh=records.filter(r=>!known.includes(r.page_url));
 first.records=existing.slice(0,Math.max(4,8-fresh.length));
 first.records.push(...fresh.slice(0,8-first.records.length));
 first.rejections=[...new Map(first.rejections.map(r=>[r.url,r])).values()].sort((a,b)=>Number(known.includes(b.url))-Number(known.includes(a.url))).slice(0,12);
 return first;
}

export async function localEvents(place,plan,limit){
 const first=await cityFeed(place,plan,limit,'student');
 if(first.status!=='checked' || series.count(first.records.map(r=>local.convert(r,first,place,Date.now())).filter(Boolean))>=limit)return first;
 let second;
 try{second=await cityFeed(place,plan,limit,'');}catch(error){
  if(!first.records.length)throw error;
  first.retryAt=error.retryAt;first.status='partial';return first;
 }
 first.scanned+=second.scanned||0;
 first.rejections=[...new Map([...first.rejections,...(second.rejections||[])].map(r=>[r.url,r])).values()].slice(0,8);
 const seen=new Set(first.records.map(r=>r.id));
 first.records.push(...second.records.filter(r=>!seen.has(r.id)));
 first.records=first.records.slice(0,limit);
 return first;
}
