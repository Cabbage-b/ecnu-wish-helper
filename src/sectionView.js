function loadingSections(rows){
  return '<div class="card partialList">'+rows.map((r,i)=>
    '<div class="partialItem"><span><b>'+esc(r.teacher||'教师待定')+'</b> '+(i?'':'<span class="pill">当前班</span>')+
    '<small>'+esc(r.code)+' · '+(esc(r.when)||'正在查时间…')+'</small></span><span>'+
    (r.fresh?countText(r):Number.isInteger(r.count)?countText(r)+'<small>已有记录</small>':'查询人数中…')+'</span></div>').join('')+'</div>';
}
function sectionView({base,matches,uncertain,excluded,warning,time,choice,expired,fragile},cfg){
  const ids=[base,...matches,...uncertain];
  const formatRisk=(r,mine)=>{
    const s=r.risk;
    if(!s)return esc(r.needsPrior?'试算时请补往轮人数':r.reason||'上课时间待核对');
    const forecastInfo=s.pressure>s.n?' · 压力情景 '+s.pressure+' 人':'';
    return (mine?'本轮 ':'加入后 ')+s.n+' / '+s.seats+forecastInfo;
  };
  const row=(r,mine=false,unknown=false)=>{
    const key='data-choice="'+ids.indexOf(r)+'"';
    const known=Number.isInteger(r.count)&&r.capacity>0;
    const gap=known?r.capacity-r.count:0;
    const s=r.risk;
    const quality=r.fresh?stamp(r.observed):r.fromPage?'页面显示':mine?'清单记录':'未更新';
    const change=s?.d60==null?'暂无 1 小时记录':'近 1 小时 '+signed(s.d60)+' 人';
    const refresh=!offline&&r.lesson&&(unknown||!known||!r.fresh||r.reason?.includes('更新')||
      r.groups?.some(g=>g.count==null));
    const prefs=r.preference;
    const active=choice===r;
    return '<div class="sectionRow '+(mine?'mine':'')+(active?' best':'')+'"><div><b>'+(teachers(r.teacher)||'教师待定')+'</b>'+
      (mine?' <span class="pill">当前班</span>':'')+(active&&!mine?' <span class="pill down">优先看</span>':'')+
      (prefs?.avoid?' <span class="pill up">不考虑</span>':prefs?.favorite?' <span class="pill high">收藏</span>':'')+
      '<small>'+esc(r.code)+'</small></div>'+
      '<div class="enrolment">'+(r.groups?.length?'总 ':'')+countText(r)+'<small>'+quality+'</small></div>'+
      '<div><span class="pill '+(known?gap>0?'down':gap<0?'up':'high':'')+'">'+
      (known?gap>0?'余 '+gap:gap<0?'超 '+(-gap):'满员':'—')+'</span><small>'+change+'</small></div>'+
      '<small class="sectionTime">'+(esc(r.when)||'教务暂未返回上课时间')+(r.cached?' · 排课缓存 '+stamp(r.scheduleTime):'')+'</small>'+
      groupList(r)+(prefs?.tags.length?'<small class="full prefTags">'+prefs.tags.map(esc).join('　')+'</small>':'')+
      '<div class="full between wrap classActions"><span class="small">'+
      (s?'<span class="pill '+(s.tier===0?'down':s.tier===3?'up':'high')+'">'+s.label+'</span> ':'')+
      formatRisk(r,mine)+'</span><div class="row wrap">'+
      (refresh?action('retry-section','补查此班','link',key):'')+
      (!unknown&&teacherNames(r.teacher).length?action('teacher-settings','教师偏好','link',key):'')+
      (!mine&&!unknown&&!r.reason?action('simulate','模拟换班',active?'primary':'',key):'')+
      '</div></div></div>';
  };
  const summary=expired?'已过截止时间，仅供复盘。':fragile?'两个班差距很小，建议先观察':choice===base?'建议保留当前班':
    choice?'优先看 '+esc(choice.teacher||choice.code):'暂不推荐换班';
  const reason=expired?'':fragile?esc(fragile.teacher||fragile.code)+'的班再多 1 人，当前优势就会消失。可以先模拟换班。':choice?
    ((choice===base?'当前班':'计入你后')+'有 '+choice.risk.n+' 人竞争 '+choice.risk.seats+' 个名额。'+
    (choice.risk.pressure>choice.risk.n?'压力情景下按 '+choice.risk.pressure+' 人考虑。':'')+
    (!choice.risk.trend?'趋势依据不足或已关闭。':'')+
    (choice.preference.favorite?'已考虑教师收藏。':'')):
    matches.some(r=>r.needsPrior)?'请在试算中填写备选班的往轮名额。':
    matches.length?'请核对人数、课程代码或教师偏好。':'没有可确认时间一致的其他班。';
  const timing=cfg.deadline&&!expired?'距截止 '+duration((cfg.deadline-Date.now())/MINUTE):'';
  return '<div class="between wrap"><h3>'+esc(base.name)+'</h3><span class="tag">'+(offline?'模拟数据':'本次查询 · '+stamp(time))+'</span></div>'+
    '<div class="advice"><div class="between wrap"><strong>'+summary+'</strong><small>'+timing+'</small></div>'+
    '<span>'+reason+'</span></div>'+
    '<p class="reason">'+(!matches.length&&uncertain.length?'还有 '+uncertain.length+' 个同名班的时间待核实。':
      '同名同时间的其他班 <b>'+matches.length+'</b> 个。')+(excluded?'已排除 '+excluded+' 个时间不同的班。':'')+
      '优先看加入后的竞争程度，同档再看教师偏好。</p>'+
    (warning?note(esc(warning),true):'')+
    '<div class="card sectionTable"><div class="sectionRow sectionHead"><span>授课教师 / 教学班</span><span>已选 / 容量</span><span>名额差 / 变化</span></div>'+
    row(base,true)+matches.map(r=>row(r)).join('')+'</div>'+
    (uncertain.length?'<details class="unverified" '+(!matches.length?'open':'')+'><summary>时间待核实 · '+uncertain.length+' 个同名班</summary>'+
      '<p class="hint">周次、节次或分组信息不全，未计入同时间结果。</p><div class="card sectionTable">'+
      uncertain.map(r=>row(r,false,true)).join('')+'</div></details>':'')+
    '<details class="rankingInfo"><summary>推荐依据与数据说明</summary><p class="hint">'+
    (offline?'当前均为模拟数据。':'点教师名查看学校名录。仅在查询时记录备选班人数。')+
    '上方显示实际查询人数，试算时为备选班加上你。先比较余量、满员风险与超额情况。同档优先收藏和高分教师，其次看压力情景占用比例。'+
    '已设置截止时间且开启趋势时，另测最近一小时最大一次增长再发生一次的情况，剩余时间较短时按比例折算。'+
    '同名教师共用偏好。请另行核对校区、课程代码、选课资格和往轮名额。试算不会提交换班或改分。</p></details>'+
    '<div class="actions wrap">'+(offline?'':action('reload-times','重查排课','plain')+action('sections',icon('refresh')+' 刷新人数'))+
    action('cancel','返回清单','primary')+'</div>';
}
function swapTable(result,source,target,cfg){
  if(result.error)return note(esc(result.error),true);
  const {before,after,rows,release,low,high,targetRow,better,worse,regular}=result;
  const header=release>0?'本课少用 '+release+' 点':release<0?'本课多用 '+(-release)+' 点':'本课建议不变';
  const count=rows.filter(r=>!r.switched&&r.diff).length;
  const row=r=>'<div class="switchRow '+(r.switched?'switched':'')+'"><span>'+esc(r.name.split('|')[0])+
    (r.locked?' '+icon('lock',13):'')+(r.stale?' <small>旧记录</small>':'')+'</span><span>'+r.old+'</span><b>'+r.next+'</b>'+
    '<span class="'+(r.diff>0?'plus':r.diff<0?'minus':'')+'">'+signed(r.diff)+'</span></div>';
  return '<div class="advice"><strong>'+header+'</strong>　另有 '+count+' 门课调整。'+
    '<div>加入后 '+targetRow.n+' 人竞争 '+targetRow.seats+' 个名额，预算 '+cfg.budget+' 点。</div></div>'+
    (source.lock?note('本课已锁定，试算保留原 '+source.bid+' 点。'):'')+
    (before.expired?note('已过截止时间，仅供复盘。',true):'')+
    (before.uncertain||after.uncertain?note('部分课程人数已过期，整表对比仅供参考。',true):'')+
    '<div class="card switchTable"><div class="switchRow sectionHead"><span>课程</span><span>当前方案</span><span>模拟方案</span><span>差额</span></div>'+
    rows.map(row).join('')+'<div class="switchRow total"><span>合计</span><b>'+before.used+'</b><b>'+after.used+'</b><span>'+signed(after.used-before.used)+'</span></div></div>'+
    '<div class="between wrap hint"><span>余分 '+before.spare+' → '+after.spare+' 点</span><span>备选班人数变动 1 人时，本课建议 '+(low===high?'仍为 '+low:low+' 至 '+high)+' 点</span></div>'+
    (result.maxShift>=cfg.threshold?note('人数只变动 1 人，整表中就有课程的建议最多变化 '+result.maxShift+' 点。建议等人数稳定后再决定。',true):'')+
    '<p class="reason">'+regular+' 组相同投分假设下，模拟方案整表得分有 '+better+' 组提高、'+worse+' 组降低、'+
    (regular-better-worse)+' 组不变。假设得分无法预测真实中选率。</p>'+
    ((before.exact===false||after.exact===false)&&cfg.plan==='cautious'?note('稳健搜索达到上限，展示已搜索方案中的最佳结果。',true):'')+
    '<p class="hint">两列都按本次人数重新计算，保留偏好、上下限、锁定和预算。当前方案为计算建议，实际已投分数未改动。</p>';
}
