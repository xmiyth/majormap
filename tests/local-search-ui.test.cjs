const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const {act,create} = require('react-test-renderer');
const Module = require('node:module');
global.IS_REACT_ACT_ENVIRONMENT = true;
const pending = [];
const original = Module._load;
Module._load = function(request,parent,isMain) {
  if(request === 'react-native') return {View:'View',ActivityIndicator:'Spinner',Linking:{openURL:async()=>{}}};
  if(request.endsWith('/Typography')) return {Text:'Text'};
  if(request.endsWith('/MotionPressable')) return {MotionPressable:'Button'};
  if(request.endsWith('/pocketbase')) return {pb:{send:(_url,options)=>new Promise((resolve,reject)=>pending.push({resolve,reject,options}))}};
  return original.call(this,request,parent,isMain);
};
const {LocalOpportunitySearch} = require('../src/components/LocalOpportunitySearch.tsx');
Module._load = original;
const props={owner:'a',country:'Nepal',city:'Kathmandu',colors:{text:'#111',muted:'#555',accent:'#00f',line:'#ddd'}};
test('location changes cancel requests and never display late results from the old location',async()=>{
  let r;
  try {
    await act(async()=>{r=create(React.createElement(LocalOpportunitySearch,props));});
    const first=pending.at(-1);
    await act(async()=>r.update(React.createElement(LocalOpportunitySearch,{...props,country:'Canada',city:'Toronto'})));
    assert.ok(first.options.signal.aborted);
    const second=pending.at(-1);
    await act(async()=>second.resolve({status:'ok',items:[{title:'Toronto workshop',description:'Build a project',url:'https://example.org/toronto',scope:'city'}]}));
    await act(async()=>first.resolve({status:'ok',items:[{title:'Stale Nepal event',description:'Old result',url:'https://example.org/nepal',scope:'city'}]}));
    assert.match(JSON.stringify(r.toJSON()),/Toronto workshop/);
    assert.doesNotMatch(JSON.stringify(r.toJSON()),/Stale Nepal/);
  } finally {await act(async()=>r?.unmount());}
});
test('provider errors offer retry instead of claiming there are no local opportunities',async()=>{
  let r;
  try {
    await act(async()=>{r=create(React.createElement(LocalOpportunitySearch,props));});
    await act(async()=>pending.at(-1).reject(Error('offline')));
    assert.match(JSON.stringify(r.toJSON()),/currently unavailable/);
    await act(async()=>r.root.findByType('Button').props.onPress());
    assert.equal(r.root.findAllByType('Spinner').length,1);
  } finally {await act(async()=>r?.unmount());}
});
