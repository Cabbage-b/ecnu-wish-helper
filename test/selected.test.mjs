import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectedColumns, selectedRecord, previewSelection, missingSelections} from '../src/selection.mjs';

const col=selectedColumns(['操作','选课状态','课程信息','教学材料','教学班','授课教师','时间地点','已选/人数上限','意愿值']);
const row=['退课','待筛选','示例课 ABCD1234| 学院 | 考查','大纲','ABCD1234.04 周三','示例教师','时间','45 / 40 100','0 修改意愿值'];
const parsed=selectedRecord(col,row);
test('uses the displayed zero and ignores the progress indicator and extra section notes',()=>{
  assert.deepEqual(parsed,{status:'待筛选',name:'示例课',teacher:'示例教师',count:45,capacity:40,bid:0,courseCode:'ABCD1234',code:'ABCD1234.04'});
});
test('missing values, impossible values, drop records, and missing columns are never silently imported',()=>{
  for(const [i,v] of [[1,'已退课'],[1,'退选'],[8,'修改意愿值'],[8,101],[7,'5/0'],[4,'不明班号']]){
    const curr=[...row];curr[i]=v;assert.equal(selectedRecord(col,curr),null);
  }
  assert.equal(selectedRecord(selectedColumns([]),row),null);
});
test('exact section wins and ambiguous name-only matches never overwrite manual preferences',()=>{
  const old={name:'示例课',code:'',priority:5,lock:false};
  assert.match(previewSelection([parsed],[],[old])[0].reason,/同名/);
  const source={code:'ABCD1234.04',lesson:'323',name:'示例课',courseCode:'ABCD1234'};
  const fresh=previewSelection([parsed],[source],[])[0];
  assert.equal(fresh.update.included,true);assert.equal(fresh.update.selected,true);
  assert.equal(fresh.update.lesson,'323');assert.equal(fresh.reason,'');
  const existing={...old,...source,bid:0};
  const reread=previewSelection([parsed],[source],[existing])[0];
  assert.equal(reread.old,existing);assert.equal(reread.update.priority,undefined);
  assert.match(previewSelection([parsed],[source],[{...existing,lock:true,bid:3}])[0].reason,/锁定/);
  assert.match(previewSelection([parsed],[source],[{...existing,lesson:'100'}])[0].reason,/冲突/);
});

test('a new section matches by course code, not title, and keeps its own section identifier',()=>{
  const previous={...parsed,code:'ABCD1234.01',lesson:'101',selected:true};
  const target={...parsed,lesson:'104',name:'目录旧名称',watch:true};
  const other={...previous,courseCode:'XX',code:'XX.08',lesson:'108'};
  const existing=[previous,target,other,{...other,selected:false},{...other,code:''}];
  const items=previewSelection([parsed],[target],existing);
  assert.equal(items[0].replace,previous);
  assert.equal(items[0].old,target);
  assert.equal(items[0].update.name,parsed.name);
  assert.equal(items[0].update.lesson,'104');
  assert.equal(items[0].update.watch,false);
  assert.equal(items[0].reason,'');
  assert.deepEqual(missingSelections(items,existing),[other]);
  assert.match(previewSelection([parsed],[],[{...previous,lock:true}])[0].reason,/锁定/);
  assert.match(previewSelection([parsed],[],[{...previous,selected:false}])[0].reason,/其他班/);
  assert.match(previewSelection([parsed,previous],[],[previous])[0].reason,/其他班/);
  assert.match(previewSelection([parsed],[{...target,lesson:previous.lesson}],[previous])[0].reason,/标识冲突/);
});
