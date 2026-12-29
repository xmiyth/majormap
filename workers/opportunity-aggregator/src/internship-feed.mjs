import {boundedText} from './policy.mjs';
import internships from '../../../pb_hooks/internship-feed.js';
import codes from './country-codes.json' with {type:'json'};

const root='https://raw.githubusercontent.com/dreamworkhq/Tech-Internships-2027/main/';
export function shortlist(doc,place,now,limit){
 const code=Object.hasOwn(codes,place.country)&&codes[place.country];
 if(!code||doc.source!=='https://www.dreamworkhq.com'||doc.list!=='Tech-Internships-2027'||
   (code==='US'?doc.scope!==undefined:doc.scope!=='international')||
   !Array.isArray(doc.listings)||!doc.count||doc.count!==doc.listings.length||
   !(Date.parse(doc.generatedAt)>now-36*3600000&&Date.parse(doc.generatedAt)<=now))return null;
 const b={code,generatedAt:doc.generatedAt,scanned:doc.count,records:[],limit};
 const keys=new Set();
 for(const input of [...doc.listings].sort((a,b)=>String(b.postedAt||'').localeCompare(String(a.postedAt||'')))){
  const {id,title,company,location,remoteType,globalRemote,postedAt,url}=input;
  let {locationCountryCode}=input;
  if(code==='US'){
   if(!/,\s*(?:United States|USA|US)$/i.test(location)||locationCountryCode&&locationCountryCode!==code)continue;
   locationCountryCode=code;
  }
  const r={id,title,company,location,locationCountryCode,remoteType,globalRemote,postedAt,url};
  const item=internships.convert(r,b,place,now);
  if(!item||keys.has(item.aggregatorMeta.seriesId))continue;
  b.records.push(r);keys.add(item.aggregatorMeta.seriesId);
  if(b.records.length===20)break;
 }
 return b;
}
export async function readInternships(cities){
 const read=async(file,max)=>{
  const response=await fetch(root+file,{redirect:'error',signal:AbortSignal.timeout(10000),headers:{'User-Agent':'MajorMapBot/1.0 (https://majormap.duckdns.org)'}});
  if(!response.ok){await response.body?.cancel();throw Error('feed-http-'+response.status);}
  return boundedText(response,max);
 };
 const license=await read('LICENSE',4096);
 if(!license.startsWith('MIT License')||!license.includes('Copyright (c) 2026 Dreamwork')||!license.includes('Permission is hereby granted, free of charge'))throw Error('license-changed');
 const lists=new Map();
 const batches=await Promise.all(cities.map(async p=>{
  const file=codes[p.country]==='US'?'listings.json':'international-listings.json';
  if(!lists.has(file))lists.set(file,read('data/'+file,2097152).then(JSON.parse).catch(()=>null));
  const doc=await lists.get(file);
  return doc&&shortlist(doc,p,Date.now(),p.limit);
 }));
 return {batches};
}
