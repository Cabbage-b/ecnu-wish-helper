import { analyze, clamp, defaults, MINUTE } from './model.mjs';

// The old model stays independent, both for validation and as a reproducible comparator.
export const strategies={balanced:'均衡', cautious:'稳健', focus:'进取', legacy:'1.1 对照'};
export const impacts={optional:'可替代',normal:'一般',important:'影响后续',essential:'优先力保'};
const factors={optional:1,normal:2,important:4,essential:6};
export const planDefaults={...defaults,plan:'balanced',deadline:0,stress:10};
// https://bksy.ecnu.edu.cn/28/8b/c40503a796811/page.htm
// Local calendar only. No guessing the deadline from a numeric turn ID.
export function calendarRound(now) {
  const periods=[['第一轮',14,16],['第二轮',23,25]];
  for(const [name,start,end] of periods){
    const opens=Date.UTC(2026,11,start,2), deadline=Date.UTC(2026,11,end,8);
    if(now>=opens && now<deadline)return {name,deadline};
  }
  return null;
}
// Illustrative, discrete bid distributions. These are assumptions, never fitted parameters.
export const profiles=[
  {name:'零分居多',bins:[[0,60],[10,20],[25,15],[100,5]]},
  {name:'多门均摊',bins:[[0,10],[10,15],[20,30],[25,20],[33,20],[50,5]]},
  {name:'整十分集中',bins:[[0,5],[10,15],[20,20],[30,20],[40,15],[50,15],[100,10]]},
  {name:'高分集中',bins:[[10,5],[25,15],[50,25],[75,15],[100,40]]}
];
const fullBids={name:'全员满分',bins:[[100,100]]};
// A separate sensitivity check on the assumed bid clusters.
// Zero and full bids stay put. The 5-point move is a stress test, not an estimate.
const shifted=profiles.map(p=>({name:p.name,bins:p.bins.map(([x,w])=>[x===0?0:Math.min(x+5,100),w])}));
const pointsScale=10000;
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const lowBid=r=>r.lock?r.bid:r.min;
const highBid=r=>r.lock?r.bid:r.max;

// Partition N-1 people by rounded cumulative shares to avoid losing or inventing people.
export function lottery(n,seats,profile,x) {
  let cumulative=0,below=0,tied=0;
  const others=Math.max(0,n-1);
  for(const [bid,share] of profile.bins){
    if(bid>x)break;
    cumulative+=share;
    const end=Math.round(others*cumulative/100);
    if(bid===x)tied=end-below;
    else below=end;
  }
  const above=others-below-tied;
  return {above,tied,p:clamp((seats-above)/(tied+1),0,1)};
}

