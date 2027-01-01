import {prepareLocation,locationRequest,validPlan,directories,calendars,additionalFeeds,needsSearch,finishDiscovery} from './discovery.mjs';
import {readSource,collect,extractionRequest} from './worker.mjs';
import {present} from './presentation.mjs';
import {publicUrl} from './policy.mjs';
import {prepareBraveQuery} from './brave.mjs';

const answered=answer=>({AI:{run:async()=>({response:answer})}});
function search(job,state){
  const {place,plan}=state;
  // Keep the original fields in the private pending request for older
  // schedulers. The claim handler sends only the negotiated representation.
  return {place,plan,token:job.token,allowBrave:job.allowBrave,searchCursor:job.searchCursor,
    publisherSources:job.publisherSources,findPublishers:job.findPublishers,
    preparedQuery:prepareBraveQuery(job,place,plan)};
}
async function display(job,payload,now,answer,requested=false){
  // Build the same deduplicated field list on both sides of the inference.
  // Freeze the conversion instant so indexes cannot shift across midnight.
  let ai;
  const capture={AI:{run:async(_model,request)=>{ai=request;return null;}}};
  const copy=structuredClone(payload);
  await present(copy,job,requested?answered(answer):capture,now);
  return ai?{next:'translated',state:{payload,now},ai}:{payload:copy};
}

// One invocation performs at most one provider group. The checkpoint never
// contains a raw search response, HTML body, or model completion.
export async function advance({job,stage='start',state,answer}){
  try{
    switch(stage){
      case 'start':
        if(job.type==='presentation')return await display(job,{token:job.token},Date.now());
        if(job.type==='monitor'){
          const data=await readSource(job);
          if(job.source.adapter)return await display(job,data,Date.now());
          if(job.source.kind==='event'&&job.allowAI&&job.previous?.hash!==data.hash)
            return {next:'extracted',state:data,ai:extractionRequest(data.page)};
          return {payload:data};
        }
        if(job.type!=='discover')throw Error('invalid-job');
        if(job.allowAI&&!validPlan(job.plan))return {next:'planned',ai:locationRequest(job.location)};
        // fall through
      case 'planned': {
        const plan=await prepareLocation(job,answered(answer));
        if(job.validationKey)return {next:'searched',state:plan,search:search(job,plan)};
        return {next:'directories',state:plan};
      }
      case 'directories':
        await directories(job,state);
        return {next:'calendars',state};
      case 'calendars':
        await calendars(job,state);
        return {next:'feeds',state};
      case 'feeds':
        await additionalFeeds(job,state);
        if(needsSearch(job,state))return {next:'searched',state,search:search(job,state)};
        return await display(job,await finishDiscovery(job,state,null),Date.now());
      case 'searched': {
        const result=answer&&Array.isArray(answer.urls)?answer:{status:'request-failed',urls:[]};
        result.urls=result.urls.slice(0,20).map(publicUrl).filter(url=>url&&url.length<=1800);
        return await display(job,await finishDiscovery(job,state,result),Date.now());
      }
      case 'extracted':
        return {payload:await collect(job,answered(answer),state)};
      case 'translated':
        return await display(job,state.payload,state.now,answer,true);
      default:throw Error('invalid-stage');
    }
  }catch(error){
    return {payload:{token:job.token,error:/^[a-z0-9-]{1,80}$/.test(error.message)?error.message:'collection-failed'}};
  }
}
