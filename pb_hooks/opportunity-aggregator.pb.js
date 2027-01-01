routerAdd('POST', '/api/majormap/aggregator/{action}', function (e) {
  var secret = $os.getenv('AGGREGATOR_SECRET');
  if (!secret || secret.length < 32 || !$security.equal(e.request.header.get('X-Aggregator-Key'), secret)) throw new UnauthorizedError();
  var input = e.requestInfo().body;
  if (JSON.stringify(input).length > 50000) throw new BadRequestError('Payload too large.');
  var service = require(__hooks + '/aggregator-service.js');
  var action = e.request.pathValue('action');
  if (action === 'brave-permit') return e.json(200,require(__hooks+'/brave-budget.js').permit(e.app,input));
  if (action === 'brave-report') return e.json(200,require(__hooks+'/brave-budget.js').report(e.app,input));
  if (action === 'claim') {
    var claimed=service.claim(e.app,input);
    if(input.staged===true&&input.batch===true&&claimed.job){
      claimed.next=require(__hooks+'/discovery-runner.js').batch(e.app,{nonce:claimed.job.nonce},service,true);
      // Only a Worker advertising this protocol can receive a pre-reserved
      // permit. The same lease/nonce and monthly ledger guard both paths.
      var next=claimed.next;
      if(input.inlinePermit===true&&input.braveEnabled===true&&claimed.job.split&&next.search){
        next.reservation=require(__hooks+'/brave-budget.js').permit(e.app,{token:next.search.token,nonce:next.nonce});
        // Keep full publisher metadata on the backend when both ends
        // understand prepared queries. Old pending requests remain usable.
        if(input.preparedQuery===true&&next.reservation&&next.search.preparedQuery){
          next.search={allowBrave:next.search.allowBrave,preparedQuery:next.search.preparedQuery};
        }
      }
    }
    return e.json(200,claimed);
  }
  if (action === 'step') return e.json(200, require(__hooks+'/discovery-runner.js').batch(e.app,input,service));
  if (action === 'complete') return e.json(200, service.complete(e.app, input));
  throw new NotFoundError();
}, $apis.bodyLimit(50000));

// Streaming endpoint for one reserved Brave response. Unlike the ordinary
// JSON RPC, the body can contain snippets. Never log or checkpoint it.
routerAdd('POST','/api/majormap/aggregator/search-result',function(e){
  var secret=$os.getenv('AGGREGATOR_SECRET');
  if(!secret||secret.length<32||!$security.equal(e.request.header.get('X-Aggregator-Key'),secret))throw new UnauthorizedError();
  var receipt=JSON.parse(e.request.header.get('X-Discovery-Receipt')||'{}');
  if(typeof receipt.nonce!=='string'||receipt.nonce.length!==40)throw new BadRequestError('Missing continuation.');
  var runner=require(__hooks+'/discovery-runner.js');
  return e.json(200,runner.searchResult(e.app,receipt,e.request.body,require(__hooks+'/aggregator-service.js')));
},$apis.bodyLimit(262146));
cronAdd('majormap-opportunity-expiry', '7 * * * *', function () {
  require(__hooks + '/aggregator-service.js').maintenance($app);
});

onRecordAfterCreateSuccess(function (e) {
  try { require(__hooks + '/discovery-queue.js').enqueue(e.app, JSON.parse(e.record.getString('opportunityPreferences') || '{}')); }
  catch (_) { e.app.logger().warn('Discovery queue deferred to hourly backfill'); }
  e.next();
}, 'users');
onRecordAfterUpdateSuccess(function (e) {
  try { require(__hooks + '/discovery-queue.js').enqueue(e.app, JSON.parse(e.record.getString('opportunityPreferences') || '{}')); }
  catch (_) { e.app.logger().warn('Discovery queue deferred to hourly backfill'); }
  e.next();
}, 'users');
