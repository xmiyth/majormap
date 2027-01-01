import {robotsAllowed} from './policy.mjs';
import provider from '../../../pb_hooks/city-arts.js';

const {root,policy,catalogs,types}=provider;
function text(html){
 return html.replace(/<(script|style|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]*>/g,' ')
  .replace(/&nbsp;/g,' ').normalize('NFKC').replace(/\s+/g,' ').trim();
}
function has(s,...parts){return parts.every(part=>s.includes(part));}
function municipality(page){
 const en=page.match(/Copyright \(C\) City of ([A-Z][a-z]+) All [Rr]ights [Rr]eserved\./);
 const ja=page.match(/^([一-龯]{2,8}市)(?:城東区)?:/);
 if(en&&ja)return {city:en[1],local:ja[1]};
}
// Public notices use Japanese era years and weekdays. Validate both the
// calendar date and the weekday before applying Japan's fixed UTC+09 offset.
function localTime(year,month,day,hour,minute=0,weekday){
 const t=Date.UTC(year,month-1,day),d=new Date(t);
 if(d.getUTCFullYear()!==year||d.getUTCMonth()!==month-1||d.getUTCDate()!==day||
   weekday&&'日月火水木金土'[d.getUTCDay()]!==weekday)return 0;
 return t+(hour-9)*3600000+minute*60000;
}
function era(match,hour,minute=0){
 return match?localTime(2018+Number(match[1]),Number(match[2]),Number(match[3]),hour,minute,match[4]):0;
}
const names={
 craft:/^中学生講習会「Squeeze Your Creativity!」$/,
 mask:/^令和\d+年度[一-龯]+市演劇鑑賞会「ゾウの休日」を開催します$/,
 noh:/^伝統芸能鑑賞会「こどもとたのしむ能狂言」、「初心者のための能狂言」を開催します$/,
 story:/^伝統芸能鑑賞会「はじめての上方落語 in 繁昌亭」及び「親子で楽しむはじめての上方落語 in 繁昌亭」を開催します$/
};
function registration(kind,{page,html},local,published){
 if(/完売|募集終了|中止|中断|受付終了|延期|締め切|締めき|受付停止|満席|キャンセル待ち|受付を終了|オンライン開催|販売終了|定員に達し|予定枚数終了|募集を終了|申込終了|申込を終了|売り切れ/.test(
   page.replaceAll('前売券が完売した場合、当日券の販売はありません','')))return;
 if(kind==='craft'){
  const date=page.match(/とき 令和(\d+)年(\d+)月(\d+)日\((.)曜日\) 10時~12時\(受付9時45分~\)/);
  const apply=html.match(/href="(https:\/\/docs\.google\.com\/forms\/d\/e\/[a-zA-Z0-9_-]+\/viewform(?:\?usp=send_form)?)"[^>]*>申込みフォーム/)?.[1];
  const due=page.match(/申込み 1月(\d+)日\((.)曜日\)までに 申込みフォーム から 費用 無料/);
  if(!date||!apply||!due||!has(page,'手作りスクイーズ',local+'城東区役所','鯰江公園 老人憩いの家( 城東区今福西6-5-30 )',
    '定員 30名(先着順)','主催 城東区青少年指導員連絡協議会'))return;
  // No deadline hour is given. Stop publishing as the due date begins.
  const cutoff=localTime(2018+Number(date[1]),1,Number(due[1]),0,0,due[2]);
  return {apply,start:era(date,10),opened:published,cutoff};
 }
 if(kind==='mask'){
  const part=page.slice(page.indexOf('【事前開催】井上嘉和の「ダンボル」ワークショップ'));
  const date=part.match(/日時 令和(\d+)年(\d+)月(\d+)日\((.)曜日\)10時から15時まで/);
  const sale=part.match(/発売日 令和(\d+)年(\d+)月(\d+)日\((.)曜日\)10時から/);
  const apply=html.match(/href="(https:\/\/t\.pia\.jp\/pia\/event\/event\.do\?eventCd=(\d{7}))"[^>]*>チケットぴあ/);
  if(!apply||!html.includes('href="https://confetti-web.com/@/')||!has(part,'興行コード:'+apply[2],
    '天王寺動物園( '+local+'天王寺区茶臼山町1-108 )','(お面作り)天王寺動物園','1,000円(材料費込み、保護者無料)',
    '天王寺動物園入園料 が必要です。','大人1名800円、'+local+'内在住小・ 中学生無料(証明書(原本)が必要)',
    '演劇チケットとは別に事前に「ダンボル」ワークショップのチケットの購入が必要です',
    '20名(小学生以下の場合は保護者の同伴が必要です。) 参加対象 高校生までの方',
    '天王寺動物園てんしばゲート前に集合後、動物観察','昼食は園内でお済ませください。(持参も可)'))return;
  return {apply:apply[1],start:era(date,10),opened:era(sale,10)};
 }
 const apply='https://t.pia.jp/';
 if(!html.includes('href="'+apply+'"')||!has(page,'特に青少年や伝統芸能初心者','前売券が完売した場合、当日券の販売はありません'))return;
 if(kind==='noh'){
  const part=page.split('2 日時・内容など ')[1]?.split('初心者のための能狂言')[0]||'';
  const date=part.match(/^こどもとたのしむ能狂言 日時 令和(\d+)年(\d+)月(\d+)日\((.)曜日\)/);
  const sale=page.match(/販売開始日 チケットぴあ:令和(\d+)年(\d+)月(\d+)日\((.)曜日\)10時から/);
  if(!has(page,'大槻能楽堂( '+local+'中央区上町A-7 )','各公演 448名','Pコード:546-583',
    '各公演の3日前まで購入できます','大槻能楽堂チケット窓口')||
    !has(part,'10時開演(9時30分開場 12時終演予定)','14時開演(13時30分開場 16時終演予定)',
     '謡(うたい)','能面','お囃子(はやし)ワークショップ','一般:1,500円','こども:500円','全席自由',
     'こども料金は高校生以下の方が対象です','学生証をご提示いただく場合があります'))return;
  return {apply,start:era(date,10),opened:era(sale,10)};
 }
 const part=page.split('親子で楽しむはじめての上方落語 in 繁昌亭 日時 ')[1]||'';
 const dates=[...part.matchAll(/令和(\d+)年(\d+)月(\d+)日\((.)曜日\)10時30分開演\(10時開場 12時終演予定\)/g)];
 const sale=part.match(/販売開始日 チケットぴあ 令和(\d+)年(\d+)月(\d+)日\((.)曜日\)10時から/);
 if(dates.length!==2||era(dates[1],10,30)-era(dates[0],10,30)!==86400000||
    !page.includes('天満天神繁昌亭( '+local+'北区天神橋2-1-34 )')||
    !has(part,'みんなでお稽古タイム','落語(お客さま参加型)','一般:2,000円','高校生以下:1,000円',
     '全席指定','学生証をご提示いただく場合があります','未就学児の入場はできません','各公演 216名',
     'Pコード:597‐700','天満天神繁昌亭チケット窓口'))return;
 return {apply,start:era(dates[0],10,30),opened:era(sale,10)};
}
export async function cityArts(places,read,now){
 const groups=places.map(()=>({scanned:0,reviewed:0,matched:0,records:[],complete:false}));
 if(!places.some(p=>p.country==='Japan'))return groups;
 const rules=await read(root+'robots.txt',65536,'robots');
 async function get(url){
  if(!url.startsWith(root)||!robotsAllowed(rules,url))throw Error('unavailable');
  const html=await read(url,131072,'organizer');
  if(/<meta\b[^>]*(?:noindex|nosnippet|none["'])/i.test(html))throw Error('unavailable');
  const page=text(html);
  return {page,html,...municipality(page)};
 }
 const license=await get(policy),{city,local}=license;
 if(!city||!has(license.page,'翻訳・変形等の翻案等、自由に利用できます。商用利用も可能です。',
    'https://creativecommons.org/licenses/by/4.0/legalcode.ja','CC BYに従うことでも利用することができます。'))throw Error('invalid-catalog');
 const matches=places.map(p=>p.country==='Japan'&&p.city===city);
 if(!matches.some(Boolean))return groups;
 const indexes=new Map();
 for(const [kind,catalog] of Object.entries(catalogs)){
  if(!indexes.has(catalog))indexes.set(catalog,await get(catalog));
  const index=indexes.get(catalog);
  if(index.city!==city||index.local!==local)continue;
  // Only follow dated municipal notices from this live category, never
  // campaign pages, attachments, third-party ticket sites or signup forms.
  const found=new Map();
  for(const m of index.html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)){
   if(!m[1].startsWith(root))continue;
   const path=m[1].slice(root.length).match(/^(joto|keizaisenryaku)\/page\/(00\d{8})\.html$/);
   if(!path||(kind==='craft')!==(path[1]==='joto'))continue;
   const title=text(m[2]).replace(/^\d{4}年\d+月\d+日 /,'');
   if(names[kind].test(title))found.set(m[1],{number:path[2],title});
  }
  if(found.size!==1)continue;
  const [[url,{number,title}]]=found,notice=await get(url);
  for(const b of groups)b.scanned++;
  if(notice.city!==city||notice.local!==local||!notice.html.includes('property="og:url" content="'+url+'"')||
     !notice.page.startsWith(local+(kind==='craft'?'城東区':'')+':'+title+' '))continue;
  const stamp=notice.page.match(/(\d{4})年(\d+)月(\d+)日 ページ番号:(\d+) /);
  if(!stamp||Number(stamp[4])!==Number(number))continue;
  const published=localTime(Number(stamp[1]),Number(stamp[2]),Number(stamp[3]),0);
  if(!published||published>now)continue;
  const reg=registration(kind,notice,local,published);
  if(!reg||!(reg.start>now&&reg.opened>0&&reg.opened<=now))continue;
  const c=types[kind],record={...reg,kind,number,url,catalog,city,country:'Japan',fee:c.fee,capacity:c.capacity,
   venue:c.venue,end:reg.start+c.minutes*60000,open:true,inPerson:true,student:true,licensed:true};
  for(const [i,p] of places.entries()){
   if(!matches[i])continue;
   const b=groups[i];b.matched++;b.reviewed++;
   if(provider.convert(record,b,p,now))b.records.push(record);
  }
 }
 return groups;
}
