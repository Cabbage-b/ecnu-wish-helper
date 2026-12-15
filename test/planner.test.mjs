import test from 'node:test';
import assert from 'node:assert/strict';
import { MINUTE, analyze } from '../src/model.mjs';
import { lottery, plan, profiles, calendarRound } from '../src/planner.mjs';

const now=1800000000000;
const course=(id,count,capacity,more={})=>({
  id,name:'测试课'+id,count,capacity,priority:3,min:0,max:100,bid:0,selected:true,
  included:true,taken:0,lock:false,watch:false,history:[],updated:now,...more
});
const sample=[[45,40],[91,55],[68,65],[29,34],[83,139],[36,70],[73,125]]
  .map(([n,c],i)=>course(String(i),n,c,{bid:i?0:100}));

test('lottery treats own bid exactly once and handles the full-score discontinuity',()=>{
  const p={bins:[[0,25],[25,25],[50,50]]};
  assert.deepEqual(lottery(41,25,p,25),{above:20,tied:10,p:5/11});
  assert.equal(lottery(41,25,p,24).p,0);
  assert.equal(lottery(41,25,p,26).p,1);
  assert.equal(lottery(45,40,{bins:[[100,100]]},100).p,40/45);
  assert.equal(lottery(45,40,{bins:[[100,100]]},99).p,0);
  for(const profile of profiles){
    assert.equal(profile.bins.reduce((s,v)=>s+v[1],0),100);
    for(const n of [1,3,17,45,79,1000]){
      let last=0;
      for(let x=0;x<=100;x++){
        const {above,tied,p}=lottery(n,12,profile,x);
        assert(above+tied<n && above>=0 && tied>=0);
        assert(p>=last && p<=1 && p>=0);
        last=p;
      }
    }
  }
});
test('old settings and inputs survive and legacy reproduces 1.1 for all modes',()=>{
  const before=structuredClone(sample);
  for(const mode of ['balanced','safe','favorite','custom','broad']){
    const cfg={mode,plan:'legacy',growth:7,exponent:2};
    const a=plan(sample,cfg,now), old=analyze(sample,cfg,now);
    assert.deepEqual(a.rows.map(c=>c.suggest),old.rows.map(c=>c.suggest));
    assert.deepEqual(a.rows.map(c=>c.legacyPoints),old.rows.map(c=>c.points));
  }
  assert.deepEqual(sample,before);
  const a=plan(sample,{},now);
  assert.deepEqual(a.plans.legacy.pts,[25,58,17,0,0,0,0]);
  assert(a.rows[0].fullRisk);
  assert.equal(a.rows[0].impact,'normal');
  assert.equal(a.scenarios.length,19);
  assert.equal(a.exact,true);
});
test('impact, focus, floor, residual, lock, and ±5 feasibility',()=>{
  const rows=structuredClone(sample);
  rows[0].impact='essential';
  const a=plan(rows,{plan:'focus'},now);
  assert.equal(a.rows[0].suggest,100);
  assert.equal(a.rows[0].marginal.more.reason,'超出分数范围');
  assert.equal(a.rows[1].marginal.more.transfer,5);
  assert.equal(a.rows[1].marginal.more.swap.other,rows[0].name);
  assert.equal(a.rows[1].marginal.more.swap.otherDelta,-5);
  assert(a.rows[1].marginal.more.swap.worst<0);
  assert.equal(a.rows[0].fullRisk,false);
  assert.equal(plan([course('1',71,60)],{budget:60},now).used,60);
  rows[0].lock=true;
  const b=plan(rows,{},now);
  assert.equal(b.rows[0].marginal.less.reason,'已锁定');
  assert.match(b.rows[1].marginal.more.reason,/最低分/);
  for(const p of Object.values(b.plans))assert.deepEqual(p.pts,[100,0,0,0,0,0,0]);
  rows[1].min=1;
  assert.match(plan(rows,{},now).error,/超出预算/);
  assert(plan([],{},now).spare===100);
  assert.equal(plan([course('1',10,60)],{},now).used,0);
  assert.equal(plan([course('1',10,60,{taken:60})],{},now).rows[0].suggest,undefined);
  assert(plan([course('1',45,40,{watch:true,selected:false})],{},now).rows[0].suggest===undefined);
  assert.equal(plan([course('1',40,100,{impact:'bad'})],{},now).error.length>0,true);
});
test('marginal transfers account for spare budget, split funding, and locked courses',()=>{
  const full=plan([course('1',10,60)],{budget:30},now).rows[0].marginal.more;
  assert.equal(full.changed,0);
  assert.equal(full.swap.other,null);
  assert.equal(full.swap.worst,0);
  const tight=plan([course('1',10,60),course('2',80,60,{bid:3,max:3}),course('3',80,60,{bid:3,max:3})],{budget:6},now);
  assert.equal(tight.rows[0].marginal.more.transfer,5);
  assert.equal(tight.rows[0].marginal.more.swap,undefined);
  const restricted=plan([course('1',40,35),course('2',70,35,{lock:true,bid:50})],{},now);
  assert.equal(restricted.rows[0].marginal.less.swap.other,null);
  assert.equal(restricted.rows[1].marginal.more.reason,'已锁定');
});
test('trend uses actual intervals and deadline, rolls back when stale, expired or worse than flat',()=>{
  const history=Array.from({length:31},(_,i)=>[now-(30-i)*10*MINUTE,70+i,110]);
  const r=course('1',100,110,{history});
  const f=(opts={},row=r,t=now)=>plan([row],opts,t).rows[0].forecast;
  assert.equal(f().estimate,103);
  assert.equal(f().d30,3);
  assert(f().check.samples>=3 && f().check.trend===0);
  assert.equal(f({deadline:now+10*MINUTE}).estimate,101);
  assert.equal(f({deadline:now+2000*MINUTE}).estimate,106);
  assert.equal(f({deadline:now-1}).stress,100);
  assert.equal(f({trend:false}).estimate,100);
  assert.equal(f({},{...r,failed:true}).estimate,100);
  assert.equal(f({},r,now+11*MINUTE).estimate,100);
  assert.equal(f({},{...r,history:history.slice(-2)}).estimate,100);
  assert.equal(f({},{...r,history:history.map(([t,n,c],i)=>[t,n,i===30?c:c-1])}).estimate,100);
  const wobble=history.map(([t,,c],i)=>[t,100+i%2,c]);
  const fallback=f({},{...r,history:wobble});
  assert.match(fallback.reason,/未优于/);
  assert.equal(fallback.estimate,100);
  assert.equal(plan(sample,{},now+11*MINUTE).alerts,0);
  assert.equal(plan(sample,{deadline:now},now).alerts,0);
});

