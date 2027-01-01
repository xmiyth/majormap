import { MODEL,publicUrl } from './policy.mjs';
import { braveSearch } from './brave.mjs';

// Resolve and validate once per turn. Never cache credentials across turns.
function backend(env) {
  const root = publicUrl(env.PB_URL);
  if (!root || !env.AGGREGATOR_SECRET || env.AGGREGATOR_SECRET.length < 32) throw new Error('configuration');
  return {prefix:new URL('/api/majormap/aggregator/',root).href,key:env.AGGREGATOR_SECRET};
}
async function send(service,action,data,stream) {
  const response = await fetch(service.prefix+action, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(stream||action==='step'||data.batch?58000:15000),
    headers: { 'X-Aggregator-Key': service.key,
      'Content-Type': stream?'application/octet-stream':'application/json',
      ...(stream?{'X-Discovery-Receipt':JSON.stringify(data)}:{}) },
    body: stream||JSON.stringify(data),
  });
  if (!response.ok) throw new Error('backend-' + response.status);
  if(Number(response.headers.get('content-length'))>50000)throw Error('backend-too-large');
  return response.json();
}
export async function rpc(env,action,data,stream) {
  return send(backend(env),action,data,stream);
}

// Only small control messages and the two secret-bound services run at the edge.
// Every continuation is single-use, including after an interrupted AI request.
export async function dispatch(env,urgentOnly=false) {
  if(env.ENABLED!=='true'||env.FREE_PLAN_CONFIRMED!=='true')return {result:'disabled'};
  const service=backend(env);
  const braveEnabled=env.ALLOW_BRAVE_DISCOVERY==='true'&&env.BRAVE_FREE_PLAN_CONFIRMED==='true'&&!!env.BRAVE_SEARCH_API_KEY;
  const {job,reason,next:first}=await send(service,'claim',{staged:true,batch:true,split:true,inlinePermit:true,preparedQuery:true,urgentOnly,presentationEnabled:true,discoveryEnabled:true,braveEnabled});
  if(!job)return {result:reason};
  let nonce=job.nonce,answer=null,ai=0,brave=0;
  const summary={type:job.type,resumed:!!job.resumed,stages:0};
  // A split turn is a claim and at most one answer. Drain any legacy
  // lease under its original protocol during a rolling deployment.
  for(let steps=1;steps<=(job.split?2:10);steps++){
    if(!nonce)throw Error('missing-continuation');
    const next=steps===1&&first?first:await send(service,'step',{nonce,answer});
    summary.stages+=next.stages||1;
    if(next.done)return {...summary,steps,ai,brave,result:next.status};
    if(next.paused)return {...summary,steps,ai,brave,result:'checkpointed'};
    if(job.split&&steps===2)throw Error('unexpected-continuation');
    nonce=next.nonce;
    answer=null;
    if(next.ai){
      if(++ai>2||![500,1400,4000].includes(next.ai.max_completion_tokens))throw Error('invalid-reservation');
      try{
        const res=await env.AI.run(MODEL,next.ai);
        const raw=res?.choices?.[0]?.message?.content??res?.response;
        if(typeof raw==='string'&&raw.length<=16000&&JSON.stringify(raw).length<45000)answer=raw;
      }catch{ /* Persist only verified fields. Pending items are eligible for later passes. */ }
    }else if(next.search){
      if(++brave>1||!braveEnabled)throw Error('invalid-search');
      const search=next.search;
      const relay=job.split?async(body,{month,permit},status,retryAt)=>({
        next:await send(service,'search-result',{nonce,month,permit,status,retryAt},body)
      }):undefined;
      const reservation=job.split&&steps===1?next.reservation:undefined;
      answer=await braveSearch({...search,nonce},search.place,search.plan,env,(action,data)=>
        action==='brave-permit'&&reservation?reservation:send(service,action,data),relay,
        reservation?search.preparedQuery:undefined);
      if(answer.next){
        const result=answer.next;
        if(!result.done&&!result.paused)throw Error('unexpected-continuation');
        return {...summary,stages:summary.stages+result.stages,steps:2,ai,brave,result:result.done?result.status:'checkpointed'};
      }
      // Never persist provider results. Only approved source URLs are evaluated.
      answer.urls=answer.urls.filter(url=>url.length<=1800);
    }
  }
  return {...summary,result:'checkpointed'};
}

export default {
  async scheduled(event, env) {
    // Background work stays on quarter hours. Intermediate ticks only look
    // for urgent saved-city work. Timing is based on the trigger, not wall time.
    const urgentOnly=new Date(event.scheduledTime).getUTCMinutes()%15!==0;
    try { console.log(JSON.stringify({pipeline:'opportunities',urgentOnly,...await dispatch(env,urgentOnly)})); }
    catch(error) { console.error(JSON.stringify({pipeline:'opportunities',error:/^[a-z0-9-]{1,80}$/.test(error.message || '')?error.message:'runtime-failure'})); throw Error('scheduled-dispatch-failed'); }
  },
  async fetch() { return new Response('Not found', {status:404}); },
};
