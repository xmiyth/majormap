const test=require('node:test');
const assert=require('node:assert/strict');
const {compare}=require('../scripts/compare-discovery-refresh.cjs');

test('refresh verification distinguishes deadline removals, renewals, and later publications',()=>{
 const day=n=>'2027-01-0'+n+'T00:00:00Z';
 const snapshot=(n,records)=>({checkedAt:day(n),cities:[{city:'Test',country:'Example',distinct:records.length,records}]});
 const before=snapshot(1,[{id:'renew',expiresAt:day(2),verifiedAt:day(1)},{id:'closed',deadline:day(2)},{id:'removed'}]);
 const after=snapshot(4,[{id:'renew',expiresAt:day(5),verifiedAt:day(3)},{id:'later',importedAt:day(3)},{id:'early',importedAt:day(1)}]);
 const result=compare(before,after);
 assert.deepEqual(result.counts,{cities:1,retained:1,reverified:1,renewed:1,removed:2,expired:1,hardExpired:1,added:2});
 assert.deepEqual(result.changes[0].added,[{id:'later',afterExpiry:true},{id:'early',afterExpiry:false}]);
 assert.throws(()=>compare(after,before));
 assert.throws(()=>compare(before,{...after,cities:[]}));
});
