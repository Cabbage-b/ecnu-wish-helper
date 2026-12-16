import {timeText,scheduleOf,scheduleLabel,sameTitle,sameSection,compareSections} from './comparison.mjs';
import {visibleSections,selectedGroupNo} from './selection.mjs';
// Only first-party course lookups are allowed.
const ORIGIN='https://byyt.ecnu.edu.cn';
const ROOT='/course-selection-api/api/v1/student/course-select/';
export function routeInfo(loc) {
  const match = (loc.pathname+loc.hash).match(/\/course-select\/(\d+)\/turn\/(\d+)(?:[/?#]|$)/);
  if (loc.origin!==ORIGIN || !loc.pathname.startsWith('/course-selection/') || !match) return null;
  return {turn:match[2], key:match[1]+'.'+match[2]};
}
export function parseCount(data) {
  function int(x) {
    return /^\d{1,6}$/.test(String(x)) ? Number(x) : NaN;
  }
  const capacity=int(data?.limitCount), count=int(data?.stdCount);
  if (!(capacity>0) || !Number.isFinite(count)) throw new Error('未取得有效人数或容量，请对照页面手动录入');
  return {count, capacity};
}
export function parseCatalog(data) {
  const list=Array.isArray(data)?data:data?.lessons;
  if (!Array.isArray(list)) throw new Error('目录格式暂不支持，请手动录入');
  const text=x=>String(x??'').trim().slice(0,160);
  return list.filter(x=>x && /^\d+$/.test(String(x.id)) && text(x.courseName)).map(x=>({
    lesson:String(x.id), name:text(x.courseName), teacher:text(x.teacherName),
    code:text(x.lessonCode), courseCode:text(x.courseCode), when:timeText(x)
  }));
}
export function batchCount(value){
  // In the school's std-count map the first field is total enrolment.
  // Schedule groups have their own counts, keyed by group ID.
  const first=String(value??'').split('-')[0];
  return /^\d{1,6}$/.test(first)?Number(first):null;
}
function nonnegative(x){
  return /^\d{1,6}$/.test(String(x))?Number(x):null;
}
export function lessonGroups(item,detail){
  const source=detail?.scheduleGroups;
  if(!Array.isArray(source)||source.length<2)return [];
  const groups=source.filter(g=>g && !g.default && /^\d+$/.test(String(g.id))).map(g=>({
    id:String(g.id),no:nonnegative(g.no),capacity:nonnegative(g.limitCount),
    when:timeText(g),count:null
  })).filter(g=>g.no!==null).sort((a,b)=>a.no-b.no);
  if(new Set(groups.map(g=>g.id)).size!==groups.length || new Set(groups.map(g=>g.no)).size!==groups.length)
    return [];
  const no=selectedGroupNo(item);
  const assoc=detail.scheduleGroupAssoc||null;
  if(item.selected){
    const choice=groups.find(g=>assoc!=null?g.id===String(assoc):g.no===no);
    if(choice && (no==null || choice.no===no))choice.mine=true;
  }
  return groups;
}
export function joinGroupCounts(groups,rows){
  if(!Array.isArray(rows))throw new Error('未识别分班人数格式');
  const counts=new Map();
  for(const row of rows){
    const id=String(row?.id);
    counts.set(id,counts.has(id)?null:nonnegative(row?.stdCount));
  }
  return groups.map(g=>({...g,count:counts.get(g.id)??null}));
}
function matchingLesson(item,detail){
  if(!detail || String(detail.id)!==item.lesson)return false;
  const names=[detail.course?.nameZh,detail.courseName,detail.course?.name].filter(x=>typeof x==='string'&&x.trim());
  return !names.length||names.some(name=>sameTitle(item.name,name));
}
export function sectionDetail(item,detail,bulk){
  const teacher=Array.isArray(detail?.teachers)?detail.teachers.map(t=>
    typeof t==='string'?t:t?.nameZh||t?.name).filter(x=>typeof x==='string').join('、'):'';
  const when=timeText(detail)||item.when||'';
  const schedule=scheduleOf({...detail,dateTimePlace:null,timePlace:null,when});
  const row={...item,when:when||scheduleLabel(schedule),schedule,teacher:teacher||detail?.teacherName||item.teacher,
    groups:lessonGroups(item,detail)};
  const capacity=detail?.limitCount;
  if(/^\d{1,6}$/.test(String(capacity))&&+capacity>0)row.capacity=+capacity;
  const count=batchCount(bulk)??batchCount(detail?.stdCount);
  if(count!==null)Object.assign(row,{count,fresh:true});
  return row;
}
export function liveReader(scope) {
  // Metadata is scoped to this tab and round. Never cache a count as live.
  const schedules=new Map();
  async function read(id,ids,signal,kind='') {
    if (!scope || scope.key!==routeInfo(location)?.key || !/^\d+$/.test(id??scope.turn))
      throw new Error('请先进入对应的选课轮次');
    const countsOnly=kind==='counts';
    let endpoint = id==null ? 'simplest-lessons/'+scope.turn : 'count-info?lessonId='+id;
    if(kind==='groups')endpoint='schedule-group-std-count/'+id;
    let bodyText;
    if(ids){
      const studentId=Number(scope.key.split('.')[0]),turnId=Number(scope.turn);
      if(!ids.length||ids.length>20||![studentId,turnId,...ids].every(x=>Number.isSafeInteger(x)&&x>0))
        throw new Error('教学班或批次编号无效');
      // This is the course directory's search form. Do not include planner data.
      const query={turnId,studentId,ids,pageNo:1,pageSize:20};
      try{
        const options=JSON.parse(localStorage.getItem('cs-course-select-options'));
        const semester=Number(options?.semester?.id);
        if(Number(options?.turn?.id)===turnId && Number.isSafeInteger(semester)&&semester>0)query.semesterId=semester;
      }catch{/* Older clients may have no stored semester. */}
      endpoint=countsOnly?'std-count':'query-lesson/'+studentId+'/'+turnId;
      bodyText=JSON.stringify(countsOnly?{lessonIds:ids}:query);
    }
    const url = new URL(ROOT+endpoint,ORIGIN);
    const headers = new Headers({Accept:'application/json'});
    if(bodyText)headers.set('Content-Type','application/json');
    // The platform uses its current login session for these same-origin lookups.
    // Neither request headers nor session values are saved by the planner.
    const sessionKey = 'cs-course-select-student-token';
    let session=localStorage.getItem(sessionKey) || sessionStorage.getItem(sessionKey);
    if (!session) {
      const item=document.cookie.split('; ').find(s=>s.startsWith(sessionKey+'='));
      if (item) session=decodeURIComponent(item.slice(sessionKey.length+1));
    }
    if (session) headers.set('Authorization',session);
    let res;
    const seconds=ids&&!countsOnly?24:15;
    const timeout=AbortSignal.timeout(seconds*1000);
    try {
      res=await fetch(url,{method:bodyText?'POST':'GET',body:bodyText,headers,mode:'same-origin',credentials:'same-origin',
        redirect:'error',cache:'no-store',signal:signal?AbortSignal.any([timeout,signal]):timeout});
    } catch {
      signal?.throwIfAborted();
      if(timeout.aborted)throw new Error('等待 '+seconds+' 秒后超时，请稍后重试');
      throw new Error('连接未完成，请确认选课页面仍能正常查询');
    }
    if ([401,403].includes(res.status)) throw new Error('请在教务系统检查登录或选课权限');
    if (res.status===429) throw new Error('查询较频繁，请稍后再试');
    if (!res.ok) throw new Error('教务系统返回 '+res.status+'，请稍后重试');
    const body = await res.json().catch(()=>null);
    if (body?.result!==0 || body?.data==null) throw new Error('系统未返回有效数据，请核对登录状态与轮次');
    return body.data;
  }
  async function lookup(items,signal,progress=()=>{},options={}){
    const visible=visibleSections(items);
    const details=new Map(),counts=new Map(),warnings=[],dates=new Map(),reused=new Set();
    const valid=items.filter(r=>r.lesson);
    if(!options.force)for(const item of valid){
      const cached=schedules.get(item.lesson);
      const elapsed=Date.now()-cached?.time;
      if(cached&&elapsed>=0&&elapsed<30*60000&&cached.code===item.code&&sameTitle(cached.name,item.name)){
        details.set(item.lesson,cached.meta);reused.add(item.lesson);
      }
    }
    const collect=()=>items.map((c,i)=>{
      const row=sectionDetail({...c,...visible[i]},details.get(c.lesson),counts.get(c.lesson));
      const cache=schedules.get(c.lesson);
      return {...row,observed:row.fresh?dates.get(c.lesson)||0:0,
        cached:reused.has(c.lesson),scheduleTime:cache?.time||0};
    });
    const notify=()=>{
      if(!signal.aborted&&options.partial)options.partial(collect());
    };
    notify();
    // A timetable timeout must not prevent even the first count lookup.
    async function load(countsOnly){
      const requests=countsOnly?valid:valid.filter(r=>!reused.has(r.lesson));
      const chunks=Math.ceil(requests.length/20);
      for(let i=0;i<requests.length;i+=20){
        signal.throwIfAborted();
        const batch=requests.slice(i,i+20);
        const label=countsOnly?'人数':'排课';
        progress('查询'+label+' · 第 '+(1+i/20)+' / '+chunks+' 批');
        try{
          const result=await read(null,batch.map(c=>Number(c.lesson)),signal,countsOnly?'counts':'schedule');
          signal.throwIfAborted();
          const time=Date.now();
          if(countsOnly){
            for(const r of batch)if(Object.hasOwn(result,r.lesson)&&batchCount(result[r.lesson])!==null){
              counts.set(r.lesson,result[r.lesson]);dates.set(r.lesson,time);
            }
          }else{
            const list=Array.isArray(result)?result:result?.lessons;
            if(!Array.isArray(list))throw new Error('未识别课程详情格式');
            for(const detail of list){
              const row=batch.find(c=>c.lesson===String(detail?.id));
              if(!row||!matchingLesson(row,detail))continue;
              details.set(row.lesson,detail);
              if(!dates.has(row.lesson)&&batchCount(detail.stdCount)!==null)dates.set(row.lesson,time);
              const {dateTimePlace,timePlace,when,teachers,teacherName,limitCount,schedules:slots,scheduleGroups,scheduleGroupAssoc}=detail;
              const meta={dateTimePlace,timePlace,when,teachers,teacherName,limitCount,schedules:slots,scheduleGroups,scheduleGroupAssoc};
              if(scheduleOf(meta)?.full){
                if(schedules.size>=240)schedules.delete(schedules.keys().next().value);
                schedules.set(row.lesson,{time,code:row.code,name:row.name,meta});
              }else schedules.delete(row.lesson);
            }
          }
        }catch(e){
          signal.throwIfAborted();
          warnings.push({countsOnly,message:label+'查询失败，'+e.message});
          break;
        }
        notify();
      }
    }
    await Promise.all([load(false),load(true)]);
    signal.throwIfAborted();
    const rows=collect();
    if(valid.length&&!details.size&&!warnings.some(w=>!w.countsOnly)&&rows.some(r=>!r.when))
      warnings.push({message:'教务目录没有返回对应班号的排课详情'});
    return {rows,warnings};
  }
  async function groupInfo(item,signal,groups){
    if(!groups){
      const result=await read(null,[Number(item.lesson)],signal);
      signal.throwIfAborted();
      const list=Array.isArray(result)?result:result?.lessons;
      const detail=Array.isArray(list)&&list.find(row=>matchingLesson(item,row));
      if(!detail)throw new Error('本轮目录未返回该教学班的排课信息');
      groups=lessonGroups(item,detail);
    }
    if(!groups.length)return {groups:[],groupTime:Date.now()};
    try{
      const data=await read(item.lesson,null,signal,'groups');
      signal.throwIfAborted();
      const joined=joinGroupCounts(groups,data);
      return {groups:joined,groupTime:Date.now(),groupWarning:joined.some(g=>g.count===null)?'部分分班人数暂未返回':''};
    }catch(e){
      signal.throwIfAborted();
      return {groups:groups.map(g=>({...g,count:null})),groupWarning:e.message};
    }
  }
  async function fillCounts(rows,signal,progress,warnings,partial){
    const needs=rows.filter(r=>r.lesson&&(!r.fresh||!r.capacity));
    const blocked=warnings.some(w=>/频繁|登录|权限/.test(w.message));
    // Limit single-class fallback requests if a large query failed.
    const missing=blocked?[]:needs.slice(0,6);
    for(let i=0;i<missing.length;i++){
      const r=missing[i];
      if(i)await new Promise(resolve=>setTimeout(resolve,400));
      signal.throwIfAborted();
      progress('正在补查人数 · '+(i+1)+' / '+missing.length);
      try{Object.assign(r,parseCount(await read(r.lesson,null,signal)),{fresh:true,observed:Date.now()});}
      catch(e){
        signal.throwIfAborted();
        warnings.push({countsOnly:true,message:'单班人数查询失败，'+e.message});
        if(!/未取得有效人数/.test(e.message))break;
      }
      if(!signal.aborted)partial?.();
    }
    const incomplete=needs.filter(r=>!r.fresh||!r.capacity);
    const messages=warnings.filter(w=>!w.countsOnly||incomplete.length).map(w=>w.message);
    if(incomplete.length)messages.push(incomplete.length+' 个班人数或容量未更新');
    const split=rows.filter(r=>r.lesson&&r.groups?.length);
    const available=!blocked && !messages.some(msg=>/频繁|登录|权限/.test(msg));
    for(const r of available?split.slice(0,6):[]){
      progress('查询分班人数 · '+r.code);
      Object.assign(r,await groupInfo(r,signal,r.groups));
      if(r.groupWarning)messages.push(r.code+' 分班 · '+r.groupWarning);
      if(!r.groupTime)break;
    }
    return [...new Set(messages)].join('。');
  }
  async function compare(course,catalog,signal,progress=()=>{},options={}){
    const same=[...new Map(catalog.filter(c=>sameTitle(course.name,c.name)).map(c=>[c.lesson,c])).values()];
    const self=same.find(c=>sameSection(c,course));
    const base={...self,...course,lesson:course.lesson||self?.lesson||'',when:course.when||self?.when||''};
    if(!base.lesson&&!base.code)throw new Error('请先补全已选教学班号，才能区分当前班和其他班。');
    const items=[base,...same.filter(c=>!sameSection(c,base))];
    const {rows:[mine,...sections],warnings}=await lookup(items,signal,progress,options);
    const report=compareSections(mine,sections);
    const warning=await fillCounts([mine,...report.matches,...report.uncertain],signal,progress,warnings,
      ()=>options.partial?.([mine,...sections]));
    return {...compareSections(mine,sections),warning,sections};
  }
  async function inspect(item,signal,force=false){
    const {rows,warnings}=await lookup([item],signal,()=>{},{force});
    const warning=await fillCounts(rows,signal,()=>{},warnings);
    return {...rows[0],warning};
  }
  return {catalog:async signal=>parseCatalog(await read(null,null,signal)),count:async id=>parseCount(await read(id)),compare,inspect,groupInfo};
}
