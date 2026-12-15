// Pure recommendation engine. Network, persistent storage and the page stay outside.
export const modes = {
  balanced: '均衡分配', favorite: '偏好优先', safe: '稳健分配',
  broad: '兼顾多门', custom: '自定义'
};
export const defaults = {
  budget: 100, mode: 'balanced', refresh: true, threshold: 3,
  growth: 10, exponent: 1, trend: true
};
export const MINUTE = 60_000;
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
const integer = (x, lo, hi) => Number.isSafeInteger(x) && x >= lo && x <= hi;
export function validateCourse(c) {
  if (typeof c.name !== 'string' || !c.name.trim()) return '请填写课程名称';
  if (!integer(c.count, 0, 999999) || !integer(c.capacity, 1, 999999)) return '请核对人数和容量';
  if (!integer(c.taken, 0, c.capacity) || (c.combined && c.taken > c.count)) return '往轮人数超出容量或合计人数';
  if (!integer(c.priority, 1, 5)) return '偏好必须在 1 至 5 星之间';
  if (!integer(c.min, 0, 100) || !integer(c.max, c.min, 100)) return '最低分需在 0 至最高分之间';
  if (!integer(c.bid, 0, 100)) return '已投须为 0 至 100 的整数';
  if (c.lock && (c.bid < c.min || c.bid > c.max)) return '锁定的已投分须在最低分和最高分之间';
  if (c.watch && (c.lock || c.bid || c.selected)) return '备选班只观察，请取消已选和锁定，并将已投填为 0';
  return '';
}
export function addSample(c, time) {
  const last = c.history?.at(-1);
  const h = (c.history || []).filter(([t]) => t >= time - 7 * 1440 * MINUTE && t < time);
  if (last && time > last[0] && time - last[0] < MINUTE && h.length > 1) h.pop();
  h.push([time, c.count, c.capacity]);
  c.history = h.slice(-3400);
  c.updated = time;
  c.failed = false;
}
export function delta(c, minutes) {
  const end = c.history?.at(-1);
  if (!end) return null;
  const target = end[0] - minutes * MINUTE;
  let nearest = null, gap = Math.min(minutes * 0.32, 6) * MINUTE;
  for (const row of c.history) {
    const d = Math.abs(row[0] - target);
    if (d <= gap && row[2] === c.capacity) { nearest = row; gap = d; }
  }
  return nearest ? end[1] - nearest[1] : null;
}
export function measure(c, now) {
  const seats = c.capacity - c.taken;
  const applied = c.count - (c.combined ? c.taken : 0);
  const n = applied + (c.included ? 0 : 1);
  const d10 = delta(c,10), d60 = delta(c,60), d180 = delta(c,180);
  // Past changes describe a short-term stress scenario, not a forecast of final demand.
  const stale = !!c.failed || !c.updated || now - c.updated > MINUTE * 10;
  let offset = 0;
  if (!stale && d60 != null && d10 != null && n > 0) {
    offset = clamp(Math.round(100 * (0.6 * d10 * 3 + 0.4 * d60 / 2) / n), -10, 10);
  }
  return { ...c, seats, n, applied, d10, d60, d180, stale, offset,
    ratio: seats > 0 ? n / seats : null };
}
export function conflict(a,b) {
  if (a.id === b.id || a.watch || b.watch) return false;
  const key = s => String(s || '').trim().toLowerCase();
  return !!((key(a.courseCode) && key(a.courseCode) === key(b.courseCode)) ||
    (key(a.group) && key(a.group) === key(b.group)));
}

// Allocate only where pressure is positive. Saturate upper bounds first,
// then use the largest remainders. No fractional or over-budget points.
function distribute(rows, budget) {
  const pts = rows.map(r => r.lock ? r.bid : r.min);
  let spare = budget - pts.reduce((s,x)=>s+x,0);
  while (spare > 0) {
    const active = rows.map((r,i)=>({i,w:r.weight,room:r.max-pts[i]}))
      .filter(a=>!rows[a.i].lock && a.room>0 && a.w>0);
    if (!active.length) break;
    const total = active.reduce((s,a)=>s+a.w,0);
    for (const a of active) a.quota = spare * a.w / total;
    const saturated = active.filter(a=>a.quota >= a.room);
    if (saturated.length) {
      for (const a of saturated) { pts[a.i] += a.room; spare -= a.room; }
      continue;
    }
    for (const a of active) {
      const whole = Math.floor(a.quota);
      pts[a.i] += whole;
      spare -= whole;
      a.remainder = a.quota - whole;
    }
    active.sort((a,b)=>b.remainder-a.remainder || rows[b.i].priority-rows[a.i].priority || a.i-b.i);
    for (const a of active) {
      if (spare === 0) break;
      pts[a.i]++; spare--;
    }
  }
  return { pts, spare };
}
export function analyze(courses, settings={}, now=Date.now()) {
  const cfg = {...defaults, ...settings};
  const rows = courses.map(c=>measure(c,now));
  const usable = rows.filter(c=>!c.watch && c.seats > 0);
  let error = '';
  if (!integer(cfg.budget,1,100) || !Object.hasOwn(modes,cfg.mode) ||
      !integer(cfg.growth,0,20) || !Number.isFinite(cfg.exponent) ||
      cfg.exponent<0.5 || cfg.exponent>3) error='请检查预算与策略参数';
  for (const c of rows) {
    const issue = validateCourse(c);
    if (issue) {error=c.name+' · '+issue;break;}
    if (!c.watch && c.seats===0 && c.bid) {error=c.name+' 暂无本轮名额，请核对其已投值或往轮人数';break;}
    if (rows.some(b=>conflict(b,c))) {error='同课程或同组只能分配一个班，请将其余班设为备选';break;}
  }
  const base = usable.reduce((s,c)=>s+(c.lock?c.bid:c.min),0);
  if (base>cfg.budget) error='锁定与最低分合计 '+base+' 点，超出预算 '+(base-cfg.budget)+' 点，请调低后再分配。';
  const spent = rows.reduce((s,c)=>s+c.bid,0);
  if (error) return {rows,spent,error,base};
  const alpha = cfg.mode==='favorite'?2:cfg.mode==='custom'?cfg.exponent:1;
  const growth = cfg.mode==='safe'?20:cfg.mode==='custom'?cfg.growth:10;
  const scenarios = [0, null, 20].map(rate=>{
    const weighted = usable.map(c=>{
      const g = rate ?? (cfg.mode==='safe'?20:clamp(growth+(cfg.trend?c.offset:0),0,20));
      const projected = Math.ceil(c.n*(100+g)/100);
      const pressure = projected>0?Math.max(0,1-c.seats/projected):0;
      const weight = Math.pow(c.priority,alpha) * Math.pow(pressure,cfg.mode==='broad'?0.5:1);
      return {...c, g, projected, pressure, weight};
    });
    const {pts,spare} = distribute(weighted,cfg.budget);
    return {pts,spare,weighted};
  });
  usable.forEach((c,i)=>{
    c.points=scenarios.map(s=>s.pts[i]);
    c.suggest=c.points[1];
    c.diff=c.suggest-c.bid;
    c.low=Math.min(...c.points); c.high=Math.max(...c.points);
    const {g,projected,pressure}=scenarios[1].weighted[i];
    Object.assign(c,{g,projected,pressure});
  });
  const spare=scenarios.map(s=>s.spare);
  return {rows,spent,base,error,spare,used:cfg.budget-spare[1],
    alerts:usable.filter(c=>(c.selected || c.bid>0) && Math.abs(c.diff)>=cfg.threshold).length};
}
