// One-shot backend adapter. PocketBase replaces the child environment, so no
// account credentials or Cloudflare keys are available to the source readers.
import dns from 'node:dns';
import {BlockList} from 'node:net';
import {deflateRawSync,inflateRawSync} from 'node:zlib';
import {advance} from './stages.mjs';
import {publicUrl} from './policy.mjs';

const input=JSON.parse(process.env.DISCOVERY_INPUT);
const answer=JSON.parse(process.env.DISCOVERY_ANSWER);
const state=input.checkpoint?JSON.parse(inflateRawSync(Buffer.from(input.checkpoint,'base64'),{maxOutputLength:524288})):null;
delete process.env.DISCOVERY_INPUT;
delete process.env.DISCOVERY_ANSWER;

// The backend has access to private networks. Filter DNS answers on the
// actual connection and disallow literal hosts and automatic redirects.
const denied=new BlockList();
for(const subnet of ['0.0.0.0/8','10.0.0.0/8','100.64.0.0/10','127.0.0.0/8','169.254.0.0/16',
  '172.16.0.0/12','192.0.0.0/24','192.0.2.0/24','192.88.99.0/24','192.168.0.0/16',
  '198.18.0.0/15','198.51.100.0/24','203.0.113.0/24','224.0.0.0/3']){
  const [network,prefix]=subnet.split('/');
  denied.addSubnet(network,Number(prefix));
}
const lookup=dns.lookup;
dns.lookup=(host,options,cb)=>lookup(host,{family:4,all:true},(err,addresses)=>{
  const safe=addresses?.filter(item=>!denied.check(item.address));
  if(err||!safe?.length)return cb(Error('unavailable-address'));
  if(options.all)return cb(null,safe);
  cb(null,safe[0].address,4);
});
const request=globalThis.fetch;
const deadline=AbortSignal.timeout(40000);
let requests=0;
globalThis.fetch=async(url,options={})=>{
  if(!publicUrl(url)||!['error','manual'].includes(options.redirect))throw Error('source-not-permitted');
  if(++requests>24||deadline.aborted)throw Error('stage-limit');
  return request(url,{...options,signal:options.signal?AbortSignal.any([deadline,options.signal]):deadline});
};

const result=input.stage==='direct-feeds'
  ?await (await import('./direct-feeds.mjs')).directFeeds(input.job)
  :await advance({...input,state,answer});
if(result.state){
  const bytes=Buffer.from(JSON.stringify(result.state));
  if(bytes.length>524288)throw Error('stage-too-large');
  result.checkpoint=deflateRawSync(bytes).toString('base64');
  delete result.state;
}
process.stdout.write(JSON.stringify(result));
