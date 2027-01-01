import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cityArts} from '../src/city-arts.mjs';
import provider from '../../../pb_hooks/city-arts.js';
import display from '../../../pb_hooks/opportunity-presentation.js';

const {root,catalogs,policy}=provider;
const host=new URL(root).hostname.split('.')[2];
const place={city:host[0].toUpperCase()+host.slice(1),country:'Japan'},now=Date.parse('2027-01-01');
const footer=' Copyright (C) City of '+place.city+' All rights reserved.';
const titles={
 craft:'中学生講習会「Squeeze Your Creativity!」',
 mask:'令和8年度見本市演劇鑑賞会「ゾウの休日」を開催します',
 noh:'伝統芸能鑑賞会「こどもとたのしむ能狂言」、「初心者のための能狂言」を開催します',
 story:'伝統芸能鑑賞会「はじめての上方落語 in 繁昌亭」及び「親子で楽しむはじめての上方落語 in 繁昌亭」を開催します'
};
const urls={};
const pages={
 [root+'robots.txt']:'User-agent: *\nDisallow: /private/',
 [policy]:'見本市:著作権・免責 翻訳・変形等の翻案等、自由に利用できます。商用利用も可能です。 https://creativecommons.org/licenses/by/4.0/legalcode.ja CC BYに従うことでも利用することができます。'+footer
};
function notice(id,number,body){
 const craft=id==='craft',city=craft?'見本市城東区':'見本市';
 const url=root+(craft?'joto':'keizaisenryaku')+'/page/0000'+number+'.html';
 urls[id]=url;
 const list=catalogs[id];
 pages[list]??=city+':募集 '+footer;
 pages[list]+='<a href="'+url+'"><span>2027年1月1日</span><span>'+titles[id]+'</span></a>';
 pages[url]='<meta property="og:url" content="'+url+'" />'+city+'：'+titles[id]+' 2027年1月1日 ページ番号：'+number+' '+body+footer;
}
notice('craft',123456,'手作りスクイーズ とき 令和9年2月13日（土曜日） 10時～12時（受付9時45分～） ところ 鯰江公園 老人憩いの家( 城東区今福西6-5-30 ) '+
 '定員 30名(先着順) 申込み 1月29日(金曜日)までに <a href="https://docs.google.com/forms/d/e/ExampleNonWorkingFormForIsolatedTests/viewform">申込みフォーム</a> から 費用 無料 主催 城東区青少年指導員連絡協議会 見本市城東区役所');
notice('mask',123457,'【事前開催】井上嘉和の「ダンボル」ワークショップ 日時 令和9年1月31日(日曜日)10時から15時まで 天王寺動物園( 見本市天王寺区茶臼山町1-108 ) (お面作り)天王寺動物園 '+
 '1,000円(材料費込み、保護者無料) 天王寺動物園入園料 が必要です。 大人1名800円、見本市内在住小・ 中学生無料(証明書(原本)が必要) '+
 '演劇チケットとは別に事前に「ダンボル」ワークショップのチケットの購入が必要です 20名(小学生以下の場合は保護者の同伴が必要です。) 参加対象 高校生までの方 天王寺動物園てんしばゲート前に集合後、動物観察 昼食は園内でお済ませください。(持参も可) '+
 '発売日 令和8年11月13日(金曜日)10時から <a href="https://t.pia.jp/pia/event/event.do?eventCd=1234567">チケットぴあ</a> 興行コード:1234567 <a href="https://confetti-web.com/@/example">Example</a>');
const theater='特に青少年や伝統芸能初心者 <a href="https://t.pia.jp/">チケットぴあ</a> 前売券が完売した場合、当日券の販売はありません ';
notice('noh',123458,theater+'大槻能楽堂( 見本市中央区上町A-7 ) 2 日時・内容など こどもとたのしむ能狂言 日時 令和9年2月7日(日曜日) 10時開演(9時30分開場 12時終演予定) 14時開演(13時30分開場 16時終演予定) '+
 '謡(うたい) 能面 お囃子(はやし)ワークショップ 一般:1,500円 こども:500円 全席自由 こども料金は高校生以下の方が対象です 学生証をご提示いただく場合があります 初心者のための能狂言 各公演 448名 Pコード:546-583 各公演の3日前まで購入できます 大槻能楽堂チケット窓口 販売開始日 チケットぴあ:令和8年12月4日(金曜日)10時から');
