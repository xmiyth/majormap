import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import policy from '../../pb_hooks/aggregator-policy.js';
const base = process.env.PB_URL, token = process.env.PB_ADMIN_TOKEN;
if (!base?.startsWith('https://') || !token) throw Error('Set PB_URL and a short-lived PB_ADMIN_TOKEN in your shell, never in the registry file.');
const sources = JSON.parse(await readFile(process.argv[2] || 'source-registry.example.json', 'utf8'));
if (!Array.isArray(sources) || sources.length > 100) throw Error('Expected at most 100 source entries.');
for (const source of sources) {
  const url = policy.canonical(new URL(source.url).href);
  if (!url || !source.config) throw Error('Invalid registry entry.');
  if (source.status === 'approved' && (!source.config.permissionNotes || !policy.allowed(url, source.config))) throw Error('Approved sources need explicit permission notes and a matching URL prefix.');
  const urlKey = createHash('sha256').update(url).digest('hex');
  const headers = {'Content-Type':'application/json', Authorization:token};
  const lookup = await fetch(base + '/api/collections/opportunity_sources/records?filter=' + encodeURIComponent(`urlKey = "${urlKey}"`), {headers, redirect:'error'});
  if (!lookup.ok) throw Error('Registry lookup failed: ' + lookup.status);
  if ((await lookup.json()).items.length) continue; // Never overwrite an operator's permission decision.
  const result = await fetch(base + '/api/collections/opportunity_sources/records', {method:'POST',headers,redirect:'error',body:JSON.stringify({url,urlKey,status:source.status === 'approved' ? 'approved' : 'pending',config:source.config})});
  if (!result.ok) throw Error('Registry import failed: ' + result.status);
  console.log('Registered source:', new URL(url).hostname, source.status || 'pending');
}