// Only use a continuous run of comparable samples. Do not fit across a change of capacity.
function recentHistory(c) {
  const h=c.history||[];
  if(!h.length || h.at(-1)[0]!==c.updated || h.at(-1)[1]!==c.count)return [];
  let i=h.length;
  while(i>0 && h[i-1][2]===c.capacity && h[i-1][0]>=c.updated-24*60*MINUTE &&
    (i===h.length || (h[i][0]>h[i-1][0] && h[i][0]-h[i-1][0]<=65*MINUTE)))i--;
  return h.slice(i);
}
function nearby(h,i,minutes) {
  const target=h[i][0]-minutes*MINUTE;
  let best=-1, gap=Math.min(minutes*.32,6)*MINUTE;
  for(let j=i-1;j>=0;j--){
    const d=Math.abs(h[j][0]-target);
    if(d<=gap){gap=d;best=j;}
    if(h[j][0]<target)break;
  }
  return best;
}
function slope(h,i) {
  const speeds=[];
  for(const m of [10,30,60]){
    const j=nearby(h,i,m);
    if(j>=0)speeds.push((h[i][1]-h[j][1])*MINUTE/(h[i][0]-h[j][0]));
  }
  if(speeds.length<2)return null;
  speeds.sort((a,b)=>a-b);
  return speeds.length===2?(speeds[0]+speeds[1])/2:speeds[1];
}
function extrapolate(n,speed,horizon) {
  // Guardrail against extrapolating a burst on a small base. Not a confidence interval.
  const limit=Math.max(1,Math.ceil(n*.2));
  return Math.max(1,n+clamp(Math.round(speed*horizon),-limit,limit));
}
function backtest(h,horizon,adjustment) {
  let samples=0,trendError=0,flatError=0;
  for(let end=h.length-1;end>0 && samples<12;end--){
    const start=nearby(h,end,horizon);
    if(start<0)continue;
    const speed=slope(h,start);
    if(speed===null)continue;
    const elapsed=(h[end][0]-h[start][0])/MINUTE;
    const predicted=extrapolate(h[start][1]+adjustment,speed,elapsed);
    trendError+=Math.abs(predicted-h[end][1]-adjustment);
    flatError+=Math.abs(h[start][1]-h[end][1]);
    samples++;
    end=start+1; // Disjoint scoring windows. All inputs predate the target.
  }
  return samples?{samples,trend:trendError/samples,flat:flatError/samples}:null;
}
export function forecast(c,cfg,now) {
  const expired=!!cfg.deadline && cfg.deadline<=now;
  const remaining=cfg.deadline?Math.max(0,(cfg.deadline-now)/MINUTE):null;
  const horizon=remaining===null?30:Math.min(remaining,60);
  const h=recentHistory(c), i=h.length-1;
  const j=i<0?-1:nearby(h,i,30);
  const d30=j<0?null:h[i][1]-h[j][1];
  const speed=i<0?null:slope(h,i);
  const check=horizon>=10 && speed!=null?backtest(h,horizon,c.n-c.count):null;
  let reason='';
  if(expired)reason='已过截止时间';
  else if(!cfg.trend)reason='未启用趋势';
  else if(c.stale || c.updated>now)reason='人数需更新';
  else if(speed==null)reason='可比记录不足';
  else if(check?.samples>=3 && check.trend>=check.flat)reason='历史检验未优于人数不变';
  const estimate=reason?c.n:extrapolate(c.n,speed,horizon);
  const under=c.n<=c.seats, need=Math.max(0,c.seats+1-c.n);
  // Two non-overlapping intervals must both rise. A single jump, followed
  // by a plateau, cannot trigger a bid via two overlapping rolling windows.
  const refs=[10,30,60].map(m=>i<0?-1:nearby(h,i,m)).filter(k=>k>=0);
  let rate=0;
  if(!reason && refs.length>=2){
    const [a,b]=refs;
    const last=(h[i][1]-h[a][1])*MINUTE/(h[i][0]-h[a][0]);
    const prev=(h[a][1]-h[b][1])*MINUTE/(h[a][0]-h[b][0]);
    rate=Math.max(0,Math.min(last,prev,speed));
  }
  // Give the next hour full weight. Beyond it, fade the observed rate
  // exponentially instead of extending a short burst over an entire round.
  const window=remaining===null?0:horizon+60*(1-Math.exp(-Math.max(0,remaining-60)/60));
  const projected=c.n+Math.min(Math.ceil(c.n*.2),Math.floor(rate*window+1e-9));
  const risk=under && remaining>0 && projected>c.seats;
  const minutesToOverflow=under && rate>0?Math.ceil(need/rate):null;
  const gate=under?(expired?'截止已过':!cfg.deadline?'未设截止时间':reason||(!rate?'未持续增长':
    risk?'持续增长，可能超额':'按当前增速暂不超额')):'已超额';
  // The optional percentage only puts pressure on classes already oversubscribed.
  const extra=cfg.stress*(remaining===null?1:horizon/60);
  const stress=under?projected:Math.max(estimate,c.n+Math.floor(c.n*extra/100));
  const levels=[c.n,under?Math.min(projected,estimate):estimate,stress];
  return {horizon,remaining,estimate,stress,reason,check,d30,under,need,rate,window,
    projected,risk,gate,minutesToOverflow,levels};
}

