import {boundedText,robotsAllowed} from './policy.mjs';
import programs from '../../../pb_hooks/youth-programs.js';
const root='https://www.youthnavi.net';
const fields=['uidKey','title','status','scopeList','applyStartDate','applyEndDate','schedule','centerName','price','address','detailAddress'];
const sessionFields=['startDate','endDate','rcpStartDate','rcpEndDate','statusCode','availCnt'];
const pick=(r,keys)=>Object.fromEntries(keys.filter(k=>r[k]!==undefined).map(k=>[k,r[k]]));
export function facts(response){return {...pick(response.detail||{},fields),plans:(response.expinfoPlanList||[]).map(s=>pick(s,sessionFields))};}
export async function youthPrograms(place,plan,cursor=0,known=[],slots=4){
 const out={provider:'youthnavi',country:place.country,city:place.city,countryCode:plan.countryCode,cityAliases:[place.city,plan.city,plan.cityEnglish].filter(Boolean),records:[],rejections:[],status:'unsupported-country'};
 if(plan.countryCode!=='KR'||!place.city)return out;
 const r=await fetch(root+'/robots.txt',{redirect:'error',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('youth-robots-unavailable');const rules=await boundedText(r,16384);
 async function post(path,body){if(!robotsAllowed(rules,root+path))throw Error('youth-robots-denied');const response=await fetch(root+path,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json','User-Agent':'MajorMapBot/1.0 (https://majormap.duckdns.org)'},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error('youth-http-'+response.status);return JSON.parse(await boundedText(response,262144));}
 const list=await post('/api/expinfo/list',{pageNo:1+Number(cursor)%3,pageSize:24,order:'newest',isNonface:'NO',progress:'IXVNV00002'});out.status='checked';out.scanned=(list.expinfoList||[]).length;
 const candidates=(list.expinfoList||[]).filter(r=>r.status==='IXVNV00002'&&programs.activity(r.title));
 const seen=new Set(),previous=new Set(known.filter(u=>/^https:\/\/www\.youthnavi\.net\/customer\/expinfo\/detailExpinfo\?uidKey=PRGUIDNV\d+$/.test(u)).map(u=>new URL(u).searchParams.get('uidKey')));
 // Recheck oldest records first but always reserve space for new cohorts.
 const fresh=candidates.filter(r=>!previous.has(r.uidKey));
 const ids=new Set([...previous].slice(0,fresh.length?Math.ceil(slots/2):slots));
 const offset=Math.floor(cursor/3)*(slots-ids.size);
 for(let i=0;i<fresh.length&&ids.size<slots;i++)ids.add(fresh[(offset+i)%fresh.length].uidKey);
 for(const uidKey of [...ids].slice(0,8)){if(!/^PRGUIDNV\d+$/.test(uidKey))continue;const row=facts(await post('/api/expinfo/Detail',{uidKey}));const v=programs.review(row,out,place,Date.now());if(v.data){const key=programs.programKey(row);if(!seen.has(key)){out.records.push(row);seen.add(key);}}else out.rejections.push({url:root+'/customer/expinfo/detailExpinfo?uidKey='+uidKey,reason:v.reason});}
 return out;
}
