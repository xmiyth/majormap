// Similar titles alone are not evidence of recurrence.
function normalize(s){return String(s||'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();}
function identity(data){
 var meta=data.aggregatorMeta||{},title=normalize((meta.originalText||{}).title||data.title);
 if(meta.seriesId)return 'series:'+normalize([meta.provider||meta.catalogProvider,meta.seriesId,data.country,data.city].join('|'));
 var description=normalize((meta.originalText||{}).description||data.description),recurring=/\bwe (?:meet|get together)[^.!?]{0,100}\b(?:every|each|weekly|monthly)|\b(?:held|takes place)\s+(?:every|each|weekly|monthly)|wir treffen uns[^.!?]{0,100}\b(?:immer|jeden|jede)|毎週|毎月|매주|매월/.test(description);
 if(!recurring&&!/\bweekly\b|\bmonthly\b|毎週|毎月|第\s*\d+\s*回|\b(?:session|meetup|part)\s*#?\s*\d+/.test(title))return 'item:'+(data.sourceId||data.officialUrl||data.id);
 var base=title.replace(/[（(][^()（）]*(?:\d+月第\d+週|\d+(?:st|nd|rd|th) week of [a-z]+|week \d+)[^()（）]*[）)]/g,'').replace(/第\s*\d+\s*回/g,'').replace(/\b(session|meetup|part)\s*#?\s*\d+/g,'$1').replace(/\b\d{4}-\d{2}-\d{2}\b/g,'').replace(/\s+/g,' ').trim();
 if(recurring)base=base.replace(/\s+#\d+\b/g,'').trim();
 if(base.length<8)return 'item:'+(data.sourceId||data.officialUrl||data.id);
 return 'recurring:'+normalize([meta.provider||meta.catalogProvider,(meta.originalText||{}).organizer||data.organizer,data.country,data.city,data.category,base].join('|'));
}
function occurrence(data){var title=normalize((data.aggregatorMeta&&data.aggregatorMeta.originalText||{}).title||data.title),start=Date.parse(data.startsAt);return title.length>=20&&isFinite(start)?normalize([title,start,data.country,data.city].join('|')):'';}
function count(items){var seen={},events={};items.forEach(function(item){var event=occurrence(item);if(event&&events[event])return;if(event)events[event]=true;seen[identity(item)]=true;});return Object.keys(seen).length;}
module.exports={identity:identity,count:count,occurrence:occurrence};