// Independent enumeration, including all *unspent* budgets. Use separate tables
// for each class and compare with the DP, not its own branch bounds.
test('all 176851 affordable triples agree with the balanced, priority and minimax objectives',()=>{
  const rows=sample.slice(0,3).map((r,i)=>({...r,impact:i?'normal':'essential'}));
  const a=plan(rows,{},now);
  const score=(i,n,p,x)=>Math.round(lottery(n,rows[i].capacity,p,x).p*10000)*[18,6,6][i];
  const tables=rows.map(({count},i)=>Array.from({length:101},(_,x)=>{
    const hot=count+Math.floor(count*.1);
    const v=[count,count,hot].flatMap(n=>profiles.map(p=>score(i,n,p,x)));
    const mean=v.reduce((a,b)=>a+b,0);
    for(const p of profiles){
      const raised={bins:p.bins.map(([b,pct])=>[b>0&&b<100?b+5:b,pct])};
      v.push(score(i,hot,raised,x));
    }
    for(let j=0;j<3;j++)v.push(j===i?score(i,hot,{bins:[[100,100]]},x):v[5]);
    return {v,mean};
  }));
  const bounds=Array(19).fill(0);
  let trials=0,meanBest=0,topBest=0,worstBest=Infinity,guardBest=0;
  for(let pass=0;pass<2;pass++){
    for(let x=0;x<=100;x++)for(let y=0;y<=100-x;y++)for(let z=0;z<=100-x-y;z++){
      const l=tables[0][x],m=tables[1][y],r=tables[2][z];
      let loss=0;
      for(let k=0;k<bounds.length;k++){
        const s=l.v[k]+m.v[k]+r.v[k];
        if(!pass)bounds[k]=Math.max(bounds[k],s);
        else loss=Math.max(loss,bounds[k]-s);
      }
      if(pass){
        trials++;
        if(loss<=worstBest){
          let raised=0;
          for(let k=12;k<16;k++)raised+=l.v[k]+m.v[k]+r.v[k];
          guardBest=loss<worstBest?raised:Math.max(guardBest,raised);
          worstBest=loss;
        }
      }
      meanBest=Math.max(meanBest,l.mean+m.mean+r.mean);
      topBest=Math.max(topBest,l.mean);
    }
  }
  assert.equal(trials,176851);
  assert.equal(a.plans.balanced.mean,meanBest);
  assert.equal(tables[0][a.plans.focus.pts[0]].mean,topBest);
  assert(a.exact);
  assert.equal(a.plans.cautious.regret,worstBest);
  assert.equal(a.plans.cautious.guard,guardBest);
  const short=plan(rows,{},now,0);
  assert.equal(short.exact,false);
  assert(short.plans.cautious.regret<=short.plans.balanced.regret);
});

