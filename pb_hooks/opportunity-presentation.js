// Versioned display translations. Source facts, links, dates and enums stay unchanged.
var VERSION=2;
var scalar=['title','organizer','description','eligibility','costDetails','requirements','nextStep','overview','deliverable','commitment','verification','attribution'];
var arrays=['activities','applicationSteps'];
var direct=['title','organizer','description','eligibility','costDetails'];
// Only complete matches to app-authored English text can skip translation.
// A publisher's title, address or other free text still needs a checked cache.
var templates={
 himalayas:{
  costDetails:'See the employer listing for compensation and conditions.',
  attribution:'Source: Himalayas. Employer description retained; HTML formatting removed.',
  verification:'Listed by Himalayas as an internship or volunteer role. Confirm employer requirements before applying.'
 },
 studymap:{
  costDetails:'No entry fee listed.',
  nextStep:'Read the official rules, confirm your age and eligibility, then register through the organizer.'
 },
 scistarter:{
  eligibility:'The project lists ages 13–17 among its audiences. Check supervision, consent and any account requirements before joining.',
  costDetails:'Confirm equipment and participation costs on the project page.',
  verification:'Powered by SciStarter. Project text: CC BY-SA 4.0; formatting removed. Provider marks the project active; no application deadline is supplied. Not a research internship or credential.',
  nextStep:'Open the project page and follow its participation instructions.'
 },
 hackalendar:{
  eligibility:'High-school participation is described by the organizer. Confirm exact age, residency and parental-consent requirements.',
  costDetails:'Confirm fees with the organizer.',
  free:'Free entry reported by the catalog.'
 },
 hackclub:{
  organizer:'Listed by Hack Club Hackathons',
  description:'In-person hackathon listed in the Hack Club high school directory. The event website links to registration. Check the venue, schedule and project rules there.',
  eligibility:'Listed for high school participants. Confirm age, enrollment, guardian consent and any approval requirements with the organizer.',
  costDetails:'Confirm admission and travel costs on the event website.',
  verification:'Source: Hack Club Hackathons. The organizer site lists the city and a registration link. Admission and remaining places are unconfirmed.',
  nextStep:'Check the current rules and register through the event website.'
 },
 youthnavi:{
  verification:'Public program facts from Youthnavi. Registration is open and the selected session reports available places; availability can change.',
  nextStep:'Open the official program page, choose an eligible session and follow the portal registration instructions. Confirm account, guardian consent, language and payment requirements.'
 },
 hackathonmaxxing:{
  eligibilitySuffix:' Confirm age, enrollment, registration and guardian-consent requirements with the organizer.',
  costDetails:'Confirm fees and remaining places on the registration page.',
  verification:'Event data via hackathonmaxxing.com. Student/beginner participation is described by the directory; confirm availability with the organizer. No registration deadline is inferred.',
  nextStep:'Open the event page and use its registration link. A listing is not a confirmed place.'
 },
 foundercal:{
  eligibilitySuffix:' Confirm enrollment, age, language and registration requirements with the organizer.',
  costDetails:'Confirm costs with the organizer.',
  free:'The publisher lists free participation. Confirm availability and conditions.',
  verification:'Event data via foundercal.com, reused under its attribution terms. Confirm eligibility and remaining places with the organizer.',
  nextStep:'Open the official registration page and check participation requirements.'
 }
};
function fixedEnglish(key,text,data){
 if(typeof text!=='string'||!text)return false;
 if(key==='eligibility'){
  if(data&&/^himalayas:/.test(data.sourceId)&&data.country&&text==='Remote role listed for applicants in '+data.country+'. Check enrollment, work authorization, language and time-zone requirements in the full description. Himalayas is for ages 18+.')return true;
  if(/^Ages \d{1,2}–\d{1,2}\. (?:Listed as internationally accessible|Restricted to [A-Z]{2})\. (?:individual|team|individual or team) participation\. Check school, residency and guardian-consent rules on the official page\.(?: National qualification may be required; an international final is not a direct-entry promise\.)?$/.test(text))return true;
  if(/^Listed participant groups: (?:Elementary school|Middle school|High school|University)(?:, (?:Elementary school|Middle school|High school|University))*\. Check the selected cohort, age and grade restrictions with the organizer before registering\.$/.test(text))return true;
 }
 if(key==='costDetails'&&/^Listed program fee: KRW \d+\. Confirm payment, materials and any additional charges with the organizer\.$/.test(text))return true;
 if(key==='costDetails'&&/^\d+(?:\.\d+)? [A-Z]{3} entry fee listed; check current conditions\.$/.test(text))return true;
 if(key==='verification'&&/^Source: StudyMap \(Copyright 2026 StudyMap, MIT\)\. Catalog checked \d{4}-\d\d-\d\d\. Deadline is a calendar date; confirm the organizer’s cutoff time\. No estimated dates imported\.$/.test(text))return true;
 return Object.keys(templates).some(function(name){
  var fields=templates[name];return text===fields[key]||(key==='costDetails'&&text===fields.free);
 });
}
function cleanPass(value){
 return String(value||'').normalize('NFKC').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]+>/g,' ')
  .replace(/(^|\s)\u30fb(?=[A-Za-z])/g,'$1• ')
  .replace(/!?\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/https?:\/\/\S+/g,'')
  .replace(/\\([\\`*_{}\[\]()#+.!>-])/g,'$1').replace(/(^|\s)-{3,}(?=\s|$)/g,' ')
  .replace(/(^|\s)#[A-Za-z0-9_\u00c0-\uffff-]+/g,'$1').replace(/(^|\n)\s*(?:#{1,6}|>|[-*+]\s|\d+\.\s)/g,' ')
  .replace(/(^|\s)#{1,6}(?=\s|$)/g,' ').replace(/[*`|]|~~/g,' ').replace(/(^|\s)_+|_+(?=\s|$)/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/individual_or_team/g,'individual or team').replace(/\s+/g,' ').trim();
}
function clean(value){var text=String(value||'');for(var i=0;i<5;i++){var next=cleanPass(text);if(next===text)break;text=next;}return text;}
function relevant(value,field){
 var text=String(value||'');
 if(field==='eligibility'){
  if(/CoderDojo/.test(text)&&/子ども/.test(text))return 'Children; beginners welcome. Confirm age limits, guardian requirements and availability with the organizer.';
  if(/^副主催[：:]/.test(text))return 'Eligibility is not stated in the extracted information. Confirm participation requirements with the organizer.';
  var start=text.indexOf('参加資格');if(start>=0)text=text.slice(start+4);
  text=text.split(/#{3,}\s*eLV|eLVオフィシャルサイト/)[0];
  var audience=text.match(/対象[：:]\s*([^]*?)(?=定員|参加費|賞金|当日の流れ|$)/);if(audience)text=audience[1];
  var match=text.match(/(?:К участию приглашают|рассчитан на|Участвовать могут|для школьни[кц])[^]*$/i);if(match)text=match[0];
 }
 return clean(text);
}
function source(data){
 var meta=data.aggregatorMeta||{},out={};
 scalar.forEach(function(k){out[k]=String(direct.indexOf(k)>=0?data[k]||'':meta[k]||data[k]||'');});
 arrays.forEach(function(k){out[k]=(meta[k]||data[k]||[]).filter(function(x){return typeof x==='string';});});
 return out;
}
function fields(data){var out=source(data),raw=out.eligibility;
 var fee=raw.match(/参加費[：:]\s*([^]*?)(?=賞金|当日の流れ|定員|$)/),capacity=raw.match(/定員[：:]\s*([^]*?)(?=参加費|賞金|当日の流れ|$)/);
 if(fee)out.costDetails+=' '+fee[0].trim();if(capacity)out.requirements+=(out.requirements?' ':'')+capacity[0].trim();
 scalar.forEach(function(k){out[k]=relevant(out[k],k);});arrays.forEach(function(k){out[k]=out[k].map(clean).filter(Boolean);});return out;}
function input(data){return JSON.stringify({version:VERSION,fields:fields(data)});}
// A long non-Latin description can exceed the whole prompt allowance.
// Cut only the translation input. Keep the original intact for hashing and
// do not replace the visible description with an incomplete translation.
function descriptionParts(text){
 if(JSON.stringify(text).replace(/[^\x00-\x7f]/g,'xxx').length<=9000)return [text];
 var parts=[];
 while(text.length>2400){
  var end=2400;
  for(var i=end-1;i>=1500;i--)if(/[。！？]/.test(text[i])||/[.!?]/.test(text[i])&&text[i+1]===' '){end=i+1;break;}
  if(/[\ud800-\udbff]/.test(text[end-1]))end--;
  parts.push(text.slice(0,end).trim());text=text.slice(end).trim();
 }
 if(text)parts.push(text);
 return parts;
}
function pendingItem(data,hash){
 var p=data.aggregatorMeta.presentation,missing=fields(data);
 var same=p&&p.hash===hash&&p.sourceId===data.sourceId&&partial(p,input(data));
 var item={id:data.id,sourceId:data.sourceId,sourceHash:hash,missing:missing};
 Object.keys(missing).forEach(function(k){
  if(!missing[k].length||(same&&p.fields[k]!==undefined)||fixedEnglish(k,missing[k],data))delete missing[k];
 });
 if(missing.description){
  var parts=descriptionParts(missing.description);
  if(parts.length>1){
   item.partIndex=0;
   if(same&&Array.isArray(p.parts))while(item.partIndex<parts.length-1&&validField(p.parts[item.partIndex],parts[item.partIndex],'description'))item.partIndex++;
   missing.description=parts[item.partIndex];
  }else if(!same){
   // Send the full publisher text once. Never fold a truncated description
   // or a role with additional eligibility terms into the same request.
   // If a partial pass left both unresolved, retry them independently.
   var provider=data.aggregatorMeta.catalogProvider,template=templates[provider];
   if(template&&template.eligibilitySuffix&&missing.eligibility===missing.description+template.eligibilitySuffix){
    item.repeatEligibility=provider;
    delete missing.eligibility;
   }
  }
 }
 return item;
}
function numbers(s){return (String(s).match(/\d+(?:[.,:]\d+)*/g)||[]).map(function(n){return /^\d{1,3}([.,]\d{3})+$/.test(n)?n.replace(/[.,]/g,''):n.replace(',','.');});}
function validField(value,original,key){
 if(typeof value!==typeof original || Array.isArray(value)!==Array.isArray(original))return false;
 if(Array.isArray(value))return value.length===original.length && value.every(function(v,i){return validField(v,original[i],key);});
 if(typeof value!=='string'||value.length>8000||(!value.trim()&&original.trim())||(!original.trim()&&value.trim())||value!==clean(value))return false;
 if((key==='title'||key==='organizer')&&value.length>250)return false;
 if(/werkstudent/i.test(original)&&(!/working[ -]student|student (?:employee|worker)/i.test(value)||(/\bintern\b/i.test(value)&&!/praktik|\bintern\b/i.test(original))))return false;
 if(key==='title'&&/\b(?:praktikum|praktikant(?:in)?|estagiári[oa]|estágio)\b/i.test(value))return false;
 if(key!=='organizer'&&/[\u0400-\u052f\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(value))return false;
 // A Latin-script title can be returned as "unchanged" even in a translated listing.
 // Require a French phrase, so names such as École des Arts remain usable.
 if(key!=='organizer'&&/\b(?:avec|pour|dans|puis|rejoignez|rencontrez|découvrez|créez|faites)\s+(?:l['’]|(?:les?|la|des|du|une?|votre|vos|nos|cette|ce|ton|ta|tes)\b)/i.test(value))return false;
 if(key!=='organizer'&&/\b(?:deine aufgaben|dein profil|du bist|du arbeitest|wir bieten|wir suchen|você|vocês|requisitos|cursando|suas atividades|nous recherchons|vous êtes|votre profil|requisitos del|estudiantes de)\b/i.test(value))return false;
 if(key==='costDetails'&&/\bfree\b|no (?:fee|cost|charge)/i.test(value)&&!/\bfree\b|gratuit|бесплат|無料|тегін|kostenlos|\b0\b/i.test(original))return false;
 if(/unknown|not (?:confirmed|supplied|provided)|confirm|check|unconfirmed|unspecified|不明|未定|неизвест|inconnu/i.test(original)&&!/unknown|not|confirm|check|unconfirmed|unspecified|review|consult|verify|ensure|contact/i.test(value))return false;
 var before=numbers(original),after=numbers(value),alternatives={};
 String(original).replace(/(\d+(?:\.\d+)?)\s*(万|億|千)/g,function(_,n,unit){alternatives[n]=String(Number(n)*({'万':10000,'億':100000000,'千':1000}[unit]));return _;});
 if(!after.every(function(n){return before.indexOf(n)>=0||Object.keys(alternatives).some(function(k){return alternatives[k]===n;});}))return false;
 if(['title','description','overview'].indexOf(key)<0 && !before.every(function(n){return after.indexOf(n)>=0||after.indexOf(alternatives[n])>=0;}))return false;
 return true;
}
function valid(value,original){
 var parsed;try{parsed=JSON.parse(original);}catch(_){return false;}
 return !!value && value.version===VERSION && value.language==='en' && value.fields && scalar.concat(arrays).every(function(k){return validField(value.fields[k],parsed.fields[k],k);});
}
function partial(value,original){var parsed;try{parsed=JSON.parse(original);}catch(_){return false;}return !!value&&value.version===VERSION&&value.language==='en'&&value.fields&&Object.keys(value.fields).every(function(k){return scalar.concat(arrays).indexOf(k)>=0&&validField(value.fields[k],parsed.fields[k],k);});}
function apply(data,presentations,existing){
 var original=source(data),originalInput=input(data),hash=$security.sha256(originalInput),old={};
 // A newly constructed PocketBase record can return the JSON literal "null".
 try{if(existing)old=JSON.parse(existing.getString('aggregatorMeta')||'{}')||{};}catch(_){}
 var candidates=(old.presentation?[old.presentation]:[]).concat(presentations||[]).filter(function(p){return p&&p.sourceId===data.sourceId&&p.hash===hash&&partial(p,originalInput);}),value;
 // A partial refresh must not discard valid fields already cached for identical source text.
 candidates.forEach(function(p){if(!value)value={version:VERSION,sourceId:data.sourceId,hash:hash,language:'en',fields:{}};Object.assign(value.fields,p.fields);});
 var sourceFields=JSON.parse(originalInput).fields;
 // A remote listing can recur in several country feeds. Its eligibility
 // can change while the reviewed title and description remain identical.
 var previous=old.presentation;
 if(previous&&previous.version===VERSION&&previous.language==='en'&&previous.sourceId===data.sourceId&&previous.hash!==hash&&previous.fieldHashes&&previous.fields){
  Object.keys(sourceFields).forEach(function(k){
   if(value&&value.fields[k]!==undefined)return;
   if(previous.fieldHashes[k]!==$security.sha256(JSON.stringify([k,sourceFields[k]]))||!validField(previous.fields[k],sourceFields[k],k))return;
   if(!value)value={version:VERSION,sourceId:data.sourceId,hash:hash,language:'en',fields:{}};
   value.fields[k]=previous.fields[k];
  });
 }
 if(value){
  if(!value.fields.description&&sourceFields.description){
   var parts=descriptionParts(sourceFields.description);
   if(parts.length>1){
    var progress=[];
    if(candidates.indexOf(previous)>=0&&Array.isArray(previous.parts))previous.parts.forEach(function(t,i){
     if(i===progress.length&&i<parts.length&&validField(t,parts[i],'description'))progress.push(t);
    });
    candidates.forEach(function(p){
     if(p.part&&p.part.index===progress.length&&progress.length<parts.length&&validField(p.part.text,parts[progress.length],'description'))progress.push(p.part.text);
    });
    if(progress.length===parts.length){
     var joined=clean(progress.join(' '));
     if(validField(joined,sourceFields.description,'description'))value.fields.description=joined;
    }else if(progress.length)value.parts=progress;
   }
  }
  Object.keys(sourceFields).forEach(function(k){
   if(value.fields[k]===undefined&&(!sourceFields[k].length||fixedEnglish(k,sourceFields[k],data)))value.fields[k]=sourceFields[k];
  });
  // Some adapters repeat the full description for eligibility. Only reuse
  // text already verified verbatim in this exact source-hashed English cache.
  var provider=(data.aggregatorMeta||{}).catalogProvider;
  var template=templates[provider],description=value.fields.description;
  if(template&&template.eligibilitySuffix&&description&&description===sourceFields.description){
   if(value.fields.eligibility===undefined&&sourceFields.eligibility===description+template.eligibilitySuffix&&validField(sourceFields.eligibility,sourceFields.eligibility,'eligibility')){
    value.fields.eligibility=sourceFields.eligibility;
   }
   var requirement=sourceFields.requirements;
   if(value.fields.requirements===undefined&&requirement&&description.indexOf(requirement)>=0&&validField(requirement,requirement,'requirements')){
    value.fields.requirements=requirement;
   }
  }
 }
 data.aggregatorMeta=data.aggregatorMeta||{};
 data.aggregatorMeta.originalText=original;
 data.aggregatorMeta.seriesKey=require('./opportunity-series.js').identity(data);
 var shown=Object.assign(fields(data),value?value.fields:{});
 direct.forEach(function(k){data[k]=shown[k];});
 scalar.filter(function(k){return direct.indexOf(k)<0;}).concat(arrays).forEach(function(k){data.aggregatorMeta[k]=shown[k];});
 data.aggregatorMeta.presentationPending=!value||!valid(value,originalInput);
 if(value){value.at=Date.now();value.fieldHashes={};var originals=JSON.parse(originalInput).fields;Object.keys(value.fields).forEach(function(k){value.fieldHashes[k]=$security.sha256(JSON.stringify([k,originals[k]]));});data.aggregatorMeta.presentation=value;}else delete data.aggregatorMeta.presentation;
 return data;
}
function restore(data){var original=(data.aggregatorMeta||{}).originalText||{};direct.forEach(function(k){if(original[k]!==undefined)data[k]=original[k];});scalar.filter(function(k){return direct.indexOf(k)<0;}).concat(arrays).forEach(function(k){if(original[k]!==undefined)data.aggregatorMeta[k]=original[k];});return data;}
module.exports={VERSION:VERSION,templates:templates,fixedEnglish:fixedEnglish,pendingItem:pendingItem,scalar:scalar,arrays:arrays,clean:clean,source:source,fields:fields,input:input,valid:valid,partial:partial,validField:validField,apply:apply,restore:restore};