notice('story',123459,theater+'天満天神繁昌亭( 見本市北区天神橋2-1-34 ) 親子で楽しむはじめての上方落語 in 繁昌亭 日時 令和9年3月20日(土曜日)10時30分開演(10時開場 12時終演予定) 令和9年3月21日(日曜日)10時30分開演(10時開場 12時終演予定) '+
 'みんなでお稽古タイム 落語(お客さま参加型) 一般:2,000円 高校生以下:1,000円 全席指定 学生証をご提示いただく場合があります 未就学児の入場はできません 各公演 216名 Pコード:597‐700 天満天神繁昌亭チケット窓口 販売開始日 チケットぴあ 令和8年12月18日(金曜日)10時から');
async function run(changes={},places=[place],time=now){
 const calls=[];
 const groups=await cityArts(places,async(u,max,kind)=>{
  assert.ok(Object.hasOwn(pages,u),u);calls.push(u);
  assert.ok(max<=131072);assert.equal(kind,u.endsWith('robots.txt')?'robots':'organizer');
  return changes[u]??pages[u];
 },time);
 return {calls,groups};
}
test('four exact-city programs include only one opportunity for each repeated workshop',async()=>{
 const {calls,groups:[b,other,foreign]}=await run({},[place,{...place,city:'Other'},{...place,country:'Other'}]);
 assert.equal(calls.length,9);assert.equal(new Set(calls).size,9);
 assert.equal(b.records.length,4);assert.equal(other.records.length+foreign.records.length,0);
 for(const r of b.records){
  const item=provider.convert(r,b,place,now),m=item.aggregatorMeta,input=display.input(item);
  assert.equal(m.licenseUrl,'https://creativecommons.org/licenses/by/4.0/');assert.ok(m.sources.includes(policy));
  assert.equal(item.officialUrl,urls[r.kind]);assert.ok(display.valid({version:display.VERSION,language:'en',fields:JSON.parse(input).fields},input));
  if(r.kind==='craft'){
   assert.equal(item.cost,'free');assert.match(m.nextStep,/29 January 2027/);assert.deepEqual(item.levels,['Grade 9']);
   assert.equal(Date.parse(item.startsAt),Date.parse('2027-02-13T01:00Z'));
   assert.equal(provider.convert(r,b,place,Date.parse('2027-01-28T15:00Z')),null);
  }
  for(const patch of [{licensed:false},{city:'Other'},{fee:5},{url:root},{apply:root},{end:r.end+1},{inPerson:false},{student:false},{venue:'Other'}]){
   assert.equal(provider.convert({...r,...patch},b,place,now),null);
  }
 }
});
test('rejects closed applications, wrong era or weekday, foreign links, changed fees and missing eligibility',async()=>{
 for(const [kind,from,to] of [['craft','手作り','募集終了 手作り'],['craft','docs.google.com','example.org'],['craft','城東区今福西','村'],
  ['mask','1,000円','1,100円'],['mask','令和9年','令和7年'],['mask','高校生まで','一般'],['mask','見本市天王寺区','他市天王寺区'],
  ['noh','学生証','写真'],['noh','2月7日(日曜日)','2月7日(土曜日)'],['noh','14時開演','完売 14時開演'],['story','3月21日','3月28日'],
  ['story','高校生以下','一般'],['story','チケットぴあ 令和8年','チケットぴあ 令和9年']]){
  const key=urls[kind],{groups:[b]}=await run({[key]:pages[key].replace(from,to)});
  assert.equal(b.records.length,3,from);assert.ok(!b.records.some(r=>r.kind===kind),kind);
 }
 assert.equal((await run({},[place],Date.parse('2027-04-01'))).groups[0].records.length,0);
});
test('checks municipal terms and robots before using any event data',async()=>{
 await assert.rejects(run({[policy]:pages[policy].replace('CC BY','restricted')}),/invalid-catalog/);
 await assert.rejects(run({[root+'robots.txt']:'User-agent: *\nDisallow: /event/'}),/unavailable/);
 await assert.rejects(run({[urls.noh]:'<meta name="robots" content="noindex">'+pages[urls.noh]}),/unavailable/);
 assert.equal((await run({},[{...place,city:'Other'}])).calls.length,2);
 assert.equal((await run({},[{...place,country:'Other'}])).calls.length,0);
});
