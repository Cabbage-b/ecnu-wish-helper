import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, join } from 'node:path';
import { Script } from 'node:vm';

const src = name=>readFileSync(new URL('./src/'+name,import.meta.url),'utf8').replace(/^export /gm,'');
const dir=process.argv[2]?resolve(process.argv[2]):fileURLToPath(new URL('./dist',import.meta.url));
mkdirSync(dir,{recursive:true});
function bundle(offline) {
  const launch=offline?'mountPlanner(null,true);':`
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
  }`;
  const code=["(function(){","'use strict';", "const offline="+offline+";",
    'const theme='+JSON.stringify(src('style.css'))+';',src('model.mjs'),
    src('planner.mjs').replace(/^import .*;$/gm,''),src('comparison.mjs'),
    src('alternatives.mjs').replace(/^import .*;$/gm,''),src('sectionView.js'),
    src(offline?'demo.js':'catalog.mjs').replace(/^import .*;$/gm,''),offline?'':src('selection.mjs'),src('view.js'),src('app.js'),launch,'})();'].join('\n');
  new Script(code);
  return code;
}
const meta=`// ==UserScript==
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
`;
const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; form-action 'none'; base-uri 'none'">
<title>华东师大意愿值助手 · 离线试用</title>
<style>body{margin:0;background:#f3f7f7}</style></head><body><script>${bundle(true)}</script></body></html>`;
writeFileSync(join(dir,'ECNU-Wish.user.js'),meta+bundle(false));
writeFileSync(join(dir,'意愿值助手_离线试用.html'),html);
console.log('Built '+dir);
