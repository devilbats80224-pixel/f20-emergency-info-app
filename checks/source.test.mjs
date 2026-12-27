import { test } from 'node:test';
import assert from 'node:assert/strict';
import {verifyContextSource} from './context-source.mjs';
import { verifyGuideSource } from './guide-source.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
const root = new URL('../site/', import.meta.url);
const read = name => readFileSync(new URL(name,root),'utf8');
const extract = text => [...text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).join('\n');
const sources=['index.html','index.single.html'].map(read);
for(const [i,html] of sources.entries()) test('self-contained script parses '+i,()=>{
 assert.ok(html.includes('<!DOCTYPE html>')||html.toLowerCase().includes('<!doctype html>'));
 assert.doesNotMatch(html,/<script\b[^>]*\bsrc=/i);
 assert.doesNotMatch(html,/data:image\/[^;]+;base64,/i);
 assert.doesNotThrow(()=>new vm.Script(extract(html)));
 assert.ok(read('sop/index.html').includes('網頁操作說明'));
});
test('both entry points preserve exact legacy configuration key and empty default',()=>{
 for(const html of sources){
  assert.match(html,/var STORAGE_KEY = "f20_emergency_hub_config_v1";/);
  const start=html.indexOf('function buildDefaultState()');
  const block=html.slice(start,html.indexOf('\n      }',start)+8);
  assert.equal((block.match(/source: "", uploadedHtml: "", uploadedFileName: ""/g)||[]).length,2);
  assert.match(html,/function parseImportedSettings/);
  assert.match(html,/id="viewerFrame"/);
 }
});

test('exact paired primary capture provenance, original workflow controls and all current assets',()=>{
 const expected={"desktop":["分頁 1","設定","頁面標題輸入處","分頁名稱輸入處","來源輸入處","上傳 HTML","匯出設定","匯入設定","新增分頁","儲存套用","本機設定已載入"],"mobile":["分頁 1","設定","頁面標題","分頁名稱","來源","上傳 HTML","匯出設定","匯入設定","新增分頁","儲存套用","本機設定已載入"]};
 const pins={desktop:'550aad8147b90e49df23fede3aaa8e79702030fdaa21829cb51478ee38f3610a',mobile:'cd3e841ce4b7bd1a04310524837e4c496ba544f8beee186c0691a67e3ae729d1'};
 const allFiles=[];
 for(const d of ['desktop','mobile']){
  const bytes=readFileSync(new URL('sop/assets/context-'+d+'.json',root));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),pins[d],'exact independently reviewed capture manifest');
  const m=JSON.parse(bytes);assert.equal(m.publicDefaultOnly,true);
  const main=m.records.filter(e=>e.state.startsWith('main-'));
  const group=main.filter(e=>e.state==='main-readback');assert.equal(group.length,1,'single genuine default readback');assert.deepEqual(group[0].marks.map(m=>[m.control,m.proof]),[['本機設定已載入','f20-persistent-readback']]);assert.equal(group[0].coframeEvidence,undefined);
  assert.deepEqual(main.flatMap(e=>e.marks.map(v=>v.control)).sort(),expected[d].sort(),'every original primary control in actual '+d+' capture');
  for(const e of m.records){
   assert.ok(e.width===(d==='desktop'?1100:390)&&e.height===(d==='desktop'?900:664));
   allFiles.push(e.filename);
  }
 }
 assert.equal(new Set(allFiles).size,allFiles.length,'unique genuine screenshot source per state');
 assert.deepEqual(readdirSync(new URL('sop/assets/',root)).filter(n=>n.endsWith('.png')).sort(),allFiles.sort(),'no obsolete duplicate SOP screenshot assets retained');
});



test('original image crop and exact named control rectangles; reject old broad/no-name outline',()=>{
 const root=new URL('../site/',import.meta.url),sop=readFileSync(new URL('sop/index.html',root),'utf8');
 assert.ok(verifyGuideSource(sop,root,5,18).boxes>=30);
 assert.throws(()=>verifyGuideSource(sop.replace(/data-control="[^"]+"/,'data-control=""'),root,5,18));
 assert.throws(()=>verifyGuideSource(sop.replace(/data-rect="[^"]+"/,'data-rect="0,0,99999,99999"'),root,5,18));
 assert.throws(()=>verifyGuideSource(sop.replace('電腦操作','桌面版'),root,5,18));
});

test('exact paired appendix captures, all named configuration controls',()=>{assert.equal(verifyContextSource(read('sop/index.html'),root,['刪除','取消','還原預設','內嵌檢查']),18);});

test('source choice and conditional controls explain the actual configuration path',()=>{
 const sop=read('sop/index.html');
 assert.match(sop,/已核准的本機 \.html／\.htm 檔案，按「上傳 HTML」選檔並確認檔名/);
 assert.match(sop,/已有核准網址或 iframe 代碼，填入下圖的「來源」輸入處/);
 assert.match(sop,/上傳 HTML 會清空原來源欄/);
 assert.match(sop,/已上傳 HTML 後才會在該分頁的「上傳 HTML」旁出現「清除上傳」/);
 assert.match(sop,/按下圖紅框「內嵌檢查」，閱讀按鈕下方/);
});