test('calendar applies only inside each announced China-time interval',()=>{
  for(const [day,end] of [[14,16],[23,25]]){
    const start=Date.parse('2026-12-'+day+'T10:00:00+08:00');
    const finish=Date.parse('2026-12-'+end+'T16:00:00+08:00');
    assert.equal(calendarRound(start-1),null);
    assert.equal(calendarRound(start).deadline,finish);
    assert.equal(calendarRound(finish-1).deadline,finish);
    assert.equal(calendarRound(finish),null);
  }
});

const growing=(values=[25,28,30,31],more={})=>course('grow',values.at(-1),34,{
  history:values.map((n,i)=>[now-[60,30,10,0][i]*MINUTE,n,34]),...more
});
const ahead=(minutes,c=growing(),cfg={},at=now)=>
  plan([c],{deadline:at+minutes*MINUTE,...cfg},at);

test('31/34 needs sustained growth and enough time to exceed capacity, with a hard early bid ceiling',()=>{
  for(const m of [1,5,10,30,39]){
    const a=ahead(m);
    assert.deepEqual(a.rows[0].points,[0,0,0]);
    assert.equal(a.rows[0].forecast.risk,false);
    assert.equal(a.used,0);
  }
  for(const m of [40,45,60,90,2000]){
    const a=ahead(m);
    assert.equal(a.rows[0].forecast.risk,true);
    assert.equal(a.rows[0].forecast.need,4);
    assert(a.rows[0].forecast.window<=120);
    assert(a.used>0 && a.used<=5);
    assert(a.rows[0].points.every(x=>x<=5));
    assert(a.spare>=95);
  }
  const inherited=ahead(60,growing(undefined,{bid:100}));
  assert(inherited.rows[0].points.every(x=>x<=5));
  assert.equal(inherited.baseline.pts[0],100);
  assert.equal(inherited.rows[0].legacy,100);
  assert.equal(ahead(60,growing(undefined,{max:0})).used,0);
});

