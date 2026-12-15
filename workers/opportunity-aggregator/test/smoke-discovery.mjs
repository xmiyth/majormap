// Opt-in network smoke test, no AI, Brave, database writes or provider keys.
import {readFile,writeFile} from 'node:fs/promises';
import {discover} from '../src/discovery.mjs';
const fixtures=JSON.parse(await readFile(new URL('./discovery.fixtures.json',import.meta.url)));
const results=[];
for(const fixture of fixtures){
 const city=await discover({token:'smoke',location:fixture,plan:fixture.plan,allowAI:false,allowBrave:false},{});
 const country=await discover({token:'smoke',location:{country:fixture.country,city:''},plan:fixture.plan,allowAI:false,allowBrave:false},{});
 const result={country:fixture.country,city:fixture.city,language:fixture.plan.language,cityCandidates:city.links,countryCandidates:country.links,cityDiagnostics:city.diagnostics,countryDiagnostics:country.diagnostics};
 results.push(result);console.log(JSON.stringify(result));
}
await writeFile(new URL('../../../.expo/discovery-live-results.json',import.meta.url),JSON.stringify({checkedAt:new Date().toISOString(),translation:'reviewed test fixtures; live Workers AI not invoked',results},null,2));