// For each class build the same twelve joint scenarios, then stress one class at a time.
// The four regular profiles cover three demand levels. The single-class extremes
// test downside without suggesting that a whole cohort can bid 100 on every course.
function utilities(rows) {
  const targeted=rows.filter(r=>r.forecast.stress>r.seats && lowBid(r)<r.autoMax);
  // The focus plan selects a single lead, even when all star ratings coincide.
  const rank=r=>[Number(r.impact==='essential'),Number(!r.forecast.under),r.value,r.bid,r.n/r.seats];
  const lead=targeted.slice().sort((a,b)=>{
    const x=rank(a),y=rank(b);
    for(let i=0;i<x.length;i++)if(x[i]!==y[i])return y[i]-x[i];
    return 0;
  })[0];
  const scenarios=['当前','短期','压力'].flatMap(d=>profiles.map(p=>d+' · '+p.name));
  const regular=scenarios.length;
  for(const p of shifted)scenarios.push('对手加 5 点 · '+p.name);
  for(const r of targeted)scenarios.push(r.name+' · 满分压力');
  const groups=rows.map(r=>{
    const {stress,levels}=r.forecast;
    const top=r===lead;
    r.top=top;
    const lo=lowBid(r),hi=highBid(r);
    const options=[];
    // Each change of the outcome curve occurs at a bid atom or one point above.
    // Also keep the existing bid as a tie-break option to avoid unnecessary edits.
    const candidates=new Set([lo,r.autoMax,clamp(r.bid,lo,hi)]);
    if(stress>r.seats && hi>lo)for(const profile of [...profiles,...shifted]){
      for(const [b] of profile.bins)for(const x of [b,b+1])if(x>=lo && x<=hi)candidates.add(x);
    }
    const table=new Map();
    function score(x) {
      if(table.has(x))return table.get(x);
      const utility=(n,profile)=>Math.round(lottery(n,r.seats,profile,x).p*pointsScale)*r.value;
      const values=levels.flatMap(n=>profiles.map(p=>utility(n,p)));
      const mean=sum(values);
      const raised=shifted.map(p=>utility(stress,p));
      const guard=sum(raised);
      values.push(...raised);
      // Additional joint scenarios use the short-term even-split profile on other classes.
      const peak=utility(stress,fullBids);
      for(const target of targeted)values.push(r===target?peak:values[profiles.length+1]);
      const item={x,values,mean,peak,guard,top:top?mean:0,topPeak:top?peak:0,edit:Math.abs(r.bid-x)};
      table.set(x,item);
      return item;
    }
    for(const x of [...candidates].sort((a,b)=>a-b)){
      const v=score(x), last=options.at(-1);
      if(last && last.mean===v.mean && last.peak===v.peak && last.guard===v.guard && x!==r.bid)continue;
      options.push(v);
    }
    return {r,options:options.filter(v=>v.x<=r.autoMax),all:options,score};
  });
  return {groups,scenarios,regular};
}

// Exact multiple-choice knapsack. Each suffix/budget state chooses one integer bid.
// Primary objective, secondary objective, resilience to full bids, then small edits.
function better(a,b,mode){
  if(!b)return true;
  if(mode==='focus' && a.top!==b.top)return a.top>b.top;
  if(mode==='focus' && a.topPeak!==b.topPeak)return a.topPeak>b.topPeak;
  if(mode==='guard' && a.guard!==b.guard)return a.guard>b.guard;
  if(a.mean!==b.mean)return a.mean>b.mean;
  if(a.peak!==b.peak)return a.peak>b.peak;
  if(a.edit!==b.edit)return a.edit<b.edit;
  return a.used<b.used;
}
function optimize(groups,budget,mode='balanced') {
  let dp=Array(budget+1).fill({mean:0,peak:0,guard:0,top:0,topPeak:0,edit:0,used:0});
  for(let i=groups.length-1;i>=0;i--){
    const next=Array(budget+1).fill(null);
    for(let b=0;b<=budget;b++)for(const v of groups[i].options){
      if(v.x>b)break;
      const rest=dp[b-v.x];
      if(!rest)continue;
      const item={mean:v.mean+rest.mean,peak:v.peak+rest.peak,guard:v.guard+rest.guard,edit:v.edit+rest.edit,
        top:v.top+rest.top,topPeak:v.topPeak+rest.topPeak,used:v.x+rest.used,v,rest};
      if(better(item,next[b],mode))next[b]=item;
    }
    dp=next;
  }
  const chosen=[];
  for(let state=dp[budget];state.v;state=state.rest)chosen.push(state.v);
  return chosen;
}

