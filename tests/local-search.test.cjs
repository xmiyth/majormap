const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const helpers = require('../pb_hooks/local-search.js');

test('location queries support arbitrary countries and broaden beyond the city', () => {
  const queries = helpers.queries({ country: 'Nepal', city: 'Kathmandu' }, 2026);
  assert.match(queries[0], /Kathmandu.*Nepal/);
  assert.doesNotMatch(queries[2], /Kathmandu/);
  assert.match(queries[2], /2026 OR 2027/);
  assert.equal(helpers.location({country:'Nepal', city:'Country-wide'}).city, '');
});
test('discovery removes unsafe URLs, duplicate sources, old and closed titles', () => {
  const row = { title: '<b>Youth workshop 2026</b>', description: 'Build &amp; learn', url: 'https://example.org/event' };
  const items = helpers.candidates([row, {...row,url:row.url+'#details'}, {...row,url:'javascript:alert(1)'}, {...row,title:'Workshop 2025'}, {...row,title:'Registration ended'}], {country:'Nepal'}, 'country', 2026);
  assert.equal(items.length,1);
  assert.equal(items[0].title,'Youth workshop 2026');
  assert.equal(items[0].description,'Build & learn');
});
test('legacy local endpoint reads the shared catalog and never calls a search provider', () => {
  let handler;
  const calls = [];
  vm.runInNewContext(fs.readFileSync('pb_hooks/local-opportunities.pb.js','utf8'), {
    routerAdd: (_m,_p,fn)=>handler=fn, $apis:{requireAuth:()=>null}, __hooks:'.', require:()=>helpers,
    $http:{send:()=>{throw Error('Per-user provider calls are forbidden');}},
  });
  const result=handler({auth:{id:'user'},app:{
    findRecordById:()=>({getString:()=>JSON.stringify({country:'Nepal',city:'Kathmandu'})}),
    findRecordsByFilter:(...args)=>{calls.push(args);return [{getString:key=>({title:'Workshop',description:'Build something',officialUrl:'https://example.org/event',city:'Kathmandu'})[key]}];},
  },json:(status,body)=>({status,body})});
  assert.equal(result.body.status,'ok');assert.equal(result.body.items.length,1);
  assert.equal(calls[0][0],'opportunities');assert.equal(calls[0][5].country,'Nepal');
});
