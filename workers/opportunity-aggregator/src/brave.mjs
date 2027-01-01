import {boundedText,publicUrl} from './policy.mjs';
// https://connpass.com/term/ restricts automated collection to the authorized
// API. This applies even if robots.txt permits individual calendar downloads.
const apiOnly=host=>/(?:^|\.)connpass\.com\.?$/i.test(host);
export function discoveryUrl(value){
 const url=publicUrl(value);
 return url&&!apiOnly(new URL(url).hostname)?url:null;
}
// Rotate the school audience and topic independently of the catalog pass.
// Use a local application verb on native passes. An English-only action
// filter can exclude the organizer even when the topic is translated.
const schoolTerms={
 es:['secundaria','inscripciones','escuela de verano'],fr:['lycéens','inscription','école d’été'],
 pt:['ensino médio','inscrições','escola de verão'],de:['Schüler','Anmeldung','Sommerschule'],
 ja:['高校生','募集','サマースクール'],ko:['고등학생','모집','여름학교'],zh:['中学生','报名','夏令营'],
 kk:['оқушылар','тіркелу','жазғы мектеп'],ru:['школьники','регистрация','летняя школа'],
 uz:['maktab','ro‘yxatdan o‘tish','yozgi maktab'],ky:['окуучулар','каттоо','жайкы мектеп'],
 ka:['მოსწავლეები','რეგისტრაცია','საზაფხულო სკოლა'],da:['gymnasieelever','tilmelding','sommerskole'],
 ar:['طلاب الثانوية','التسجيل','مدرسة صيفية'],sw:['wanafunzi','usajili','shule ya majira ya joto'],
 bn:['শিক্ষার্থী','নিবন্ধন','গ্রীষ্মকালীন স্কুল'],hi:['विद्यार्थी','पंजीकरण','ग्रीष्मकालीन शिविर'],
 ne:['विद्यार्थी','दर्ता','ग्रीष्म शिविर'],ur:['طلبہ','رجسٹریشن','سمر اسکول'],
 fil:['mag-aaral','pagpaparehistro','summer camp'],am:['ተማሪዎች','ምዝገባ','የክረምት ትምህርት'],
 it:['studenti','iscrizioni','scuola estiva'],tr:['lise öğrencileri','başvuru','yaz okulu'],
 pl:['uczniowie','zapisy','szkoła letnia'],id:['pelajar','pendaftaran','sekolah musim panas'],
 nl:['scholieren','aanmelden','zomerschool'],cs:['středoškoláci','přihlášky','letní škola']
};
export function publisherQuery(place,plan,cursor){
 const index=(Math.floor(cursor/3)+(cursor%3===1?3:0))%6;
 const topics=['hackathon','competition','scholarship','summer school','volunteering','research'];
 const native=plan.terms?.[[0,1,2,-1,4,5][index]],en=topics[index];
 const topic=native&&native.toLowerCase()!==en?'('+native+' OR '+en+')':en;
 const country=plan.countryCode.toLowerCase();
 const domains=country==='us'?'(site:edu OR site:org OR site:gov)':'(site:'+country+' OR site:org OR site:edu)';
 const local=schoolTerms[plan.language];
 if(Array.isArray(local)&&(cursor%3===1||Math.floor(cursor/3)%2===0)){
  const [students,apply,summer]=local;
  const subject=index===3?summer:native||en;
  return [plan.city||place.city,plan.country,students,subject,apply,domains].join(' ');
 }
 const age=['"high school"','"secondary school"','teen','"school students"'][Math.floor(cursor/2)%4];
 return [plan.city||place.city,plan.country,age,topic,'(register OR apply)',domains].join(' ');
}
export function queryFor(place,plan,hosts=[],_now=new Date(),cursor=0){
 const sites=hosts.filter(h=>!apiOnly(h)).slice(0,8).map(h=>'site:'+h).join(' OR ');
 const targets=sites?'('+sites+')':'';
 if(plan.language==='ja'&&plan.countryCode==='JP'){
  // Rotate one native and English topic pair per existing search slot.
  const topics=['hackathon','competition','scholarship','internship','volunteering','research','workshop','"summer school"'];
  const index=cursor%topics.length;
  const topic=plan.terms?.[index]||['ハッカソン','コンテスト','奨学金','インターンシップ','ボランティア','研究体験','ワークショップ','サマースクール'][index];
  const city=plan.city||place.city,english=plan.cityEnglish||place.city;
  const location=place.city?(city===english?city:'('+city+' OR '+english+')'):plan.country;
  return [location,'(高校生 OR 学生 OR student)','('+topic+' OR '+topics[index]+')',targets].filter(Boolean).join(' ');
 }
 const audience={ja:'学生',kk:'оқушы',ru:'студент',de:'Studierende',pt:'estudantes',fr:'étudiants',es:'estudiantes',zh:'学生',ko:'학생',sw:'wanafunzi',nl:'studenten',it:'studenti',tr:'öğrenci',pl:'studenci',id:'mahasiswa',hi:'छात्र',ar:'طلاب',
  cs:'studenti',da:'studerende',bn:'শিক্ষার্থী',ur:'طلبہ',ne:'विद्यार्थी',ka:'სტუდენტები',uz:'talabalar',ky:'студенттер',fil:'mag-aaral',am:'ተማሪዎች'}[plan.language] || 'student';
 const practical=plan.language==='ja'?['ハンズオン','プログラミング','ワークショップ']:[];
 return [place.city?(plan.city || place.city):'',plan.country,[...plan.terms,...practical,'workshop','summer program'][cursor % (plan.terms.length+practical.length+2)],'('+audience+' OR student'+(plan.language==='ja'?' OR 初心者':'')+')',targets].filter(Boolean).join(' ');
}
export function responseStatus(response,body){
 const code=body?.error?.code || '';
 if(response.status===402 || code==='QUOTA_LIMITED' || /CREDIT|BALANCE|PAYMENT/.test(code))return 'credits-exhausted';
 if(response.status===401 || response.status===403)return 'auth-failed';
 if(response.status===429)return 'rate-limited';
 const monthlyLimit=Number(response.headers.get('x-ratelimit-limit')?.split(',',2)[1]);
 if(monthlyLimit>0&&Number(response.headers.get('x-ratelimit-remaining')?.split(',',2)[1])===0)return 'credits-exhausted';
 return response.ok?'ok':'request-failed';
}
// Build this alongside the saved plan on the backend. Legacy checkpoints
// still use the same function at the edge until they have drained.
export function prepareBraveQuery(job,place,plan){
 const cursor=Number(job.searchCursor)||0;
 if(job.findPublishers===true&&place.city&&plan.countryCodeVerified===true&&/^[A-Z]{2}$/.test(plan.countryCode))
  return {q:publisherQuery(place,plan,cursor),offset:0};
 const hosts=new Set(['foundercal.com','openagenda.com']);
 for(const source of job.publisherSources||[]){
  // A stale source must not abort a checkpoint with verified listings.
  let prefix;
  try{prefix=new URL(source?.permittedPrefix);}catch{continue;}
  if(prefix.protocol==='https:'&&!apiOnly(prefix.hostname))hosts.add(prefix.hostname);
  if(hosts.size===8)break;
 }
 return {q:queryFor(place,plan,[...hosts],undefined,cursor),offset:Math.floor(cursor/8)%3};
}
export async function braveSearch(job,place,plan,env,rpc,relay,prepared){
 if(!job.allowBrave || env.ALLOW_BRAVE_DISCOVERY!=='true' || env.BRAVE_FREE_PLAN_CONFIRMED!=='true' || !env.BRAVE_SEARCH_API_KEY)return {status:'disabled',urls:[]};
 if(!rpc)return {status:'budget-unavailable',urls:[]};
 const p=await rpc('brave-permit',{token:job.token,nonce:job.nonce});if(p.allowed!==true||!p.permit||!p.month)return {status:p.reason||'invalid-permit',urls:[]};
 let status='request-failed',retryAt=0,urls=[];
 try{
  const {q,offset}=prepared||prepareBraveQuery(job,place,plan);
  if(typeof q!=='string'||!q||!Number.isInteger(offset)||offset<0||offset>2)throw Error('invalid-query');
  // Both consumers read only web.results. Omit unused videos, news, etc.
  // The scheduler owns the endpoint, count and safety settings in both modes.
  const url='https://api.search.brave.com/res/v1/web/search?q='+encodeURIComponent(q)+
    '&count=20&offset='+offset+'&safesearch=strict&country=ALL&text_decorations=false&result_filter=web';
  const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{'X-Subscription-Token':env.BRAVE_SEARCH_API_KEY,Accept:'application/json'}});
  // Inspect the status first so a malformed/oversized payment error still stops future calls.
  status=responseStatus(response,null);const retry=response.headers.get('retry-after');if(retry)retryAt=/^\d+$/.test(retry)?Date.now()+Number(retry)*1000:Date.parse(retry);
  // Stream the response straight to the authenticated, size-limited reader.
  // Do not catch a lost relay acknowledgement and issue a second report.
  if(relay&&response.body&&!(Number(response.headers.get('content-length'))>262144))
   return relay(response.body,p,status,retryAt);
  const data=JSON.parse(await boundedText(response,262144));status=responseStatus(response,data);
  if(response.ok)urls=(data.web?.results || []).map(r=>discoveryUrl(r.url)).filter(Boolean).slice(0,20);
 }catch{ /* Failed attempts stay counted; no automatic retry. */ }
 // Failure to record leaves a persistent unresolved permit: future calls fail closed.
 const reported=await rpc('brave-report',{month:p.month,permit:p.permit,status,retryAt});if(!reported.recorded)throw Error('brave-report-failed');
 return {status,urls,retryAt};
}