function evaluatePlan(list,limits){
  const scores=limits.map(()=>0);
  let mean=0,peak=0,guard=0,edit=0,used=0;
  for(const v of list){
    for(let k=0;k<scores.length;k++)scores[k]+=v.values[k];
    mean+=v.mean;peak+=v.peak;guard+=v.guard;edit+=v.edit;used+=v.x;
  }
  const losses=limits.map((opt,k)=>opt-scores[k]);
  const regret=Math.max(...losses);
  return {mean,peak,guard,edit,used,regret,worst:losses.indexOf(regret),scores,pts:list.map(v=>v.x)};
}

// Where no modelled threshold remains within reach, a higher bid still weakly
// dominates a lower one for a contested class. Only use genuinely free slack.
function useSpare(items,groups,budget) {
  const result=items.slice();
  let spare=budget-sum(items.map(v=>v.x));
  const order=groups.map(({r},i)=>({i,r})).filter(({r})=>!r.forecast.under && !r.lock)
    .sort((a,b)=>b.r.value-a.r.value || (b.r.bid-items[b.i].x)-(a.r.bid-items[a.i].x) || a.i-b.i);
  for(const {i,r} of order) {
    if(!spare)break;
    const extra=Math.min(spare,r.autoMax-items[i].x);
    result[i]=groups[i].score(items[i].x+extra);
    spare-=extra;
  }
  return result;
}

// A separate suffix DP per scenario gives both its clairvoyant optimum and a safe
// pruning bound. A deterministic visit limit keeps larger lists responsive.
function robust(groups,budget,size,candidates,limit=24000) {
  const n=groups.length;
  const bounds=Array.from({length:n+1},()=>Array.from({length:size},()=>new Float64Array(budget+1)));
  for(let i=n-1;i>=0;i--)for(let k=0;k<size;k++){
    const line=bounds[i][k],after=bounds[i+1][k];
    line.fill(-Infinity);
    for(const v of groups[i].options)for(let b=v.x;b<=budget;b++){
      const score=v.values[k]+after[b-v.x];
      if(score>line[b])line[b]=score;
    }
  }
  // A single hindsight benchmark (user's limits only) keeps the old plan,
  // existing bids and new capped plans comparable, even for a rising class.
  const capped=groups.some(g=>g.r.forecast.risk && g.r.autoMax<highBid(g.r));
  const limits=bounds[0].map((line,k)=>{
    if(!capped)return line[budget];
    let prev=new Float64Array(budget+1);
    for(const g of groups){
      const next=new Float64Array(budget+1).fill(-Infinity);
      for(const v of g.all)for(let b=v.x;b<=budget;b++)
        next[b]=Math.max(next[b],v.values[k]+prev[b-v.x]);
      prev=next;
    }
    return prev[budget];
  });
  let best;
  function consider(items){
    const plan=evaluatePlan(items,limits);
    if(!best || plan.regret<best.regret || (plan.regret===best.regret && better(plan,best,'guard')))best=plan;
  }
  candidates.forEach(consider);
  for(let k=0;k<size;k++){
    let b=budget;
    consider(groups.map((g,i)=>{
      const pick=g.options.find(v=>v.x<=b && v.values[k]+bounds[i+1][k][b-v.x]===bounds[i][k][b]);
      b-=pick.x;return pick;
    }));
  }
  const path=[], running=limits.map(()=>0);
  let visits=0,cut=false;
  const ordered=groups.map((g,i)=>[...g.options].sort((a,b)=>Math.abs(a.x-best.pts[i])-Math.abs(b.x-best.pts[i])));
  const maxGuard=Array.from({length:n+1},()=>new Float64Array(budget+1));
  for(let i=n-1;i>=0;i--){
    maxGuard[i].fill(-Infinity);
    for(const v of groups[i].options)for(let b=v.x;b<=budget;b++)
      maxGuard[i][b]=Math.max(maxGuard[i][b],maxGuard[i+1][b-v.x]+v.guard);
  }
  function visit(i,b,guard) {
    if(++visits>limit){cut=true;return;}
    const canImproveGuard=guard+maxGuard[i][b]>best.guard;
    for(let k=0;k<size;k++){
      const lower=limits[k]-running[k]-bounds[i][k][b];
      if(lower>best.regret || (lower===best.regret && !canImproveGuard))return;
    }
    if(i===n){consider(path);return;}
    for(const v of ordered[i]){
      if(v.x>b)continue;
      path[i]=v;
      for(let k=0;k<size;k++)running[k]+=v.values[k];
      visit(i+1,b-v.x,guard+v.guard);
      for(let k=0;k<size;k++)running[k]-=v.values[k];
      if(cut)return;
    }
  }
  visit(0,budget,0);
  return {best,limits,exact:!cut};
}

