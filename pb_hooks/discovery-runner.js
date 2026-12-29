// The existing private lease is the only checkpoint. Never hold a database
// transaction across DNS, a provider request, parsing, or an inference.
function transition(app,nonce,change){
  if(typeof nonce!=='string'||nonce.length!==40)throw new BadRequestError('Invalid continuation.');
  var result;
  app.runInTransaction(function(tx){
    var lock=tx.findFirstRecordByFilter('opportunity_pipeline_state','key = "lease"');
    var lease=JSON.parse(lock.getString('value')),runner=lease.runner;
    if(!runner||runner.paused||lease.until<=Date.now()||!$security.equal(nonce,runner.nonce))throw new BadRequestError('Expired or invalid continuation.');
    runner.nonce=$security.randomString(40);
    runner.touched=Date.now();
    result=change(runner,lease);
    lock.set('value',lease);
    tx.save(lock);
  });
  return result;
}
function invoke(runner,answer){
  // No shell, request-supplied path, inherited secrets, or scratch files.
  var root=__hooks+'/../',script=root+'workers/opportunity-aggregator/src/runner.mjs';
  var node=$os.getenv('MAJORMAP_NODE');
  var cmd=node?$os.cmd(node,'--max-old-space-size=96',script):
    $os.cmd('/usr/bin/timeout','-k','2','48',root+'discovery/node','--max-old-space-size=96',script);
  cmd.env=['DISCOVERY_INPUT='+JSON.stringify({job:runner.job,stage:runner.stage,checkpoint:runner.checkpoint}),
    'DISCOVERY_ANSWER='+JSON.stringify(answer===undefined?null:answer)];
  return JSON.parse(toString(cmd.output()));
}
function pause(r,lease){
  // A five-minute tick can be delayed. Renew only on committed progress,
  // with an absolute lifetime even if a stage never finishes.
  r.paused=true;
  lease.until=Math.min(r.started+2400000,Date.now()+600000);
  return {paused:true};
}
function issue(r,lease,request){
  if(request.ai&&++r.aiAttempts>lease.aiReserved)throw new BadRequestError('No inference reservation.');
  return {nonce:r.nonce,ai:request.ai||null,search:request.search||null,split:r.split};
}
function step(app,input,service,claimTurn){
  var runner=transition(app,input.nonce,function(r,lease){
    if(r.pending){
      var request=r.pending;
      delete r.pending;
      return {issued:issue(r,lease,request)};
    }
    return r;
  });
  if(runner.issued)return runner.issued;
  var output;
  try{
    output=invoke(runner,input.answer);
  }catch(_){
    app.logger().error('Discovery stage failed','stage',runner.stage);
    // A later cron can resume the last successful checkpoint. Do not
    // reissue an already reserved external call when its answer was lost.
    if(runner.retries<1)throw new InternalServerError('Discovery stage failed.');
    output={payload:{error:'stage-failed'}};
  }
  if(output.payload){
    var data=output.payload;
    data.token=runner.job.token;
    data.aiAttempts=runner.aiAttempts;
    var result=service.complete(app,data,runner.nonce);
    return {done:true,status:data.error||result.status};
  }
  return transition(app,runner.nonce,function(r,lease){
    if(!output.next||output.search&&!lease.allowBrave)throw new BadRequestError('Invalid stage.');
    r.stage=output.next;
    r.checkpoint=output.checkpoint||'';
    r.retries=0;
    // Never combine search with collection or inference. An unissued
    // request is safe to resume. An issued one is never sent a second time.
    if(r.split&&(output.search||output.ai&&!claimTurn)){
      r.pending=output.search?{search:output.search}:{ai:output.ai};
      return pause(r,lease);
    }
    return issue(r,lease,output);
  });
}
// Save each transition, but avoid sending control back to Cloudflare until
// a binding is needed. Leave enough time for one final 48 s bounded reader.
function batch(app,input,service,claimTurn){
  var start=Date.now(),next;
  for(var i=0;i<5;i++){
    next=step(app,input,service,claimTurn);
    if(next.done||next.paused||next.ai||next.search||Date.now()-start>=7000)break;
    input={nonce:next.nonce};
  }
  if(next.split&&!next.ai&&!next.search)next=transition(app,next.nonce,pause);
  next.stages=i<5?i+1:5;
  return next;
}
function searchResult(app,receipt,body,service){
  var urls=[],status=receipt.status;
  try{
    var raw=toString(body,262145);
    if(toBytes(raw).length>262144)throw Error('oversize');
    var data=JSON.parse(raw),code=data.error&&data.error.code;
    if(code==='QUOTA_LIMITED'||/CREDIT|BALANCE|PAYMENT/.test(code))status='credits-exhausted';
    if(status==='ok'&&data.web&&Array.isArray(data.web.results)){
      urls=data.web.results.slice(0,20).map(function(hit){return hit&&hit.url;}).filter(function(url){
        return typeof url==='string'&&url.length<=1800&&toBytes(JSON.stringify(url)).length<=2200;
      });
    }
  }catch(_){if(status==='ok')status='request-failed';}
  receipt.status=status;
  // Charge and settle the permit independently of slow publisher checks.
  if(!require('./brave-budget.js').report(app,receipt).recorded)throw new BadRequestError('Invalid search receipt.');
  return batch(app,{nonce:receipt.nonce,answer:{status:status,retryAt:receipt.retryAt,urls:urls}},service,false);
}
module.exports={step:step,batch:batch,searchResult:searchResult,invoke:invoke};
