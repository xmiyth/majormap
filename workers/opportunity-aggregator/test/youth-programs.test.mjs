import test from 'node:test';import assert from 'node:assert/strict';
import youth from '../../../pb_hooks/youth-programs.js';import series from '../../../pb_hooks/opportunity-series.js';import {facts} from '../src/youth-programs.mjs';
const now=Date.parse('2026-12-18T00:00:00Z'),place={country:'South Korea',city:'Fixture city'},bundle={...place,provider:'youthnavi',countryCode:'KR',cityAliases:['가상시']};
const row={uidKey:'PRGUIDNV123',title:'2027년 "Drone Class(중고등)',status:'IXVNV00002',scopeList:'DIVNVSCLNV003000|DIVNVSCLNV004000',applyStartDate:'2026-12-15 09:00',applyEndDate:'2027-01-08',centerName:'Fixture youth center',price:40000,address:'가상시 예제로 123',schedule:'평일',plans:[{startDate:'2027-01-14',endDate:'2027-01-28',rcpStartDate:'2026-12-15 09:00',rcpEndDate:'2027-01-08',statusCode:'IXVNV00002',availCnt:10}]};
test('public youth facts require exact city, eligible students, open registration and places',()=>{
 const accepted=youth.review(row,bundle,place,now).data;assert(accepted);assert.equal(accepted.cost,'paid');assert.match(accepted.costDetails,/40000/);assert.match(accepted.eligibility,/Middle school, High school/);
 assert(youth.review({...row,address:'가상 예제로 123'},{...bundle,cityAliases:['가상특별시']},place,now).data,'municipal legal suffix and address abbreviation identify the same city');
 assert(youth.review({...row,address:'경기도 가상시 예제로 123'},bundle,place,now).data,'province-prefixed addresses still identify their exact municipality');
 for(const [patch,reason] of [[{address:'인근시 예제로 123'},'wrong-city'],[{status:'IXVNV00003'},'registration-closed'],[{applyEndDate:'2026-12-17'},'registration-closed'],[{scopeList:'DIVNVSCLNV006000'},'student-eligibility-unconfirmed'],[{plans:[{...row.plans[0],availCnt:0}]},'no-open-session-with-places']])assert.equal(youth.review({...row,...patch},bundle,place,now).reason,reason);
 const cohort=youth.convert({...row,uidKey:'PRGUIDNV124',title:'2027년 "Drone Class(초등)'},bundle,place,now);
 const different=youth.convert({...row,uidKey:'PRGUIDNV125',title:'2027 AI 드론 크리에이터(초등)'},bundle,place,now);
 assert.equal(series.count([accepted,cohort,different]),2);
 assert.deepEqual(facts({detail:{...row,hp:'private',email:'private',content:'copyrighted prose'},expinfoPlanList:[{...row.plans[0],prgmAcct:'private'}]}),{...row,plans:row.plans});
});
