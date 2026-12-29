import assert from 'node:assert/strict';
import test from 'node:test';
import {shortlist} from '../src/internship-feed.mjs';
import fit from '../../../pb_hooks/student-relevance.js';
import local from '../../../pb_hooks/local-events.js';
import {agendaUrl} from '../src/discovery.mjs';
const place={country:'Brazil',city:'São Paulo'},now=Date.now();
const id='00000000-0000-0000-0000-000000000001';
const r={title:'Engineering Intern',company:'Fixture',id,url:'https://www.dreamworkhq.com/job/'+id,
 locationCountryCode:'BR',location:'Sao Paulo',remoteType:'onsite'};
const doc={source:'https://www.dreamworkhq.com',list:'Tech-Internships-2027',generatedAt:new Date(now).toISOString(),scope:'international',count:1,listings:[r]};
test('internships require a current feed, exact city and country, on-site attendance and a matching job link',()=>{
 const read=patch=>shortlist({...doc,listings:[{...r,...patch}]},place,now,4).records;
 assert.equal(read({}).length,1);
 for(const patch of [{location:'Other, São Paulo, Brazil'},{locationCountryCode:'PT'},{remoteType:'hybrid'},{globalRemote:true},
   {title:'No internship'},{title:'Remote Engineering Intern'},{title:'Consultant'},{url:r.url+'x'},{url:'https://example.org/'},{postedAt:'2099-01-01'}]){
   assert.deepEqual(read(patch),[],JSON.stringify(patch));
 }
 assert.equal(shortlist(doc,place,now+36*3600000,4),null);
 assert.equal(shortlist({...doc,count:3},place,now,4),null);
 assert.equal(shortlist({...doc,count:2,listings:[r,r]},place,now,4).records.length,1);
});
test('native program types require audience and action, closed registration remains excluded',()=>{
 for(const [title,body,type] of [
  ['Université d’été','Les étudiants peuvent participer sur inscription.','Summer programs'],
  ['Mission bénévole','Inscrivez-vous, étudiants et lycéens.','Volunteering'],
  ['Bourse de mobilité','Les étudiants peuvent postuler.','Scholarships'],
  ['Wedstrijd','Studenten kunnen zich aanmelden.','Competitions'],
  ['Тәжірибелік тағылымдама','Студенттер өтінім бере алады.','Internships']]){
  assert.equal(fit.classify(title,body)?.category,type);
  assert.equal(fit.classify(title,body+' Inscriptions fermées.'),null);
  assert.equal(fit.classify(title,'Details to follow.'),null);
 }
 const url=new URL(agendaUrl(place,{terms:[],countryCode:'BR',searchCursor:19}));
 assert.equal(url.searchParams.get('offset'),'0');
});
test('a country article can differ but the venue city must still match',()=>{
 const location={city:'Eastbank',country:'The Example Islands'};
 const city={name:location.city,slug:'eastbank',country:'Example Islands'};
 const row={country:city.country,city:city.slug,location:'Westbank'};
 assert.equal(local.review(row,{city},location,now).reason,'wrong-venue-city');
 assert.equal(local.review({...row,country:'Other Islands'},{city},location,now).reason,'wrong-city-or-country');
});
test('French workshop eligibility requires a student invitation and hands-on evidence',()=>{
 assert.equal(fit.classify('Design','Les ateliers sont ouverts aux étudiant·es. Fabrication de maquettes.').category,'Workshops');
 assert.equal(fit.classify('Design','Les ateliers sont ouverts aux étudiants.'),null);
 assert.equal(fit.classify('Design','Présentation des réalisations des étudiants.'),null);
 assert.equal(fit.classify('Scholarship information session','Students should register online.'),null);
});