// The ±5 display measures this class in isolation. Check feasibility against the
// entire list before describing the cost, including the floors on other classes.
export function marginal(row,base,budget,spare) {
  const x=row.suggest;
  const levels=row.forecast.levels;
  const effect=d=>{
    const y=x+d;
    if(y<lowBid(row) || y>highBid(row))return {reason:row.lock?'已锁定':'超出分数范围'};
    if(base-lowBid(row)+y>budget)return {reason:'其余课程最低分不允许'};
    let changed=0;
    for(const n of levels)for(const p of profiles){
      if(lottery(n,row.seats,p,x).p!==lottery(n,row.seats,p,y).p)changed++;
    }
    return {bid:y,changed,transfer:Math.max(0,d-spare)};
  };
  return {less:effect(-5),more:effect(5)};
}

// Pair the change with at most one other class. No move is written to the list.
// Report the best mean change and the largest downside of that same move.
function transfer(groups,pts,index,effect,regular){
  if(effect.reason)return;
  const delta=effect.bid-pts[index];
  const here=groups[index],before=here.score(pts[index]),after=here.score(effect.bid);
  const income=after.values.map((v,k)=>v-before.values[k]);
  let best;
  function consider(j,otherDelta){
    const values=income.slice();
    if(otherDelta){
      const g=groups[j],old=g.score(pts[j]),next=g.score(pts[j]+otherDelta);
      for(let k=0;k<values.length;k++)values[k]+=next.values[k]-old.values[k];
    }
    const mean=sum(values.slice(0,regular))/regular/pointsScale;
    const worst=Math.min(...values)/pointsScale;
    if(!best || mean>best.mean || (mean===best.mean && worst>best.worst))
      best={other:otherDelta?groups[j].r.name:null,otherDelta,mean,worst};
  }
  if(!effect.transfer)consider(-1,0);
  if(effect.transfer || delta<0)groups.forEach(({r},j)=>{
    if(j===index || r.lock)return;
    if(delta>0){
      if(pts[j]-effect.transfer>=r.min)consider(j,-effect.transfer);
    }else{
      const add=Math.min(-delta,r.autoMax-pts[j]);
      if(add>0)consider(j,add);
    }
  });
  return best;
}

