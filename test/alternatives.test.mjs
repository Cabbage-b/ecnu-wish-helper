import test from 'node:test';
import assert from 'node:assert/strict';
import {comparisonSamples,assessSections,simulateSection,teacherChoice} from '../src/alternatives.mjs';
import {compareSections,textSchedule} from '../src/comparison.mjs';
import {planDefaults} from '../src/planner.mjs';
import {MINUTE} from '../src/model.mjs';
const t=Date.UTC(2026,11,15,8);
const cfg={...planDefaults,deadline:t+180*MINUTE};
function row(index,n,extra={}){
  return {name:'模拟课|Sample',courseCode:'A',id:'id'+index,code:'A.0'+index,lesson:String(index),teacher:'教师'+index,
    schedule:textSchedule('1-16周 星期二 3-4节'),observed:t,fresh:true,count:n,capacity:100,history:[[t,n,100]],
    bid:0,updated:t,lock:false,min:0,max:100,priority:4,impact:'normal',watch:false,taken:0,combined:false,
    included:false,selected:false,...extra};
}
const a=row(1,144,{bid:60,included:true,selected:true}),b=row(2,99),c=row(3,97);
const d=row(4,123,{name:'另一个课程',code:'B.01',courseCode:'B',bid:40,included:true,selected:true});
const assess=(rows,prefs=new Map(),cfgNow=cfg)=>assessSections(compareSections(a,rows),[a,d],0,cfgNow,prefs,t);
test('joining the class adds a student, keeps the current class unchanged and ranks by pressure',()=>{
  const r=assess([b,c]);
  assert.equal(r.choice.code,c.code);
  assert.equal(r.base.risk.n,144);assert.equal(r.matches[1].risk.n,100);
  assert.equal(r.matches[1].risk.tier,1);
  assert.equal(assess([row(5,100)]).matches[0].risk.tier,3);
  assert.equal(assess([row(6,200)]).choice.code,a.code);
  assert.equal(assess([c],new Map(),{...cfg,deadline:t-1}).choice,null);
});
test('teacher preferences respect pressure levels and apply to every co-teacher',()=>{
  const prefs=new Map([['李乙',{mode:'avoid'}],['钱甲',{mode:'favorite',rating:5,note:'讲解好'}]]);
  const joint={...c,teacher:'钱甲、李乙'};
  assert.equal(teacherChoice(joint.teacher,prefs).avoid,true);
  assert.equal(assess([joint],prefs).choice,null);
  assert.equal(assess([row(5,83),{...c,teacher:'钱甲'}],prefs).choice.code,c.code);
  assert.equal(assess([c,{...b,teacher:'钱甲'}],prefs).choice.code,c.code);
});
test('a burst close to the deadline is shortened; old, partial and mismatched sections are not recommended',()=>{
  const surge={...c,history:[[t-10*MINUTE,92,100],[t,97,100]]};
  assert.equal(assess([surge]).matches[0].risk.tier,2);
  assert.equal(assess([surge],new Map(),{...cfg,deadline:t+MINUTE}).matches[0].risk.tier,0);
  for(const extra of [{observed:t-11*MINUTE},{courseCode:'B'},{fresh:false},{schedule:null},{capacity:undefined},{count:undefined}]){
    assert.equal(assess([{...b,...extra}]).choice,null);
    assert(simulateSection([a,d],0,a,{...b,...extra},cfg,t).error);
  }
});
test('swaps are pure and keep locked points, budgets, minimums and watch lists intact',()=>{
  const locked={...d,lock:true,bid:35}, active={...a,min:8,max:82};
  const courses=[active,{...c,watch:true},locked];
  const frozen=structuredClone(courses);
  for(const plan of ['balanced','cautious','focus','legacy']){
    const out=simulateSection(courses,0,a,c,{...cfg,plan},t);
    assert.equal(out.error,undefined);assert.equal(out.rows.length,2);
    assert.equal(out.rows[1].next,35);assert.equal(out.targetRow.n,98);
    assert(out.rows[0].next>=8&&out.rows[0].next<=82);assert(out.after.used<=100);
    assert.equal(out.after.used+out.after.spare,100);assert.equal(out.before.used+out.before.spare,100);
    assert(out.low<=out.rows[0].next&&out.high>=out.rows[0].next);
    assert.equal(out.after.rows.filter(r=>r.code===c.code).length,1);
    assert.equal(out.after.rows[0].history.at(-1)[1],97);assert.deepEqual(courses,frozen);
  }
  const out=simulateSection([a,d],0,a,c,cfg,t);
  assert.equal(out.rows[0].next,0);assert(out.release>0);assert(out.rows[1].next>out.rows[1].old);
  assert.equal(simulateSection([{...a,lock:true},d],0,a,c,cfg,t).rows[0].next,60);
});
test('unknown prior seats cannot be copied across sections and duplicate active sections are blocked',()=>{
  const prior={...a,taken:18,combined:true};
  assert.match(simulateSection([prior,d],0,a,b,cfg,t).error,/往轮/);
  const z=simulateSection([prior,d],0,a,b,cfg,t,{taken:20,combined:true});
  assert.equal(z.targetRow.seats,80);assert.equal(z.targetRow.n,80);
  assert(simulateSection([prior,d],0,a,b,cfg,t,{taken:100,combined:false}).error);
  assert(simulateSection([a,b],0,a,b,cfg,t).error);
  assert(simulateSection([a,d],0,a,a,cfg,t).error);
});
test('comparison history retains only real fresh observations, in timestamp order',()=>{
  const samples=comparisonSamples([[t-60000,2,30],[t-60000,3,30],[t-1441*MINUTE,5,30],['bad']],b,t);
  assert.deepEqual(samples,[[t-60000,3,30],[t,99,100]]);
  assert.deepEqual(comparisonSamples(samples,{...c,fresh:false},t),samples);
});
test('one extra enrolment erasing the pressure advantage turns a switch into a watch recommendation',()=>{
  const report=assess([row(8,142)]);
  assert.equal(report.choice,null);assert.equal(report.fragile.risk.n,143);
  assert.equal(assess([row(8,141)]).choice.risk.n,142);
  const out=simulateSection([a,d],0,a,b,cfg,t);
  assert(out.maxShift>=out.high-out.targetRow.suggest);
});
