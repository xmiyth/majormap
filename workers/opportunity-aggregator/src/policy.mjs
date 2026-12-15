export const MODEL = '@cf/zai-org/glm-4.7-flash';
export const MAX_BYTES = 65536;
export const MAX_TEXT = 8000;
export const MAX_LINKS = 24;

export function publicUrl(value) {
  try {
    const u = new URL(value);
    if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443')) return null;
    // No IP literals, private DNS suffixes, credentials or arbitrary ports.
    if (!/^[a-z0-9.-]+\.(?:[a-z]{2,}|xn--[a-z0-9-]+)$/i.test(u.hostname) || /(?:^|\.)(localhost|local|internal|test|invalid)$/.test(u.hostname)) return null;
    u.hash = '';
    for (const key of [...u.searchParams.keys()]) if (/^(utm_|fbclid$|gclid$)/i.test(key)) u.searchParams.delete(key);
    return u.href;
  } catch { return null; }
}
export function permitted(value, source) {
  const url = publicUrl(value);
  if (!url || source.status !== 'approved' || !source.permissionNotes) return false;
  const root = publicUrl(source.permittedPrefix);
  if (!root) return false;
  const u = new URL(url), r = new URL(root);
  return u.origin === r.origin && (u.pathname === r.pathname || (r.pathname.endsWith('/') && (u.pathname === r.pathname.slice(0, -1) || u.pathname.startsWith(r.pathname))));
}
function robotRules(text) {
  const groups = []; let agents = [], rules = [];
  const flush = () => { if (agents.length) groups.push({ agents, rules }); agents = []; rules = []; };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    const split = line.indexOf(':'); if (split < 0) continue;
    const key = line.slice(0, split).toLowerCase(), value = line.slice(split + 1).trim();
    if (key === 'user-agent') { if (rules.length) flush(); agents.push(value.toLowerCase()); }
    else if (agents.length && ['allow', 'disallow', 'crawl-delay'].includes(key)) rules.push({ key, value });
  }
  flush();
  const exact = groups.filter(g => g.agents.some(a => a !== '*' && 'majormapbot'.includes(a)));
  const selected = exact.length ? exact : groups.filter(g => g.agents.includes('*'));
  return selected.flatMap(g => g.rules);
}
export function robotsCrawlDelay(text) {
  return Math.max(0,...robotRules(text).filter(r=>r.key==='crawl-delay').map(r=>Number(r.value)||0));
}
export function robotsAllowed(text, url, waitedSeconds = 0) {
  const path = new URL(url).pathname + new URL(url).search;
  let winner = { length: -1, allow: true };
  for (const rule of robotRules(text)) {
    if (rule.key === 'crawl-delay' && Number(rule.value) > waitedSeconds) return false;
    if (!rule.value || rule.key === 'crawl-delay') continue;
    const pattern = rule.value.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
    if (new RegExp('^' + pattern).test(path)) {
      const length = rule.value.replace(/[*$]/g, '').length;
      if (length > winner.length || length === winner.length && rule.key === 'allow') winner = { length, allow: rule.key === 'allow' };
    }
  }
  return winner.allow;
}
export async function boundedText(response, max = MAX_BYTES) {
  if (Number(response.headers.get('content-length')) > max) throw new Error('page-too-large');
  if (!response.body) return '';
  const reader = response.body.getReader(), chunks = []; let size = 0;
  try {
    while (true) { const {done, value} = await reader.read(); if (done) break; size += value.byteLength; if (size > max) throw new Error('page-too-large'); chunks.push(value); }
  } finally { await reader.cancel(); }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  const charset = response.headers.get('content-type')?.match(/charset=["']?([a-z0-9_-]+)/i)?.[1] || 'utf-8';
  return new TextDecoder(charset, {fatal:true}).decode(bytes);
}
export function parseAI(result) {
  const raw = result?.choices?.[0]?.message?.content ?? result?.response;
  if (typeof raw !== 'string' || raw.length > 16000) throw new Error('invalid-extraction');
  const value = JSON.parse(raw);
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('invalid-extraction');
  return value;
}
