function newCourse() {
  return {id:crypto.randomUUID(),name:'',teacher:'',code:'',courseCode:'',lesson:'',group:'',
    count:0,capacity:0,taken:0,combined:false,included:false,bid:0,priority:3,lock:false,
    min:0,max:100,impact:'normal',watch:false,updated:0,history:[]};
}
const deadlineText=t=>t?new Date(t+480*MINUTE).toISOString().slice(0,16):'';
function mountPlanner(scope,example=false) {
  const host=document.createElement('div');
  host.id='ecnu-wish-planner';
  const root=host.attachShadow({mode:'open'});
  const style=document.createElement('style');
  style.textContent=theme;
  root.append(style);
  document.body.append(host);
  const key='ecnu.plan.v1.'+(offline?(example?'demo':'local'):scope?.key||'manual');
  const reader=scope?liveReader(scope):null;
  let closed=false, pending=false, tab='normal', open=offline, lastRefresh=0, saved=true, started=false;
  let dialogIndex=-1, draft=null, catalog=[], matches=[], catalogLoading=false, notice='', failures=0;
  let toastTimer, lastFocus, comparison;
  const lastComparison=new Map();
  const groupReports=new Map(),groupJobs=new WeakMap();
  const groupRequests=new AbortController();
  let cfg={...planDefaults}, courses=[];
  const $=s=>root.querySelector(s);
  function readLocal() {
    try {
      const raw=localStorage.getItem(key);
      if(!raw) {
        if(example) courses=demoSet();
        return;
      }
      const data=JSON.parse(raw);
      if(!Array.isArray(data.courses) || data.courses.some(c=>!Array.isArray(c.history)||typeof c.id!=='string'||validateCourse(c)
        || c.history.some(row=>!Array.isArray(row)||row.length!==3||!row.every(Number.isSafeInteger))
        || typeof c.code!=='string'||typeof c.teacher!=='string'||(c.lesson&&!/^\d+$/.test(c.lesson)))) throw Error();
      cfg={...planDefaults,...data.cfg};
      if(!Number.isInteger(cfg.threshold)||cfg.threshold<1||cfg.threshold>100
        || !Object.hasOwn(modes,cfg.mode) || !Number.isInteger(cfg.budget) || cfg.budget<1 || cfg.budget>100
        || !Number.isFinite(cfg.exponent)||cfg.exponent<0.5||cfg.exponent>3
        || !Number.isInteger(cfg.growth)||cfg.growth<0||cfg.growth>20) cfg={...planDefaults};
      if(!Object.hasOwn(strategies,cfg.plan))cfg.plan='balanced';
      if(!Number.isInteger(cfg.stress)||cfg.stress<0||cfg.stress>30)cfg.stress=10;
      if(!Number.isSafeInteger(cfg.deadline)||cfg.deadline<0||cfg.deadline>253402271940000)cfg.deadline=0;
      courses=data.courses.map(c=>({...c,impact:Object.hasOwn(impacts,c.impact)?c.impact:'normal'}));
    } catch {saved=false;}
  }
  function save(list=courses) {
    try { localStorage.setItem(key,JSON.stringify({cfg,courses:list}));saved=true; }
    catch {saved=false;}
    return saved;
  }
  readLocal();
  // Only prefill a currently active university round on the live selection page.
  // A manual setting, including a deliberately cleared time, always wins.
  function useCalendar(){
    if(!scope || cfg.deadline || cfg.manualDeadline)return;
    const currentRound=calendarRound(Date.now());
    if(currentRound){
      cfg.deadline=currentRound.deadline;
      cfg.calendarLabel=currentRound.name;
    }
  }
  useCalendar();
  const section=document.createElement('section');
  section.className='shell '+(offline?'offline':'live');
  section.setAttribute('aria-label','意愿值助手');
  const launcher=document.createElement('button');
  launcher.className='launcher';launcher.dataset.act='open';launcher.type='button';
  launcher.innerHTML=icon('logo',19)+' 意愿值';
  const overlay=document.createElement('div');
  overlay.className='overlay';overlay.hidden=true;
  const toast=document.createElement('div');
  toast.className='toast';toast.hidden=true;toast.setAttribute('role','status');
  root.append(section,launcher,overlay,toast);
  const say=msg=>{
    toast.textContent=msg;toast.hidden=false;clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>toast.hidden=true,3100);
  };
  const current=()=>plan(courses,cfg);
  function render() {
    if(closed)return;
    launcher.hidden=open;section.hidden=!open;
    if(!open)return;
    const prev=section.scrollTop;
    useCalendar();
    const a=current();
    const tag=offline?(example?'离线示例':'本地清单'):scope?'批次 '+scope.turn:'手动模式';
    const online=courses.filter(c=>c.lesson);
    const review=a.rows.filter(c=>c.failed || c.stale);
    const info=tab==='normal'?'星级代表想上程度，落选影响可单独调整。点课程名看增减 5 点的效果。'+(reader?'点教师名查学校名录。在教务页调分后，请重新读取已选。':'')+'助手不会写回教务系统。':
      tab==='cases'?'点方案名切换。每列独立分配预算，情景得分无法预测实际中选率。':
      '试算只看剩余时间内可能新增的人数。记录不足、过期或增速停滞时，未超额课程默认不追加。点课程名看推算依据。';
    const foot=example?'示例数据可编辑，独立于本地清单。':offline?'手动更新人数后会保留历史，数据仅保存在本浏览器。':
      scope?'仅查询当前批次 · '+(cfg.refresh?'选课页可见时约每 3 分钟更新':'自动刷新已关')+' · 手填课须自行更新':'进入具体选课轮次后会切换至独立的批次清单。';
    const fresh=online.map(c=>c.updated).filter(Boolean);
    section.innerHTML='<div class="inner">'+
      '<div class="between barheader"><div class="brand"><div class="brandicon">'+icon('logo',27)+'</div><div><div class="title"><h1>意愿值助手</h1><span class="tag">'+tag+'</span></div><div class="brandline">华东师大 · 2.4.0 · 只读试算</div></div></div>'+
      '<div class="tools">'+(offline?action('switch',example?'我的清单':'试用示例'):'')+
      (reader?action('read-selected','读取已选','importBtn','title="读取教务页中的已选课程和意愿值" '+(pending?'disabled':''))+
        action('refresh',icon('refresh')+' '+(pending?'更新中':'刷新人数'),'','title="更新已添加的同步课程" '+(pending?'disabled':'')):'')+
      iconBtn('settings','预算与策略','settings','')+action('add',icon('plus')+' 添加课程','primary')+
      (!offline?iconBtn('close','收起助手','close'):'')+'</div></div>'+
      (!saved?note('本地记录无法读写，请检查浏览器存储设置。',true):'')+
      (a.error?note(esc(a.error),true):'')+
      (a.spent>cfg.budget?note('已投记录已超出预算，请核对课程或修改可用预算。',true):'')+
      (review.length?note('以下课程使用旧记录，请先更新人数。'+review.map(c=>esc(c.name)).join('、'),true):'')+
      (a.expired?note('已过设置的截止时间，当前只供复盘。请在设置里核对本轮时间。',true):'')+
      (notice?note(esc(notice),true):'')+
      deadlineBanner(a,cfg)+
      overview(a,cfg)+
      '<div class="between tabsbar"><div class="tabs">'+Object.entries({normal:'分配建议',cases:'方案对比',trends:'人数趋势'}).map(([k,v])=>action('tab',v,tab===k?'active':'','data-tab="'+k+'" aria-pressed="'+(tab===k)+'"')).join('')+
      '</div><div class="status"><span class="dot"></span>'+(pending?'正在同步人数':example?'模拟人数 · 可编辑':fresh.length?'最近同步 '+stamp(Math.max(...fresh)):reader?'可搜索本轮课程':'手动记录')+
      '</div></div>'+
      (!courses.length?'<div class="card empty"><div style="color:var(--accent)">'+icon('chart',40)+'</div><h2>先选一门想上的课</h2><p>'+(reader?'从本轮目录搜索课程，或手动填写人数和容量。':'填入选课人数、容量和偏好，就能比较整份清单的分配建议。')+'</p>'+action('add','添加第一门课','primary')+'</div>':
        (tab==='normal'?riskSummary(a,cfg):'')+
        renderList(a,tab,cfg,groupReports)+'<p class="reason">'+info+'</p>')+
      '<div class="between footer wrap"><span>'+foot+'</span><div class="row">'+(example?action('reset','重置示例','plain'):'')+
      action('help',icon('info')+' 计算说明','link')+'</div></div></div>';
    section.scrollTop=prev;
  }
  function modal(title,html,form='') {
    if(overlay.hidden) lastFocus=root.activeElement;
    overlay.hidden=false;
    overlay.innerHTML='<div role="dialog" aria-modal="true" aria-label="'+esc(title)+'" class="dialog" tabindex="-1">'+
      '<div class="between headrow"><h2>'+esc(title)+'</h2>'+iconBtn('cancel','关闭','close')+'</div>'+
      (form?'<form id="'+form+'">'+html+'</form>':html)+'</div>';
    $('.dialog').focus({preventScroll:true});
  }
  function dismiss(){
    comparison?.abort();
    clearInterval(selectionTimer);selectionPreview=null;
    trial=null;report=null;displayRows=[];editingNames=[];
    overlay.hidden=true; overlay.innerHTML='';draft=null;dialogIndex=-1;
    if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
  }
  const buttons=(ok='保存',extra='')=>'<div class="actions">'+extra+action('cancel','取消')+'<button type="submit" class="primary">'+ok+'</button></div>';
  const field=(label,k,value,type='text',attr='')=>'<label>'+label+'<input name="'+k+'" type="'+type+'" value="'+esc(value)+'" '+attr+'></label>';
  const number=(label,k,value,max=100,min=0,attr='')=>field(label,k,value,'number','required step="1" min="'+min+'" max="'+max+'" '+attr);
  const check=(label,k,selected)=>'<label class="check"><input type="checkbox" name="'+k+'" '+(selected?'checked':'')+'>'+label+'</label>';
  function preferences() {
    modal('预算与策略','<div class="fields">'+number('本轮可用总点数','budget',cfg.budget,100,1)+
      number('调整提醒阈值（点）','threshold',cfg.threshold,100,1)+
      '<label>分配方案<select name="plan">'+choices(strategies,cfg.plan)+'</select></label>'+
      number('已超额课增员压力（%）','stress',cfg.stress,30)+
      '<div class="full">'+field('本轮截止时间（北京时间，选填）','deadline',deadlineText(cfg.deadline),'datetime-local','min="2000-01-01T00:00" max="2099-12-31T23:59"')+'</div>'+
      '<div class="full small">'+(cfg.calendarLabel?'当前按学校春季本科选课通知预填，可按批次修改。':'')+'清空截止时间后，未超额课程默认只观察。增员比例仅用于已超额课程，最后一小时逐渐减到零。清单外已用点数请先从预算扣除。</div>'+
      '<div class="full">'+check('用近 10、30、60 分钟的人数变化试算短期趋势','trend',cfg.trend)+'</div>'+
      '<label class="full">1.1 对照策略<select name="mode" id="strategy">'+choices(modes,cfg.mode)+'</select></label>'+
      '<div class="full fields" id="custom" '+(cfg.mode!=='custom'?'hidden':'')+'>'+number('基础增长比例（%）','growth',cfg.growth,20)+
      field('偏好指数','exponent',cfg.exponent,'number','min="0.5" max="3" step="0.1" required')+'</div>'+
      (reader?'<div class="full">'+check('页面可见时每 3 分钟刷新同步课程','refresh',cfg.refresh)+'</div>':'')+
      '</div>'+buttons('保存设置'),'prefs');
  }
  function detail(index) {
    const c=current().rows[index];
    dialogIndex=index;
    const split=example?demoGroups(c):groupReports.get(c.id);
    const h=c.history, f=c.forecast, test=f?.check;
    modal(c.name,'<div class="between wrap"><span class="muted">'+[teachers(c.teacher),esc(c.code)].filter(Boolean).join(' · ')+'</span>'+stars(c.priority)+'</div>'+
      (c.when?'<p class="hint">'+esc(c.when)+'</p>':'')+compareButton(c)+groupButton(c,split)+groupList(split)+
      note(explain(c,cfg))+
      (c.fullRisk?note('如有 '+c.seats+' 名对手投 100 点，降到 99 点或更低会落选。',true):'')+
      '<div class="row wrap"><span>记录人数 <b>'+c.count+' / '+c.capacity+'</b></span><span>往轮已占 '+c.taken+'</span><span>'+(c.included?'已含自己':'计算时加上自己')+'</span></div>'+
      effectTable(c)+
      '<div class="diagram"><div class="between"><b>人数趋势</b><small>本地 '+h.length+' 条记录</small></div>'+spark(c,index,true)+
      '<div class="between"><small>'+dated(h[0]?.[0])+' · '+(h[0]?.[1]??'—')+' 人</small><small>'+dated(c.updated)+' · '+c.count+' 人</small></div></div>'+
      '<p class="text">近 10 分 '+signed(c.d10)+'　30 分 '+signed(f?.d30)+'　1 小时 '+signed(c.d60)+'　3 小时 '+signed(c.d180)+'</p>'+
      '<p class="hint">'+outlook(c)+(test?' 滚动检验 '+test.samples+' 次，平均绝对误差为趋势 '+test.trend.toFixed(1)+' 人、人数不变 '+test.flat.toFixed(1)+' 人。':' 暂无同时间跨度的对照记录。')+'</p>'+
      '<div class="actions">'+action('cancel','返回')+action('edit','编辑课程','primary')+'</div>');
  }
  function help() {
    modal('计算说明','<div class="stack text">'+
      '<p><b>1　核对人数口径</b><br>本轮名额 = 总容量 − 往轮已占。若显示人数包含往轮已选，请勾选对应选项。尚未预选时，助手会将你自己计入竞争人数。人数为零且没有本轮名额时不追加点数。</p>'+
      '<p><b>2　设置偏好和限制</b><br>权重 = 星级 × 落选影响。可替代、一般、影响后续、优先力保的系数为 1、2、4、6。锁定值、上下限与总预算是硬约束，力保只改变优先级，不能保证入选。</p>'+
      '<p><b>3　模拟同分抽签</b><br>将当前、短期、增员三档人数与四种假设组合。先扣除分数更高者占用的席位，同分含本人均分剩余机会。每门得分为权重乘以该假设下的抽签结果期望。真实投分不可见，假设等权只用于比较。</p>'+
      '<details><summary>展开假设的对手投分分布</summary>'+profiles.map(p=>'<p class="small"><b>'+p.name+'</b>　'+p.bins.map(([x,n])=>x+' 点占 '+n+'%').join('，')+'</p>').join('')+
      '<p class="small">对手共计本轮人数减一。按累计比例四舍五入。压力测试还会逐门假设该竞争课所有对手投满分，其余班采用短期人数与多门均摊。没有使用其他学生的个人数据。</p></details>'+
      '<p><b>4　比较方案</b><br>均衡看 12 组平均得分。稳健比较最坏损失，并列时看对手非零投分上移 5 点（最高 100）的四组压力测试。进取集中保护一门，依次按力保标记、是否已超额、偏好权重、已投、竞争倍数选择，仍相同则按清单顺序。切换 1.1 可查看旧公式。</p>'+
      '<p><b>5　未超额先观察</b><br>已设截止时间，且近 10、30、60 分钟中可比较的最近两段都在增长，才按较慢的增速推算。还需预计超过名额，才考虑每门最多 5 点。原有锁定和最低分优先。旧版 1.1 对照仍展示其原始结果。</p>'+
      '<p><b>6　控制外推范围</b><br>剩余首小时按实际时间估算，之后增速衰减，最多按约两小时的增量试算，变化量上限约为人数的 20%。历史检验满 3 次且不优于人数不变时停用趋势。已超额课另测增员 '+cfg.stress+'%，最后一小时按剩余时间缩小比例。</p>'+
      '<p class="small">同课程代码或同组只给一个班分配，其他班可设为备选。请另外核对课表冲突和选课资格。已投可手动记录或从已选页读取，操作不会提交到学校。</p></div>');
  }
  function edit(index,c=null) {
    dialogIndex=index;
    draft={...(c || courses[index] || newCourse())};
    const v=draft;
    const fresh=index<0;
    const addr=v.lesson?'<div class="small full">同步教学班 · '+esc(v.code)+'　'+esc(v.teacher)+'。请对照教务页确认人数含义，第二轮可在下方填写往轮已占名额。</div>':'';
    const attr=v.lesson?'readonly':'';
    modal(fresh?'添加意愿课程':'编辑课程',(reader&&fresh&&!v.lesson?'<div class="switch">'+action('catalog','搜索本轮')+action('manual','手动录入','chosen')+'</div>':'')+
      '<div class="fields">'+addr+'<div class="full">'+field('课程名称','name',v.name,'text','required maxlength="160" '+attr)+'</div>'+
      (!v.lesson?field('任课教师（选填）','teacher',v.teacher,'text','maxlength="70"')+field('教学班号（选填）','code',v.code,'text','maxlength="70"'):'')+
      number('页面显示人数','count',v.capacity?v.count:'',999999,0,attr)+number('总容量','capacity',v.capacity||'',999999,1,attr)+
      '<div class="full between wrap"><span>个人偏好</span><span id="formStars">'+stars(v.priority,true)+'</span></div>'+
      '<label class="full">落选影响<select name="impact">'+choices(impacts,v.impact||'normal')+'</select></label>'+
      '<small class="full">进取方案优先保一门。若有多门力保，先比较是否已超额，再比较偏好权重。要保持特定分数可锁定已投。</small>'+
      number('已投点数（可为 0）','bid',v.bid)+
      '<div style="align-self:end;padding-bottom:9px">'+check('锁定已投点数','lock',v.lock)+'</div>'+
      check('显示人数已包含我','included',v.included)+check('仅作为备选观察','watch',v.watch)+
      '<div class="full">'+check('本轮已提交选课（含 0 点）','selected',v.selected)+'</div>'+
      '<details class="details" '+(v.taken||v.min>0||v.max!==100||v.group?'open':'')+'><summary>分数上下限、往轮名额与备选分组</summary><div class="fields">'+
      number('最低分','min',v.min,100,0)+number('最高分','max',v.max,100,0)+
      number('往轮已占名额','taken',v.taken,999999)+field('二选一分组（选填）','group',v.group,'text','maxlength="48" placeholder="例如 体育"')+
      '<div class="full">'+check('显示人数包含往轮已选的人','combined',v.combined)+'</div>'+
      '<div class="small full">最低分大于零时，即使未满也会保留。第二轮请核对已占名额。相同分组或同课程只能有一个班参与分配。</div></div></details></div>'+
      '<div id="formError" role="alert"></div>'+buttons(fresh?'加入清单':'保存修改',fresh?'':action('remove','移出清单','plain warn')),'course');
    if(!v.lesson) $('[name="name"]').focus();
  }
  function submitCourse(form) {
    const data=new FormData(form), c={...draft};
    c.impact=data.get('impact');
    for(const k of ['name','teacher','code','group']) if(data.has(k))c[k]=String(data.get(k)).trim();
    for(const k of ['count','capacity','bid','min','max','taken']) c[k]=Number(data.get(k));
    for(const k of ['combined','watch','lock','included','selected']) c[k]=data.has(k);
    const rest=courses.filter(x=>x.id!==c.id);
    let issue=validateCourse(c);
    if(!issue && rest.some(x=>(c.lesson && c.lesson===x.lesson)||(c.code && c.code.toLowerCase()===x.code.toLowerCase()))) issue='这个教学班已在清单中';
    const other=rest.find(x=>conflict(c,x));
    if(!issue && other) issue='与「'+other.name+'」属于同组或同课程。请先将其中一个班设为备选。';
    if(issue) {
      $('#formError').innerHTML=note(esc(issue),true);
      $('#formError').scrollIntoView({block:'nearest'});return;
    }
    if(!c.lesson || !c.updated) addSample(c,Date.now());
    if(c.lesson && !lastRefresh)lastRefresh=c.updated;
    if(dialogIndex<0) courses.push(c); else courses[dialogIndex]=c;
    groupReports.delete(c.id);lastComparison.delete(c.id);
    save(); dismiss(); render(); say('已更新本地清单');
  }
  // Group counts stay in this round's view. Only lesson totals feed the planner.
  async function loadGroups(c,force=false){
    if(groupJobs.has(c))return groupJobs.get(c);
    const cached=groupReports.get(c.id);
    if(!force && cached?.groupTime && Date.now()-cached.groupTime<15000)return cached;
    const job=reader.groupInfo(c,groupRequests.signal).catch(e=>({groups:[],groupWarning:e.message}));
    groupJobs.set(c,job);
    const result=await job;
    groupJobs.delete(c);
    if(!closed && courses.includes(c) && routeInfo(location)?.key===scope.key){
      groupReports.set(c.id,result);
      if(open)render();
    }
    return result;
  }
  async function refreshGroups(){
    if(!reader)return;
    for(const c of courses){
      if(closed || document.hidden || !courses.includes(c))return;
      if(!c.lesson || (selectedGroupNo(c)==null&&!groupReports.get(c.id)?.groups.length))continue;
      const data=await loadGroups(c);
      if(/频繁|登录|权限/.test(data.groupWarning))return;
    }
  }
  async function showGroups(index,force=false){
    const c=courses[index];
    if(!c||closed||(!example&&(!reader||!c.lesson)))return;
    dialogIndex=index;
    modal('分班人数','<p id="loadingGroups" role="status">正在查询「'+esc(c.name)+'」的分班…</p>');
    const marker=$('#loadingGroups');
    const data=example?demoGroups(c):await loadGroups(c,force);
    if(!data || !marker.isConnected || closed || !courses.includes(c) || (reader&&routeInfo(location)?.key!==scope.key))return;
    const mine=data.groups.some(g=>g.mine);
    const missing=c.selected&&data.groups.length&&!mine;
    modal('分班人数','<div class="between wrap"><b>'+esc(c.name)+'</b><small>'+esc(c.code)+'</small></div>'+
      '<div class="between wrap"><span>教学班总人数 <b>'+c.count+' / '+c.capacity+'</b></span><small>清单记录 '+dated(c.updated)+'</small></div>'+
      (data.groups.length?groupList(data):data.groupWarning?'':note('教务排课信息中没有可识别的分班。'))+
      (missing?note('暂时无法确认你所在的组，请按教务课表中的分班号核对。',true):'')+
      (data.groupWarning?note(esc(data.groupWarning),true):'')+
      (data.groups.length?'<p class="hint">意愿值建议按教学班总人数计算。分班的已选人数和上限单独显示。</p>':'')+
      '<div class="actions wrap">'+(reader?action('refresh-groups',icon('refresh')+' 刷新分班'):'')+action('cancel','返回清单','primary')+'</div>');
  }
  // Comparison metadata is separate from the user's course list and bids.
  const teacherKey=key+'.teachers',samplesKey=key+'.observations';
  function storedMap(k){
    try{return new Map(JSON.parse(localStorage.getItem(k)||'[]'));}catch{return new Map();}
  }
  const preferencesByName=storedMap(teacherKey), observations=storedMap(samplesKey);
  let report=null,displayRows=[],viewScroll=0,editingNames=[],trial=null;
  function rememberCounts(rows){
    if(offline)return;
    const now=Date.now();
    for(const r of rows){
      if(!r.lesson||!r.fresh||!r.capacity)continue;
      const samples=comparisonSamples(observations.get(r.lesson),r,now);
      observations.delete(r.lesson);
      observations.set(r.lesson,samples);
    }
    for(const [id,h] of observations){
      if(!Array.isArray(h)||!(h.at(-1)?.[0]>=now-1440*MINUTE)||observations.size>180)observations.delete(id);
    }
    try{localStorage.setItem(samplesKey,JSON.stringify([...observations]));}
    catch{say('比较记录只在本页保留，浏览器存储空间不足');}
  }
  function enrich(r){
    const source=courses.find(c=>sameSection(c,r));
    const recent=r.lesson?observations.get(r.lesson):[];
    const h=[...(source?.history||[]),...(r.history||[]),...(Array.isArray(recent)?recent:[])];
    return {...r,history:comparisonSamples(h,r,Date.now())};
  }
  function renderComparison(restore=false){
    const c=courses[dialogIndex];
    if(!report||!c||closed)return;
    const base=enrich(report.base);
    const sections=report.sections.map(enrich);
    const assessment=assessSections({...report,...compareSections(base,sections)},courses,dialogIndex,cfg,preferencesByName,Date.now());
    displayRows=[assessment.base,...assessment.matches,...assessment.uncertain];
    modal('同课对比',sectionView(assessment,cfg));
    if(restore)$('.dialog').scrollTop=viewScroll;
  }
  async function showComparison(index,force=false){
    const c=courses[index];
    if(!c?.selected||closed)return;
    if(pending){say('正在更新人数，请稍后对比');return;}
    const title='同课对比';
    dialogIndex=index;viewScroll=0;
    if(example){report=demoComparison(c);renderComparison();return;}
    if(!reader)return;
    const last=lastComparison.get(c.id);
    if(last&&sameSection(c,last.base)&&Date.now()-last.time<15000&&(!force||last.forced)){
      report=last;renderComparison();say('15 秒内沿用上次对比');return;
    }
    comparison?.abort();
    comparison=new AbortController();
    const {signal}=comparison;
    modal(title,'<p id="comparing" class="reason" role="status">正在查找本轮同名教学班…</p><div id="partial"></div>');
    const marker=$('#comparing');
    const alive=()=>!closed&&!signal.aborted&&marker.isConnected&&routeInfo(location)?.key===scope.key;
    const progress=text=>{if(alive())marker.textContent=text;};
    const partial=rows=>{if(alive())$('#partial').innerHTML=loadingSections(rows);};
    try{
      if(!catalog.length||force)catalog=await reader.catalog(signal);
      if(!alive())return;
      const data=await reader.compare(c,catalog,signal,progress,{force,partial});
      if(!alive())return;
      report={...data,time:Date.now(),forced:force};
      if(data.base.groups?.length){
        const {groups,groupTime,groupWarning}=data.base;
        groupReports.set(c.id,{groups,groupTime,groupWarning});render();
      }
      rememberCounts([data.base,...data.sections]);
      lastComparison.set(c.id,report);
      renderComparison();
    }catch(e){
      if(alive())modal(title,note(esc(e.message),true)+'<div class="actions">'+action('cancel','返回清单')+action('sections','重新查询','primary')+'</div>');
    }
  }
  async function retrySection(button){
    const r=displayRows[+button.dataset.choice];
    if(!reader||!r?.lesson||!report||overlay.querySelector('[aria-busy=true]'))return;
    viewScroll=$('.dialog').scrollTop;
    comparison?.abort();comparison=new AbortController();
    const {signal}=comparison;
    const item=catalog.find(x=>x.lesson===r.lesson);
    if(!item){say('目录已变化，请重查排课');return;}
    button.disabled=true;button.setAttribute('aria-busy','true');button.textContent='补查中…';
    const valid=()=>!closed&&!signal.aborted&&button.isConnected&&routeInfo(location)?.key===scope.key;
    try{
      const fresh=await reader.inspect(r===displayRows[0]?{...item,...courses[dialogIndex]}:item,signal,true);
      if(!valid())return;
      const old=sameSection(report.base,r)?report.base:report.sections.find(x=>sameSection(x,r));
      if(!old)return;
      const {groups,groupTime,groupWarning}=fresh;
      const merged={...old,teacher:fresh.teacher||old.teacher,groups,groupTime,groupWarning};
      if(old===report.base && groups.length){
        groupReports.set(courses[dialogIndex].id,{groups,groupTime,groupWarning});render();
      }
      if(fresh.when||fresh.schedule)Object.assign(merged,{when:fresh.when,schedule:fresh.schedule,cached:false});
      if(fresh.fresh)Object.assign(merged,{count:fresh.count,observed:fresh.observed,fresh:true});
      if(fresh.capacity)merged.capacity=fresh.capacity;
      if(old===report.base)report.base=merged;
      else report.sections[report.sections.indexOf(old)]=merged;
      rememberCounts([merged]);
      const missing=[report.base,...report.sections].filter(x=>!x.fresh||!x.capacity||!x.schedule?.full).length;
      report.warning=fresh.warning||(missing?missing+' 个班仍有信息待核实':'');
      renderComparison(true);
      say(fresh.warning?'部分数据未更新，已保留原记录':'已补查 '+r.code);
    }catch(e){if(valid())say(e.message);}
    finally{button.disabled=false;button.removeAttribute('aria-busy');button.textContent='补查此班';}
  }
  function showTeachers(row){
    if(!row)return;
    viewScroll=$('.dialog').scrollTop;
    editingNames=teacherNames(row.teacher);
    const teachersForm=editingNames.map((name,i)=>{
      const m=preferencesByName.get(name)||{};
      return '<div class="fields"><h3 class="full">'+esc(name)+'</h3>'+
        '<label>偏好<select name="mode'+i+'">'+choices({neutral:'无特别偏好',favorite:'收藏',avoid:'不考虑'},m.mode||'neutral')+'</select></label>'+
        '<label>个人评分<select name="rating'+i+'">'+choices({0:'未评分',1:'1 星',2:'2 星',3:'3 星',4:'4 星',5:'5 星'},String(m.rating||0))+'</select></label>'+
        '<div class="full">'+field('我的备注','note'+i,m.note||'','text','maxlength="120" placeholder="仅自己可见"')+'</div></div>';
    }).join('');
    modal('教师偏好','<div class="stack">'+teachersForm+'</div><p class="hint">同一轮次按姓名记忆，重名教师共用设置。合授班有一位标记为不考虑，就不会主动推荐该班。备注保存在此浏览器中。</p>'+
      '<div class="actions">'+action('back-sections','返回对比')+'<button class="primary" type="submit">保存偏好</button></div>','teacherForm');
  }
  function saveTeachers(form){
    const data=new FormData(form);
    editingNames.forEach((name,i)=>{
      const mark={mode:data.get('mode'+i),rating:Number(data.get('rating'+i)),note:String(data.get('note'+i)||'').trim().slice(0,120)};
      if(mark.mode==='neutral'&&!mark.rating&&!mark.note)preferencesByName.delete(name);
      else preferencesByName.set(name,mark);
    });
    try{localStorage.setItem(teacherKey,JSON.stringify([...preferencesByName]));}
    catch{say('教师偏好仅本页有效，无法写入本地存储');}
    renderComparison(true);
  }
  function showTrial(target){
    if(!target||target.reason||!target.risk&&!target.needsPrior)return;
    viewScroll=$('.dialog').scrollTop;
    const source=courses[dialogIndex];
    trial={target,base:displayRows[0]};
    const prior=target.prior;
    const side=r=>'<div><b>'+esc(r.teacher||'教师待定')+'</b><small>'+esc(r.code)+' · '+countText(r)+'</small></div>';
    modal('模拟换班','<div class="between wrap"><h3>'+esc(source.name.split('|')[0])+'</h3><span class="tag">仅本地试算</span></div>'+
      '<div class="swapPair">'+side(trial.base)+'<span>→</span>'+side(target)+'</div>'+
      '<div class="between wrap"><label>试算策略 <select id="trialPlan">'+choices(strategies,cfg.plan)+'</select></label>'+
      '<small>不修改清单、已投或实际选课</small></div>'+
      '<details class="trialPrior" '+(target.needsPrior||prior?.taken?'open':'')+'><summary>备选班往轮名额</summary>'+
      '<div class="fields">'+number('往轮已占','priorTaken',target.needsPrior?'':prior?.taken||0,target.capacity)+
      check('已选人数包含往轮','priorCombined',prior?.combined)+'</div></details>'+
      '<div id="trialResult" aria-live="polite"></div><div class="actions">'+action('cancel','关闭试算')+
      action('back-sections','返回同课对比','primary')+'</div>');
    computeTrial();
  }
  function computeTrial(){
    const seats=$('[name=priorTaken]');
    if(!trial||!seats)return;
    const source=courses[dialogIndex];
    const scenario={...cfg,plan:$('#trialPlan').value};
    const prior={taken:seats.valueAsNumber,combined:$('[name=priorCombined]').checked};
    if(!seats.validity.valid){$('#trialResult').innerHTML=note('请填写有效的备选班往轮已占名额。',true);return;}
    const result=simulateSection(courses,dialogIndex,trial.base,trial.target,scenario,Date.now(),prior);
    $('#trialResult').innerHTML=swapTable(result,source,trial.target,scenario);
  }
  let selectionPreview=null,selectionTimer;
  const reloadKey=key+'.reread';
  function reloadSelected(){
    if(!reader || closed || routeInfo(location)?.key!==scope.key)return;
    try{
      sessionStorage.setItem(reloadKey,String(Date.now()));
      location.reload();
    }catch{say('无法自动重读，请手动刷新教务页后再点「读取已选」。');}
  }
  function resumeSelected(){
    if(!reader)return;
    try{
      const at=Number(sessionStorage.getItem(reloadKey));
      if(!at)return;
      sessionStorage.removeItem(reloadKey);
      const navigation=performance.getEntriesByType('navigation')[0];
      const elapsed=Date.now()-at;
      if((navigation && navigation.type!=='reload') || elapsed<0 || elapsed>60000)return;
    }catch{return;}
    open=true;started=true;render();showSelected();
  }
  const reloadButton=()=>action('reload-selected','刷新教务页并重读','link','title="重新加载当前选课页面，未保存的页面输入会丢失"');
  async function showSelected(activate=true) {
    if(!reader||pending||closed)return;
    clearInterval(selectionTimer);selectionPreview=null;
    modal('读取已选课程','<div id="reading" role="status" class="reason">正在读取本轮「已选课程」表格…</div>');
    const marker=$('#reading');
    const alive=()=>!closed && marker.isConnected && scope.key===routeInfo(location)?.key;
    try {
      let snapshot=await readSelection(alive,activate);
      if(!alive() || !snapshot)return;
      marker.textContent='已读取 '+snapshot.records.length+' 门，正在匹配教学班，便于后续更新人数…';
      if(!catalog.length){
        try {catalog=await reader.catalog();} catch { /* The visible selection still works without the catalog. */ }
      }
      if(!alive())return;
      if(!selectionCurrent(snapshot)){
        marker.textContent='教务表格已变化，正在重新读取…';
        snapshot=await readSelection(alive,false);
        if(!alive()||!snapshot)return;
      }
      const items=previewSelection(snapshot.records,catalog,courses);
      const missing=missingSelections(items,courses);
      selectionPreview={items,missing,snapshot};
      const sum=items.reduce((s,r)=>s+r.record.bid,0);
      const noSync=items.filter(x=>!x.update.lesson&&!x.reason).length;
      const html='<div class="between"><b>当前页 '+items.length+' 门</b><span class="tag">已投合计 '+sum+' 点</span></div>'+
        '<div class="between wrap"><small>来自教务「已选课程」表格 · '+stamp(Date.now())+'</small>'+reloadButton()+'</div>'+
        '<p class="hint">只更新助手清单。换班请勾选新班，保留原偏好和分数范围，人数记录按新班计算。</p>'+
        '<div class="selectRows">'+items.map(({record:r,update:u,old,replace,reason},i)=>{
          const desc=[r.code,r.groupNo!=null?'分班 #'+r.groupNo:'',r.teacher,r.status].filter(Boolean).join(' · ');
          const prior=replace||old;
          const change=prior&&prior.bid!==r.bid?prior.bid+' → '+r.bid:r.bid;
          const kind=replace?'换班':old?.watch?'转已选':old?'更新':'新增';
          const check=reason?'disabled':replace||old?.watch?'':'checked';
          const swap=replace?'<small class="warn">替换旧班 '+esc([replace.code,replace.teacher].filter(Boolean).join(' · '))+'</small>':'';
          return '<label class="selectItem"><input type="checkbox" name="selection" value="'+i+'" '+check+'>'+
            '<span class="grow"><b>'+esc(u.name)+'</b><small>'+esc(desc)+'</small>'+swap+(reason?'<small class="warn">'+esc(reason)+'</small>':'')+'</span>'+
            '<span class="importCount">'+(r.groupNo!=null?'总 ':'')+r.count+' / '+r.capacity+'<small>'+(reason?'跳过':kind+(u.lesson?' · 同步':' · 快照'))+'</small></span>'+
            '<b class="importPoints">'+change+' 点</b></label>';
        }).join('')+'</div>'+
        (snapshot.skipped?note('另有 '+snapshot.skipped+' 行状态或数值无法确认，已跳过。',true):'')+
        (noSync?note(noSync+' 门未匹配到课程目录，先保存页面快照。之后可以重新读取。',true):'')+
        (missing.length?'<div class="missing"><b>本页未读到的旧课</b><p class="hint">可能在其他页。确认已退后再勾选，移出本地记录及人数历史。</p>'+
          missing.map((c,i)=>'<label class="check"><input type="checkbox" name="removeSelection" value="'+i+'" '+(c.lock?'disabled':'')+'>'+
            '<span>'+esc([c.name,c.code,c.teacher].filter(Boolean).join(' · '))+' · '+c.bid+' 点'+(c.lock?'（已锁定）':'')+'</span></label>').join('')+'</div>':'')+
        '<div id="selectionError" role="alert"></div><div class="actions wrap">'+action('read-selected','重新读取','link')+action('cancel','取消')+
        action('apply-selected','合并勾选课程','primary',items.every(x=>x.reason)&&missing.every(c=>c.lock)?'disabled':'')+'</div>';
      modal('读取已选课程',html);
      const dialog=$('.dialog');
      let edited=false;
      dialog.addEventListener('change',()=>{edited=true;},{once:true});
      selectionTimer=setInterval(()=>{
        if(!dialog.isConnected || scope.key!==routeInfo(location)?.key){clearInterval(selectionTimer);return;}
        if(selectionCurrent(snapshot))return;
        clearInterval(selectionTimer);
        if(edited)invalidateSelection();
        else showSelected(false);
      },600);
    } catch(e) {
      if(alive())modal('读取已选课程',note(esc(e.message),true)+'<div class="actions wrap">'+reloadButton()+action('cancel','返回')+action('read-selected','重新读取','primary')+'</div>');
    }
  }
  function invalidateSelection(){
    clearInterval(selectionTimer);
    $('#selectionError').innerHTML=note('教务表格已变化，请点「重新读取」核对最新课程。',true);
    $('[data-act="apply-selected"]').disabled=true;
  }
  function applySelected() {
    if(!reader || closed || !selectionPreview || routeInfo(location)?.key!==scope.key)return;
    const {items,missing,snapshot}=selectionPreview;
    if(!selectionCurrent(snapshot))return invalidateSelection();
    const checked=(name,list)=>[...overlay.querySelectorAll('input[name="'+name+'"]:checked:not(:disabled)')].map(e=>list[+e.value]);
    const picked=checked('selection',items);
    const removed=checked('removeSelection',missing);
    const block=message=>{$('#selectionError').innerHTML=note(esc(message),true);};
    if(!picked.length&&!removed.length)return block('请至少勾选一门课。');
    const next=courses.filter(c=>!removed.includes(c));
    const time=Date.now();
    for(const {update,old,replace,reason} of picked) {
      if(reason)return block(reason);
      const c={...(old || newCourse()), ...update};
      if(replace){
        // Keep course preferences, never the previous section's ID, seats or samples.
        for(const k of ['priority','impact','min','max','group'])c[k]=replace[k];
        if(old)next.splice(next.indexOf(old),1);
      }
      const issue=validateCourse(c);
      if(issue)return block(c.name+' · '+issue);
      if(next.some(x=>x!==replace&&conflict(c,x)))return block('同课程只能选一个班，请检查备选分组。');
      addSample(c,time);
      if(replace||old)next[next.indexOf(replace||old)]=c;else next.push(c);
    }
    if(!save(next))return block('本地存储写入失败，请检查可用空间。原清单保持不变。');
    for(const c of courses)if(!next.includes(c)){
      groupReports.delete(c.id);lastComparison.delete(c.id);
    }
    courses=next;
    notice='';tab='normal';lastRefresh=time;
    dismiss();render();say('本地清单已更新 '+picked.length+' 门'+(removed.length?'，移出 '+removed.length+' 门':''));
    refreshGroups();
  }
  async function search() {
    if(!reader){edit(-1);return;}
    dialogIndex=-1;
    modal('添加意愿课程','<div class="switch">'+action('catalog','搜索本轮','chosen')+action('manual','手动录入')+'</div>'+
      '<input id="q" aria-label="搜索课程" placeholder="课程名、教师、教学班号或课程代码" maxlength="100">'+
      '<div id="result" class="list"></div><p class="hint">点「查时间和人数」可先看排课，不会添加课程。同一课程的其他班可作为备选。</p>');
    $('#q').focus();
    if(catalog.length){filter();return;}
    if(catalogLoading){$('#result').textContent='正在读取本轮目录…';return;}
    catalogLoading=true;
    $('#result').textContent='正在读取本轮目录…';
    try {
      catalog=await reader.catalog();
      if(!closed && $('#result'))filter();
    } catch(e) {
      if(!closed && $('#result'))$('#result').innerHTML=note(esc(e.message)+'。可切换到手动录入。',true)+action('catalog','重新加载');
    } finally {catalogLoading=false;}
  }
  function filter() {
    const parts=$('#q').value.trim().toLowerCase().split(/\s+/);
    matches=catalog.filter(c=>{const str=[c.name,c.teacher,c.code,c.courseCode].join(' ').toLowerCase();return parts.every(p=>str.includes(p));});
    $('#result').innerHTML='<div class="results small">'+(matches.length?'找到 '+matches.length+' 个班'+(matches.length>30?'，显示前 30 个，请细化关键词':''):'没有匹配项，请换个关键词或手动录入')+'</div>'+
      matches.slice(0,30).map((c,i)=>{
        const done=courses.some(x=>x.lesson===c.lesson);
        return '<div class="result"><div class="grow"><b>'+esc(c.name)+'</b><div class="small">'+[teachers(c.teacher),esc(c.code||c.courseCode)].filter(Boolean).join(' · ')+'</div>'+
          '<div class="inspect small">'+action('inspect','查时间和人数','link','data-pick="'+i+'"')+'</div></div>'+
          action('pick',done?'已添加':'添加','','data-pick="'+i+'" '+(done?'disabled':''))+'</div>';
      }).join('');
  }
  async function inspectCourse(button){
    if(!reader||closed)return;
    const item=matches[Number(button.dataset.pick)];
    const box=button.parentElement;
    if(!item||!box||box.closest('.list')?.querySelector('[aria-busy=true]'))return;
    comparison?.abort();
    comparison=new AbortController();
    const {signal}=comparison;
    box.setAttribute('aria-busy','true');
    box.textContent='查询中…';
    try{
      const row=await reader.inspect(item,signal);
      if(box.isConnected&&!signal.aborted)box.innerHTML=(row.groups.length?'教学班总人数 / 容量　':'已选 / 容量　')+countText(row)+'<br>'+
        (esc(row.when)||'教务暂未返回上课时间')+groupList(row)+(row.warning?'<br>'+esc(row.warning):'');
    }catch(e){
      if(box.isConnected&&!signal.aborted)box.textContent=e.message;
    }finally{box.removeAttribute('aria-busy');}
  }
  async function pick(button) {
    if(!reader || pending) {say('请等待本次查询结束');return;}
    const obj=matches[Number(button.dataset.pick)];
    button.disabled=true;button.textContent='查询中';
    try {
      const stats=await reader.count(obj.lesson);
      if(closed||!button.isConnected)return;
      const c={...newCourse(),...obj,...stats};
      c.watch=courses.some(x=>conflict(c,x));addSample(c,Date.now());edit(-1,c);
    } catch(e) {
      if(!closed&&button.isConnected){button.disabled=false;button.textContent='重试';say(e.message);}
    }
  }
  async function update(manual=false) {
    if(!reader||pending||closed)return;
    if(!courses.some(c=>c.lesson)){if(manual)say('先从本轮目录添加课程，手填课程需自行更新');return;}
    if(Date.now()-lastRefresh<15000){if(manual)say('刚刚更新过，请稍后再试');return;}
    if(!overlay.hidden || document.hidden)return;
    pending=true;render();refreshGroups();
    let refreshed=0;
    try {
      notice='';
      for(const c of [...courses]) {
        if(!c.lesson)continue;
        if(closed || document.hidden || !overlay.hidden || !courses.includes(c))break;
        try {
          const stats=await reader.count(c.lesson);
          if(closed || !courses.includes(c))break;
          const issue=validateCourse({...c,...stats});
          if(issue)throw new Error('容量或人数有变动，请核对往轮名额');
          Object.assign(c,stats);addSample(c,Date.now());save();refreshed++;
        } catch(e) {
          if(closed)return;
          c.failed=true;notice=e.message+'。本次已更新 '+refreshed+' 门，其余沿用原记录。';save();break;
        }
        await new Promise(r=>setTimeout(r,400));
      }
      failures=notice?Math.min(failures+1,4):0;
    } finally {
      lastRefresh=Date.now();pending=false;render();
      if(manual&&!notice&&!closed)say('本次已更新 '+refreshed+' 门同步课程');
    }
  }
  root.addEventListener('input',event=>{
    const el=event.target;
    if(el.id==='q'&&!catalogLoading){comparison?.abort();filter();}
    if(el.name==='priorTaken')computeTrial();
    if(el.name==='bid') $('[name=included]').checked=Number(el.value)>0 || $('[name=selected]').checked;
    if(el.name==='selected' && el.checked)$('[name=included]').checked=true;
  });
  root.addEventListener('change',event=>{
    const el=event.target;
    if(el.id==='strategy')$('#custom').hidden=el.value!=='custom';
    if(el.id==='trialPlan'||el.name==='priorCombined')computeTrial();
    if(el.id==='mode') {
      cfg.plan=el.value;save();render();
    }
  });
  root.addEventListener('submit',event=>{
    event.preventDefault();event.stopPropagation();
    if(event.target.id==='course')submitCourse(event.target);
    if(event.target.id==='teacherForm')saveTeachers(event.target);
    if(event.target.id==='prefs'){
      const data=new FormData(event.target);
      const deadline=data.get('deadline')?Date.parse(data.get('deadline')+'+08:00'):0;
      if(deadline!==cfg.deadline){cfg.manualDeadline=true;cfg.calendarLabel='';}
      cfg={...cfg,mode:data.get('mode'),plan:data.get('plan'),stress:Number(data.get('stress')),deadline,
        budget:Number(data.get('budget')),threshold:Number(data.get('threshold')),
        growth:Number(data.get('growth')),exponent:Number(data.get('exponent')),trend:data.has('trend'),refresh:data.has('refresh')};
      dismiss();save();render();
    }
  });
  root.addEventListener('keydown',event=>{
    event.stopPropagation();
    if(event.key==='Escape') {
      if(!overlay.hidden) dismiss();else if(!offline){open=false;render();}
    } else if(event.key==='Tab'&&!overlay.hidden) {
      const items=Array.from(overlay.querySelectorAll('button,input,select,summary,a[href]')).filter(e=>!e.disabled&&e.getClientRects().length);
      if(event.shiftKey&&root.activeElement===items[0]){event.preventDefault();items.at(-1)?.focus();}
      else if(!event.shiftKey&&root.activeElement===items.at(-1)){event.preventDefault();items[0]?.focus();}
    }
  });
  root.addEventListener('click',event=>{
    event.stopPropagation();
    const b=event.target.closest('button[data-act]');
    if(!b)return;
    const grid=b.closest('[data-index]');
    const index=grid?Number(grid.dataset.index):dialogIndex;
    switch(b.dataset.act) {
      case 'open':open=true;started=true;render();if(cfg.refresh && Date.now()-lastRefresh>3*MINUTE*2**failures)update();break;
      case 'close':open=false;render();break;
      case 'tab':tab=b.dataset.tab;render();break;
      case 'choose':cfg.plan=b.dataset.plan;save();render();break;
      case 'settings':preferences();break;
      case 'cancel':dismiss();break;
      case 'help':help();break;
      case 'add':case 'catalog':search();break;
      case 'read-selected':showSelected();break;
      case 'reload-selected':reloadSelected();break;
      case 'apply-selected':applySelected();break;
      case 'manual':edit(-1);break;
      case 'pick':pick(b);break;
      case 'inspect':inspectCourse(b);break;
      case 'edit':if(!pending)edit(index);else say('正在更新，请稍后编辑');break;
      case 'detail':detail(index);break;
      case 'groups':showGroups(index);break;
      case 'refresh-groups':showGroups(index,true);break;
      case 'sections':showComparison(index);break;
      case 'reload-times':showComparison(index,true);break;
      case 'retry-section':retrySection(b);break;
      case 'teacher-settings':showTeachers(displayRows[+b.dataset.choice]);break;
      case 'simulate':showTrial(displayRows[+b.dataset.choice]);break;
      case 'back-sections':trial=null;renderComparison(true);break;
      case 'star':
        courses[index].priority=Number(b.dataset.value);save();render();
        if(!overlay.hidden)detail(index);
        break;
      case 'form-star':
        draft.priority=Number(b.dataset.value);
        $('#formStars').innerHTML=stars(draft.priority,true);break;
      case 'remove':
        modal('移出清单','<p>移出「'+esc(courses[index].name)+'」及其本地人数记录？不会在教务系统退课。</p><div class="actions">'+action('cancel','取消')+action('confirm-remove','确认移出','primary')+'</div>');
        break;
      case 'confirm-remove':courses.splice(index,1);save();dismiss();render();break;
      case 'refresh':update(true);break;
      case 'reset':if(example){courses=demoSet();cfg={...planDefaults};save();render();say('已恢复模拟数据');}break;
      case 'switch':if(offline){stop();mountPlanner(null,!example);}break;
    }
  });
  const timer=offline?null:setInterval(()=>{
    if(closed||document.hidden||!overlay.hidden||!started)return;
    if(cfg.refresh && reader && Date.now()-lastRefresh >= 3*MINUTE*2**failures)update();
    else if(!root.activeElement?.matches('select') && !pending)render();
  },30000);
  function stop() {
    closed=true;comparison?.abort();groupRequests.abort();clearTimeout(toastTimer);clearInterval(timer);clearInterval(selectionTimer);host.remove();
  }
  render();
  resumeSelected();
  return stop;
}
