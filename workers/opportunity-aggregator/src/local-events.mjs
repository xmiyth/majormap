import {boundedText} from './policy.mjs';
import local from '../../../pb_hooks/local-events.js';
export async function localEvents(place,plan,limit){
 const citySlug=local.slug(plan.cityEnglish || place.city);
 if(!/^[a-z0-9-]{1,100}$/.test(citySlug))return {provider:'hackathonmaxxing',status:'unsupported-city-name',records:[]};
 const url=new URL('https://www.hackathonmaxxing.com/'+citySlug+'.json');url.search=new URLSearchParams({limit:'20',sort:'soonest'});
 const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{'User-Agent':'MajorMapBot/1.0 (https://majormap.duckdns.org)',Accept:'application/json'}});
 if(response.status===404){await response.body?.cancel();return {provider:'hackathonmaxxing',status:'unsupported-city',records:[]};}
 if(!response.ok){const e=Error('provider-http-'+response.status),retry=response.headers.get('retry-after');if(retry)e.retryAt=/^\d+$/.test(retry)?Date.now()+Number(retry)*1000:Date.parse(retry);await response.body?.cancel();throw e;}
 const data=JSON.parse(await boundedText(response));
 if(!data.city || !Array.isArray(data.events))throw Error('local-invalid-response');
 const bundle={provider:'hackathonmaxxing',city:data.city,cityAliases:[place.city,plan.city,plan.cityEnglish].filter(Boolean),updatedAt:data.last_refresh || data.generated_at,records:[],status:data.city.status==='live'?'checked':'coverage-pending'};
 if(data.city.status!=='live')return bundle;
 const keys=['id','title','organizer','country','city','mode','status','venue','start','end','reg_deadline','page_url','description','summary'];
 for(const row of data.events.slice(0,20)){
  const clean=Object.fromEntries(keys.map(k=>[k,typeof row[k]==='string'?row[k].slice(0,6000):row[k]]));
  if(local.convert(clean,bundle,place,Date.now()))bundle.records.push(clean);
  if(bundle.records.length>=limit)break;
 }
 return bundle;
}
