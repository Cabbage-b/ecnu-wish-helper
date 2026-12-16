// Read only the "已选课程" tab. Element tables put their header and body in separate tables.
const cleanText=x=>String(x??'').replace(/[\u200b-\u200d\ufeff]/g,'').replace(/\s+/g,' ').trim();
const classKey=x=>cleanText(x).replace(/\s/g,'').toUpperCase();
const cellText=node=>cleanText(node?.innerText || node?.textContent);
// Only the selected row can identify the student's group by its printed #number.
export function groupMarker(text){
  const marks=[...String(text||'').normalize('NFKC').matchAll(/#\s*(\d{1,6})(?!\d)/g)];
  const numbers=new Set(marks.map(m=>Number(m[1])));
  return numbers.size===1?[...numbers][0]:null;
}
export function selectedGroupNo(course){
  if(!course.selected)return null;
  return course.groupNo===undefined?groupMarker(course.when):course.groupNo;
}
export function selectedColumns(headers) {
  const cols=headers.map(h=>classKey(h).replace(/[：:]/g,''));
  const ix=re=>cols.findIndex(s=>re.test(s));
  return {info:ix(/课程信息|课程名称|^课程$/),code:ix(/教学班|课程序号|班级代码/),
    teacher:ix(/授课教师|任课教师|^教师$/), status:ix(/选课状态|^状态$/),
    when:ix(/时间.*地点|上课时间|上课节次|授课时间/),
    count:ix(/已选.*(上限|容量)|预选.*(上限|容量)|人数.*(上限|容量)|^人数$/),
    bid:ix(/^(投放|已投|我的)?意愿值/)};
}
export function selectedRecord(cols,texts) {
  const val=k=>cleanText(texts[cols[k]]);
  const status=val('status');
  if (/已退|退选|未选中|失败|已取消|未通过|落选|已淘汰/.test(status)) return null;
  const codeMatch=val('code').match(/[a-zA-Z0-9][a-zA-Z0-9_-]*(?:[.．][a-zA-Z0-9_-]+)+/);
  const code=classKey(codeMatch?.[0]).replace(/．/g,'.');
  const courseCode=code.split('.')[0];
  const info=val('info').split(/[|｜]/)[0];
  const marker=info.toUpperCase().lastIndexOf(courseCode);
  const name=cleanText(marker>0?info.slice(0,marker):info);
  const numbers=val('count').match(/(\d{1,6})\s*[/／]\s*(\d{1,6})/);
  const value=val('bid').replace(/修改意愿值|调整意愿值|修改|编辑|点|\s/g,'');
  if (!code || !name || !numbers || +numbers[2]===0 || !/^\d{1,3}$/.test(value) || +value>100) return null;
  const when=String(texts[cols.when]??'').trim();
  const groupNo=groupMarker([val('code'),val('teacher'),when].join(' '));
  return {name:name.slice(0,160),code,courseCode,teacher:val('teacher').slice(0,160),
    ...(groupNo!==null?{groupNo}:{}),
    ...(when.length<=4096 && /周|星期|礼拜|节|:\d\d/.test(when)?{when}:{}),
    count:+numbers[1],capacity:+numbers[2],bid:+value,status:status.slice(0,20)};
}
// Read only time and headcount already displayed for exact class codes.
// Never switch tabs, read bids or import a course for this lookup.
export function visibleSections(items){
  const wanted=new Set(items.map(x=>classKey(x.code)).filter(Boolean));
  const rows=new Map();
  for(const table of document.querySelectorAll('.el-table')){
    if(!table.getClientRects().length||table.closest('[hidden]'))continue;
    const headers=[...table.querySelectorAll('thead tr')].map(tr=>[...tr.querySelectorAll('th')].map(cellText));
    const cols=selectedColumns(headers.sort((a,b)=>b.length-a.length)[0]||[]);
    if(cols.code<0||(cols.when<0&&cols.count<0))continue;
    for(const tr of table.querySelectorAll('tbody tr')){
      if(!tr.getClientRects().length||tr.closest('.el-table__fixed,.el-table__fixed-right'))continue;
      const code=classKey(cellText(tr.cells[cols.code]).match(/[a-zA-Z0-9_-]+(?:[.．][a-zA-Z0-9_-]+)+/)?.[0]).replace(/．/g,'.');
      if(!wanted.has(code))continue;
      const when=tr.cells[cols.when]?.innerText?.trim()||'';
      const pair=cellText(tr.cells[cols.count]).match(/(\d{1,6})\s*[/／]\s*(\d{1,6})/);
      const row={};
      if(when.length<=4096&&/星期|礼拜|周|节/.test(when))row.when=when;
      if(pair&&+pair[2]>0)Object.assign(row,{count:+pair[1],capacity:+pair[2],fromPage:true});
      if(rows.has(code)&&JSON.stringify(row)!==JSON.stringify(rows.get(code)))rows.set(code,null);
      else rows.set(code,row);
    }
  }
  return items.map(r=>rows.get(classKey(r.code))||{});
}
function displayed(el) {
  return !!el && el.getClientRects().length>0 && !el.closest('[hidden],[aria-hidden="true"]') &&
    getComputedStyle(el).visibility==='visible';
}
function selectedPanel() {
  const panes=[...document.querySelectorAll('#pane-selectedLesson')].filter(displayed);
  return panes.length===1?panes[0]:null;
}
function selectedSnapshot(panel) {
  if(!panel || panel.closest('[aria-busy="true"]') ||
    [...panel.querySelectorAll('.el-loading-mask,[aria-busy="true"]')].some(displayed))return null;
  const seen=new Map();
  let skipped=0;
  const roots=[...panel.querySelectorAll('.el-table')];
  if(!roots.length) roots.push(panel);
  for (const root of roots) {
    if(!displayed(root))continue;
    const headers=[...root.querySelectorAll('thead tr, [role="row"]')].map(tr=>
      [...tr.querySelectorAll('th,[role="columnheader"]')].map(cellText)).sort((a,b)=>b.length-a.length);
    const cols=selectedColumns(headers[0]||[]);
    if([cols.code,cols.info,cols.count,cols.bid].some(n=>n<0))continue;
    for(const tr of root.querySelectorAll('tbody tr,[role="row"]')){
      if(tr.closest('.el-table__fixed,.el-table__fixed-right,thead,tfoot') || !displayed(tr)) continue;
      const cells=[...tr.children].filter(node=>node.tagName==='TD'||['gridcell','cell'].includes(node.getAttribute('role')));
      if(!cells.length)continue;
      const record=selectedRecord(cols,cells.map((cell,i)=>i===cols.when?cell.innerText:cellText(cell)));
      if(!record){skipped++;continue;}
      const old=seen.get(record.code);
      if(old && JSON.stringify(old)!==JSON.stringify(record))return null;
      seen.set(record.code,record);
    }
  }
  return {records:[...seen.values()],skipped};
}
export function selectionCurrent(snapshot) {
  return !!snapshot && JSON.stringify(selectedSnapshot(selectedPanel()))===JSON.stringify(snapshot);
}
export async function readSelection(stillCurrent, activate=true) {
  let last='', stableSince=0;
  for(let i=0;i<80;i++){
    if(!stillCurrent())return null;
    // Re-select the school's own tab once, including when it was already open.
    // On a page reload the tab may mount several seconds after the planner.
    if(activate){
      const tabs=[...document.querySelectorAll('#tab-selectedLesson[role="tab"]')].filter(displayed);
      const tab=tabs.length===1?tabs[0]:null;
      if(tab && /^已选课程/.test(cellText(tab)) && !tab.closest('form,[aria-disabled="true"],.is-disabled') && !tab.disabled){
        activate=false;
        tab.click();
        if(!stillCurrent())return null;
      }
    }
    const snap=selectedSnapshot(selectedPanel());
    const signature=snap?.records.length?JSON.stringify(snap):'';
    if(!signature || signature!==last){
      stableSince=Date.now();
      last=signature;
    }else if(Date.now()-stableSince>=900)return snap;
    await new Promise(resolve=>setTimeout(resolve,150));
  }
  throw new Error(selectedPanel()?'表格仍在变化或没有可识别的已选记录。请核实本轮选课状态，原清单保持不变。':'请先在教务系统打开「已选课程」，等表格加载完成后再读取。');
}

// Give exact lesson matches priority. Never silently merge courses by name.
export function previewSelection(records, directory, existing) {
  const catalogByCode=new Map();
  for(const item of directory) {
    const key=classKey(item.code);
    if(key)catalogByCode.set(key,catalogByCode.has(key)?null:item);
  }
  return records.map(record=>{
    const found=catalogByCode.get(record.code);
    const lesson=found?.lesson || '';
    const exact=existing.filter(c=>(lesson && c.lesson===lesson) || classKey(c.code)===record.code);
    const match=exact.length===1?exact[0]:null;
    const old=match || null;
    const update={name:record.name, code:record.code, courseCode:found?.courseCode || record.courseCode,
      teacher:record.teacher||found?.teacher||'',lesson:lesson||old?.lesson||'',
      groupNo:record.groupNo??null,
      when:record.when||found?.when||old?.when||'',
      bid:record.bid, count:record.count, capacity:record.capacity, included:true, selected:true, watch:false};
    const others=existing.filter(c=>c!==old && !c.watch &&
      classKey(c.courseCode)===classKey(update.courseCode));
    const previous=others.length===1?others[0]:null;
    const replace=previous?.selected && previous.code && classKey(previous.code)!==record.code &&
      !records.some(r=>r.code===classKey(previous.code)) ? previous : null;
    let reason='';
    if(exact.length>1 || (old?.lesson && lesson && old.lesson!==lesson) ||
      (old?.code && classKey(old.code)!==record.code))reason='教学班标识冲突';
    else if(replace?.lock)reason='旧班已锁定，请先解锁';
    else if(old?.lock && old.bid!==record.bid)reason='已锁定 '+old.bid+' 点，请先解锁';
    else if(old && (old.taken>update.capacity || (old.combined && old.taken>update.count)))reason='请核对往轮人数';
    else if((others.length&&!replace) || records.some(r=>r!==record && r.courseCode===record.courseCode))reason='同课程已有其他班';
    else if(!old && existing.some(c=>!c.code && !c.lesson && cleanText(c.name)===update.name))reason='同名手填课，请先补班号';
    return {record,update,old,replace,reason};
  });
}

// A paginated or filtered table can only establish absence from the current page.
export function missingSelections(items,existing) {
  return existing.filter(c=>c.selected && !c.watch && c.code && !items.some(item=>
    item.old===c || item.replace===c || classKey(c.code)===item.record.code ||
    (c.lesson && c.lesson===item.update.lesson) ||
    (c.courseCode && classKey(c.courseCode)===classKey(item.update.courseCode))));
}
