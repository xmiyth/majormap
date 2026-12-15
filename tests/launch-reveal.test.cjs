const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { act, create } = require('react-test-renderer');
const Module = require('node:module');
global.IS_REACT_ACT_ENVIRONMENT = true;
let animation;
const original = Module._load;
Module._load = function(request, parent, isMain) {
 if(request.endsWith('major.png')) return 1;
 if(request === 'react-native') return { Image:'Image', View:'View', Text:'Text', StyleSheet:{create:x=>x}, Platform:{OS:'web'}, Easing:{linear:x=>x}, Animated:{View:'AnimatedView', Value:class {setValue(){} interpolate(x){return x;}}, timing:(_value,config)=> animation={config,start(callback){this.callback=callback;},stop(){this.stopped=true;}}}};
 return original.call(this,request,parent,isMain);
};
const {LaunchReveal}=require('../src/components/LaunchReveal.tsx');
Module._load=original;
test('launch plays once for 2.1 seconds, ignores interrupted completion, and stops on unmount', async()=>{
 let r,completed=0; await act(async()=>{r=create(React.createElement(LaunchReveal,{reduced:false,onComplete:()=>completed++}));});
 assert.equal(animation.config.duration,2100);assert.equal(completed,0);animation.callback({finished:false});assert.equal(completed,0);
 animation.callback({finished:true});assert.equal(completed,1);await act(async()=>r.unmount());assert.equal(animation.stopped,true);
});
test('reduced motion uses a short fade', async()=>{
 let r;await act(async()=>{r=create(React.createElement(LaunchReveal,{reduced:true,onComplete:()=>{}}));});assert.equal(animation.config.duration,250);await act(async()=>r.unmount());
});
