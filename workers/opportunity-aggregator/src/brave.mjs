import {boundedText,publicUrl} from './policy.mjs';
export function queryFor(place,plan,hosts=[],now=new Date(),cursor=0){
 // Keep the calendar query short: nested OR groups returned old hackathons
 // despite month terms. Alternate this/next month without adding requests.
 if(plan.language==='ja'&&plan.countryCode==='JP'&&(!place.city||cursor%8===0)){
  const month=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+now.getUTCDate()%2,1)).toISOString().slice(0,7).replace('-','/');
  return [place.city?(plan.city||place.city):plan.country,place.city?'学生 プログラミング':'学生 '+([...plan.terms,'ワークショップ','ハンズオン'][cursor%8]||'ワークショップ'),'"'+month+'"','site:connpass.com'].join(' ');
 }
 const audience={ja:'学生',kk:'оқушы',ru:'студент',de:'Studierende',pt:'estudantes',fr:'étudiants',es:'estudiantes',zh:'学生',ko:'학생',sw:'wanafunzi',nl:'studenten',it:'studenti',tr:'öğrenci',pl:'studenci',id:'mahasiswa',hi:'छात्र',ar:'طلاب'}[plan.language] || 'student';
 const practical=plan.language==='ja'?['ハンズオン','プログラミング','ワークショップ']:[];
 return [place.city?(plan.city || place.city):'',plan.country,[...plan.terms,...practical,'workshop','summer program'][cursor % (plan.terms.length+practical.length+2)],'('+audience+' OR student'+(plan.language==='ja'?' OR 初心者':'')+')',hosts.length?'('+hosts.map(h=>'site:'+h).join(' OR ')+')':''].filter(Boolean).join(' ');
}
export function responseStatus(response,body){
 const code=body?.error?.code || '';
 if(response.status===402 || code==='QUOTA_LIMITED' || /CREDIT|BALANCE|PAYMENT/.test(code))return 'credits-exhausted';
 if(response.status===401 || response.status===403)return 'auth-failed';
 if(response.status===429)return 'rate-limited';
 const limits=(response.headers.get('x-ratelimit-limit') || '').split(',').map(Number),remaining=(response.headers.get('x-ratelimit-remaining') || '').split(',').map(Number);
 if(limits[1]>0 && remaining[1]===0)return 'credits-exhausted';
 return response.ok?'ok':'request-failed';
}
export async function braveSearch(job,place,plan,env,rpc,relay){
 if(!job.allowBrave || env.ALLOW_BRAVE_DISCOVERY!=='true' || env.BRAVE_FREE_PLAN_CONFIRMED!=='true' || !env.BRAVE_SEARCH_API_KEY)return {status:'disabled',urls:[]};
 if(!rpc)return {status:'budget-unavailable',urls:[]};
 const p=await rpc('brave-permit',{token:job.token,nonce:job.nonce});if(p.allowed!==true||!p.permit||!p.month)return {status:p.reason||'invalid-permit',urls:[]};
 let status='request-failed',retryAt=0,urls=[];
 try{
  // Search collection-capable publishers rather than repeatedly finding uncollectable directories.
  const hosts=[...new Set(['foundercal.com','openagenda.com',...(plan.countryCode==='JP'?['connpass.com']:[]),...(job.publisherSources || []).map(s=>new URL(s.permittedPrefix).hostname)])].slice(0,8);
  const url=new URL('https://api.search.brave.com/res/v1/web/search');url.search=new URLSearchParams({q:queryFor(place,plan,hosts,new Date(),Number(job.searchCursor)||0),count:'20',offset:String(Math.floor((Number(job.searchCursor)||0)/8)%3),safesearch:'strict',country:'ALL',text_decorations:'false'});
  const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{'X-Subscription-Token':env.BRAVE_SEARCH_API_KEY,Accept:'application/json'}});
  // Inspect the status first so a malformed/oversized payment error still stops future calls.
  status=responseStatus(response,null);const retry=response.headers.get('retry-after');if(retry)retryAt=/^\d+$/.test(retry)?Date.now()+Number(retry)*1000:Date.parse(retry);
  // Stream the response straight to the authenticated, size-limited reader.
  // Do not catch a lost relay acknowledgement and issue a second report.
  if(relay&&response.body&&!(Number(response.headers.get('content-length'))>262144))
   return relay(response.body,p,status,retryAt);
  const data=JSON.parse(await boundedText(response,262144));status=responseStatus(response,data);
  if(response.ok)urls=(data.web?.results || []).map(r=>publicUrl(r.url)).filter(Boolean).slice(0,20);
 }catch{ /* Failed attempts stay counted; no automatic retry. */ }
 // Failure to record leaves a persistent unresolved permit: future calls fail closed.
 const reported=await rpc('brave-report',{month:p.month,permit:p.permit,status,retryAt});if(!reported.recorded)throw Error('brave-report-failed');
 return {status,urls,retryAt};
}
