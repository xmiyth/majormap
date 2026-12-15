routerAdd('POST', '/api/majormap/aggregator/{action}', function (e) {
  var secret = $os.getenv('AGGREGATOR_SECRET');
  if (!secret || secret.length < 32 || !$security.equal(e.request.header.get('X-Aggregator-Key'), secret)) throw new UnauthorizedError();
  var input = e.requestInfo().body;
  if (JSON.stringify(input).length > 50000) throw new BadRequestError('Payload too large.');
  var service = require(__hooks + '/aggregator-service.js');
  var action = e.request.pathValue('action');
  if (action === 'brave-permit') return e.json(200,require(__hooks+'/brave-budget.js').permit(e.app,input));
  if (action === 'brave-report') return e.json(200,require(__hooks+'/brave-budget.js').report(e.app,input));
  if (action === 'claim') return e.json(200, service.claim(e.app, input));
  if (action === 'complete') return e.json(200, service.complete(e.app, input));
  throw new NotFoundError();
}, $apis.bodyLimit(50000));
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
