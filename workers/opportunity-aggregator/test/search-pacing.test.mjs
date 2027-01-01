import assert from 'node:assert/strict';
import test from 'node:test';
import budget from '../../../pb_hooks/brave-budget.js';
import {publisherQuery} from '../src/brave.mjs';
import {locationPlan} from '../src/location-plan.mjs';

test('do not charge skipped searches or spend reserved attempts early',()=>{
 const turn=(hour,daily,ledger={})=>budget.catchupLimit({attempts:daily.brave,...ledger},daily,Date.UTC(2027,0,1,hour));
 const spent={brave:23,discovery:20,catchup:5};
 assert.equal(turn(0,{...spent,discovery:19}),5);
 assert.equal(turn(0,spent),7);
 assert.equal(turn(14,spent),9);
 assert.equal(turn(14,{...spent,brave:27,catchup:9}),9);
 assert.equal(turn(22,{...spent,brave:27,catchup:9}),11);
 assert.equal(turn(23,{...spent,brave:29,catchup:11}),11);
 assert.equal(turn(23,spent,{pending:'unreported'}),0);
 assert.equal(turn(23,spent,{attempts:900}),0);
});

test('school publisher lookups use a native topic, audience and application phrase together',()=>{
 const p={country:'Test',city:'Example'};
 for(const [code,age,apply,summer,competition] of [
  ['CO','secundaria','inscripciones','escuela de verano','concurso'],
  ['KR','고등학생','모집','여름학교','공모전'],
  ['BR','ensino médio','inscrições','escola de verão','concurso']
 ]){
  const plan=locationPlan(p,code);
  for(const [cursor,subject] of [[1,summer],[13,competition]]){
   const query=publisherQuery(p,plan,cursor);
   for(const token of [p.city,age,apply,subject,'site:'+code.toLowerCase()])assert.ok(query.includes(token),query);
   assert.doesNotMatch(query,/high school|register OR apply/);
  }
  assert.match(publisherQuery(p,plan,3),/register OR apply/);
 }
});
