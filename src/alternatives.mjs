import {MINUTE, measure, validateCourse} from './model.mjs';
import {forecast, plan} from './planner.mjs';
import {sameSection,sameTitle,teacherNames} from './comparison.mjs';

// Only counts obtained on demand go in this separate, bounded history.
// A comparison must never edit the saved planner or a watch-list entry.
export function comparisonSamples(previous,row,now){
  const cutoff=now-24*60*MINUTE;
  const samples=(Array.isArray(previous)?previous:[]).filter(p=>Array.isArray(p)&&p.length===3&&
    p.every(Number.isSafeInteger)&&p[0]>=cutoff&&p[0]<=now&&p[1]>=0&&p[1]<=999999&&p[2]>0&&p[2]<=999999);
  if(row.fresh&&row.observed>0&&row.observed<=now&&row.observed>=cutoff&&
    Number.isInteger(row.count)&&Number.isInteger(row.capacity)&&row.capacity>0){
    samples.push([row.observed,row.count,row.capacity]);
  }
  const sorted=samples.sort((a,b)=>a[0]-b[0]);
  const out=[];
  for(const s of sorted){
    if(out.length&&Math.floor(out.at(-1)[0]/MINUTE)===Math.floor(s[0]/MINUTE))out.pop();
    out.push(s);
  }
  return out.slice(-120);
}
export function teacherChoice(name,preferences){
  const names=teacherNames(name);
  const marks=names.map(n=>preferences.get(n)||{});
  return {avoid:marks.some(m=>m.mode==='avoid'),favorite:marks.some(m=>m.mode==='favorite'),
    rating:marks.reduce((s,m)=>s+(m.rating||3),0)/(names.length||1),
    tags:marks.flatMap((m,i)=>{
      const note=[m.mode==='avoid'?'不考虑':m.mode==='favorite'?'收藏':'',m.rating?m.rating+' 星':'',m.note].filter(Boolean);
      return note.length?[(names.length>1?names[i]+' · ':'')+note.join(' · ')]:[];
    })};
}
function sectionCode(c){
  return String(c.courseCode||c.code?.split('.')[0]||'').trim().toUpperCase();
}
function countUsable(r,now){
  return r.fresh&&Number.isInteger(r.count)&&r.count>=0&&Number.isInteger(r.capacity)&&r.capacity>0
    &&r.observed>0&&now>=r.observed&&now-r.observed<=10*MINUTE;
}
function matchedTime(a,b){
  return !!a.schedule?.full&&a.schedule.kind===b.schedule?.kind&&a.schedule.full===b.schedule.full;
}
function issueFor(courses,index,base,row,now){
  const c=courses[index];
  if(!c?.selected||!sameSection(base,c)||!sameTitle(c.name,row.name)||sameSection(base,row))return '请重新核对当前教学班';
  if(!matchedTime(base,row))return '完整时间未核实';
  if(!sectionCode(c)||sectionCode(c)!==sectionCode(row))return '课程代码不同或缺失';
  if(courses.some((r,i)=>i!==index&&!r.watch&&sameSection(r,row)))return '已在分配清单';
  if(!countUsable(row,now)||!countUsable(base,now))return '请更新人数和容量';
  return '';
}
function estimateRow(row,extra,taken,combined,cfg,now){
  const measured=measure({...row,taken,combined,included:!extra,updated:row.observed,failed:false},now);
  const {n,seats,d60}=measured;
  if(seats<=0||n<1||combined&&row.count<taken)return null;
  const f=forecast(measured,cfg,now);
  // A short burst need not be a sustained trend. Test one repeat of the
  // largest recent increase as a separate stress case, without compounding.
  const h=row.history||[];
  let burst=0;
  if(cfg.trend&&f.remaining>0)for(let i=h.length-1;i>0;i--){
    const [t,v,cap]=h[i], [then,prev,prevCap]=h[i-1];
    if(cap!==row.capacity||prevCap!==cap||then<now-60*MINUTE)break;
    if(t-then<MINUTE)continue;
    burst=Math.max(burst,Math.ceil((v-prev)*Math.min(1,f.remaining*MINUTE/(t-then))));
  }
  const pressure=Math.max(n+burst,f.stress);
  const tier=n>seats?3:pressure>seats?2:pressure===seats?1:0;
  return {n,seats,pressure,tier,ratio:pressure/seats,d60,burst,trend:!f.reason,
    label:['有余量','可能满员','可能超额','已超额'][tier]};
}
function rankAlternatives(a,b){
  return Number(!!a.reason)-Number(!!b.reason)||Number(a.preference.avoid)-Number(b.preference.avoid)||
    (a.risk?.tier??4)-(b.risk?.tier??4)||Number(b.preference.favorite)-Number(a.preference.favorite)||
    b.preference.rating-a.preference.rating||(a.risk?.ratio??Infinity)-(b.risk?.ratio??Infinity)||
    (a.risk?.n/a.risk?.seats||0)-(b.risk?.n/b.risk?.seats||0);
}
export function assessSections(report,courses,index,cfg,preferences,now){
  const c=courses[index],expired=cfg.deadline>0&&cfg.deadline<=now;
  const later=!!(c.taken||c.combined||cfg.calendarLabel==='第二轮');
  const assess=(row,mine=false)=>{
    const preference=teacherChoice(row.teacher,preferences);
    const watch=mine?null:courses.find(x=>x.watch&&sameSection(x,row));
    const prior=mine?c:watch;
    const needsPrior=!mine&&later&&!(prior?.taken||prior?.combined);
    let reason=mine?(countUsable(row,now)?'':'请更新当前班人数'):issueFor(courses,index,report.base,row,now);
    const risk=!reason&&!needsPrior?estimateRow(row,!mine,prior?.taken||0,!!prior?.combined,cfg,now):null;
    if(!risk&&!needsPrior&&!reason)reason='请核对往轮名额';
    return {...row,preference,risk,reason,needsPrior,prior:watch};
  };
  const base=assess(report.base,true);
  const matches=report.matches.map(r=>assess(r)).sort((a,b)=>Number(a.needsPrior)-Number(b.needsPrior)||rankAlternatives(a,b));
  const options=matches.filter(r=>!r.reason&&!r.preference.avoid&&r.risk);
  const best=options[0];
  const canAdvise=!expired&&base.risk&&best;
  let choice=canAdvise?(rankAlternatives(best,base)<0?best:base):null;
  // If just one more enrolment would erase the advantage, prefer waiting.
  // The extra student is a stress test; the comparison already counted us.
  let fragile=null;
  if(choice&&choice!==base&&!base.preference.avoid){
    const s=choice.risk, pressure=s.pressure+1, n=s.n+1;
    const tier=n>s.seats?3:pressure>s.seats?2:pressure===s.seats?1:0;
    const stressed={...choice,risk:{...s,n,pressure,tier,ratio:pressure/s.seats}};
    if(rankAlternatives(stressed,base)>=0){
      fragile=choice;
      choice=null;
    }
  }
  return {...report,base,matches,choice,expired,fragile};
}
function withCounts(c,row){
  return {...c,count:row.count,capacity:row.capacity,updated:row.observed,
    history:row.history||[],failed:false,teacher:row.teacher||c.teacher,when:row.when||c.when};
}
// Use the same timestamp, settings and unchanged courses for both solves.
// Keep the original bid as a tie-break reference, never as a new submission.
export function simulateSection(courses,index,base,target,cfg,now,prior){
  const error=issueFor(courses,index,base,target,now);
  if(error)return {error};
  const source=courses[index];
  const other=courses.find(c=>c.watch&&sameSection(c,target));
  if(!prior&&(source.taken||source.combined||cfg.calendarLabel==='第二轮')&&!(other?.taken||other?.combined))
    return {error:'请填写备选班往轮已占名额。'};
  const taken=prior?.taken??other?.taken??0,combined=prior?.combined??other?.combined??false;
  const current={...withCounts(source,base),included:true};
  const replacement={...withCounts(source,target),code:target.code,courseCode:target.courseCode||source.courseCode,
    teacher:target.teacher,lesson:target.lesson||'',included:false,selected:false,taken,combined};
  const invalid=validateCourse(current)||validateCourse(replacement);
  if(invalid)return {error:invalid};
  if(replacement.capacity<=taken)return {error:'备选班本轮没有可分配名额。'};
  const beforeCourses=courses.map((c,i)=>i===index?current:c);
  const afterCourses=courses.map((c,i)=>i===index?replacement:c).filter(c=>c!==other);
  const before=plan(beforeCourses,cfg,now),after=plan(afterCourses,cfg,now);
  if(before.error||after.error)return {error:before.error||after.error};
  const rows=before.rows.filter(c=>!c.watch).map(r=>{
    const next=after.rows.find(n=>n.id===r.id);
    return {id:r.id,name:r.name,old:r.suggest??0,next:next.suggest??0,diff:(next.suggest??0)-(r.suggest??0),
      switched:r.id===source.id,locked:r.lock,stale:r.stale||next.stale};
  });
  const changes=before.selected.scores.slice(0,before.regular).map((s,i)=>after.selected.scores[i]-s);
  const targetRow=after.rows.find(r=>r.id===source.id);
  const swing=[];
  let maxShift=0;
  for(const step of [-1,1]){
    if(target.count+step<0||combined&&target.count+step<taken)continue;
    const shifted={...replacement,count:replacement.count+step,history:[...replacement.history.slice(0,-1),
      [replacement.updated,replacement.count+step,replacement.capacity]]};
    const variant=plan(afterCourses.map(c=>c===replacement?shifted:c),cfg,now);
    if(!variant.error){
      swing.push(variant.rows.find(r=>r.id===source.id).suggest);
      for(const r of rows){
        const delta=Math.abs((variant.rows.find(x=>x.id===r.id).suggest??0)-r.next);
        maxShift=Math.max(maxShift,delta);
      }
    }
  }
  return {rows,before,after,targetRow,release:-rows.find(r=>r.switched).diff,maxShift,
    low:Math.min(targetRow.suggest,...swing),high:Math.max(targetRow.suggest,...swing),
    better:changes.filter(x=>x>0).length,worse:changes.filter(x=>x<0).length,regular:changes.length};
}
