const directoryPath='https://faculty.ecnu.edu.cn/_s2/flss/list.psp';
const tidy=x=>String(x??'').normalize('NFKC').replace(/[\u200b-\u200d\ufeff]/g,'').trim();
const compact=x=>tidy(x).replace(/\s/g,'');
export function teacherNames(value){
  const names=tidy(value).split(/[、,;\/|\n]+/).flatMap(s=>{
    const parts=s.trim().split(/\s+/);
    return parts.every(p=>/^[\p{Script=Han}]{2,5}$/u.test(p))?parts:[s.trim()];
  });
  return [...new Set(names.filter(Boolean))];
}
export function facultyLink(name){
  const key=tidy(name).replace(/\s*[（(][^()（）]*[）)]$/u,'').trim();
  if(!key || /^(暂无.*|待定|未定|待安排|未知|无|未安排|详见.*|教师团队|外聘教师)$/.test(key)
    || !/^[\p{L}\p{M}·.'’ -]{2,80}$/u.test(key))return '';
  // The directory splits the whole URL at "&" and decodes the keyword twice.
  return directoryPath+'?keyword='+encodeURIComponent(encodeURIComponent(key))+
    '&selectedCareers=&selectedDepartments=&selectedletters=&from=ecnu-wish';
}
export function profileLink(value){
  if(!value)return '';
  try {
    const u=new URL(value,directoryPath);
    if(u.hostname!=='faculty.ecnu.edu.cn'||u.port||u.username||u.password||
      !/^https?:$/.test(u.protocol)||!/^\/_s\d+\/[\w-]+\/main\.psp$/.test(u.pathname)||u.search||u.hash)return '';
    u.protocol='https:';
    return u.href;
  }catch{return '';}
}
export function followFaculty(){
  const here=new URL(location.href);
  if(here.origin+here.pathname!==directoryPath || here.searchParams.get('from')!=='ecnu-wish')return;
  let name;
  try{name=decodeURIComponent(here.searchParams.get('keyword')||'');}catch{return;}
  if(!name || facultyLink(name)!==here.href)return;
  const observer=new MutationObserver(check);
  const timer=setTimeout(stop,12000);
  function stop(){observer.disconnect();clearTimeout(timer);}
  function check(){
    if(location.href!==here.href)return stop();
    const results=document.querySelector('.wp_tw_searchTeachers');
    const items=results?.querySelectorAll('.tec_rec');
    if(!items?.length){
      if(results?.querySelector('.tips'))stop();
      return;
    }
    stop();
    if(items.length!==1 || document.querySelector('#keyword')?.value.trim()!==name)return;
    const pages=document.querySelector('#wp_search_pages')?.textContent||'';
    if(/共\s*(?:[2-9]|\d{2,})\s*(?:页|条|记录)|页码\s*[:：]\s*\d+\s*\/\s*(?:[2-9]|\d{2,})/.test(pages))return;
    const card=items[0].querySelector('a.news_box');
    if(tidy(card?.querySelector('.news_title')?.textContent)!==name)return;
    const link=profileLink(card.getAttribute('href'));
    if(link)location.replace(link);
  }
  observer.observe(document.documentElement,{subtree:true,childList:true});
  check();
}

export function timeText(row){
  const raw=[row?.dateTimePlace?.text,row?.dateTimePlace,row?.timePlace?.text,row?.timePlace,row?.when]
    .find(x=>typeof x==='string'&&x.trim())||'';
  if(typeof raw!=='string'||raw.length>4096)return '';
  return tidy(raw.replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]+>/g,' ').replace(/&nbsp;/gi,' '));
}
const dayNumber=x=>/^[1-7]$/.test(String(x))?+x:/^[日天]$/.test(x)?7:Math.max(0,' 一二三四五六'.indexOf(x));
// Expand each meeting into (week, weekday, period) entries. A room change,
// reversed row order or a split period must not change the comparison.
function numbers(spec,limit,parity=''){
  const out=new Set();
  for(const part of spec.split(/[,、]/)){
    const m=part.match(/^(\d{1,2})(?:-(\d{1,2}))?$/);
    if(!m)return [];
    const a=+m[1], b=+(m[2]||a);
    if(!a||b<a||b>limit)return [];
    for(let k=a;k<=b;k++)if(!parity||k%2===(parity==='单'?1:0))out.add(k);
  }
  return [...out];
}
function timetable(slots){
  if(!slots.length||slots.some(s=>!s?.day||!s.units.length||!s.weeks.length))return null;
  const full=new Set(), weekly=new Set();
  for(const s of slots){
    for(const u of s.units){
      weekly.add(s.day+':'+u);
      for(const w of s.weeks)full.add(w+':'+s.day+':'+u);
    }
  }
  const key=set=>[...set].sort().join('|');
  return {weekly:key(weekly),full:slots.some(s=>s.weeks.includes('?'))?'':key(full),kind:slots[0].kind||'week'};
}
function parseSlot(line){
  let s=compact(line.replace(/(\d周)\s+([一二三四五六日天])(?=\s*第?\d)/g,'$1 周$2'))
    .replace(/星期|礼拜/g,'周').replace(/天/g,'日').replace(/[~～—–至]/g,'-')
    .replace(/(\d)\(([单双])\)周/g,'$1周($2)').replace(/(\d)([单双])周/g,'$1周($2)');
  const days=[...s.matchAll(/周([一二三四五六日1-7])/g)].filter(m=>!/\d$/.test(s.slice(0,m.index))||!/\d/.test(m[1]));
  if(days.length!==1)return null;
  const day=dayNumber(days[0][1]);
  s=s.slice(0,days[0].index)+' '+s.slice(days[0].index+days[0][0].length);
  const parity=s.match(/([单双])(?:周|[)\]}]|$)/)?.[1]||'';
  const ranges=[...s.matchAll(/(?:第)?(\d{1,2}(?:[-,、]\d{1,2})*)周/g)];
  if(ranges.length>1||(/单/.test(s)&&/双/.test(s)))return null;
  const weeks=ranges.length?numbers(ranges[0][1],53,parity):['?'];
  if(ranges.length)s=s.replace(ranges[0][0],' ');
  const periods=[...s.matchAll(/(?:第)?(\d{1,2}(?:[-,、]\d{1,2})*)节/g)];
  if(periods.length>1)return null;
  const spec=periods[0]?.[1]||s.match(/^[\s:()[\]单双周,]*第?(\d{1,2}[-,、]\d{1,2})(?!\d)/)?.[1];
  if(!spec || /(?:补课|停课|调课|除外|另排|待定)/.test(s))return null;
  return {day,weeks,units:numbers(spec,24)};
}
export function textSchedule(value){
  const text=tidy(value);
  if(text.length>4096||/另排|待定|停课|调课|待排|补课/.test(text))return null;
  const lines=text.replace(/(\d\s*节[^;\n\r]*?)[ \t]+(?=(?:第)?\d{1,2}(?:[~～至—,-]\d{1,2})*周[ \t]*(?:星期|周|礼拜))/g,'$1;')
    .split(/[;\n\r]+/).filter(s=>/星期|礼拜|周\s*[一二三四五六日天1-7]|\d\s*节/.test(s));
  if(!lines.length||lines.length>100)return null;
  return timetable(lines.map(parseSlot));
}
function structuredSchedule(row){
  const groups=row.scheduleGroups?.filter?.(g=>g?.schedules?.length)||[];
  const choices=groups.filter(g=>!g.default);
  const group=row.scheduleGroupAssoc;
  if((choices.length>1||group)&&(!group||!groups.some(g=>String(g.id)===String(group))))return {ambiguous:true};
  const selected=groups.filter(g=>g.default||!group||String(g.id)===String(group));
  const entries=groups.length?selected.flatMap(g=>g.schedules):row.schedules;
  if(!Array.isArray(entries)||!entries.length||entries.length>500)return null;
  const slots=entries.map(e=>{
    if(!e)return null;
    const day=dayNumber(e.weekday), units=numbers(e.startUnit+'-'+(e.endUnit??e.startUnit),24);
    const spec=e.weekIndexes??e.weekIndices??e.weeks??e.weekIndex??e.week;
    const bits=String(e.weekState??spec??'');
    if(/^[01]{8,64}$/.test(bits)){
      const weeks=[...bits].flatMap((v,i)=>v==='1'?[i]:[]);
      return {day,units,weeks,kind:'bitmap'};
    }
    const date=String(e.date??e.lessonDate??'').match(/^\d{4}-\d\d-\d\d/);
    if(spec!=null && String(spec).length<256)return {day,units,weeks:numbers(String(spec),53)};
    if(date)return {day,units,weeks:[date[0]],kind:'date'};
    return {day,units,weeks:['?']};
  });
  if(new Set(slots.map(s=>s?.kind||'week')).size>1)return null;
  return timetable(slots);
}
export function scheduleOf(row){
  const detailed=structuredSchedule(row);
  if(detailed?.ambiguous)return null;
  const printed=textSchedule(timeText(row));
  if(detailed?.full)return detailed;
  if(printed && detailed && printed.weekly!==detailed.weekly)return null;
  return printed||detailed;
}
// The simple catalog uses "中文名|English title". The query returns nameZh.
export function sameTitle(a,b){
  const primary=x=>compact(x).split('|')[0];
  return !!primary(a)&&primary(a)===primary(b);
}
export function scheduleLabel(schedule){
  if(!schedule)return '';
  const periods=new Map();
  for(const pair of schedule.weekly.split('|')){
    const [day,u]=pair.split(':');
    if(!periods.has(day))periods.set(day,[]);
    periods.get(day).push(Number(u));
  }
  const pack=values=>{
    const sorted=[...new Set(values)].sort((a,b)=>a-b);
    const spans=[];
    for(let i=0;i<sorted.length;i++){
      const start=sorted[i];
      while(sorted[i+1]===sorted[i]+1)i++;
      spans.push(start===sorted[i]?start:start+'–'+sorted[i]);
    }
    return spans.join('、');
  };
  const units=new Map();
  if(schedule.full&&schedule.kind==='week'){
    for(const triple of schedule.full.split('|')){
      const [week,day,u]=triple.split(':');
      const key=day+':'+u;
      if(!units.has(key))units.set(key,[]);
      units.get(key).push(+week);
    }
  }
  const output=[];
  for(const [day,values] of periods){
    const grouped=new Map();
    for(const unit of values){
      const weeks=pack(units.get(day+':'+unit)||[]);
      if(!grouped.has(weeks))grouped.set(weeks,[]);
      grouped.get(weeks).push(unit);
    }
    for(const [weeks,list] of grouped)output.push('周'+'日一二三四五六日'[day]+' 第'+pack(list)+'节'+
      (weeks?' · '+weeks+'周':schedule.full?'':' · 周次待核实'));
  }
  return output.join('\n');
}
export function sameSection(a,b){
  if(a.lesson && b.lesson)return String(a.lesson)===String(b.lesson);
  return !!compact(a.code)&&compact(a.code).toUpperCase()===compact(b.code).toUpperCase();
}
export function compareSections(base,others){
  const matches=[], uncertain=[];
  const start=base.schedule;
  let excluded=0;
  for(const row of others){
    if(!sameTitle(base.name,row.name)||sameSection(base,row))continue;
    const s=row.schedule;
    if(!start||!s){uncertain.push(row);continue;}
    if(start.weekly!==s.weekly){excluded++;continue;}
    if(!start.full||!s.full||s.kind!==start.kind)uncertain.push(row);
    else if(start.full===s.full)matches.push(row);
    else excluded++;
  }
  const ratio=r=>r.capacity>0&&Number.isInteger(r.count)?r.count/r.capacity:Infinity;
  matches.sort((a,b)=>ratio(a)-ratio(b)||a.code.localeCompare(b.code));
  return {base,matches,uncertain,excluded};
}
