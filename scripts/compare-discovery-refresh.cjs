// Read-only comparison of chronological verify-automatic-discovery snapshots.
// A later expiry can be a renewed listing. Report it separately from replacement.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const key = p => JSON.stringify([p.country,p.city]);
const time = value => Date.parse(value?.replace(' ','T')) || Infinity;
const cutoff = r => Math.min(time(r.deadline),time(r.endsAt),time(r.expiresAt));
function compare(before,after) {
  const start = time(before.checkedAt), end = time(after.checkedAt);
  assert.ok(Number.isFinite(start) && Number.isFinite(end) && start < end,'Expected increasing snapshot dates');
  const prior = new Map(before.cities.map(p => [key(p),p]));
  const counts = {cities:0,retained:0,reverified:0,renewed:0,removed:0,expired:0,hardExpired:0,added:0};
  const changes = [];
  for (const p of after.cities) {
    const old = prior.get(key(p));
    assert.ok(old,'Mismatched or repeated city: '+key(p));
    prior.delete(key(p));
    assert.equal(p.records.length,p.distinct);
    assert.equal(old.records.length,old.distinct);
    const current = new Map(p.records.map(r => [r.id,r]));
    assert.equal(current.size,p.distinct);
    counts.cities++;
    const expired = [], added = [], renewed = [];
    for (const r of old.records) {
      const next = current.get(r.id);
      current.delete(r.id);
      if (next) {
        counts.retained++;
        if (time(next.verifiedAt) > start && time(next.verifiedAt) <= end && time(next.verifiedAt) > time(r.verifiedAt)) {
          counts.reverified++;
          if (cutoff(r)<=end && cutoff(next)>end) {
            counts.renewed++;
            renewed.push(r.id);
          }
        }
      } else {
        counts.removed++;
        if (cutoff(r)<=end) {
          counts.expired++;
          const hard = Math.min(time(r.endsAt),time(r.deadline))<=end;
          if (hard) counts.hardExpired++;
          expired.push({id:r.id,at:new Date(cutoff(r)).toISOString(),hard});
        }
      }
    }
    for (const r of current.values()) {
      counts.added++;
      // An addition in the same city alone cannot prove a causal replacement.
      const imported = time(r.importedAt);
      added.push({id:r.id,afterExpiry:imported<=end && expired.some(x => time(x.at)<=imported)});
    }
    if (expired.length || added.length || renewed.length)
      changes.push({city:p.city,country:p.country,before:old.distinct,after:p.distinct,expired,added,renewed});
  }
  assert.equal(prior.size,0,'Missing cities in the later snapshot');
  return {from:before.checkedAt,to:after.checkedAt,counts,changes};
}
if (require.main === module) {
  const input=process.argv.slice(2).map(f => JSON.parse(fs.readFileSync(f,'utf8')));
  assert.ok(input.length>=2,'Pass two or more chronological public snapshots');
  console.log(JSON.stringify(input.slice(1).map((item,i)=>compare(input[i],item)),null,2));
}
module.exports={compare};
