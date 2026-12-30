import {fabhubPriorHtml} from "./fabhub-provenance.mjs";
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
 assert.deepEqual(readdirSync(new URL('sop/assets/',root)).filter(n=>n.endsWith('.png')).sort(),[...allFiles,...["actual-picker-upload-html-native.png", "actual-picker-upload-html-result.png", "actual-picker-import-settings-native.png", "actual-picker-import-settings-result.png", "actual-embed-result-desktop.png", "actual-embed-result-mobile.png"]].sort(),'no obsolete duplicate SOP screenshot assets retained');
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


// FabHub: app identity and exact icon assets; preserve existing source-only guide provenance.
test("FabHub home screen icons match portal, and app payload stays byte-identical",async()=>{const F=await import("node:fs/promises"),A=await import("node:assert/strict"),C=await import("node:crypto");const sha=x=>C.createHash("sha256").update(x).digest("hex"),root="site/";const entries={"index.html":"d12987c78832911e36a62ba3c7c82b3b3527a0ce2a9ed924d1ac36802d7d50e4","index.single.html":"d12987c78832911e36a62ba3c7c82b3b3527a0ce2a9ed924d1ac36802d7d50e4"},spec={"180":{"path":"fabhub-icon-180.png","sha":"648b095ebaeff6476a27fc1ccfd5561cdcaccaa8bfdd34bfe0dffe1e1e493948","purpose":"any"},"192":{"path":"fabhub-icon-192.png","sha":"5d84a5b3ea0b2c9bbf544bdfbe8674ceef3d7c9c81d083da4a7cf93926f990fb","purpose":"any"},"512":{"path":"fabhub-icon-512.png","sha":"f941e88e45d69c868a0ebd6d1440fdea3d60bed64d3854d88ec2eb7f16a82bb4","purpose":"any maskable"}},expectedIdentity={"name":"緊急應變資訊整合系統","short_name":"緊急應變","start_url":"./","scope":"./","display":"browser"};const manifest=JSON.parse(await F.readFile(root+"manifest.webmanifest","utf8"));const {icons,...identity}=manifest;A.deepEqual(identity,expectedIdentity);A.deepEqual(icons,[...["192","512"].map(s=>({src:"./"+spec[s].path,sizes:s+"x"+s,type:"image/png",purpose:spec[s].purpose}))]);for(const [size,item] of Object.entries(spec)){const b=await F.readFile(root+item.path);A.equal(sha(b),item.sha);A.equal(b.readUInt32BE(16),Number(size));A.equal(b.readUInt32BE(20),Number(size));}for(const [entry,digest] of Object.entries(entries)){const html=await F.readFile(root+entry,"utf8");A.equal(sha(fabhubPriorHtml(html,entry)),digest);A.equal((html.match(/rel="apple-touch-icon" sizes="180x180" href="\.\/fabhub-icon-180\.png"/g)||[]).length,1);A.equal((html.match(/rel="icon" type="image\/png" sizes="192x192" href="\.\/fabhub-icon-192\.png"/g)||[]).length,1);A.match(html,/rel=["']manifest["']/i);}});

test('each screenshot has its own numbered red instruction at each exact control',()=>{
 const guide=read('sop/index.html'),css=read('sop/guide.css');
 const receipt=JSON.parse(readFileSync(new URL('./action-annotation-receipt.json',import.meta.url),'utf8'));
 const sources=['desktop','mobile'].flatMap(d=>JSON.parse(read('sop/assets/context-'+d+'.json')).records);
 for(const record of sources){
  const figure=[...guide.matchAll(/<figure class="shot-panel"[\s\S]*?<\/figure>/g)].map(m=>m[0]).find(f=>f.includes('assets/'+record.filename));
  assert.ok(figure,record.filename);
  const labels=[...figure.matchAll(/<span class="context-action ([^"]+)">(.*?)<\/span>/g)];
  assert.equal(labels.length,record.marks.length,record.filename+' local action count');
  assert.match(figure,/<p class="context-action-note">[^<]+<\/p>\s*<\/figure>/);
  for(const [i,mark] of record.marks.entries()){
   const z=receipt.find(r=>r.file===record.filename&&r.number===i+1);assert.ok(z,record.filename);
   assert.ok(labels[i][2].startsWith((i+1)+'. '),labels[i][2]);assert.match(labels[i][2],/[\u3400-\u9fff]/);
   assert.ok(css.includes('.'+labels[i][1]+'{'));
   const [x,y,w,h]=mark.rect,[a,b,c,d]=z.pixels;
   const gap=Math.max(0,x-a-c,a-x-w)+Math.max(0,y-b-d,b-y-h);
   if(gap>9){const cl=labels[i][1].replace('context-callout','context-leader');assert.ok(figure.includes(cl)&&css.includes('.'+cl+'{'),record.filename+' label not directly connected to control');}
  }
 }
});

test('real native dialog and selected-file result each have pinned screenshots and directly adjacent red labels',()=>{
 const guide=read('sop/index.html'),css=read('sop/guide.css'),receipt=JSON.parse(read('sop/assets/native-picker-receipt.json'));
 assert.equal(receipt.actualNativeChooser,true);assert.equal(receipt.productionWrites,false);assert.equal(receipt.privateFilesRead,false);
 assert.equal(receipt.publicPresentation.length,4);
 for(const q of receipt.publicPresentation){
  const bytes=readFileSync(new URL('sop/assets/'+q.name,root));assert.equal(createHash('sha256').update(bytes).digest('hex'),q.sha256);
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],q.dimensions);
  const figure=[...guide.matchAll(/<figure class="native-picker-shot">[\s\S]*?<\/figure>/g)].map(x=>x[0]).find(x=>x.includes('assets/'+q.name));assert.ok(figure,q.name);
  assert.equal((figure.match(/class="native-picker-label /g)||[]).length,q.labels.length);
  for(const [i,l] of q.labels.entries()){assert.ok(figure.includes(l.text));const [x,y,w,h]=l.rect,[a,b]=l.position;assert.ok(x>=0&&y>=0&&x+w<=q.dimensions[0]+1&&y+h<=q.dimensions[1]+1);assert.ok(Math.max(0,x-a,a-x-w)+Math.max(0,y-b,b-y-h)<80,q.name+' detached label');}
  assert.match(figure,/<p class="context-action-note">[^<]+<\/p>/);
 }
});

test('srcdoc hydration sets exactly one navigation on a fresh detached frame',()=>{
 for(const html of sources){
  const block=html.slice(html.indexOf('function renderViewer()'),html.indexOf('function isWebUrl(value)'));
  assert.match(block,/loadFrameHtml\(buildHtmlSourceDoc\(parsedSource.value\)\)/);
  assert.match(block,/loadFrameHtml\(activeTab.uploadedHtml\)/);
  assert.doesNotMatch(block,/viewerFrame\.srcdoc\s*=|viewerFrame\.src\s*=|viewerFrame\.removeAttribute/);
  const begin=block.indexOf('function replaceViewerFrame('),end=block.indexOf('function clearFrameToBlank()');
  assert.ok(begin>=0&&end>begin);
  const source=block.slice(begin,end);
  const commands=[];const next={removeAttribute:k=>commands.push('remove '+k),setAttribute:(k,v)=>commands.push('set '+k+' '+v)};
  const previous={cloneNode:deep=>{assert.equal(deep,false);commands.push('clone detached');return next;},replaceWith:node=>{assert.equal(node,next);commands.push('mount once');}};
  const sandbox={viewerFrame:previous};vm.runInNewContext(source+';replaceViewerFrame("srcdoc","<p>test</p>");',sandbox);
  assert.deepEqual(commands,['clone detached','remove src','remove srcdoc','set srcdoc <p>test</p>','mount once']);
  assert.equal(sandbox.viewerFrame,next);
 }
});

test("exact fixed runtime and prior screenshot provenance remain pinned",()=>{for(const [name,digest] of [["index.html", "b0a92291314fa59b9a7f118a204ec59daac623576926534217fcb58238839f27"], ["index.single.html", "b0a92291314fa59b9a7f118a204ec59daac623576926534217fcb58238839f27"]]){assert.equal(createHash("sha256").update(readFileSync(new URL(name,root))).digest("hex"),digest);}});

test('actual local embed-check result follows the control on desktop/mobile; report is not a remote reachability proof',()=>{
 const receipt=JSON.parse(read('sop/assets/embed-result-receipt.json')),guide=read('sop/index.html');
 assert.equal(receipt.appSHA,createHash('sha256').update(readFileSync(new URL('index.html',root))).digest('hex'));
 for(const c of receipt.captures){
  assert.equal(c.external,0);assert.equal(c.actualClick,true);assert.equal(c.saveApplied,false);assert.equal(c.privateFilesRead,false);assert.equal(c.sourceURL,'https://example.com/');assert.notEqual(c.text,c.before);assert.match(c.text,/X-Frame-Options\/CSP/);
  const b=readFileSync(new URL('sop/assets/'+c.name,root));assert.equal(createHash('sha256').update(b).digest('hex'),c.sha256);assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],c.dimensions);
  const figure=[...guide.matchAll(/<figure class="embed-result-shot"[^>]*>[\s\S]*?<\/figure>/g)].find(f=>f[0].includes(c.name))?.[0];assert.ok(figure,'actual result after click '+c.device);
  assert.match(figure,/讀取檢查提示/);assert.match(figure,/不是實際連線成功證明/);assert.match(figure,/data-result-rect="/);
 }
});