export function plan(courses,settings={},now=Date.now(),visitLimit) {
  const cfg={...planDefaults,...settings};
  const old=analyze(courses,cfg,now);
  if(old.error)return old;
  if(!Object.hasOwn(strategies,cfg.plan)||!Number.isInteger(cfg.stress)||cfg.stress<0||cfg.stress>30||
    !Number.isSafeInteger(cfg.deadline)||cfg.deadline<0||cfg.deadline>8640000000000000||
    courses.some(c=>!Object.hasOwn(impacts,c.impact??'normal'))){
    return {rows:courses.map(c=>({...c,suggest:undefined,points:undefined})),error:'请检查截止时间、落选影响与策略设置',spent:old.spent};
  }
  const expired=!!cfg.deadline && cfg.deadline<=now;
  const rows=old.rows;
  for(const r of rows){
    r.impact=r.impact??'normal';
    r.value=r.priority*factors[r.impact];
    r.forecast=forecast(r,cfg,now);
    // A near miss is a reason to watch, never a reason to fill the budget.
    // Preserve hard user constraints and limit qualifying early bids to five.
    r.autoMax=r.forecast.under
      ?clamp(r.forecast.risk?5:0,lowBid(r),highBid(r)):highBid(r);
    r.legacy=r.suggest;
    r.legacyPoints=r.points;
    r.stale=r.stale||r.updated>now;
  }
  const active=rows.filter(c=>!c.watch && c.seats>0);
  const {groups,scenarios,regular}=utilities(active);
  // Integer bids on the same plateau have identical utility. For tie-breaking, allow
  // partial retention of an existing bid even when the budget cannot retain all of it.
  const expanded=groups.map(g=>{
    if(g.r.bid<=lowBid(g.r))return g;
    const xs=new Set(g.options.map(v=>v.x));
    for(let x=lowBid(g.r);x<=Math.min(g.r.autoMax,g.r.bid);x++)xs.add(x);
    return {...g,options:[...xs].sort((a,b)=>a-b).map(g.score)};
  });
  const balanced=useSpare(optimize(expanded,cfg.budget),groups,cfg.budget);
  const focus=useSpare(optimize(expanded,cfg.budget,'focus'),groups,cfg.budget);
  const guarded=useSpare(optimize(expanded,cfg.budget,'guard'),groups,cfg.budget);
  const legacy=groups.map(g=>g.score(g.r.legacy));
  const feasible=old.spent<=cfg.budget && active.every(r=>r.bid>=lowBid(r) && r.bid<=highBid(r));
  const current=feasible?groups.map(g=>g.score(g.r.bid)):null;
  const seeds=[balanced,focus,guarded,legacy,current].filter(items=>items &&
    items.every((item,i)=>item.x<=groups[i].r.autoMax));
  const {best,limits,exact}=robust(groups,cfg.budget,scenarios.length,seeds,visitLimit);
  const safeItems=groups.map((g,i)=>g.score(best.pts[i]));
  const plans={balanced:evaluatePlan(balanced,limits),cautious:evaluatePlan(useSpare(safeItems,groups,cfg.budget),limits),
    focus:evaluatePlan(focus,limits),legacy:evaluatePlan(legacy,limits)};
  const baseline=current?evaluatePlan(current,limits):null;
  const selected=plans[cfg.plan], spare=cfg.budget-selected.used;
  const uncertain=active.some(r=>r.stale);
  active.forEach((r,i)=>{
    r.points=[plans.cautious.pts[i],plans.balanced.pts[i],plans.focus.pts[i]];
    r.suggest=selected.pts[i];r.diff=r.suggest-r.bid;
    r.low=Math.min(...r.points);r.high=Math.max(...r.points);
    r.marginal=marginal(r,old.base,cfg.budget,spare);
    for(const change of Object.values(r.marginal)){
      if(!change.reason)change.swap=transfer(groups,selected.pts,i,change,regular);
    }
    r.fullRisk=r.bid===100 && r.suggest<100 && r.forecast.stress>r.seats;
  });
  const totalValue=sum(active.map(r=>r.value));
  const review=active.filter(r=>(r.selected||r.bid) && Math.abs(r.diff)>=cfg.threshold);
  const losses=baseline?selected.scores.filter((v,i)=>v<baseline.scores[i]).length:null;
  return {rows,spent:old.spent,base:old.base,error:'',plans,selected,spare,baseline,regular,
    scenarios,exact,expired,uncertain,losses,used:selected.used,totalValue,scale:pointsScale,
    alerts:expired||uncertain?0:review.length};
}
