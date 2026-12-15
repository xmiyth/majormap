// Display text only: never modifies eligibility, dates, geography or source links.
function clean(value) {
  return String(value || '').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/!?\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, '')
    .replace(/(^|\s)#[^\s#]+/g, '$1').replace(/(^|\n)\s*(?:#{1,6}|>|[-*+]\s|\d+\.\s)/g, ' ')
    .replace(/[*_`~]/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}
function input(data) { return JSON.stringify([data.title, data.description, data.eligibility]); }
function valid(value, original) {
  if (!value || value.language !== 'en' || typeof value.title !== 'string' || typeof value.description !== 'string') return false;
  if (!value.title.trim() || value.title.length > 250 || value.description.length < 30 || value.description.length > 600 || /https?:\/\//i.test(value.title + value.description)) return false;
  // Dates, prices and quantities must not be invented by the presentation model.
  var numbers = (original.match(/\d+(?:[.,:]\d+)*/g) || []);
  return (value.title.concat(' ', value.description).match(/\d+(?:[.,:]\d+)*/g) || []).every(function(n) { return numbers.indexOf(n) >= 0; });
}
function apply(data, presentations, existing) {
  var original = {title:data.title, description:data.description}, hash = $security.sha256(input(data)), old = {};
  try { old = existing ? JSON.parse(existing.getString('aggregatorMeta') || '{}') : {}; } catch (_) {}
  var value = (presentations || []).concat(old.presentation || []).filter(function(p) { return p.sourceId === data.sourceId && p.hash === hash && valid(p, input(data)); })[0];
  data.aggregatorMeta = data.aggregatorMeta || {};
  data.aggregatorMeta.originalText = original;
  if (value) { data.title = clean(value.title); data.description = clean(value.description); data.aggregatorMeta.presentation = value; }
  else { data.title = clean(data.title); data.description = clean(data.description).slice(0,600); data.aggregatorMeta.presentationPending = true; }
  return data;
}
module.exports = {clean:clean, input:input, valid:valid, apply:apply};
