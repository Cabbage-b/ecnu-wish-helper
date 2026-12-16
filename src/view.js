const colors = ['#12816e','#5279bb','#da8846','#9571bf','#44a9b6','#bc5b78','#98a64f'];
const icons = {
  logo:'<path d="M4 19V9m6 10V5m6 14v-7"/><path d="m14 6 2 2 5-5"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  settings:'<path d="M4 7h5m4 0h7M4 17h9m4 0h3"/><circle cx="11" cy="7" r="2.2"/><circle cx="15" cy="17" r="2.2"/>',
  refresh:'<path d="M20 11a8 8 0 1 0-2 6m2-12v6h-6"/>',
  edit:'<path d="m14 6 4 4M5 15 16 4a2.8 2.8 0 0 1 4 4L9 19l-5 1z"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.2"/>',
  chart:'<path d="M3 4v16h18M6 15l4-5 4 3 6-8"/>'
};
function icon(name,size=16) {
  return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';
}
const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const signed=x=>x==null?'—':(x>0?'+':'')+x;
const color=i=>colors[i%colors.length];
const stamp=t=>t?new Date(t).toLocaleTimeString('zh-CN',{hour12:false,hour:'2-digit',minute:'2-digit'}):'—';
const dated=t=>t?new Date(t).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}):'—';
const action=(name,text,cls='',extra='')=>'<button type="button" data-act="'+name+'" class="'+cls+'" '+extra+'>'+text+'</button>';
const iconBtn=(name,label,svg,cls='plain')=>action(name,icon(svg,17),'icon '+cls,'aria-label="'+esc(label)+'" title="'+esc(label)+'"');
const choices=(dict,val)=>Object.entries(dict).map(([k,v])=>'<option value="'+k+'" '+(k===val?'selected':'')+'>'+v+'</option>').join('');
const note=(msg,warn=false)=>'<div class="note '+(warn?'notice':'')+'">'+msg+'</div>';
const preferencesText=['','不太想上','随缘','有兴趣','很想上','最想上'];
function stars(value,editing=false) {
  return '<span class="preference"><span class="stars" aria-label="偏好 '+value+' 星">'+[1,2,3,4,5].map(n=>
    action(editing?'form-star':'star','★',n<=value?'on':'','title="'+n+' 星 · '+preferencesText[n]+'" aria-label="'+n+' 星" data-value="'+n+'" aria-pressed="'+(n===value)+'"')).join('')+
    '</span><span class="starLabel" aria-live="polite">'+value+' 星 · '+preferencesText[value]+'</span></span>';
}
function teachers(value){
  return teacherNames(value).map(name=>{
    const href=offline?'':facultyLink(name);
    return href?'<a class="teacher" href="'+esc(href)+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" title="到华东师大教师名录查看 '+esc(name)+'">'+esc(name)+'</a>':esc(name);
  }).join('、');
}
function compareButton(c){
  return c.selected && (offline?c.id.startsWith('sample'):!!routeInfo(location))
    ?action('sections','同课对比','compareBtn','title="对比同名且时间相同的其他教学班"'):'';
}
function countText(r){
  const hasCount=Number.isInteger(r.count),hasCapacity=r.capacity>0;
  return !hasCount&&!hasCapacity?'人数待核实':(hasCount?'<b>'+r.count+'</b>':'—')+' / '+(hasCapacity?r.capacity:'—');
}
function groupList(report){
  if(!report?.groups?.length)return '';
  const rows=report.groups.map(g=>{
    const gap=g.count==null||g.capacity==null?null:g.capacity-g.count;
    const status=gap==null?'待核实':gap>0?'余 '+gap:gap===0?'满员':'超 '+(-gap);
    const level=gap==null?'':gap>0?'down':gap===0?'high':'up';
    return '<div class="groupRow'+(g.mine?' myGroup':'')+'"><div><b>#'+g.no+'</b>'+
      (g.mine?' <span class="pill down">我的分班</span>':'')+'</div>'+
      '<strong>'+(g.count??'—')+' / '+(g.capacity??'—')+'</strong>'+
      '<span class="pill '+level+'">'+status+'</span>'+
      (g.when?'<small>'+esc(g.when)+'</small>':'')+'</div>';
  }).join('');
  return '<div class="full groupList"><div class="between wrap"><b>分班人数 / 上限</b><small>'+
    (offline?'模拟数据':report.groupTime?stamp(report.groupTime):'待更新')+'</small></div>'+rows+'</div>';
}
function groupButton(c,report){
  const available=offline?report:c.lesson;
  return available?action('groups','分班人数','compareBtn'):'';
}
function groupSummary(c,report){
  if(!report && (offline||!c.lesson))return '';
  const mine=report?.groups?.find(g=>g.mine);
  const no=mine?.no??(offline?null:selectedGroupNo(c));
  if(no==null)return report?.groups?.length?'<small>'+report.groups.length+' 个分班</small>':'';
  const label=mine?(mine.count??'—')+' / '+(mine.capacity??'—'):report?'待核实':'查分班';
  const old=report?.groupTime && Date.now()-report.groupTime>10*MINUTE;
  return action('groups','#'+esc(no)+' · '+label+(old?'（旧）':''),'groupSummary link');
}
function spark(c,i,large=false) {
  const h=c.history||[];
  if(h.length<2) return '<small>等待更多记录</small>';
  const w=large?420:87,ht=large?90:25;
  const lo=Math.min(...h.map(p=>p[1])),hi=Math.max(...h.map(p=>p[1]));
  const duration=Math.max(1,h.at(-1)[0]-h[0][0]);
  const coords=h.filter((p,k)=>k%Math.ceil(h.length/w)===0 || k===h.length-1).map(([t,v])=>{
    const x=2+(t-h[0][0])/duration*(w-4);
    const y=hi===lo?ht/2:3+(hi-v)/(hi-lo)*(ht-6);
    return x.toFixed(2)+','+y.toFixed(2);
  });
  return '<svg class="'+(large?'plot':'spark')+'" role="img" aria-label="人数从 '+h[0][1]+' 到 '+c.count+'" viewBox="0 0 '+w+' '+ht+'" width="'+w+'" height="'+ht+'" preserveAspectRatio="none">'+
    '<polygon fill="'+color(i)+'" opacity=".09" points="2,'+ht+' '+coords.join(' ')+' '+(w-2)+','+ht+'"/>'+
    '<polyline fill="none" stroke="'+color(i)+'" stroke-linejoin="round" stroke-width="'+(large?2.5:1.8)+'" points="'+coords.join(' ')+'"/></svg>';
}
const objectives={
  balanced:'兼顾多门，优先提高整张清单的平均得分。',
  cautious:'尽量降低最大损失。并列时，优先选对手多投 5 点后表现更好的方案。',
  focus:'集中保护一门，再分配余分。',
  legacy:'仅供对照。旧版使用固定增员假设，不适用新版未超额优先零投的规则。'
};
function duration(m){
  const t=Math.ceil(m);
  if(t<=0)return '已截止';
  return ((t>=60?Math.floor(t/60)+' 小时 ':'')+(t%60?t%60+' 分钟':'')).trim();
}
function deadlineBanner(a,cfg){
  const left=cfg.deadline-Date.now();
  const label=cfg.deadline?(cfg.calendarLabel?'校历预填 · '+esc(cfg.calendarLabel)+'　':'')+
    deadlineText(cfg.deadline).slice(5).replace('T',' ')+' 截止（北京时间）':'设置本轮截止时间';
  const timing=!cfg.deadline?'未设置时，未超额课先不投':left<=0?'已截止':'剩余 '+duration(left/60000);
  const watching=a.rows.filter(r=>r.forecast?.under && !r.watch && r.seats && !r.lock && !r.min);
  const rising=watching.filter(r=>r.forecast.risk).length;
  const extra=cfg.plan==='legacy'?'旧版对照':!cfg.trend?'趋势已关闭':
    !watching.length?'':watching.length+' 门未超额，'+(rising?rising+' 门有超额风险':'暂不预投');
  return '<div class="deadline">'+action('settings',label,'link')+'<span>'+timing+'</span>'+
    (extra?'<span class="watchText">'+extra+'</span>':'')+'</div>';
}
function courseStatus(c,cfg){
  if(cfg.plan==='legacy')return '旧策略';
  if(c.lock)return '已锁定';
  if(c.forecast?.under){
    if(c.min>0 && c.suggest===c.min)return '最低分';
    if(c.max===0)return '上限为 0';
    if(c.forecast.risk)return c.suggest?'趋势预投':'观察中';
    return '先不投';
  }
  if(c.top && cfg.plan==='focus')return '优先保护';
  return c.low===c.high?'本课一致':c.low+' – '+c.high;
}
function leadText(a){
  const lead=a.rows.find(c=>c.top);
  if(!lead)return '暂无可追加的竞争课。';
  return '进取首选「'+esc(lead.name)+'」。';
}
function gateText(c){
  const f=c.forecast;
  if(!f?.under)return '';
  const pace=f.rate>0 && f.remaining>0?
    '若近期较慢增速持续，约 '+duration(f.minutesToOverflow)+'后超额。距截止还剩 '+duration(f.remaining)+'。'+
    '考虑增速衰减后，压力情景新增 '+(f.projected-c.n)+' 人。':'';
  const cap=c.min>0 && c.min===c.autoMax?'保留最低分 '+c.min+' 点。':
    c.max===0?'最高分设为 0。':f.risk?'预投上限 '+c.autoMax+' 点。':'暂不预投。';
  return f.gate+'。'+pace+cap;
}
function outlook(c){
  const f=c.forecast;
  if(!f)return '';
  const label=f.reason?'按现有人数':('约 '+Math.max(1,Math.round(f.horizon))+' 分钟后');
  return label+' '+f.estimate+' 人'+(f.reason?'（'+f.reason+'）':'')+'，压力情景 '+f.stress+' 人。'+
    (f.levels[1]!==f.estimate?'按更保守的增速与剩余时间校正后，短期计分采用 '+f.levels[1]+' 人。':'');
}
function pressureText(c){
  const d=c.n-c.seats;
  return d>0?'超额 '+d+' 人':d===0?'刚好满员':'再增 '+(1-d)+' 人才超额';
}
function explain(c,cfg) {
  if(c.watch) return '这个班仅作备选，人数仍会记录，暂不分配点数。';
  if(!c.seats) return '本轮可分配名额为零，暂不分配。';
  if(c.suggest==null) return '请先解决清单中的预算或人数问题。';
  if(c.lock) return '已锁定 '+c.bid+' 点，其他课程只能使用剩余预算。';
  const prefix='按 '+c.n+' 人竞争 '+c.seats+' 个名额估算，';
  const what=cfg.plan==='legacy'?'旧算法用增长 '+c.g+'% 的 '+c.projected+' 人试算。':
    gateText(c)+'落选影响为「'+impacts[c.impact]+'」，权重 '+c.value+'。'+
    (cfg.plan==='focus'&&c.top?'本次优先争取这门课。':'');
  return prefix+pressureText(c)+'。'+what+strategies[cfg.plan]+'方案分配 '+c.suggest+' 点。'+
    (c.suggest===c.max?'已达上限。':c.suggest===c.min?'已达下限。':'');
}
function riskSummary(a,cfg){
  if(a.error || !a.rows.length)return '';
  const atRisk=a.rows.filter(c=>c.fullRisk);
  const same=a.rows.every(c=>c.low===c.high);
  const flexible=a.rows.filter(c=>c.autoMax>c.min && c.suggest!=null && !c.lock);
  const whySame=!flexible.length?'没有可追加的竞争课':flexible.length===1?'只有一门可追加':
    a.base===cfg.budget?'预算已由锁定与最低分占满':'这组条件下各方案恰好选中同一分配';
  const compare=a.losses==null?'已投记录不符合当前预算或上下限，暂不作得分对照。':
    '与已投相比，'+a.scenarios.length+' 组假设中有 '+a.losses+' 组得分更低。';
  const extra=cfg.plan==='cautious'&&!a.exact?'搜索已达上限，展示已比较方案中损失最小的一套。':'';
  return '<div class="caption">'+objectives[cfg.plan]+(cfg.plan==='focus'?leadText(a):'')+extra+' '+compare+' 投分分布是假设，无法推算真实中选率。'+
    (same?' 三案相同，'+whySame+'。':'')+'</div>'+
    (atRisk.length?note('<b>降满分有风险</b>　'+atRisk.map(c=>esc(c.name)+'（100 → '+c.suggest+'）').join('、')+
      '。若满分对手已占满名额，降到 99 点也会落选。若不能接受，可在编辑中锁定已投。',true):'');
}
function effectTable(c){
  if(!c.marginal)return '';
  const {less,more}=c.marginal;
  const n=c.forecast.levels[1];
  const swap=v=>{
    if(v.reason)return '';
    if(v.bid>c.autoMax && c.forecast.under)return '<small>仅试算，超过新版预投上限。</small>';
    if(!v.swap)return '<small>需至少两门课一起让分。</small>';
    const {other,otherDelta,mean,worst}=v.swap;
    const label=other?esc(other)+' '+signed(otherDelta)+' 点':v.bid>c.suggest?'使用余分':'余分留用';
    return '<small>'+label+'<br>整表均分变化 '+signed(Number(mean.toFixed(2)))+
      (worst<0?'，最多损失 '+Number((-worst).toFixed(2)):'，无情景失分')+'</small>';
  };
  const headline=(v,label)=>'<div><b>'+label+'</b><small>'+(v.reason?v.reason:
    v.changed+' / 12 组单门结果变化')+'</small>'+swap(v)+'</div>';
  const cells=[less,{bid:c.suggest},more];
  const show=(p,v)=>{
    if(v.reason)return '<span class="muted">—</span>';
    const {above,tied,p:result}=lottery(n,c.seats,p,v.bid);
    return '<span>'+(result===1?'入选':result===0?'落选':(c.seats-above)+' / '+(tied+1))+'</span>';
  };
  return '<div class="effect"><div class="between wrap"><h3>单门增减 5 点</h3><small>以方案的 '+c.suggest+' 点为基准</small></div>'+
    '<div class="effectPair">'+headline(less,'少投 5 点')+headline(more,'多投 5 点')+'</div>'+
    '<div class="miniTable"><div class="miniRow"><b>假设 · '+n+' 人</b>'+cells.map(v=>'<b>'+(v.reason?'不可调':v.bid+' 点')+'</b>').join('')+'</div>'+
    profiles.map(p=>'<div class="miniRow"><span>'+p.name+'</span>'+cells.map(v=>show(p,v)).join('')+'</div>').join('')+'</div>'+
    '<p class="hint">表内按计分采用的短期人数试算，抽签显示为剩余名额 / 同分人数。上方最多联动另一门，展示 12 组均分最高的调法。最大损失还计入对手加分与满分压力。模拟结果不代表真实中选率。</p></div>';
}
function comparePlans(a,cfg) {
  if(a.error)return '';
  const unit=a.scale;
  const row=(key,p,title)=>{
    const selected=key===cfg.plan;
    const label=key?action('choose',title,'link','data-plan="'+key+'" aria-pressed="'+selected+'"'):title;
    return '<div class="compareRow '+(selected?'picked':'')+'"><span>'+label+'</span><span>'+p.used+' 点</span>'+
      '<span>'+(p.mean/a.regular/unit).toFixed(2)+'</span><span>'+(p.guard/profiles.length/unit).toFixed(2)+'</span><span>'+(p.regret/unit).toFixed(2)+'</span>'+
      '<span>'+(p.regret?esc(a.scenarios[p.worst]):'无损失')+'</span></div>';
  };
  return '<div class="caption">均衡看平均得分，稳健看最大损失和对手加分后的表现。'+leadText(a)+' 可在偏好下选择「优先力保」指定首选。</div>'+
    '<div class="card comparison"><div class="compareRow small"><span>方案</span><span>已分配</span><span>平均得分</span><span>对手加 5 后</span><span>最大损失</span><span>损失最大的一种假设</span></div>'+
    (a.baseline?row('',a.baseline,'已投'):'')+
    Object.keys(strategies).map(k=>row(k,a.plans[k],strategies[k])).join('')+'</div>'+
    '<p class="reason">得分满分 '+a.totalValue+'。对手加 5 后一列模拟非零投分上移 5 点，最高 100 点。最大损失越低越好。'+
    (a.exact?'稳健方案已在预投限制和所列假设内求得最小最大损失。':'稳健搜索达到上限，仅为已搜索方案中的最佳结果。')+
    (a.baseline?'':' 已投不符合当前约束，未计入比较。')+'</p>';
}
function legacyCases(a,cfg) {
  if(a.error)return '';
  return '<details class="legacyCases"><summary>查看 1.1 原算法的三档人数试算 · '+modes[cfg.mode]+'</summary>'+
    '<div class="miniTable"><div class="miniRow"><b>课程</b><b>不增长</b><b>旧策略</b><b>增长 20%</b></div>'+
    a.rows.filter(c=>c.legacyPoints).map(r=>'<div class="miniRow"><span>'+esc(r.name)+'</span>'+r.legacyPoints.map(x=>'<span>'+x+'</span>').join('')+'</div>').join('')+'</div></details>';
}
const headings={
  normal:['课程 / 教学班','偏好及影响','人数 / 容量','近 1 小时','已投','方案','差额',''],
  cases:['课程 / 教学班','已投','稳健','均衡','进取','1.1 对照',''],
  trends:['课程 / 教学班','人数 / 容量','近 10 分钟','近 30 分钟','近 1 小时','短期人数 / 依据','']
};
function renderList(a,tab,cfg,groupReports) {
  const labels=headings[tab];
  const head='<div class="grid head '+tab+'">'+labels.map(l=>'<span>'+l+'</span>').join('')+'</div>';
  const body=a.rows.map((c,i)=>{
    const report=offline?demoGroups(c):groupReports.get(c.id);
    const subgroup=groupSummary(c,report);
    const cell=(n,html)=>'<div class="cell" data-label="'+labels[n]+'">'+html+'</div>';
    const label=[teachers(c.teacher),esc(c.code)].filter(Boolean).join(' · ');
    const tag=c.watch?'备选':!c.seats?'无名额':c.lock?'锁定':c.failed?'刷新失败':c.stale?'旧记录':'';
    const name='<div class="name"><span class="dot" style="background:'+color(i)+'"></span><div class="grow">'+
      action('detail',esc(c.name),'link')+(tag?' <span class="pill '+(c.stale?'high':'')+'">'+tag+'</span>':'')+
      '<small>'+label+(label?' · ':'')+(c.id.startsWith('sample')?'示例':c.selected?(c.lesson?'已选 · 同步':'已选 · 快照'):c.lesson?'同步':'手填')+'</small>'+compareButton(c)+groupButton(c,report)+'</div></div>';
    const ratio=c.ratio==null?'—':c.ratio.toFixed(2)+' 倍';
    const numbers=(subgroup?'总 ':'')+'<b>'+c.count+'</b> <span class="muted">/ '+c.capacity+'</span>'+subgroup+'<small title="按参与本轮的人数与实际名额计算"><span class="pill '+(c.ratio>=1.5?'up':c.ratio>1?'high':'down')+'">'+ratio+'</span>'+(c.taken?' 余 '+c.seats:'')+'</small>';
    const edit=iconBtn('edit','编辑 '+c.name,'edit');
    let cols='';
    if(tab==='normal') {
      const diff=c.suggest==null?'—':c.lock?icon('lock',15):c.bid===0&&!c.selected?'<span class="pill">未投</span>':
        c.diff===0?'<small>不变</small>':'<span class="change '+(Math.abs(c.diff)>=cfg.threshold?(c.diff>0?'plus':'minus'):'')+'">'+signed(c.diff)+'</span>';
      cols=cell(1,stars(c.priority)+'<small>落选影响 · '+action('edit',impacts[c.impact]||'一般','impact')+'</small>')+cell(2,numbers)+cell(3,spark(c,i)+'<small>'+signed(c.d60)+(c.d60!=null?' 人':'')+'</small>')+
        cell(4,action('edit',String(c.bid),'plain','title="修改已投记录"'))+
        cell(5,'<b class="big">'+(c.suggest??'—')+'</b>'+(c.suggest!=null?'<small>'+courseStatus(c,cfg)+'</small>':''))+cell(6,diff);
    } else if(tab==='cases') {
      cols=cell(1,String(c.bid))+['cautious','balanced','focus','legacy'].map((k,j)=>cell(j+2,
        '<b class="'+(k===cfg.plan?'big':'')+'">'+((j===3?c.legacy:c.points?.[j])??'—')+'</b>')).join('');
    } else {
      const f=c.forecast;
      cols=cell(1,numbers)+[c.d10,f?.d30,c.d60].map((d,k)=>cell(k+2,'<b>'+signed(d)+'</b>')).join('')+
        cell(5,(f?'<b>'+f.levels[1]+' 人</b><small>'+(f.under?f.gate:f.reason||'约 '+Math.max(1,Math.round(f.horizon))+' 分钟后')+'</small>':'')+'<small>'+dated(c.updated)+'</small>');
    }
    return '<div class="grid '+tab+'" data-index="'+i+'">'+name+cols+edit+'</div>';
  }).join('');
  const footer=tab==='cases'&&!a.error?'<div class="grid cases footrow"><b>各方案合计</b><b>已投 '+a.spent+'</b>'+['cautious','balanced','focus','legacy'].map(k=>'<b>'+strategies[k]+' '+a.plans[k].used+'</b>').join('')+'</div>':'';
  return (tab==='cases'?comparePlans(a,cfg):'')+'<div class="card">'+head+body+footer+'</div>'+(tab==='cases'?legacyCases(a,cfg):'');
}
function overview(a,cfg) {
  const meter=a.rows.map((c,i)=>c.suggest?'<i style="background:'+color(i)+';width:'+(c.suggest/cfg.budget*100)+'%" title="'+esc(c.name)+' · '+c.suggest+' 点"></i>':'').join('');
  const budget=a.error?'需检查':a.used;
  const count=a.rows.filter(c=>!c.watch).length;
  return '<div class="overview">'+
    '<div class="metric"><span class="muted">方案分配</span><div class="between"><div class="num">'+budget+'<small> / '+cfg.budget+' 点</small></div><small>'+(a.spare!=null?'留用 '+a.spare+' 点':'')+'</small></div><div class="meter">'+meter+'</div></div>'+
    '<div class="metric"><span class="muted">意愿课程</span><div class="num">'+count+'<small> 门</small></div><small>另有 '+(a.rows.length-count)+' 门备选</small></div>'+
    '<div class="metric"><span class="muted">值得复核</span><div class="num">'+(a.expired||a.uncertain?'—':a.alerts??'—')+'<small> 门</small></div><small>已投合计 '+a.spent+' 点</small></div>'+
    '<div class="metric"><label class="muted">分配方案<select id="mode">'+choices(strategies,cfg.plan)+'</select></label></div></div>';
}
