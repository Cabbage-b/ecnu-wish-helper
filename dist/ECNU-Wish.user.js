// ==UserScript==
// @name         华东师大意愿值助手
// @namespace    local.ecnu.wish.planner
// @version      2.4.0
// @description  分别查看教学班总人数和分班人数，比较同课教师与排课，模拟换班后的意愿值分配。只读试算，不选课，不改分。
// @match        https://byyt.ecnu.edu.cn/course-selection/*
// @match        https://faculty.ecnu.edu.cn/_s2/flss/list.psp*
// @run-at       document-idle
// @grant        none
// @noframes
// ==/UserScript==
(function(){
'use strict';
const offline=false;
const theme=":host {\n  all:initial; --ink:#162c36; --muted:#586f7a; --light:#788c95; --accent:#087962; --soft:#e0f4ed;\n  --line:#e0e8e8; --bg:#f3f7f7; --white:#fff; --rust:#b24722; --sky:#426bb6;\n  font:14px/1.55 \"Segoe UI\",\"Microsoft YaHei UI\",\"PingFang SC\",sans-serif; color:var(--ink);\n  font-variant-numeric:tabular-nums; text-align:left; color-scheme:light;\n}\n*,*::before,*::after{box-sizing:border-box}\n[hidden]{display:none!important}\nbutton,input,select{font:inherit;color:inherit;margin:0}\nbutton{border:1px solid var(--line);background:var(--white);padding:8px 13px;border-radius:9px;cursor:pointer;line-height:1.5;font-weight:550;white-space:nowrap}\nbutton:hover{background:#f1f7f6;border-color:#afc9c2}\nbutton:disabled{cursor:default;opacity:.48}\nbutton:focus-visible,input:focus,select:focus{outline:3px solid #8ad9c6;outline-offset:1px}\nsvg{vertical-align:middle;flex-shrink:0}\nbutton svg{vertical-align:-3px}\n.primary,.launcher{background:var(--accent);color:white;border-color:transparent}\n.primary:hover,.launcher:hover{background:#075e4f}\n.plain{background:transparent;border-color:transparent;padding:5px 8px;color:var(--muted)}\n.warn{color:var(--rust)}\n.link{color:var(--accent);background:none;border:none;padding:0;font-weight:650}\n.icon{padding:7px;display:inline-flex;align-items:center;justify-content:center}\ninput:not([type=\"checkbox\"]),select{width:100%;min-width:0;background:white;border:1px solid #cfddde;border-radius:8px;padding:8px 10px;line-height:1.45}\ninput[type=\"checkbox\"]{width:16px;height:16px;accent-color:var(--accent)}\nh1,h2,h3,p{margin:0}\nh1{font-size:22px;letter-spacing:.04em;font-weight:700}\nh2{font-size:18px} h3{font-size:15px}\n.small,small{font-size:12px;color:var(--muted)}\n.muted{color:var(--muted)}\nstrong,b{font-weight:650}\n.row,.tools,.between,.title,.item,.tabs,.legend,.status,.actions,.check,.brand{display:flex;align-items:center;gap:10px}\n.wrap{flex-wrap:wrap}\n.between{justify-content:space-between}\n.grow{flex:1;min-width:0}\n.stack{display:grid;gap:14px}\n.launcher{position:fixed;right:16px;top:35%;box-shadow:0 4px 16px #073d3533;z-index:2147483644;padding:11px 15px;display:flex;align-items:center;gap:8px;border-radius:24px}\n.shell{background:var(--bg);overflow:auto;overscroll-behavior:contain}\n.live{position:fixed;z-index:2147483645;right:12px;top:12px;bottom:12px;width:min(1050px,calc(100vw - 24px));border:1px solid #d1e1de;box-shadow:0 14px 65px #172e3945;border-radius:18px}\n.offline{min-height:100vh}\n.inner{max-width:1152px;margin:auto;padding:28px clamp(16px,3vw,40px) 30px}\n.live .inner{padding:22px}\n.brand{gap:13px}\n.brandicon{width:44px;height:44px;background:var(--accent);border-radius:14px;display:grid;place-items:center;color:white;box-shadow:0 3px 6px #07625116}\n.brandline{color:var(--muted);font-size:12px}\n.tag,.pill{display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:6px;font-size:12px;font-weight:550;background:#eef3f5;color:var(--muted);white-space:nowrap}\n.tag{color:#326153;background:#dfefe8}\n.pill.up,.plus{color:#b34a23;background:#fff1e9}\n.pill.down,.minus{color:#126f5d;background:#e5f5ef}\n.pill.high{color:#9b6016;background:#fff4da}\n.overview{display:grid;grid-template-columns:minmax(235px,1.7fr) 1fr 1fr 1.25fr;align-items:center;margin:23px 0 20px;padding:20px 22px;border:1px solid var(--line);background:white;border-radius:16px;box-shadow:0 3px 6px #10293303}\n.metric{padding:0 22px;border-left:1px solid var(--line)}\n.metric:first-child{padding-left:0;border:0}\n.metric:last-child{padding-right:0}\n.metric .num{font-weight:650;font-size:30px;line-height:1.45;letter-spacing:-.02em}\n.num small{font-size:15px;font-weight:500}\n.meter{display:flex;width:100%;height:7px;overflow:hidden;gap:2px;border-radius:4px;background:#edf1f4;margin-top:9px}\n.metric select{margin-top:8px;font-weight:600}\n.tabs{gap:25px;flex-wrap:wrap}\n.tabs button{font-size:15px;padding:11px 0;border:none;border-bottom:3px solid transparent;color:var(--muted);border-radius:0;background:transparent}\n.tabs button.active{color:var(--accent);border-bottom-color:var(--accent)}\n.tabs button:hover{color:var(--ink)}\n.tabsbar{margin-bottom:13px;align-items:center}\n.status{font-size:12px;color:var(--muted);gap:6px}\n.dot{display:inline-block;width:8px;height:8px;border-radius:8px;flex-shrink:0;background:var(--accent)}\n.card{background:white;border:1px solid var(--line);border-radius:15px;overflow:hidden}\n.grid{display:grid;gap:10px;align-items:center;padding:15px 17px;grid-template-columns:minmax(163px,1.5fr) minmax(90px,.85fr) minmax(93px,1fr) minmax(82px,.8fr) .55fr .7fr .6fr 32px}\n.grid+.grid,.grid+.analysis,.analysis+.grid{border-top:1px solid #e9eeee}\n.grid.head{padding-block:12px;background:#f9fbfb;font-size:12px;color:var(--muted);font-weight:550}\n.grid:not(.head):hover{background:#fbfdfd}\n.grid>.name{display:flex;gap:10px;align-items:flex-start;min-width:0}\n.name .dot{margin-top:8px}\n.name button{max-width:100%;font-size:15px;color:var(--ink);text-align:left;white-space:normal;overflow-wrap:anywhere}\n.name button:hover{color:var(--accent);text-decoration:underline}\n.name small{display:block;overflow-wrap:anywhere;margin-top:3px}\n.cell b{font-size:16px;line-height:1.4}\n.cell .big{font-size:23px;color:var(--accent)}\n.cell small{display:block}\n.stars{display:inline-flex;gap:0;align-items:center}\n.stars button{background:none;border:0;padding:0 1px;font-size:17px;line-height:1.3;color:#cedbde}\n.stars button.on{color:#e7a22e}\n.stars button:hover{color:#b86a00;transform:translateY(-1px)}\n.stars:not(.fixed):hover button{color:#e7a22e}\n.stars:not(.fixed) button:hover~button{color:#cedbde}\n.change{display:inline-block;padding:2px 8px;border-radius:6px;font-weight:650;font-size:14px}\n.cell[data-label]::before{display:none}\n.spark{display:block;max-width:100%;height:26px}\n.trends{grid-template-columns:1.4fr 1fr .8fr .8fr .8fr 1.4fr 32px}\n.cases{grid-template-columns:1.6fr 1fr 1fr 1fr 1fr 1.3fr 32px}\n.analysis{padding:14px 22px;background:#f5faf8}\n.reason{margin:14px 0;color:var(--muted);line-height:1.75;font-size:13px}\n.note{background:#e5f4ee;border:1px solid #cfe8de;padding:12px 16px;border-radius:11px;color:#195e50;font-size:13px;margin:13px 0;overflow-wrap:anywhere}\n.notice{background:#fff5e7;color:#924514;border-color:#f5dec1}\n.footer{margin-top:15px;color:var(--muted);font-size:12px}\n.footrow{background:#fafcfc;color:var(--muted);font-size:13px}\n.empty{text-align:center;padding:48px 20px}\n.empty p{color:var(--muted);margin:10px auto 20px;max-width:440px}\n.overlay{position:fixed;inset:0;z-index:2147483646;background:#11283352;display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(2px)}\n.dialog{border:1px solid var(--line);background:white;box-shadow:0 18px 64px #0d263428;border-radius:18px;width:min(560px,100%);max-height:95vh;overflow:auto;overscroll-behavior:contain;padding:22px 24px}\n.dialog .headrow{margin-bottom:15px}\n.dialog .actions{margin-top:21px;justify-content:flex-end}\n.dialog .actions .warn{margin-right:auto}\n.fields{display:grid;grid-template-columns:1fr 1fr;gap:13px 14px}\n.fields .full,.full{grid-column:1/-1}\n.fields label:not(.check){display:grid;gap:5px;color:#40545b;font-size:13px;min-width:0;align-content:start}\n.fields .check{font-size:13px;gap:7px;cursor:pointer}\n.fields input,.fields select{font-size:14px;color:var(--ink)}\n.dialog .stars button{font-size:25px;padding-right:4px}\n.switch{display:flex;background:#edf3f3;padding:4px;border-radius:9px;margin-bottom:16px}\n.switch button{flex:1;background:transparent;border:none;color:var(--muted);font-size:13px}\n.switch .chosen{color:var(--accent);background:white;box-shadow:0 1px 4px #0d323414}\n.list{overflow:auto;max-height:42vh;overscroll-behavior:contain}\n.result{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:12px 0;border-bottom:1px solid var(--line)}\n.results{padding-block:12px;color:var(--muted)}\n.inspect{margin-top:5px;white-space:pre-line;overflow-wrap:anywhere}\n.inspect b{color:var(--ink);font-size:14px}\n.details{border-top:1px solid var(--line);padding-top:12px;grid-column:1/-1}\nsummary{cursor:pointer;color:var(--muted);font-size:13px}\n.details[open]>summary{margin-bottom:14px}\n.diagram{background:#f4f9f8;padding:14px;border-radius:12px;margin:9px 0}\n.diagram svg{display:block;width:100%;height:90px;margin:9px 0}\n.hint{color:var(--muted);font-size:12px;margin-top:8px}\n.text{font-size:14px;line-height:1.85;overflow-wrap:anywhere}\n.toast{position:fixed;bottom:28px;left:50%;transform:translateX(-50%);z-index:2147483647;max-width:85vw;color:white;padding:10px 16px;border-radius:12px;background:#183b39;box-shadow:0 4px 20px #06383326}\n.importBtn{background:var(--soft);border-color:#c9e5dd;color:#096c58}\n.selectRows{max-height:49vh;overflow:auto;overscroll-behavior:contain;margin-top:13px;border-block:1px solid var(--line)}\n.selectItem{display:flex;align-items:center;gap:12px;min-width:0;cursor:pointer;padding:12px 5px;overflow-wrap:anywhere}\n.selectItem+.selectItem{border-top:1px solid var(--line)}\n.selectItem:hover{background:#f6fbf9}\n.selectItem small{display:block;font-size:12px}\n.missing{margin-top:14px;padding:12px;background:var(--bg);border-radius:10px;font-size:13px;overflow-wrap:anywhere}\n.missing .check{margin-top:8px}\n.missing input{flex-shrink:0}\n.importPoints{min-width:58px;text-align:right;color:var(--accent)}\n.importCount{text-align:right;font-size:13px;min-width:65px}\n.selectItem input{flex-shrink:0}\n.caption{font-size:13px;color:#3f5e64;margin:0 0 13px;line-height:1.7}\n.deadline{display:flex;align-items:center;flex-wrap:wrap;gap:5px 14px;margin-top:16px;color:var(--muted);font-size:13px}\n.deadline .link{white-space:normal;text-align:left}\n.deadline+.overview{margin-top:11px}\n.watchText{margin-left:auto;color:#326153}\n.impact{font-size:12px;padding:0 2px;font-weight:500;background:none;border:none;color:var(--muted)}\n.impact:hover{color:var(--accent);text-decoration:underline}\n.preference{display:inline-flex;flex-direction:column;gap:1px}\n.starLabel{font-size:12px;color:var(--ink);font-weight:600}\n.dialog .preference{align-items:center}\n.teacher{color:var(--accent);text-decoration:underline;text-decoration-color:#9dccbf;text-underline-offset:3px;overflow-wrap:anywhere}\n.teacher:hover{color:#034f40;text-decoration-color:currentColor}\n.teacher:focus-visible{outline:2px solid var(--accent);outline-offset:3px}\n.compareBtn,.name .compareBtn{font-size:12px;border:0;color:var(--accent);background:var(--soft);padding:2px 8px;margin-top:6px;border-radius:6px}\n.compareBtn:hover,.name .compareBtn:hover{background:#c3e9df;text-decoration:none}\n.compareBtn+.compareBtn{margin-left:5px}\n.groupSummary.link{display:block;padding:3px 0;white-space:normal;text-align:left;font-size:12px;font-weight:650}\n.groupList{margin:10px 0;border:1px solid var(--line);border-radius:10px;overflow:hidden;font-size:13px;color:var(--ink);font-variant-numeric:tabular-nums}\n.groupList>.between{padding:8px 12px;background:var(--bg)}\n.groupRow{display:grid;grid-template-columns:1fr auto minmax(62px,auto);gap:4px 10px;align-items:center;padding:10px 12px;border-top:1px solid var(--line)}\n.groupRow>.pill{justify-self:end}\n.groupRow small{grid-column:1/-1;overflow-wrap:anywhere;white-space:pre-line}\n.groupRow.myGroup{background:#effaf6;box-shadow:inset 3px 0 var(--accent)}\n.dialog:has(.sectionTable,.switchTable,#partial){width:min(710px,100%)}\n.partialItem{display:flex;gap:12px;justify-content:space-between;padding:12px 16px;overflow-wrap:anywhere}\n.partialItem+.partialItem{border-top:1px solid var(--line)}\n.partialItem span:last-child{flex-shrink:0;text-align:right}\n.partialItem small,.swapPair small{display:block;margin-top:4px}\n.advice{margin:14px 0 10px;border-radius:11px;background:#ebf7f1;color:#285c50;padding:13px 16px;font-size:13px}\n.advice strong{color:#086651;font-size:16px;display:inline-block;margin-bottom:3px}\n.advice+.reason{margin-top:6px}\n.sectionRow.best:not(.mine){box-shadow:inset 3px 0 #309e80}\n.sectionRow .prefTags{color:#876120}\n.classActions{gap:6px;margin-top:3px}\n.classActions button{font-size:12px;padding:5px 10px}\n.classActions .link{padding:4px 0}\n.rankingInfo,.trialPrior{margin-top:14px;color:var(--muted);font-size:13px}\n.trialPrior{margin:14px 0}\n.trialPrior .fields{margin-top:8px}\n.swapPair{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:12px;background:var(--bg);padding:14px;border-radius:12px;margin:14px 0;overflow-wrap:anywhere}\n.swapPair>div:last-child{text-align:right;color:var(--accent)}\n.swapPair>span{font-size:22px;color:var(--accent)}\n#trialPlan{display:inline-block;width:auto;padding:6px 10px;margin-left:5px}\n.switchRow{display:grid;grid-template-columns:minmax(0,1fr) 80px 80px 60px;gap:9px;padding:10px 16px;text-align:right;align-items:center;overflow-wrap:anywhere}\n.switchRow>:first-child{text-align:left}\n.switchRow>:last-child{justify-self:end;border-radius:6px;padding:1px 5px}\n.switchRow+.switchRow{border-top:1px solid var(--line)}\n.switchRow.switched,.switchRow.total{background:#f2faf7;color:var(--accent);font-weight:600}\n@media(max-width:510px){\n .switchRow{grid-template-columns:minmax(0,1fr) 54px 54px 38px;font-size:12px;gap:2px;padding:9px 7px}\n .switchRow>:last-child{padding:1px}\n .sectionTable .sectionRow{grid-template-columns:minmax(0,1fr) 72px 78px}\n .sectionTable .sectionRow small{font-size:11px}\n .sectionTable .sectionRow .classActions{align-items:flex-start;flex-direction:column}\n .dialog .actions.wrap button{padding:6px;font-size:12px}\n}\n.dialog h3{overflow-wrap:anywhere}\n.sectionRow{display:grid;grid-template-columns:minmax(0,1fr) 115px 122px;padding:12px 16px;align-items:center;gap:4px 12px;overflow-wrap:anywhere}\n.sectionRow+.sectionRow{border-top:1px solid var(--line)}\n.sectionRow b{font-size:17px}\n.sectionRow small{display:block;margin-top:3px}\n.sectionRow>:nth-child(2),.sectionRow>:nth-child(3){text-align:right}\n.sectionRow.mine{background:#f2fbf7;box-shadow:inset 3px 0 var(--accent)}\n.sectionHead{background:#f8fafa;color:var(--muted);font-size:12px;padding-block:9px}\n.sectionTime{grid-column:1/-1;white-space:pre-line}\n.unverified{margin:15px 0}\n.unverified .card{margin-top:8px}\n@media(max-width:480px){\n .sectionRow{grid-template-columns:minmax(0,1fr) 79px 59px;padding:11px 9px;gap:5px 6px}\n .sectionRow b{font-size:15px}\n .sectionRow .pill{padding:2px 5px;white-space:normal}\n .sectionRow .enrolment{font-size:12px}\n}\n.effect{display:grid;gap:10px;margin:16px auto}\n.effectPair{display:grid;gap:12px;grid-template-columns:repeat(2,minmax(0,1fr));color:var(--accent)}\n.effectPair small{display:block;overflow-wrap:anywhere}\n.effectPair small+small{margin-top:4px;color:#34545e}\n.miniTable{border:1px solid var(--line);border-radius:10px;overflow:hidden}\n.miniRow,.compareRow{display:grid;gap:8px;align-items:center;font-size:13px;overflow-wrap:anywhere}\n.miniRow{grid-template-columns:1.25fr repeat(3,1fr);padding:8px 10px}\n.miniRow span:not(:first-child),.miniRow b:not(:first-child){text-align:center}\n.miniRow:first-child,.compareRow:first-child{background:#f5f8f8;color:var(--muted)}\n.miniRow+.miniRow,.compareRow+.compareRow{border-top:1px solid var(--line)}\n.effect .hint{margin-top:0}\n.compareRow{grid-template-columns:1fr .8fr 1fr 1.15fr 1fr 1.8fr;padding:10px 18px}\n.compareRow.picked{background:#ebf8f3;color:#09624f;font-weight:650}\n.compareRow .link{font-weight:600}\n.legacyCases{margin-top:14px}\n.legacyCases summary{color:var(--accent);font-weight:600}\n.legacyCases[open] .miniTable{background:white;margin-top:8px}\n.dialog h2,.dialog .muted{overflow-wrap:anywhere}\n.dialog .fields{grid-template-columns:repeat(2,minmax(0,1fr))}\n.dialog .fields .full{min-width:0}\n@media(max-width:680px){\n .compareRow{grid-template-columns:1.1fr .8fr .95fr 1fr 1fr;padding:9px 10px;font-size:12px;gap:4px}\n .compareRow .link{white-space:normal;text-align:left}\n .watchText{margin-left:0}\n .compareRow>span:last-child{grid-column:1/-1;font-size:12px;color:var(--muted)}\n .compareRow:first-child>span:last-child{display:none}\n .compareRow:not(:first-child)>span:last-child::before{content:'最大损失情景 · '}\n .miniRow{gap:4px;padding:8px;font-size:12px}\n .effectPair small{font-size:12px}\n}\n@media(max-width:540px){\n .selectItem{gap:8px}\n .importPoints{min-width:34px}\n .selectItem small{font-size:11px}\n .barheader .tools{flex-wrap:wrap}\n}\n@media(max-width:960px){\n .grid{padding:14px 12px;gap:8px}\n .grid.normal{grid-template-columns:minmax(120px,1.4fr) 94px 90px 80px 48px 67px 54px 32px}\n .metric{padding:0 15px}.overview{padding:17px}\n .live .inner{padding:15px}\n}\n@media(max-width:820px){\n .grid{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:12px 8px;position:relative;padding:17px}\n .grid.head{display:none}\n .grid>.name{grid-column:1/-1;padding-right:32px}\n .grid>.icon{position:absolute;right:10px;top:10px}\n .cell[data-label]::before{display:block;content:attr(data-label);font-size:11px;color:var(--muted);margin-bottom:4px}\n .grid.footrow{display:flex;flex-wrap:wrap;gap:12px}\n .overview{grid-template-columns:1.4fr 1fr;gap:15px}\n .metric:nth-child(3){border:0;padding:0}\n .metric .num{font-size:25px}\n .metric select{max-width:185px}\n .barheader,.tabsbar{flex-wrap:wrap}\n .tabs{gap:18px}\n .barheader .tools{flex-wrap:wrap}\n .dialog{padding:18px}\n .brandicon{width:39px;height:39px}\n .live{inset:3px;width:auto}\n .inner{padding:16px 12px}\n .offline .tools button{padding:7px 9px}\n}\n@media(max-width:480px){\n .overlay{padding:6px}\n .live .inner{padding:11px}\n .grid{padding:13px}\n .tools,.brand{gap:6px}\n .stars button{font-size:15px}\n h1{font-size:19px}\n .tabs{gap:15px}\n .tabs button{font-size:14px}\n .metric{padding-left:10px}.metric:first-child{padding-right:3px}\n .metric select{padding:6px}\n .metric .num{font-size:23px}\n .overview{padding:12px;gap:11px}\n .dialog{padding:16px}\n .fields{gap:12px}\n .dialog .actions{gap:6px}\n .actions button{padding:7px 9px}\n}\n@media(max-width:370px){\n .grid:not(.footrow){grid-template-columns:repeat(2,minmax(0,1fr))!important}\n .overview{grid-template-columns:1.15fr 1fr}\n .metric{padding-inline:4px}\n .metric .between,.dialog .actions{flex-wrap:wrap}\n .title{gap:4px}\n .miniRow{font-size:11px}\n}\n";
// Pure recommendation engine. Network, persistent storage and the page stay outside.
const modes = {
  balanced: '均衡分配', favorite: '偏好优先', safe: '稳健分配',
  broad: '兼顾多门', custom: '自定义'
};
const defaults = {
  budget: 100, mode: 'balanced', refresh: true, threshold: 3,
  growth: 10, exponent: 1, trend: true
};
const MINUTE = 60_000;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
const integer = (x, lo, hi) => Number.isSafeInteger(x) && x >= lo && x <= hi;
function validateCourse(c) {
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
function addSample(c, time) {
  const last = c.history?.at(-1);
  const h = (c.history || []).filter(([t]) => t >= time - 7 * 1440 * MINUTE && t < time);
  if (last && time > last[0] && time - last[0] < MINUTE && h.length > 1) h.pop();
  h.push([time, c.count, c.capacity]);
  c.history = h.slice(-3400);
  c.updated = time;
  c.failed = false;
}
function delta(c, minutes) {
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
function measure(c, now) {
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
function conflict(a,b) {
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
function analyze(courses, settings={}, now=Date.now()) {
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



// The old model stays independent, both for validation and as a reproducible comparator.
const strategies={balanced:'均衡', cautious:'稳健', focus:'进取', legacy:'1.1 对照'};
const impacts={optional:'可替代',normal:'一般',important:'影响后续',essential:'优先力保'};
const factors={optional:1,normal:2,important:4,essential:6};
const planDefaults={...defaults,plan:'balanced',deadline:0,stress:10};
// https://bksy.ecnu.edu.cn/28/8b/c40503a796811/page.htm
// Local calendar only. No guessing the deadline from a numeric turn ID.
function calendarRound(now) {
  const periods=[['第一轮',14,16],['第二轮',23,25]];
  for(const [name,start,end] of periods){
    const opens=Date.UTC(2026,11,start,2), deadline=Date.UTC(2026,11,end,8);
    if(now>=opens && now<deadline)return {name,deadline};
  }
  return null;
}
// Illustrative, discrete bid distributions. These are assumptions, never fitted parameters.
const profiles=[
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
function lottery(n,seats,profile,x) {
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
function forecast(c,cfg,now) {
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
function marginal(row,base,budget,spare) {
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

function plan(courses,settings={},now=Date.now(),visitLimit) {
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

const directoryPath='https://faculty.ecnu.edu.cn/_s2/flss/list.psp';
const tidy=x=>String(x??'').normalize('NFKC').replace(/[\u200b-\u200d\ufeff]/g,'').trim();
const compact=x=>tidy(x).replace(/\s/g,'');
function teacherNames(value){
  const names=tidy(value).split(/[、,;\/|\n]+/).flatMap(s=>{
    const parts=s.trim().split(/\s+/);
    return parts.every(p=>/^[\p{Script=Han}]{2,5}$/u.test(p))?parts:[s.trim()];
  });
  return [...new Set(names.filter(Boolean))];
}
function facultyLink(name){
  const key=tidy(name).replace(/\s*[（(][^()（）]*[）)]$/u,'').trim();
  if(!key || /^(暂无.*|待定|未定|待安排|未知|无|未安排|详见.*|教师团队|外聘教师)$/.test(key)
    || !/^[\p{L}\p{M}·.'’ -]{2,80}$/u.test(key))return '';
  // The directory splits the whole URL at "&" and decodes the keyword twice.
  return directoryPath+'?keyword='+encodeURIComponent(encodeURIComponent(key))+
    '&selectedCareers=&selectedDepartments=&selectedletters=&from=ecnu-wish';
}
function profileLink(value){
  if(!value)return '';
  try {
    const u=new URL(value,directoryPath);
    if(u.hostname!=='faculty.ecnu.edu.cn'||u.port||u.username||u.password||
      !/^https?:$/.test(u.protocol)||!/^\/_s\d+\/[\w-]+\/main\.psp$/.test(u.pathname)||u.search||u.hash)return '';
    u.protocol='https:';
    return u.href;
  }catch{return '';}
}
function followFaculty(){
  const here=new URL(location.href);
  if(here.origin+here.pathname!==directoryPath || here.searchParams.get('from')!=='ecnu-wish')return;
  let name;
  try{name=decodeURIComponent(here.searchParams.get('keyword')||'');}catch{return;}
  if(!name || facultyLink(name)!==here.href)return;
  const observer=new MutationObserver(check);
  const timer=setTimeout(stop,12000);
  function stop(){observer.disconnect();clearTimeout(timer);}
  function check(){
    if(location.href!==here.href)return stop();
    const results=document.querySelector('.wp_tw_searchTeachers');
    const items=results?.querySelectorAll('.tec_rec');
    if(!items?.length){
      if(results?.querySelector('.tips'))stop();
      return;
    }
    stop();
    if(items.length!==1 || document.querySelector('#keyword')?.value.trim()!==name)return;
    const pages=document.querySelector('#wp_search_pages')?.textContent||'';
    if(/共\s*(?:[2-9]|\d{2,})\s*(?:页|条|记录)|页码\s*[:：]\s*\d+\s*\/\s*(?:[2-9]|\d{2,})/.test(pages))return;
    const card=items[0].querySelector('a.news_box');
    if(tidy(card?.querySelector('.news_title')?.textContent)!==name)return;
    const link=profileLink(card.getAttribute('href'));
    if(link)location.replace(link);
  }
  observer.observe(document.documentElement,{subtree:true,childList:true});
  check();
}

function timeText(row){
  const raw=[row?.dateTimePlace?.text,row?.dateTimePlace,row?.timePlace?.text,row?.timePlace,row?.when]
    .find(x=>typeof x==='string'&&x.trim())||'';
  if(typeof raw!=='string'||raw.length>4096)return '';
  return tidy(raw.replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]+>/g,' ').replace(/&nbsp;/gi,' '));
}
const dayNumber=x=>/^[1-7]$/.test(String(x))?+x:/^[日天]$/.test(x)?7:Math.max(0,' 一二三四五六'.indexOf(x));
// Expand each meeting into (week, weekday, period) entries. A room change,
// reversed row order or a split period must not change the comparison.
function numbers(spec,limit,parity=''){
  const out=new Set();
  for(const part of spec.split(/[,、]/)){
    const m=part.match(/^(\d{1,2})(?:-(\d{1,2}))?$/);
    if(!m)return [];
    const a=+m[1], b=+(m[2]||a);
    if(!a||b<a||b>limit)return [];
    for(let k=a;k<=b;k++)if(!parity||k%2===(parity==='单'?1:0))out.add(k);
  }
  return [...out];
}
function timetable(slots){
  if(!slots.length||slots.some(s=>!s?.day||!s.units.length||!s.weeks.length))return null;
  const full=new Set(), weekly=new Set();
  for(const s of slots){
    for(const u of s.units){
      weekly.add(s.day+':'+u);
      for(const w of s.weeks)full.add(w+':'+s.day+':'+u);
    }
  }
  const key=set=>[...set].sort().join('|');
  return {weekly:key(weekly),full:slots.some(s=>s.weeks.includes('?'))?'':key(full),kind:slots[0].kind||'week'};
}
function parseSlot(line){
  let s=compact(line.replace(/(\d周)\s+([一二三四五六日天])(?=\s*第?\d)/g,'$1 周$2'))
    .replace(/星期|礼拜/g,'周').replace(/天/g,'日').replace(/[~～—–至]/g,'-')
    .replace(/(\d)\(([单双])\)周/g,'$1周($2)').replace(/(\d)([单双])周/g,'$1周($2)');
  const days=[...s.matchAll(/周([一二三四五六日1-7])/g)].filter(m=>!/\d$/.test(s.slice(0,m.index))||!/\d/.test(m[1]));
  if(days.length!==1)return null;
  const day=dayNumber(days[0][1]);
  s=s.slice(0,days[0].index)+' '+s.slice(days[0].index+days[0][0].length);
  const parity=s.match(/([单双])(?:周|[)\]}]|$)/)?.[1]||'';
  const ranges=[...s.matchAll(/(?:第)?(\d{1,2}(?:[-,、]\d{1,2})*)周/g)];
  if(ranges.length>1||(/单/.test(s)&&/双/.test(s)))return null;
  const weeks=ranges.length?numbers(ranges[0][1],53,parity):['?'];
  if(ranges.length)s=s.replace(ranges[0][0],' ');
  const periods=[...s.matchAll(/(?:第)?(\d{1,2}(?:[-,、]\d{1,2})*)节/g)];
  if(periods.length>1)return null;
  const spec=periods[0]?.[1]||s.match(/^[\s:()[\]单双周,]*第?(\d{1,2}[-,、]\d{1,2})(?!\d)/)?.[1];
  if(!spec || /(?:补课|停课|调课|除外|另排|待定)/.test(s))return null;
  return {day,weeks,units:numbers(spec,24)};
}
function textSchedule(value){
  const text=tidy(value);
  if(text.length>4096||/另排|待定|停课|调课|待排|补课/.test(text))return null;
  const lines=text.replace(/(\d\s*节[^;\n\r]*?)[ \t]+(?=(?:第)?\d{1,2}(?:[~～至—,-]\d{1,2})*周[ \t]*(?:星期|周|礼拜))/g,'$1;')
    .split(/[;\n\r]+/).filter(s=>/星期|礼拜|周\s*[一二三四五六日天1-7]|\d\s*节/.test(s));
  if(!lines.length||lines.length>100)return null;
  return timetable(lines.map(parseSlot));
}
function structuredSchedule(row){
  const groups=row.scheduleGroups?.filter?.(g=>g?.schedules?.length)||[];
  const choices=groups.filter(g=>!g.default);
  const group=row.scheduleGroupAssoc;
  if((choices.length>1||group)&&(!group||!groups.some(g=>String(g.id)===String(group))))return {ambiguous:true};
  const selected=groups.filter(g=>g.default||!group||String(g.id)===String(group));
  const entries=groups.length?selected.flatMap(g=>g.schedules):row.schedules;
  if(!Array.isArray(entries)||!entries.length||entries.length>500)return null;
  const slots=entries.map(e=>{
    if(!e)return null;
    const day=dayNumber(e.weekday), units=numbers(e.startUnit+'-'+(e.endUnit??e.startUnit),24);
    const spec=e.weekIndexes??e.weekIndices??e.weeks??e.weekIndex??e.week;
    const bits=String(e.weekState??spec??'');
    if(/^[01]{8,64}$/.test(bits)){
      const weeks=[...bits].flatMap((v,i)=>v==='1'?[i]:[]);
      return {day,units,weeks,kind:'bitmap'};
    }
    const date=String(e.date??e.lessonDate??'').match(/^\d{4}-\d\d-\d\d/);
    if(spec!=null && String(spec).length<256)return {day,units,weeks:numbers(String(spec),53)};
    if(date)return {day,units,weeks:[date[0]],kind:'date'};
    return {day,units,weeks:['?']};
  });
  if(new Set(slots.map(s=>s?.kind||'week')).size>1)return null;
  return timetable(slots);
}
function scheduleOf(row){
  const detailed=structuredSchedule(row);
  if(detailed?.ambiguous)return null;
  const printed=textSchedule(timeText(row));
  if(detailed?.full)return detailed;
  if(printed && detailed && printed.weekly!==detailed.weekly)return null;
  return printed||detailed;
}
// The simple catalog uses "中文名|English title". The query returns nameZh.
function sameTitle(a,b){
  const primary=x=>compact(x).split('|')[0];
  return !!primary(a)&&primary(a)===primary(b);
}
function scheduleLabel(schedule){
  if(!schedule)return '';
  const periods=new Map();
  for(const pair of schedule.weekly.split('|')){
    const [day,u]=pair.split(':');
    if(!periods.has(day))periods.set(day,[]);
    periods.get(day).push(Number(u));
  }
  const pack=values=>{
    const sorted=[...new Set(values)].sort((a,b)=>a-b);
    const spans=[];
    for(let i=0;i<sorted.length;i++){
      const start=sorted[i];
      while(sorted[i+1]===sorted[i]+1)i++;
      spans.push(start===sorted[i]?start:start+'–'+sorted[i]);
    }
    return spans.join('、');
  };
  const units=new Map();
  if(schedule.full&&schedule.kind==='week'){
    for(const triple of schedule.full.split('|')){
      const [week,day,u]=triple.split(':');
      const key=day+':'+u;
      if(!units.has(key))units.set(key,[]);
      units.get(key).push(+week);
    }
  }
  const output=[];
  for(const [day,values] of periods){
    const grouped=new Map();
    for(const unit of values){
      const weeks=pack(units.get(day+':'+unit)||[]);
      if(!grouped.has(weeks))grouped.set(weeks,[]);
      grouped.get(weeks).push(unit);
    }
    for(const [weeks,list] of grouped)output.push('周'+'日一二三四五六日'[day]+' 第'+pack(list)+'节'+
      (weeks?' · '+weeks+'周':schedule.full?'':' · 周次待核实'));
  }
  return output.join('\n');
}
function sameSection(a,b){
  if(a.lesson && b.lesson)return String(a.lesson)===String(b.lesson);
  return !!compact(a.code)&&compact(a.code).toUpperCase()===compact(b.code).toUpperCase();
}
function compareSections(base,others){
  const matches=[], uncertain=[];
  const start=base.schedule;
  let excluded=0;
  for(const row of others){
    if(!sameTitle(base.name,row.name)||sameSection(base,row))continue;
    const s=row.schedule;
    if(!start||!s){uncertain.push(row);continue;}
    if(start.weekly!==s.weekly){excluded++;continue;}
    if(!start.full||!s.full||s.kind!==start.kind)uncertain.push(row);
    else if(start.full===s.full)matches.push(row);
    else excluded++;
  }
  const ratio=r=>r.capacity>0&&Number.isInteger(r.count)?r.count/r.capacity:Infinity;
  matches.sort((a,b)=>ratio(a)-ratio(b)||a.code.localeCompare(b.code));
  return {base,matches,uncertain,excluded};
}





// Only counts obtained on demand go in this separate, bounded history.
// A comparison must never edit the saved planner or a watch-list entry.
function comparisonSamples(previous,row,now){
  const cutoff=now-24*60*MINUTE;
  const samples=(Array.isArray(previous)?previous:[]).filter(p=>Array.isArray(p)&&p.length===3&&
    p.every(Number.isSafeInteger)&&p[0]>=cutoff&&p[0]<=now&&p[1]>=0&&p[1]<=999999&&p[2]>0&&p[2]<=999999);
  if(row.fresh&&row.observed>0&&row.observed<=now&&row.observed>=cutoff&&
    Number.isInteger(row.count)&&Number.isInteger(row.capacity)&&row.capacity>0){
    samples.push([row.observed,row.count,row.capacity]);
  }
  const sorted=samples.sort((a,b)=>a[0]-b[0]);
  const out=[];
  for(const s of sorted){
    if(out.length&&Math.floor(out.at(-1)[0]/MINUTE)===Math.floor(s[0]/MINUTE))out.pop();
    out.push(s);
  }
  return out.slice(-120);
}
function teacherChoice(name,preferences){
  const names=teacherNames(name);
  const marks=names.map(n=>preferences.get(n)||{});
  return {avoid:marks.some(m=>m.mode==='avoid'),favorite:marks.some(m=>m.mode==='favorite'),
    rating:marks.reduce((s,m)=>s+(m.rating||3),0)/(names.length||1),
    tags:marks.flatMap((m,i)=>{
      const note=[m.mode==='avoid'?'不考虑':m.mode==='favorite'?'收藏':'',m.rating?m.rating+' 星':'',m.note].filter(Boolean);
      return note.length?[(names.length>1?names[i]+' · ':'')+note.join(' · ')]:[];
    })};
}
function sectionCode(c){
  return String(c.courseCode||c.code?.split('.')[0]||'').trim().toUpperCase();
}
function countUsable(r,now){
  return r.fresh&&Number.isInteger(r.count)&&r.count>=0&&Number.isInteger(r.capacity)&&r.capacity>0
    &&r.observed>0&&now>=r.observed&&now-r.observed<=10*MINUTE;
}
function matchedTime(a,b){
  return !!a.schedule?.full&&a.schedule.kind===b.schedule?.kind&&a.schedule.full===b.schedule.full;
}
function issueFor(courses,index,base,row,now){
  const c=courses[index];
  if(!c?.selected||!sameSection(base,c)||!sameTitle(c.name,row.name)||sameSection(base,row))return '请重新核对当前教学班';
  if(!matchedTime(base,row))return '完整时间未核实';
  if(!sectionCode(c)||sectionCode(c)!==sectionCode(row))return '课程代码不同或缺失';
  if(courses.some((r,i)=>i!==index&&!r.watch&&sameSection(r,row)))return '已在分配清单';
  if(!countUsable(row,now)||!countUsable(base,now))return '请更新人数和容量';
  return '';
}
function estimateRow(row,extra,taken,combined,cfg,now){
  const measured=measure({...row,taken,combined,included:!extra,updated:row.observed,failed:false},now);
  const {n,seats,d60}=measured;
  if(seats<=0||n<1||combined&&row.count<taken)return null;
  const f=forecast(measured,cfg,now);
  // A short burst need not be a sustained trend. Test one repeat of the
  // largest recent increase as a separate stress case, without compounding.
  const h=row.history||[];
  let burst=0;
  if(cfg.trend&&f.remaining>0)for(let i=h.length-1;i>0;i--){
    const [t,v,cap]=h[i], [then,prev,prevCap]=h[i-1];
    if(cap!==row.capacity||prevCap!==cap||then<now-60*MINUTE)break;
    if(t-then<MINUTE)continue;
    burst=Math.max(burst,Math.ceil((v-prev)*Math.min(1,f.remaining*MINUTE/(t-then))));
  }
  const pressure=Math.max(n+burst,f.stress);
  const tier=n>seats?3:pressure>seats?2:pressure===seats?1:0;
  return {n,seats,pressure,tier,ratio:pressure/seats,d60,burst,trend:!f.reason,
    label:['有余量','可能满员','可能超额','已超额'][tier]};
}
function rankAlternatives(a,b){
  return Number(!!a.reason)-Number(!!b.reason)||Number(a.preference.avoid)-Number(b.preference.avoid)||
    (a.risk?.tier??4)-(b.risk?.tier??4)||Number(b.preference.favorite)-Number(a.preference.favorite)||
    b.preference.rating-a.preference.rating||(a.risk?.ratio??Infinity)-(b.risk?.ratio??Infinity)||
    (a.risk?.n/a.risk?.seats||0)-(b.risk?.n/b.risk?.seats||0);
}
function assessSections(report,courses,index,cfg,preferences,now){
  const c=courses[index],expired=cfg.deadline>0&&cfg.deadline<=now;
  const later=!!(c.taken||c.combined||cfg.calendarLabel==='第二轮');
  const assess=(row,mine=false)=>{
    const preference=teacherChoice(row.teacher,preferences);
    const watch=mine?null:courses.find(x=>x.watch&&sameSection(x,row));
    const prior=mine?c:watch;
    const needsPrior=!mine&&later&&!(prior?.taken||prior?.combined);
    let reason=mine?(countUsable(row,now)?'':'请更新当前班人数'):issueFor(courses,index,report.base,row,now);
    const risk=!reason&&!needsPrior?estimateRow(row,!mine,prior?.taken||0,!!prior?.combined,cfg,now):null;
    if(!risk&&!needsPrior&&!reason)reason='请核对往轮名额';
    return {...row,preference,risk,reason,needsPrior,prior:watch};
  };
  const base=assess(report.base,true);
  const matches=report.matches.map(r=>assess(r)).sort((a,b)=>Number(a.needsPrior)-Number(b.needsPrior)||rankAlternatives(a,b));
  const options=matches.filter(r=>!r.reason&&!r.preference.avoid&&r.risk);
  const best=options[0];
  const canAdvise=!expired&&base.risk&&best;
  let choice=canAdvise?(rankAlternatives(best,base)<0?best:base):null;
  // If just one more enrolment would erase the advantage, prefer waiting.
  // The extra student is a stress test; the comparison already counted us.
  let fragile=null;
  if(choice&&choice!==base&&!base.preference.avoid){
    const s=choice.risk, pressure=s.pressure+1, n=s.n+1;
    const tier=n>s.seats?3:pressure>s.seats?2:pressure===s.seats?1:0;
    const stressed={...choice,risk:{...s,n,pressure,tier,ratio:pressure/s.seats}};
    if(rankAlternatives(stressed,base)>=0){
      fragile=choice;
      choice=null;
    }
  }
  return {...report,base,matches,choice,expired,fragile};
}
function withCounts(c,row){
  return {...c,count:row.count,capacity:row.capacity,updated:row.observed,
    history:row.history||[],failed:false,teacher:row.teacher||c.teacher,when:row.when||c.when};
}
// Use the same timestamp, settings and unchanged courses for both solves.
// Keep the original bid as a tie-break reference, never as a new submission.
function simulateSection(courses,index,base,target,cfg,now,prior){
  const error=issueFor(courses,index,base,target,now);
  if(error)return {error};
  const source=courses[index];
  const other=courses.find(c=>c.watch&&sameSection(c,target));
  if(!prior&&(source.taken||source.combined||cfg.calendarLabel==='第二轮')&&!(other?.taken||other?.combined))
    return {error:'请填写备选班往轮已占名额。'};
  const taken=prior?.taken??other?.taken??0,combined=prior?.combined??other?.combined??false;
  const current={...withCounts(source,base),included:true};
  const replacement={...withCounts(source,target),code:target.code,courseCode:target.courseCode||source.courseCode,
    teacher:target.teacher,lesson:target.lesson||'',included:false,selected:false,taken,combined};
  const invalid=validateCourse(current)||validateCourse(replacement);
  if(invalid)return {error:invalid};
  if(replacement.capacity<=taken)return {error:'备选班本轮没有可分配名额。'};
  const beforeCourses=courses.map((c,i)=>i===index?current:c);
  const afterCourses=courses.map((c,i)=>i===index?replacement:c).filter(c=>c!==other);
  const before=plan(beforeCourses,cfg,now),after=plan(afterCourses,cfg,now);
  if(before.error||after.error)return {error:before.error||after.error};
  const rows=before.rows.filter(c=>!c.watch).map(r=>{
    const next=after.rows.find(n=>n.id===r.id);
    return {id:r.id,name:r.name,old:r.suggest??0,next:next.suggest??0,diff:(next.suggest??0)-(r.suggest??0),
      switched:r.id===source.id,locked:r.lock,stale:r.stale||next.stale};
  });
  const changes=before.selected.scores.slice(0,before.regular).map((s,i)=>after.selected.scores[i]-s);
  const targetRow=after.rows.find(r=>r.id===source.id);
  const swing=[];
  let maxShift=0;
  for(const step of [-1,1]){
    if(target.count+step<0||combined&&target.count+step<taken)continue;
    const shifted={...replacement,count:replacement.count+step,history:[...replacement.history.slice(0,-1),
      [replacement.updated,replacement.count+step,replacement.capacity]]};
    const variant=plan(afterCourses.map(c=>c===replacement?shifted:c),cfg,now);
    if(!variant.error){
      swing.push(variant.rows.find(r=>r.id===source.id).suggest);
      for(const r of rows){
        const delta=Math.abs((variant.rows.find(x=>x.id===r.id).suggest??0)-r.next);
        maxShift=Math.max(maxShift,delta);
      }
    }
  }
  return {rows,before,after,targetRow,release:-rows.find(r=>r.switched).diff,maxShift,
    low:Math.min(targetRow.suggest,...swing),high:Math.max(targetRow.suggest,...swing),
    better:changes.filter(x=>x>0).length,worse:changes.filter(x=>x<0).length,regular:changes.length};
}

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



// Only first-party course lookups are allowed.
const ORIGIN='https://byyt.ecnu.edu.cn';
const ROOT='/course-selection-api/api/v1/student/course-select/';
function routeInfo(loc) {
  const match = (loc.pathname+loc.hash).match(/\/course-select\/(\d+)\/turn\/(\d+)(?:[/?#]|$)/);
  if (loc.origin!==ORIGIN || !loc.pathname.startsWith('/course-selection/') || !match) return null;
  return {turn:match[2], key:match[1]+'.'+match[2]};
}
function parseCount(data) {
  function int(x) {
    return /^\d{1,6}$/.test(String(x)) ? Number(x) : NaN;
  }
  const capacity=int(data?.limitCount), count=int(data?.stdCount);
  if (!(capacity>0) || !Number.isFinite(count)) throw new Error('未取得有效人数或容量，请对照页面手动录入');
  return {count, capacity};
}
function parseCatalog(data) {
  const list=Array.isArray(data)?data:data?.lessons;
  if (!Array.isArray(list)) throw new Error('目录格式暂不支持，请手动录入');
  const text=x=>String(x??'').trim().slice(0,160);
  return list.filter(x=>x && /^\d+$/.test(String(x.id)) && text(x.courseName)).map(x=>({
    lesson:String(x.id), name:text(x.courseName), teacher:text(x.teacherName),
    code:text(x.lessonCode), courseCode:text(x.courseCode), when:timeText(x)
  }));
}
function batchCount(value){
  // In the school's std-count map the first field is total enrolment.
  // Schedule groups have their own counts, keyed by group ID.
  const first=String(value??'').split('-')[0];
  return /^\d{1,6}$/.test(first)?Number(first):null;
}
function nonnegative(x){
  return /^\d{1,6}$/.test(String(x))?Number(x):null;
}
function lessonGroups(item,detail){
  const source=detail?.scheduleGroups;
  if(!Array.isArray(source)||source.length<2)return [];
  const groups=source.filter(g=>g && !g.default && /^\d+$/.test(String(g.id))).map(g=>({
    id:String(g.id),no:nonnegative(g.no),capacity:nonnegative(g.limitCount),
    when:timeText(g),count:null
  })).filter(g=>g.no!==null).sort((a,b)=>a.no-b.no);
  if(new Set(groups.map(g=>g.id)).size!==groups.length || new Set(groups.map(g=>g.no)).size!==groups.length)
    return [];
  const no=selectedGroupNo(item);
  const assoc=detail.scheduleGroupAssoc||null;
  if(item.selected){
    const choice=groups.find(g=>assoc!=null?g.id===String(assoc):g.no===no);
    if(choice && (no==null || choice.no===no))choice.mine=true;
  }
  return groups;
}
function joinGroupCounts(groups,rows){
  if(!Array.isArray(rows))throw new Error('未识别分班人数格式');
  const counts=new Map();
  for(const row of rows){
    const id=String(row?.id);
    counts.set(id,counts.has(id)?null:nonnegative(row?.stdCount));
  }
  return groups.map(g=>({...g,count:counts.get(g.id)??null}));
}
function matchingLesson(item,detail){
  if(!detail || String(detail.id)!==item.lesson)return false;
  const names=[detail.course?.nameZh,detail.courseName,detail.course?.name].filter(x=>typeof x==='string'&&x.trim());
  return !names.length||names.some(name=>sameTitle(item.name,name));
}
function sectionDetail(item,detail,bulk){
  const teacher=Array.isArray(detail?.teachers)?detail.teachers.map(t=>
    typeof t==='string'?t:t?.nameZh||t?.name).filter(x=>typeof x==='string').join('、'):'';
  const when=timeText(detail)||item.when||'';
  const schedule=scheduleOf({...detail,dateTimePlace:null,timePlace:null,when});
  const row={...item,when:when||scheduleLabel(schedule),schedule,teacher:teacher||detail?.teacherName||item.teacher,
    groups:lessonGroups(item,detail)};
  const capacity=detail?.limitCount;
  if(/^\d{1,6}$/.test(String(capacity))&&+capacity>0)row.capacity=+capacity;
  const count=batchCount(bulk)??batchCount(detail?.stdCount);
  if(count!==null)Object.assign(row,{count,fresh:true});
  return row;
}
function liveReader(scope) {
  // Metadata is scoped to this tab and round. Never cache a count as live.
  const schedules=new Map();
  async function read(id,ids,signal,kind='') {
    if (!scope || scope.key!==routeInfo(location)?.key || !/^\d+$/.test(id??scope.turn))
      throw new Error('请先进入对应的选课轮次');
    const countsOnly=kind==='counts';
    let endpoint = id==null ? 'simplest-lessons/'+scope.turn : 'count-info?lessonId='+id;
    if(kind==='groups')endpoint='schedule-group-std-count/'+id;
    let bodyText;
    if(ids){
      const studentId=Number(scope.key.split('.')[0]),turnId=Number(scope.turn);
      if(!ids.length||ids.length>20||![studentId,turnId,...ids].every(x=>Number.isSafeInteger(x)&&x>0))
        throw new Error('教学班或批次编号无效');
      // This is the course directory's search form. Do not include planner data.
      const query={turnId,studentId,ids,pageNo:1,pageSize:20};
      try{
        const options=JSON.parse(localStorage.getItem('cs-course-select-options'));
        const semester=Number(options?.semester?.id);
        if(Number(options?.turn?.id)===turnId && Number.isSafeInteger(semester)&&semester>0)query.semesterId=semester;
      }catch{/* Older clients may have no stored semester. */}
      endpoint=countsOnly?'std-count':'query-lesson/'+studentId+'/'+turnId;
      bodyText=JSON.stringify(countsOnly?{lessonIds:ids}:query);
    }
    const url = new URL(ROOT+endpoint,ORIGIN);
    const headers = new Headers({Accept:'application/json'});
    if(bodyText)headers.set('Content-Type','application/json');
    // The platform uses its current login session for these same-origin lookups.
    // Neither request headers nor session values are saved by the planner.
    const sessionKey = 'cs-course-select-student-token';
    let session=localStorage.getItem(sessionKey) || sessionStorage.getItem(sessionKey);
    if (!session) {
      const item=document.cookie.split('; ').find(s=>s.startsWith(sessionKey+'='));
      if (item) session=decodeURIComponent(item.slice(sessionKey.length+1));
    }
    if (session) headers.set('Authorization',session);
    let res;
    const seconds=ids&&!countsOnly?24:15;
    const timeout=AbortSignal.timeout(seconds*1000);
    try {
      res=await fetch(url,{method:bodyText?'POST':'GET',body:bodyText,headers,mode:'same-origin',credentials:'same-origin',
        redirect:'error',cache:'no-store',signal:signal?AbortSignal.any([timeout,signal]):timeout});
    } catch {
      signal?.throwIfAborted();
      if(timeout.aborted)throw new Error('等待 '+seconds+' 秒后超时，请稍后重试');
      throw new Error('连接未完成，请确认选课页面仍能正常查询');
    }
    if ([401,403].includes(res.status)) throw new Error('请在教务系统检查登录或选课权限');
    if (res.status===429) throw new Error('查询较频繁，请稍后再试');
    if (!res.ok) throw new Error('教务系统返回 '+res.status+'，请稍后重试');
    const body = await res.json().catch(()=>null);
    if (body?.result!==0 || body?.data==null) throw new Error('系统未返回有效数据，请核对登录状态与轮次');
    return body.data;
  }
  async function lookup(items,signal,progress=()=>{},options={}){
    const visible=visibleSections(items);
    const details=new Map(),counts=new Map(),warnings=[],dates=new Map(),reused=new Set();
    const valid=items.filter(r=>r.lesson);
    if(!options.force)for(const item of valid){
      const cached=schedules.get(item.lesson);
      const elapsed=Date.now()-cached?.time;
      if(cached&&elapsed>=0&&elapsed<30*60000&&cached.code===item.code&&sameTitle(cached.name,item.name)){
        details.set(item.lesson,cached.meta);reused.add(item.lesson);
      }
    }
    const collect=()=>items.map((c,i)=>{
      const row=sectionDetail({...c,...visible[i]},details.get(c.lesson),counts.get(c.lesson));
      const cache=schedules.get(c.lesson);
      return {...row,observed:row.fresh?dates.get(c.lesson)||0:0,
        cached:reused.has(c.lesson),scheduleTime:cache?.time||0};
    });
    const notify=()=>{
      if(!signal.aborted&&options.partial)options.partial(collect());
    };
    notify();
    // A timetable timeout must not prevent even the first count lookup.
    async function load(countsOnly){
      const requests=countsOnly?valid:valid.filter(r=>!reused.has(r.lesson));
      const chunks=Math.ceil(requests.length/20);
      for(let i=0;i<requests.length;i+=20){
        signal.throwIfAborted();
        const batch=requests.slice(i,i+20);
        const label=countsOnly?'人数':'排课';
        progress('查询'+label+' · 第 '+(1+i/20)+' / '+chunks+' 批');
        try{
          const result=await read(null,batch.map(c=>Number(c.lesson)),signal,countsOnly?'counts':'schedule');
          signal.throwIfAborted();
          const time=Date.now();
          if(countsOnly){
            for(const r of batch)if(Object.hasOwn(result,r.lesson)&&batchCount(result[r.lesson])!==null){
              counts.set(r.lesson,result[r.lesson]);dates.set(r.lesson,time);
            }
          }else{
            const list=Array.isArray(result)?result:result?.lessons;
            if(!Array.isArray(list))throw new Error('未识别课程详情格式');
            for(const detail of list){
              const row=batch.find(c=>c.lesson===String(detail?.id));
              if(!row||!matchingLesson(row,detail))continue;
              details.set(row.lesson,detail);
              if(!dates.has(row.lesson)&&batchCount(detail.stdCount)!==null)dates.set(row.lesson,time);
              const {dateTimePlace,timePlace,when,teachers,teacherName,limitCount,schedules:slots,scheduleGroups,scheduleGroupAssoc}=detail;
              const meta={dateTimePlace,timePlace,when,teachers,teacherName,limitCount,schedules:slots,scheduleGroups,scheduleGroupAssoc};
              if(scheduleOf(meta)?.full){
                if(schedules.size>=240)schedules.delete(schedules.keys().next().value);
                schedules.set(row.lesson,{time,code:row.code,name:row.name,meta});
              }else schedules.delete(row.lesson);
            }
          }
        }catch(e){
          signal.throwIfAborted();
          warnings.push({countsOnly,message:label+'查询失败，'+e.message});
          break;
        }
        notify();
      }
    }
    await Promise.all([load(false),load(true)]);
    signal.throwIfAborted();
    const rows=collect();
    if(valid.length&&!details.size&&!warnings.some(w=>!w.countsOnly)&&rows.some(r=>!r.when))
      warnings.push({message:'教务目录没有返回对应班号的排课详情'});
    return {rows,warnings};
  }
  async function groupInfo(item,signal,groups){
    if(!groups){
      const result=await read(null,[Number(item.lesson)],signal);
      signal.throwIfAborted();
      const list=Array.isArray(result)?result:result?.lessons;
      const detail=Array.isArray(list)&&list.find(row=>matchingLesson(item,row));
      if(!detail)throw new Error('本轮目录未返回该教学班的排课信息');
      groups=lessonGroups(item,detail);
    }
    if(!groups.length)return {groups:[],groupTime:Date.now()};
    try{
      const data=await read(item.lesson,null,signal,'groups');
      signal.throwIfAborted();
      const joined=joinGroupCounts(groups,data);
      return {groups:joined,groupTime:Date.now(),groupWarning:joined.some(g=>g.count===null)?'部分分班人数暂未返回':''};
    }catch(e){
      signal.throwIfAborted();
      return {groups:groups.map(g=>({...g,count:null})),groupWarning:e.message};
    }
  }
  async function fillCounts(rows,signal,progress,warnings,partial){
    const needs=rows.filter(r=>r.lesson&&(!r.fresh||!r.capacity));
    const blocked=warnings.some(w=>/频繁|登录|权限/.test(w.message));
    // Limit single-class fallback requests if a large query failed.
    const missing=blocked?[]:needs.slice(0,6);
    for(let i=0;i<missing.length;i++){
      const r=missing[i];
      if(i)await new Promise(resolve=>setTimeout(resolve,400));
      signal.throwIfAborted();
      progress('正在补查人数 · '+(i+1)+' / '+missing.length);
      try{Object.assign(r,parseCount(await read(r.lesson,null,signal)),{fresh:true,observed:Date.now()});}
      catch(e){
        signal.throwIfAborted();
        warnings.push({countsOnly:true,message:'单班人数查询失败，'+e.message});
        if(!/未取得有效人数/.test(e.message))break;
      }
      if(!signal.aborted)partial?.();
    }
    const incomplete=needs.filter(r=>!r.fresh||!r.capacity);
    const messages=warnings.filter(w=>!w.countsOnly||incomplete.length).map(w=>w.message);
    if(incomplete.length)messages.push(incomplete.length+' 个班人数或容量未更新');
    const split=rows.filter(r=>r.lesson&&r.groups?.length);
    const available=!blocked && !messages.some(msg=>/频繁|登录|权限/.test(msg));
    for(const r of available?split.slice(0,6):[]){
      progress('查询分班人数 · '+r.code);
      Object.assign(r,await groupInfo(r,signal,r.groups));
      if(r.groupWarning)messages.push(r.code+' 分班 · '+r.groupWarning);
      if(!r.groupTime)break;
    }
    return [...new Set(messages)].join('。');
  }
  async function compare(course,catalog,signal,progress=()=>{},options={}){
    const same=[...new Map(catalog.filter(c=>sameTitle(course.name,c.name)).map(c=>[c.lesson,c])).values()];
    const self=same.find(c=>sameSection(c,course));
    const base={...self,...course,lesson:course.lesson||self?.lesson||'',when:course.when||self?.when||''};
    if(!base.lesson&&!base.code)throw new Error('请先补全已选教学班号，才能区分当前班和其他班。');
    const items=[base,...same.filter(c=>!sameSection(c,base))];
    const {rows:[mine,...sections],warnings}=await lookup(items,signal,progress,options);
    const report=compareSections(mine,sections);
    const warning=await fillCounts([mine,...report.matches,...report.uncertain],signal,progress,warnings,
      ()=>options.partial?.([mine,...sections]));
    return {...compareSections(mine,sections),warning,sections};
  }
  async function inspect(item,signal,force=false){
    const {rows,warnings}=await lookup([item],signal,()=>{},{force});
    const warning=await fillCounts(rows,signal,()=>{},warnings);
    return {...rows[0],warning};
  }
  return {catalog:async signal=>parseCatalog(await read(null,null,signal)),count:async id=>parseCount(await read(id)),compare,inspect,groupInfo};
}

// Read only the "已选课程" tab. Element tables put their header and body in separate tables.
const cleanText=x=>String(x??'').replace(/[\u200b-\u200d\ufeff]/g,'').replace(/\s+/g,' ').trim();
const classKey=x=>cleanText(x).replace(/\s/g,'').toUpperCase();
const cellText=node=>cleanText(node?.innerText || node?.textContent);
// Only the selected row can identify the student's group by its printed #number.
function groupMarker(text){
  const marks=[...String(text||'').normalize('NFKC').matchAll(/#\s*(\d{1,6})(?!\d)/g)];
  const numbers=new Set(marks.map(m=>Number(m[1])));
  return numbers.size===1?[...numbers][0]:null;
}
function selectedGroupNo(course){
  if(!course.selected)return null;
  return course.groupNo===undefined?groupMarker(course.when):course.groupNo;
}
function selectedColumns(headers) {
  const cols=headers.map(h=>classKey(h).replace(/[：:]/g,''));
  const ix=re=>cols.findIndex(s=>re.test(s));
  return {info:ix(/课程信息|课程名称|^课程$/),code:ix(/教学班|课程序号|班级代码/),
    teacher:ix(/授课教师|任课教师|^教师$/), status:ix(/选课状态|^状态$/),
    when:ix(/时间.*地点|上课时间|上课节次|授课时间/),
    count:ix(/已选.*(上限|容量)|预选.*(上限|容量)|人数.*(上限|容量)|^人数$/),
    bid:ix(/^(投放|已投|我的)?意愿值/)};
}
function selectedRecord(cols,texts) {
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
function visibleSections(items){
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
function selectionCurrent(snapshot) {
  return !!snapshot && JSON.stringify(selectedSnapshot(selectedPanel()))===JSON.stringify(snapshot);
}
async function readSelection(stillCurrent, activate=true) {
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
function previewSelection(records, directory, existing) {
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
function missingSelections(items,existing) {
  return existing.filter(c=>c.selected && !c.watch && c.code && !items.some(item=>
    item.old===c || item.replace===c || classKey(c.code)===item.record.code ||
    (c.lesson && c.lesson===item.update.lesson) ||
    (c.courseCode && classKey(c.courseCode)===classKey(item.update.courseCode))));
}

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


  if(location.hostname==='faculty.ecnu.edu.cn'){followFaculty();return;}
  let cleanup=null,previous;
  function followRoute(){
    const active=routeInfo(location);
    const key=active?.key||'manual';
    if(previous===key)return;
    previous=key;
    cleanup?.();
    cleanup=mountPlanner(active);
  }
  if(location.origin===ORIGIN && window.top===window.self && !document.getElementById('ecnu-wish-planner')) {
    followRoute();
    addEventListener('hashchange',followRoute);
    addEventListener('popstate',followRoute);
    setInterval(followRoute,1800);
  }
})();