test('no speculative bid from stale history, one jump, a skipped interval, a missing deadline or an uptrend that ended',()=>{
  const steady=growing([31,31,31,31],{bid:42});
  const stopped=growing([25,28,32,31]);
  const jump=growing([26,26,26,31]);
  const thin=growing(undefined,{history:growing().history.slice(2)});
  const wrongCap=growing(undefined,{history:growing().history.map(([t,n,c],i)=>[t,n,i<2?33:c])});
  for(const a of [
    ahead(1000,steady,{stress:30}),ahead(200,stopped),ahead(200,jump),ahead(200,thin),
    ahead(200,wrongCap),ahead(200,growing(),{},now+11*MINUTE),ahead(200,{...growing(),failed:true}),
    ahead(100,growing(),{trend:false}),ahead(0),ahead(-1),plan([growing()],{},now),
    ahead(300,course('full',34,34)),ahead(300,course('under',33,34,{bid:100})),
    ahead(300,course('large',47,100,{history:growing().history.map(([t,n])=>[t,n+16,100])}))
  ]){
    assert.deepEqual(a.rows[0].points,[0,0,0],JSON.stringify(a.rows[0].forecast));
    assert.equal(a.spare,100);
  }
});

test('nonzero floors and locks survive. Legacy and prior bids cannot enter the three new plans through tie-breaking',()=>{
  const items=[course('1',30,34,{min:3,bid:12}),course('2',30,34,{lock:true,bid:20}),
    course('3',31,34,{bid:68}),course('4',33,34,{included:false})];
  const a=plan(items,{deadline:now+180*MINUTE,stress:30},now);
  assert.equal(a.rows[3].n,34);
  for(const p of ['balanced','focus','cautious'])assert.deepEqual(a.plans[p].pts,[3,20,0,0]);
  assert.deepEqual(a.baseline.pts,[12,20,68,0]);
  assert.equal(a.spare,77);
  const b=plan([course('a',40,80,{combined:true,taken:36}),course('b',53,80,{taken:36})],{},now);
  assert.deepEqual(b.rows[0].points,[0,0,0]);
  assert.deepEqual(b.rows[1].points,[100,100,100]);
});

test('equal stars on the seven-course fixture yield meaningful tradeoffs with one focus target',()=>{
  const a=plan(sample,{deadline:now+1000*MINUTE},now);
  const {balanced,cautious,focus}=a.plans;
  assert.equal(new Set([balanced,cautious,focus].map(p=>p.pts.join(','))).size,3);
  assert(balanced.mean>cautious.mean && cautious.guard>balanced.guard);
  assert(cautious.regret<=balanced.regret);
  assert.equal(focus.pts[0],100);
  assert.equal(a.rows.filter(r=>r.top).length,1);
  const marked=sample.map((r,i)=>i===2?{...r,impact:'essential'}:r);
  assert.equal(plan(marked,{},now).plans.focus.pts[2],100);
  const plain=sample.map(r=>({...r,bid:0}));
  assert.equal(plan(plain,{},now).plans.focus.pts[1],100);
  const constrained=plan([course('one',60,31)],{},now);
  assert.deepEqual(constrained.rows[0].points,[100,100,100]);
});

test('400 deterministic lists respect limits and never perform worse than eligible comparators on their objective',()=>{
  let seed=587;
  const next=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
  for(let j=0;j<400;j++){
    const budget=10+next(91);
    const rows=Array.from({length:1+next(9)},(_,i)=>{
      const min=next(4),max=min+next(101-min);
      const bid=min+next(Math.min(20,max-min)+1);
      return course(String(i),1+next(120),10+next(100),{min,max,bid,priority:1+next(5),lock:next(9)===0});
    });
    const a=plan(rows,{budget,stress:next(31)},now,1000);
    if(a.error){assert(a.base>budget);continue;}
    for(const p of Object.values(a.plans)){
      assert(p.used<=budget && p.used===p.pts.reduce((s,n)=>s+n,0));
      p.pts.forEach((x,i)=>{
        const c=rows[i];
        assert(Number.isInteger(x) && x>=c.min && x<=c.max && (!c.lock || x===c.bid));
      });
      assert(a.plans.cautious.regret<=p.regret);
      assert(a.plans.balanced.mean>=p.mean);
    }
    if(a.baseline){
      assert(a.plans.cautious.regret<=a.baseline.regret);
      assert(a.plans.balanced.mean>=a.baseline.mean);
    }
  }
});
