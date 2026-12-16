import test from 'node:test';
import assert from 'node:assert/strict';
import {compareSections,facultyLink,profileLink,teacherNames,textSchedule,scheduleOf,sameTitle} from '../src/comparison.mjs';
import {sectionDetail,batchCount,liveReader,lessonGroups,joinGroupCounts} from '../src/catalog.mjs';
import {selectedRecord,selectedColumns,previewSelection,groupMarker} from '../src/selection.mjs';

const base={lesson:'11',code:'ABC.01',name:'光学（上）',count:41,capacity:40,schedule:textSchedule('1-16周 星期二 第3-4节 A101')};
test('36 bilingual sections in 2 batches, std-count remains available for missing schedules',async t=>{
  const saved=new Map(['location','document','localStorage','sessionStorage','fetch'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  t.after(()=>{for(const [k,old] of saved){if(old)Object.defineProperty(globalThis,k,old);else delete globalThis[k];}});
  const calls=[];
  const mock=async(url,opts)=>{
    const {ids,lessonIds}=opts.body?JSON.parse(opts.body):{};
    calls.push([url.pathname.split('/').pop(),(ids||lessonIds)?.length]);
    const data=ids?{lessons:ids.map(id=>({id,course:{nameZh:'模拟课程'},limitCount:140,
      dateTimePlace:{text:id===102?'':'闵行校区 1~16周 星期'+(id===101||id===100?'二':'三')+' 3~5节 教室'}}))}:
      Object.fromEntries(lessonIds.map(id=>[id,(id-100)+'-0-1']));
    return Response.json({result:0,data});
  };
  const storage={getItem:()=>null};
  for(const [k,value] of Object.entries({location:new URL('https://byyt.ecnu.edu.cn/course-selection/#/course-select/1/turn/3'),
    document:{cookie:'',querySelectorAll:()=>[]},localStorage:storage,sessionStorage:storage,fetch:mock})){
    Object.defineProperty(globalThis,k,{value,configurable:true});
  }
  const catalog=Array.from({length:36},(_,i)=>({lesson:String(i+100),code:'A.'+i,name:'模拟课程|Course'}));
  const r=await liveReader({turn:'3',key:'1.3'}).compare(catalog[0],catalog,new AbortController().signal,()=>{});
  assert.equal(r.matches.length,1);assert.equal(r.matches[0].count,1);
  assert.equal(r.uncertain[0].count,2);assert.equal(r.uncertain[0].capacity,140);
  assert.equal(r.base.count,0);assert.equal(r.excluded,33);assert.equal(r.warning,'');
  assert.deepEqual(calls.sort(),[['3',16],['3',20],['std-count',16],['std-count',20]]);
});
test('bilingual directory vs Chinese detail, campus prefixes and multiple slots',()=>{
  assert(sameTitle('光学（上）|Optics I','光学(上)'));
  assert(!sameTitle('光学（上）|Optics I','光学(下)'));
  assert.deepEqual(textSchedule('闵行校区 1~16周 星期二 3~4节 闵行校区 教学楼302'),base.schedule);
  const s='6~16周 星期二 8~10节 闵行校区 A555 1~16周 星期一 6~8节 闵行校区 101';
  assert.deepEqual(textSchedule(s),textSchedule(s.replace('555 ','555;\n')));
  assert(textSchedule(s)?.full);
});
test('batch totals are distinct from subgroup fields, and missing capacity stays unknown',()=>{
  for(const value of [undefined,'--','-1','n/a','12.5'])assert.equal(batchCount(value),null);
  assert.equal(batchCount('0-0-0'),0);
  const r=sectionDetail({lesson:'23'},{dateTimePlace:'1~16周 星期二 3~4节'},'73-12-0-0');
  assert.equal(r.count,73);assert.equal(r.capacity,undefined);assert.deepEqual(r.schedule,base.schedule);
  const structured=sectionDetail({lesson:'24'},{limitCount:60,schedules:[{weekday:3,startUnit:11,endUnit:12,weeks:[1,2,3,4]}]},'0-0');
  assert.match(structured.when,/周三 第11–12节 · 1–4周/);
  assert.equal(structured.capacity,60);assert.equal(structured.count,0);
});
test('schedule group numbers, IDs and lesson totals are independent',()=>{
  const detail={scheduleGroups:[
    {id:55,no:0,default:true,limitCount:100},
    {id:3,no:1,default:false,limitCount:30},
    {id:909,no:3,default:false,limitCount:'25',dateTimePlace:{text:'星期二 2~3节'}},
    {id:7,no:2,default:false,limitCount:null}
  ]};
  const item={selected:true,when:'1~16周 星期一 6~8节 教室113 #3示例教师 6~16周 星期二 8~10节'};
  const rows=joinGroupCounts(lessonGroups(item,detail),[{id:'909',stdCount:32},{id:55,stdCount:99},{id:3,stdCount:'0'}]);
  assert.deepEqual(rows.map(g=>[g.no,g.count,g.capacity,!!g.mine]),[[1,0,30,false],[2,null,null,false],[3,32,25,true]]);
  assert.equal(rows[2].when,'星期二 2~3节');
  assert.equal(lessonGroups({...item,selected:false},detail).some(g=>g.mine),false);
  assert.equal(lessonGroups(item,{...detail,scheduleGroupAssoc:7}).some(g=>g.mine),false);
  assert.equal(lessonGroups({selected:true},{...detail,scheduleGroupAssoc:7}).find(g=>g.mine).no,2);
  assert.equal(lessonGroups({...item,groupNo:null},detail).some(g=>g.mine),false);
  assert.equal(groupMarker('＃３ 实验课 #3'),3);
  assert.equal(groupMarker('#1 甲 #3 乙'),null);
});
test('absent, invalid or duplicate group counts are never treated as zero or copied from a total',()=>{
  const groups=[{id:'3',no:1,count:12}];
  for(const data of [[],[{id:1,stdCount:15}],[{id:3,stdCount:-1}],[{id:3,stdCount:4},{id:3,stdCount:8}]]){
    assert.equal(joinGroupCounts(groups,data)[0].count,null);
  }
  assert.throws(()=>joinGroupCounts(groups,{}));
  assert.deepEqual(lessonGroups({}, {scheduleGroups:[{default:true,no:0,id:5}]}),[]);
});
test('whole timetable compares across room differences, disjoint ranges and ordering',()=>{
  assert(base.schedule?.full);
  assert(sameTitle('光学 (上)',' 光 学（上）'));
  assert(!sameTitle('光学','光学实验'));
  assert.deepEqual(textSchedule('周二3、4节 1~16周 南楼202'),base.schedule);
  assert.deepEqual(textSchedule('1-16周 二 3-4节'),base.schedule);
  assert.deepEqual(textSchedule('1-16周 星期二 [3-4] 闵行'),base.schedule);
  assert.deepEqual(textSchedule('周二3-4节 1-16(单)周'),textSchedule('周二 第3-4节 1-16周(单)'));
  assert.deepEqual(textSchedule('周二 3-4节 1-8周\n周二 3-4节 9-16周'),base.schedule);
  assert.deepEqual(textSchedule('星期四 5-6节 2-16周(双)；周二3-4节 1-16周'),
    textSchedule('周二 第3-4节 第1-16周\n周四 5-6节 2,4,6,8,10,12,14,16周'));
  assert.notDeepEqual(textSchedule('周二 第3-4节 1-16周(单)'),textSchedule('周二 第3-4节 1-16周(双)'));
  assert.equal(textSchedule('周二 第3-4节 1-16周\n周四 待定'),null);
});
test('duplicate, different title, extra session, other weeks and uncertain time are never counted',()=>{
  const other=(id,when,count=30,capacity=40)=>({...base,lesson:String(id),code:'ABC.'+id,count,capacity,schedule:textSchedule(when)});
  const a=compareSections(base,[base,{...base,lesson:'102',name:'光学（下）'},
    other(12,'周二 3-4节 1-16周'),other(13,'周二 3-4节 1-16周',40,80),other(14,'周二 3-4节 1-15周'),
    other(15,'周二 3-4节 1-16周\n周三 第2节 1-8周'),other(16,'待排'),other(17,'周二3-4节'),other(18,'周二 2-4节 1-16周')]);
  assert.deepEqual(a.matches.map(r=>r.lesson),['13','12']);
  assert.equal(a.excluded,3); assert.equal(a.uncertain.length,2);
  assert.equal(compareSections({...base,schedule:null},[other(19,'')]).matches.length,0);
});
test('structured schedules honor the selected group, not every alternative',()=>{
  const one={weekday:2,startUnit:3,endUnit:4,weeks:Array.from({length:16},(_,i)=>i+1)};
  const groups=[{id:7,default:false,schedules:[one]},{id:8,default:false,schedules:[{...one,weekday:1}]}];
  assert.equal(scheduleOf({scheduleGroups:groups}),null);
  assert.deepEqual(scheduleOf({scheduleGroups:groups,scheduleGroupAssoc:7}),base.schedule);
  const mask=weekState=>scheduleOf({schedules:[{weekday:2,startUnit:3,endUnit:4,weekState}]});
  assert.notEqual(mask('010101010').full,mask('101010101').full);
  assert.notDeepEqual(scheduleOf({scheduleGroups:groups,scheduleGroupAssoc:8}),base.schedule);
  const detail=sectionDetail({name:base.name,lesson:'11'},{teachers:[{name:'张甲'},{nameZh:'王乙'}],dateTimePlace:{text:'周二3-4节 1-16周<br/>A203'},stdCount:0,limitCount:60});
  assert.deepEqual(detail.schedule,base.schedule);
  assert.equal(detail.teacher,'张甲、王乙');assert.equal(detail.count,0);
});
test('schedule survives a selected table read and a later import with empty time',()=>{
  const cols=selectedColumns(['时间地点','课程名称','教学班','已选/容量','意愿值']);
  const t='周一 1-2节 1-8周\n周五 3-4节 1-16周';
  const row=selectedRecord(cols,[t,'光学 ABC|学院','ABC.01','0/60','0']);
  assert.equal(row.when,t);
  assert.equal(previewSelection([{...row,when:''}],[],[row])[0].update.when,t);
});
test('faculty links contain only a single name and only allow ECNU profile URLs',()=>{
  assert.deepEqual(teacherNames('张甲、王乙，张甲;John Smith / 赵丙 钱丁'),['张甲','王乙','John Smith','赵丙','钱丁']);
  const u=new URL(facultyLink('王乙（教授）'));
  assert.equal(u.origin,'https://faculty.ecnu.edu.cn');
  assert.equal(decodeURIComponent(u.searchParams.get('keyword')),'王乙');
  assert.equal(facultyLink('待定'),'');assert.equal(facultyLink('<img onerror>'),'');
  assert.equal(profileLink('/_s37/abc2/main.psp'),'https://faculty.ecnu.edu.cn/_s37/abc2/main.psp');
  for(const v of ['javascript:alert(1)','https://faculty.ecnu.edu.cn.evil.example/_s37/abc2/main.psp','//elsewhere.example/','/_s2/flss/list.psp','/','http://user@faculty.ecnu.edu.cn/_s2/a/main.psp']){
    assert.equal(profileLink(v),'');
  }
});
