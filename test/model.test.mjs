import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, addSample, validateCourse, defaults, modes, MINUTE } from '../src/model.mjs';
import { parseCount, parseCatalog, routeInfo } from '../src/catalog.mjs';

const now=1700000000000;
const entry=(id,count,capacity,priority,more={})=>({
  id,name:'课程'+id,count,capacity,priority,history:[],included:true,
  taken:0,combined:false,min:1,max:100,lock:false,watch:false,bid:0,updated:now,...more
});
const four=[entry('a',100,50,5),entry('b',90,60,4),entry('c',50,50,3),entry('d',30,50,2)];
test('agreed baseline example for all three independent scenarios',()=>{
  const a=analyze(four,{},now);
  assert.deepEqual(a.rows.map(c=>c.points),[[64,58,55],[34,34,34],[1,7,10],[1,1,1]]);
  assert.deepEqual(a.spare,[0,0,0]);
});
test('already selected with zero points remains in the pool, alertable and lockable',()=>{
  const c=entry('x',80,40,4,{min:0,bid:0,selected:true});
  const other=entry('y',83,139,3,{min:0,bid:0,selected:true});
  const a=analyze([c,other],{},now);
  assert.equal(a.alerts,1);
  assert.deepEqual(a.rows.map(r=>r.suggest),[100,0]);
  const b=analyze([{...c,lock:true},other],{},now);
  assert.equal(b.error,'');assert.equal(b.used,0);assert.equal(b.spare[1],100);
});
test('lock, upper bound and redistribution',()=>{
  const a=analyze([{...four[0],lock:true,bid:25},{...four[1],max:10},four[2],four[3]],{},now);
  assert.deepEqual(a.rows.map(c=>c.suggest),[25,10,64,1]);
  assert.equal(a.spare[0],63);
});
test('infeasible minimums block all suggestions, and minimums obey the budget',()=>{
  const a=analyze([{...four[0],min:80},{...four[1],lock:true,bid:40}],{},now);
  assert.match(a.error,/超出预算 20/);
  assert(a.rows.every(c=>c.suggest==null));
  assert(validateCourse({...four[0],lock:true}));
  assert(validateCourse({...four[0],max:1,min:2}));
});
test('no competing class keeps minimum and shows the unspent points',()=>{
  assert.deepEqual(analyze([four[3]],{},now).spare,[99,99,99]);
  assert.deepEqual(analyze([],{},now).spare,[100,100,100]);
  const a=analyze([entry('z',0,2,3,{included:false})],{},now);
  assert.equal(a.rows[0].n,1);assert.equal(a.used,1);
});
test('previous-round and self counts are independent; zero seats are excluded',()=>{
  const a=analyze([entry('x',80,100,3,{taken:70,combined:true,included:false}),
    entry('y',30,100,3,{taken:70}),entry('z',40,100,3,{taken:100})],{},now);
  assert.equal(a.rows[0].n,11);assert.equal(a.rows[0].seats,30);
  assert.equal(a.rows[1].n,30);assert.equal(a.rows[1].seats,30);
  assert.equal(a.rows[2].suggest,undefined);
});
test('backups never consume budget; same group and same course cannot both be allocated',()=>{
  assert(analyze(four.map(c=>({...c,group:'A'}))).error);
  assert(analyze(four.map(c=>({...c,courseCode:'GE'}))).error);
  const a=analyze(four.map((c,i)=>({...c,courseCode:'GE',watch:i!==1})),{},now);
  assert.equal(a.used,100);assert.deepEqual(a.rows.map(c=>c.suggest),[undefined,100,undefined,undefined]);
});
test('trends need sufficient, recent, comparable history; maximum adjustment is bounded',()=>{
  const c=entry('t',0,40,4);
  for(const [m,n] of [[60,5],[10,35],[0,65]]){c.count=n;addSample(c,now-m*MINUTE);}
  const a=analyze([c],{},now).rows[0];
  assert.equal(a.d60,60);assert.equal(a.d10,30);assert.equal(a.d180,null);assert.equal(a.g,20);
  assert.equal(analyze([c],{},now+11*MINUTE).rows[0].g,10);
  assert.equal(analyze([c],{trend:false},now).rows[0].g,10);
  assert.equal(analyze([{...c,failed:true}],{},now).rows[0].g,10);
  c.capacity=45;addSample(c,now+MINUTE);assert.equal(analyze([c],{},now+MINUTE).rows[0].d60,null);
});
test('reject unknown responses, keep true zero counts, only parse correct course route',()=>{
  for(const v of [null, undefined, '', false, -1, 'N/A', 1.3]) assert.throws(()=>parseCount({stdCount:v,limitCount:2}));
  assert.deepEqual(parseCount({stdCount:'0',limitCount:3}),{count:0,capacity:3});
  assert.throws(()=>parseCount({stdCount:5,limitCount:0}));
  assert.equal(parseCatalog([{id:'7',courseName:'A'},{id:'x',courseName:'B'}]).length,1);
  const loc=new URL('https://byyt.ecnu.edu.cn/course-selection/#/course-select/1234/turn/88');
  assert.equal(routeInfo(loc).turn,'88');loc.hostname='example.com';assert.equal(routeInfo(loc),null);
});
test('5000 seeded allocations preserve integer, cap, minimum, locked, total and reserve invariants',()=>{
  let seed=23;
  const rand=limit=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%limit;};
  for(let j=0;j<5000;j++){
    const cfg={...defaults,budget:1+rand(100),mode:Object.keys(modes)[j%5],growth:rand(21)};
    const items=Array.from({length:1+rand(11)},(_,i)=>{
      const min=1+rand(4),max=min+rand(101-min),bid=min+rand(max-min+1);
      return entry('id'+i,rand(400),1+rand(200),1+rand(5),{min,max,bid,lock:rand(8)===0});
    });
    const a=analyze(items,cfg,now);
    if(a.error){assert(a.base>cfg.budget);continue;}
    for(let k=0;k<3;k++){
      let total=0;
      for(const c of a.rows){
        const val=c.points[k];total+=val;
        assert(Number.isInteger(val)&&val>=c.min&&val<=c.max);
        if(c.lock)assert.equal(val,c.bid);
      }
      assert(total<=cfg.budget);
      assert.equal(total+a.spare[k],cfg.budget);
    }
  }
});
