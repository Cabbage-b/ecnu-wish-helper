const {chromium}=require('playwright');
const {readFileSync,mkdirSync}=require('node:fs');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const dest=resolve('test-output');
mkdirSync(dest,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:process.env.ENGINE||'msedge',headless:true,args:['--disable-background-networking','--no-first-run']});
  try{
    const context=await browser.newContext({viewport:{width:1280,height:850},locale:'zh-CN',serviceWorkers:'block'});
    const page=await context.newPage();
    page.setDefaultTimeout(4200);
    const errors=[];
    page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
    const get=s=>page.locator(s);
    const act=s=>get('[data-act="'+s+'"]').first().click();
    const field=(k,v)=>get('[name="'+k+'"]').fill(String(v));
    const submit=()=>get('button[type=submit]').click();
    const snap=name=>page.screenshot({path:resolve(dest,name+'.png'),fullPage:!['compare','swap','swap-mobile','teacher','demo-groups'].includes(name)});
    const noScroll=async()=>assert(await get('.shell').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'horizontal overflow');
    const requests=[];
    await context.route('**/*',async r=>{
      const url=new URL(r.request().url());
      if(url.protocol==='file:')return r.continue();
      requests.push(url.pathname);return r.abort();
    });
    await page.goto(pathToFileURL(resolve('dist/意愿值助手_离线试用.html')).href);
    await get('.overview').waitFor();
    assert.match(await get('.deadline').innerText(),/设置本轮截止时间/);
    assert.equal(await get('.grid[data-index="3"] .big').innerText(),'0');
    assert.equal(await get('.grid[data-index="4"] .big').innerText(),'0');
    assert.match(await get('.grid[data-index="4"]').innerText(),/先不投/);
    await snap('overview');
    await noScroll();
    await act('groups');
    assert.match(await get('.myGroup').innerText(),/42 \/ 34/);
    assert.equal(await get('[data-act=refresh-groups]').count(),0);
    await snap('demo-groups');await act('cancel');
    await page.setViewportSize({width:1240,height:1010});
    await act('sections');await snap('compare');
    assert.match(await get('.advice').innerText(),/优先看 许老师/);
    await act('simulate');await snap('swap');
    assert.match(await get('#trialResult').innerText(),/25 人竞争 30 个名额/);
    assert.equal(await get('.switchTable .switchRow').count(),7);
    assert.equal(await get('.switched b').innerText(),'0');
    await get('#trialPlan').selectOption('cautious');
    await get('.trialPrior summary').click();
    await field('priorTaken',30);assert.match(await get('#trialResult').innerText(),/没有可分配/);
    await field('priorTaken',4);assert.match(await get('#trialResult').innerText(),/26 个名额/);
    await act('back-sections');
    await get('.sectionRow.best [data-act=teacher-settings]').click();
    await get('[name=mode0]').selectOption('avoid');
    await get('[name=rating0]').selectOption('2');
    await field('note0','<img src=x>');
    await snap('teacher');await submit();
    assert.doesNotMatch(await get('.advice').innerText(),/优先看 许老师/);
    assert.match(await get('.dialog').innerText(),/不考虑/);
    assert.equal(await get('.dialog img').count(),0);
    await get('.sectionRow').filter({hasText:'许老师'}).locator('[data-act=teacher-settings]').click();
    await get('[name=mode0]').selectOption('neutral');await get('[name=rating0]').selectOption('0');await field('note0','');
    await submit();
    await page.setViewportSize({width:1280,height:850});
    assert.equal(await get('.dialog > .sectionTable .sectionRow:not(.sectionHead)').count(),3);
    assert.match(await get('.unverified').innerText(),/1 个同名班/);
    await act('cancel');
    for(let n=1;n<=5;n++){
      await get('.grid[data-index="0"] [data-value="'+n+'"]').click();
      assert.equal(await get('.starLabel').first().innerText(),n+' 星 · '+['','不太想上','随缘','有兴趣','很想上','最想上'][n]);
      assert.equal(await get('.impact').first().innerText(),'优先力保');
    }
    await get('[data-tab=cases]').click();await snap('cases');
    assert.equal(await get('.compareRow').count(),6);
    const sampleKey='ecnu.plan.v1.demo';
    await get('[data-plan=focus]').click();
    assert.equal(await get('#mode').inputValue(),'focus');
    assert.equal(await get('.big').first().innerText(),'100');
    await get('[data-plan=cautious]').click();
    assert.equal(await get('#mode').inputValue(),'cautious');
    await get('.legacyCases summary').click();
    assert.match(await get('.legacyCases').innerText(),/增长 20%/);
    await get('#mode').selectOption('balanced');
    await get('[data-tab=trends]').click();
    await act('detail');await snap('detail');
    assert.match(await get('.dialog').innerText(),/增减 5 点/);
    assert.match(await get('.dialog').innerText(),/滚动检验/);
    assert.equal(await get('.effect .miniRow').count(),5);await act('cancel');
    await act('settings');
    await field('deadline','2026-01-01T16:00');await field('stress',15);await submit();
    assert.match(await get('.shell').innerText(),/已过设置的截止/);
    await act('settings');
    assert.equal(await get('[name=deadline]').inputValue(),'2026-01-01T16:00');
    assert.equal(await get('[name=stress]').inputValue(),'15');
    await field('deadline','');await submit();
    await act('help');await get('.dialog summary').click();
    assert.match(await get('.dialog').innerText(),/零分居多/);
    await act('cancel');
    await page.setViewportSize({width:320,height:690});
    await act('sections');await get('.unverified summary').click();
    assert(await get('.dialog').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    await act('simulate');await snap('swap-mobile');
    assert(await get('.dialog').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    await act('cancel');
    for(const tab of ['normal','cases','trends']){
      await get('[data-tab='+tab+']').click();await noScroll();
    }
    await act('detail');
    assert(await get('.dialog').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    await act('cancel');
    await page.setViewportSize({width:390,height:844});
    await noScroll();await get('[data-tab=normal]').click();await noScroll();await snap('mobile');
    await act('edit');await snap('form');
    await get('#formStars [data-value="2"]').click();
    assert.match(await get('#formStars').innerText(),/随缘/);
    await get('#formStars [data-value="5"]').click();
    await field('bid',37);await get('[name=lock]').check();
    await get('[name=impact]').selectOption('optional');await submit();
    assert.equal(await get('.big').first().innerText(),'37');
    await page.reload();assert.equal(await get('.big').first().innerText(),'37');
    assert.equal(await get('.impact').first().innerText(),'可替代');
    // Simulate data written by the previous version, including its non-default strategy.
    await page.evaluate(key=>{
      const obj=JSON.parse(localStorage.getItem(key));
      for(const k of ['plan','stress','deadline'])delete obj.cfg[k];
      for(const c of obj.courses)delete c.impact;
      obj.cfg.mode='favorite';localStorage.setItem(key,JSON.stringify(obj));
    },sampleKey);
    await page.reload();
    assert.equal(await get('.big').first().innerText(),'37');
    assert.equal(await get('.impact').first().innerText(),'一般');
    await act('settings');assert.equal(await get('#strategy').inputValue(),'favorite');await act('cancel');
    await get('#mode').selectOption('legacy');
    assert.equal(await get('.big').first().innerText(),'37');
    await get('#mode').selectOption('balanced');
    await act('switch');
    assert.equal(await get('.big').count(),0);
    await act('add');await field('name','<img onerror=fail>');await field('count',0);await field('capacity',60);
    assert.equal(await get('[name=min]').inputValue(),'0');
    await submit();assert.equal(await get('.big').innerText(),'0');assert.equal(await get('.name img').count(),0);
    await act('detail');assert.match(await get('.dialog').innerText(),/暂不预投/);await act('cancel');
    await act('edit');await field('count',71);await submit();assert.equal(await get('.big').innerText(),'100');
    await act('settings');await field('budget',60);await submit();
    assert.equal(await get('.big').innerText(),'60');
    await act('edit');await act('remove');await act('confirm-remove');assert.equal(await get('.big').count(),0);
    await act('switch');assert.equal(await get('.big').first().innerText(),'37');
    await act('reset');assert.notEqual(await get('.big').first().innerText(),'37');
    assert.deepEqual(requests,[]);
    console.log('Offline demo, responsive forms, all tabs, preferences and local persistence passed.');
    await page.setViewportSize({width:1080,height:800});
    await context.unrouteAll({behavior:'wait'});
    // Synthetic HTML and fixture responses only. Every browser request is handled locally.
    const log=[],queries=[],countQueries=[];let fail=false,noTimes=false,unblock,split=false,groupFailure=false;
    const scheduleGroups=[
      {id:6,no:0,default:true,limitCount:42},
      {id:81,no:3,default:false,limitCount:16,dateTimePlace:{text:'黄老师 6~16周 星期二 8~10节 实验室 A430'}},
      {id:5,no:1,default:false,limitCount:12,dateTimePlace:{text:'王老师 6~16周 星期三 8~10节 实验室 A429'}},
      {id:3,no:2,default:false,limitCount:14,dateTimePlace:{text:'周老师 6~16周 星期五 8~10节 实验室 A428'}}
    ];
    const pauseSchedule=new Promise(r=>unblock=r);
    await context.route('**/*',async r=>{
      const req=r.request(),u=new URL(req.url());
      if(req.resourceType()==='document')return r.fulfill({contentType:'text/html',body:'<!DOCTYPE html><html><body>Fixture</body></html>'});
      log.push([req.method(),u.origin,u.pathname+u.search]);
      if(/\/simplest-lessons\/1[01]$/.test(u.pathname))return r.fulfill({json:{result:0,data:[
        {id:112,courseName:'光学|Optics',lessonCode:'PH.02',teacherName:'李老师',courseCode:'PH'},
        {id:114,courseName:'光学',lessonCode:'PH.03',teacherName:'黄老师',courseCode:'PH'},
        {id:115,courseName:'光学',lessonCode:'PH.04',teacherName:'钱老师',courseCode:'PH'},
        {id:116,courseName:'光学实验',lessonCode:'LAB.04',teacherName:'林老师',courseCode:'LAB'}]}});
      if(u.pathname.endsWith('/query-lesson/123/11')){
        queries.push(req.postDataJSON());
        if(queries.length===1)await pauseSchedule;
        if(noTimes)return r.fulfill({status:503,body:'simulated'});
        return r.fulfill({json:{result:0,data:{lessons:[
          {id:112,course:{nameZh:'光学'},dateTimePlace:{text:'周二 3-4节 1-16周 A201'},limitCount:40},
          {id:114,dateTimePlace:{text:'1-16周 星期二 第3-4节 B302'},teachers:[{nameZh:'黄甲'},{name:'王乙'}],scheduleGroups:split?scheduleGroups:[]},
          {id:115,dateTimePlace:{text:'1-16周 星期二 第3-4节(单周) B302'}},
          {id:116,dateTimePlace:{text:'周二 3-4节 1-16周 A201'}}
        ]}}});
      }
      if(u.pathname.endsWith('/std-count')){
        countQueries.push(req.postDataJSON());
        return r.fulfill({json:{result:0,data:{112:'45-1-0',114:'126-3-0',115:'0-0-0'}}});
      }
      if(u.pathname.endsWith('/schedule-group-std-count/114')){
        if(groupFailure)return r.fulfill({status:503,body:'simulated'});
        return r.fulfill({json:{result:0,data:[{id:6,stdCount:81},{id:81,stdCount:23},{id:3,stdCount:0},{id:5,stdCount:58}]}});
      }
      if(u.pathname.endsWith('/count-info')&&!fail)return r.fulfill({json:{result:0,data:{stdCount:u.searchParams.get('lessonId')==='115'?0:126,limitCount:30}}});
      return r.fulfill({status:503,body:'simulated'});
    });
    await page.goto('https://byyt.ecnu.edu.cn/course-selection/#/course-select/123/turn/10');
    await page.clock.install({time:new Date('2026-12-14T13:00:00+08:00')});
    await page.addScriptTag({content:readFileSync('dist/ECNU-Wish.user.js','utf8')});
    assert.equal(log.length,0);await act('open');
    assert.match(await get('.deadline').innerText(),/第一轮.*12-16 16:00/);
    await act('settings');assert.equal(await get('[name=deadline]').inputValue(),'2026-12-16T16:00');
    await field('deadline','');await submit();
    assert.match(await get('.deadline').innerText(),/设置本轮截止时间/);
    assert.equal(log.length,0);
    await act('add');await get('#q').fill('光学 李');await act('pick');await submit();
    assert.equal(await get('.big').innerText(),'100');
    await act('add');await get('#q').fill('黄');await act('pick');assert(await get('[name=watch]').isChecked());await submit();
    assert.equal(await get('.big').count(),2);
    assert.equal(await get('.big').last().innerText(),'—');
    await snap('live');await noScroll();
    const logged=log.length;
    await act('refresh');
    assert.equal(log.length,logged,'refresh cooldown');
    await page.clock.fastForward(16000);
    fail=true;await act('refresh');await get('.notice').first().waitFor();
    assert((await get('.card').innerText()).includes('126'));
    assert.equal(await get('.big').first().innerText(),'100');
    fail=false;
    const beforeRetry=log.length;
    await act('close');
    await page.clock.fastForward(3*60*1000+1000);
    assert.equal(log.length,beforeRetry,'automatic retry must back off');
    await page.clock.fastForward(3*60*1000+1000);
    await page.waitForTimeout(1200);
    assert.equal(log.length,beforeRetry+2,'automatic recovery for both sections');
    await act('open');
    assert.equal(await get('.notice').count(),0);
    await page.evaluate(()=>location.hash='/course-select/123/turn/11');
    await get('.launcher').waitFor();await act('open');assert.equal(await get('.big').count(),0);
    assert.match(await get('.deadline').innerText(),/第一轮.*12-16 16:00/);
    const seedRow=(label,code,n,bid,state='待筛选')=>'<tr><td><button onclick="throw Error()">退课</button></td><td>'+state+'</td><td>'+label+'<span>'+code.split('.')[0]+'| 学院</span></td><td>教学大纲</td><td>'+code+' 测试班</td><td>张老师</td><td>一教</td><td>'+n+'<span> 100</span></td><td>'+bid+'<button onclick="throw Error()">修改意愿值</button></td></tr>';
    const markup='<button id="tab-selectedLesson" role="tab" onclick="document.getElementById(\'pane-selectedLesson\').hidden=false">已选课程</button><div hidden id="pane-selectedLesson"><div class="el-table"><table><thead><tr>'+
      ['操作','选课状态','课程信息','教学材料','教学班','授课教师','时间地点','已选/人数上限','意愿值'].map(s=>'<th>'+s+'</th>').join('')+'</tr></thead></table><table><tbody>'+
      seedRow('光学','PH.02','45 / 40',100)+seedRow('光学','PH.02','45 / 40',100)+seedRow('示例课程B','AB2203.04','83 / 139',0)+
      seedRow('示例课程C','CD2211.01','73 / 60',0)+seedRow('已退课程','XY1102.01','50 / 60',0,'已退课')+
      seedRow('缺失','MI1010.01','50 / 60','--')+'</tbody></table></div></div>';
    await page.evaluate(s=>document.body.insertAdjacentHTML('afterbegin',s),markup);
    await act('read-selected');await get('.selectItem').first().waitFor();
    assert.equal(await get('.selectItem').count(),3);
    await act('cancel');assert.equal(await get('.big').count(),0);
    await act('read-selected');await get('.selectItem').first().waitFor();
    await snap('import');
    await get('[name=selection]').nth(1).uncheck();
    await act('apply-selected');assert.equal(await get('.big').count(),2);
    assert.match(await get('.shell').innerText(),/降满分有风险/);
    assert.equal(await get('.card').getByText('未投',{exact:true}).count(),0);
    assert.match(await get('.card').innerText(),/已选 · 快照/);
    assert.match(await get('.card').innerText(),/已选 · 同步/);
    await get('.grid[data-index="0"] [data-value="5"]').click();
    await act('edit');await get('[name=lock]').check();await get('[name=impact]').selectOption('essential');await submit();
    await act('read-selected');await act('apply-selected');
    assert.equal(await get('.big').count(),3);
    assert.equal(await get('.grid[data-index="0"] .stars .on').count(),5);
    assert.equal(await get('.impact').first().innerText(),'优先力保');
    assert.equal(await get('.big').first().innerText(),'100');
    await page.evaluate(()=>document.querySelectorAll('#pane-selectedLesson tbody tr:nth-child(-n+2)').forEach(r=>r.lastElementChild.textContent='30 修改意愿值'));
    await act('read-selected');await get('.selectItem').first().waitFor();
    assert(await get('[name=selection]').first().isDisabled());
    await act('apply-selected');
    assert.equal(await get('.big').count(),3);
    assert.match(await get('.overview').innerText(),/已投合计 100 点/);
    console.log('Split headers, zero bids, deduplication, opt-out, cancel, merge and locked points passed.');
    assert.equal(queries.length,0);
    await page.evaluate(()=>localStorage.setItem('cs-course-select-options',JSON.stringify({turn:{id:11},semester:{id:33}})));
    const before=await page.evaluate(()=>localStorage.getItem('ecnu.plan.v1.123.11'));
    await act('sections');
    await get('.partialList').getByText('126',{exact:true}).waitFor();
    assert.equal(await get('.mine').count(),0);
    unblock();
    await get('.mine').waitFor();
    assert.deepEqual(queries,[{turnId:11,studentId:123,semesterId:33,pageNo:1,pageSize:20,ids:[112,114,115]}]);
    assert.deepEqual(countQueries,[{lessonIds:[112,114,115]}]);
    assert.match(await get('.mine').innerText(),/45 \/ 40/);
    assert.match(await get('.dialog').innerText(),/同名同时间的其他班 1 个/);
    assert.doesNotMatch(await get('.dialog').innerText(),/钱老师|光学实验/);
    assert.match(await get('.dialog').innerText(),/126/);
    assert.equal(await get('.sectionRow:not(.mine) a.teacher').count(),2);
    const teacherLink=get('.sectionRow:not(.mine) a.teacher').first();
    const href=await teacherLink.getAttribute('href');
    assert.equal(await teacherLink.getAttribute('referrerpolicy'),'no-referrer');
    assert.equal(decodeURIComponent(new URL(href).searchParams.get('keyword')),'黄甲');
    await act('simulate');assert.match(await get('#trialResult').innerText(),/锁定/);
    await act('back-sections');
    await get('.dialog [data-act=sections]').click();assert.equal(queries.length,1);
    await act('cancel');
    assert.equal(await page.evaluate(()=>localStorage.getItem('ecnu.plan.v1.123.11')),before);
    await act('add');await get('#q').fill('光学 李');await act('inspect');
    await get('.inspect').getByText(/45/).waitFor();
    assert.match(await get('.inspect').first().innerText(),/A201/);
    await act('cancel');
    await page.clock.fastForward(16000);
    await page.evaluate(()=>document.querySelectorAll('#pane-selectedLesson tbody tr:nth-child(-n+2)').forEach(r=>r.cells[6].innerText='闵行校区 1~16周 星期二 3~4节 A201'));
    noTimes=true;
    await act('sections');await get('.mine').waitFor();
    assert.match(await get('.mine').innerText(),/排课缓存/);
    assert.equal(queries.length,1);
    await act('reload-times');await get('.mine').waitFor();
    assert.match(await get('.mine').innerText(),/星期二 3~4节/);
    assert.match(await get('.unverified').innerText(),/126 \/ 30/);
    assert.match(await get('.unverified').innerText(),/0 \/ 30/);
    assert.match(await get('.dialog').innerText(),/排课查询.*503/);
    assert.doesNotMatch(await get('.dialog').innerText(),/同名同时间的其他班 0 个/);
    noTimes=false;
    await act('retry-section');
    await get('.sectionTable .best, .sectionTable .mine').first().waitFor();
    await get('.dialog').getByText(/同名同时间的其他班 1 个/).waitFor();
    assert.equal(queries.at(-1).ids.length,1);
    await act('cancel');
    assert.equal(await page.evaluate(()=>localStorage.getItem('ecnu.plan.v1.123.11')),before);
    // The school's tab can briefly retain the previous rows after a section swap.
    const savedList=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ecnu.plan.v1.123.11')).courses);
    await act('edit');await get('[name=lock]').uncheck();
    await get('.dialog .details summary').click();await field('taken',3);await submit();
    const original=await savedList();
    const replacement=seedRow('光学','PH.03','81 / 42',35).replace('张老师','黄老师');
    const different=seedRow('换入课','NEW.01','17 / 40',0);
    await page.evaluate(rows=>{
      const pane=document.getElementById('pane-selectedLesson');
      const stale=pane.cloneNode(true);
      stale.hidden=true;
      pane.before(stale);
      document.getElementById('tab-selectedLesson').onclick=()=>{
        setTimeout(()=>{pane.querySelector('tbody').innerHTML=rows;},450);
      };
    },replacement+different);
    await act('read-selected');await get('.selectItem').first().waitFor();
    assert.match(await get('.selectItem').first().innerText(),/PH\.03.*黄老师/s);
    assert.match(await get('.selectItem').first().innerText(),/替换旧班 PH\.02/);
    assert.equal(await get('[name=selection]').first().isChecked(),false);
    assert.equal(await get('[name=removeSelection]').count(),2);
    assert.equal(await get('[name=removeSelection]:checked').count(),0);
    await snap('reread');
    await page.evaluate(()=>{
      document.getElementById('tab-selectedLesson').onclick=null;
      document.querySelector('#pane-selectedLesson:not([hidden]) tbody tr:last-child td:nth-child(3)').textContent='又换了一门 NEW';
    });
    await get('.selectItem').getByText('又换了一门').waitFor();
    await get('[name=selection]').first().check();
    await page.evaluate(()=>{
      document.querySelector('#pane-selectedLesson:not([hidden]) tbody tr td:last-child').textContent='41';
      document.getElementById('ecnu-wish-planner').shadowRoot.querySelector('[data-act=apply-selected]').click();
    });
    assert.match(await get('#selectionError').innerText(),/已变化/);
    assert.deepEqual(await savedList(),original);
    await get('.dialog [data-act=read-selected]').click();
    await get('[name=selection]').first().check();
    await get('.missing label').filter({hasText:'AB2203.04'}).locator('input').check();
    await act('apply-selected');
    const swapped=await savedList();
    assert.deepEqual(swapped.map(c=>c.code),['PH.03','CD2211.01','NEW.01']);
    assert.equal(swapped[0].lesson,'114');
    assert.equal(swapped[0].taken,0);
    assert.equal(swapped[0].priority,5);
    assert.equal(swapped[0].impact,'essential');
    assert.equal(swapped[0].bid,41);
    assert.deepEqual(swapped[0].history.map(h=>h.slice(1)),[[81,42]]);
    // Test a full refresh with the new table mounting after the userscript.
    await act('read-selected');
    await Promise.all([page.waitForEvent('load'),act('reload-selected')]);
    await page.addScriptTag({content:readFileSync('dist/ECNU-Wish.user.js','utf8')});
    await get('#reading').waitFor();
    await page.evaluate(s=>document.body.insertAdjacentHTML('afterbegin',s),markup);
    await get('.selectItem').first().waitFor();
    assert.match(await get('.selectItem').first().innerText(),/PH\.02/);
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('ecnu.plan.v1.123.11.reread')),null);
    await act('cancel');
    assert.deepEqual(await savedList(),swapped);
    console.log('Delayed selection, hidden duplicate, stale preview, explicit swap, missing courses and reload passed.');
    split=true;
    await page.evaluate(html=>{document.querySelector('#pane-selectedLesson tbody').innerHTML=html;},
      replacement.replace('一教','1~16周 星期一 6~8节 教室113 #3黄老师 6~16周 星期二 8~10节 实验室 A430'));
    await act('read-selected');await get('.selectItem').first().waitFor();
    assert.match(await get('.selectItem').first().innerText(),/分班 #3/);
    await act('apply-selected');
    await get('.groupSummary').filter({hasText:'23 / 16'}).waitFor();
    const afterGroups=await savedList();
    assert.equal(afterGroups[0].count,81);assert.equal(afterGroups[0].capacity,42);
    assert.equal(afterGroups[0].groupNo,3);
    assert.equal(afterGroups[0].history.at(-1)[1],81);
    await act('groups');await get('.myGroup').waitFor();
    assert.equal(await get('.groupRow').count(),3);
    assert.match(await get('.myGroup').innerText(),/#3.*23 \/ 16.*超 7.*A430/s);
    assert.match(await get('.groupRow').nth(1).innerText(),/0 \/ 14/);
    await snap('groups');
    await page.setViewportSize({width:370,height:760});
    assert(await get('.dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await page.setViewportSize({width:1080,height:800});
    groupFailure=true;await act('refresh-groups');await get('.myGroup').waitFor();
    assert.match(await get('.myGroup').innerText(),/— \/ 16/);
    assert.match(await get('.dialog').innerText(),/503/);
    groupFailure=false;await act('refresh-groups');await get('.myGroup').waitFor();
    await act('cancel');await act('sections');await get('.mine .myGroup').waitFor();
    assert.match(await get('.mine .myGroup').innerText(),/23 \/ 16/);
    await act('cancel');
    assert.deepEqual(await savedList(),afterGroups);
    console.log('Group lookup, current marker, zero, overcapacity, independent totals, refresh failure and recovery passed.');
    assert(log.length>=4);
    for (const [method,origin,path] of log){
      assert.equal(origin,'https://byyt.ecnu.edu.cn');
      if(method==='POST'){assert(/^\/course-selection-api\/api\/v1\/student\/course-select\/(query-lesson\/123\/11|std-count)$/.test(path));continue;}
      assert.equal(method,'GET');
      assert(/^\/course-selection-api\/api\/v1\/student\/course-select\/(simplest-lessons\/1[01]|count-info\?lessonId=11[245]|schedule-group-std-count\/114)$/.test(path),path);
    }
    console.log('Lookup-only requests, on-demand comparison, count fallback and route isolation passed.');
    const script=readFileSync('dist/ECNU-Wish.user.js','utf8');
    const result='<li class="tec_rec"><a class="news_box" href="/_s18/aa2/main.psp"><div class="news_title">黄甲</div></a></li>';
    for(const [url,html] of [[href,result+result],[href,result.replace('黄甲','黄甲甲')],[href,result.replace('/_s18/aa2/main.psp','https://example.org')],[href.split('&from=')[0],result]]){
      await page.goto(url);await page.setContent('<input id="keyword" value="黄甲"><div class="wp_tw_searchTeachers">'+html+'</div>');
      await page.addScriptTag({content:script});await page.waitForTimeout(70);
      assert.equal(page.url(),url);assert.equal(await get('#ecnu-wish-planner').count(),0);
    }
    await page.goto(href);await page.setContent('<input id="keyword" value="黄甲"><div class="wp_tw_searchTeachers"></div>');
    await page.addScriptTag({content:script});
    await page.evaluate(content=>document.querySelector('.wp_tw_searchTeachers').innerHTML=content,result);
    await page.waitForURL('https://faculty.ecnu.edu.cn/_s18/aa2/main.psp');
    assert.deepEqual(errors,[]);console.log('Faculty directory, ambiguous results, unmarked visits and exact profile navigation passed.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
