import assert from 'node:assert/strict';
import { appendixCapture } from './appendix-capture.mjs';
import { verifyGuideBrowser } from './guide-browser.mjs';
import { verifyResponsiveApp } from './responsive-browser.mjs';
import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { chromium, webkit, devices } from 'playwright';
const site=fileURLToPath(new URL('../site/',import.meta.url));
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 const files={'/app/':'index.html','/app/index.html':'index.html','/app/index.single.html':'index.single.html','/app/manifest.webmanifest':'manifest.webmanifest','/app/detector-icon-v2.png':'detector-icon-v2.png'};
 if(path==='/legacy/'||path==='/other/'){res.setHeader('content-type','text/html');res.end('<!doctype html><title>Synthetic storage seed</title>');return;}
 if(path==='/other/sw.js'){res.setHeader('content-type','application/javascript');res.end("self.addEventListener('install',()=>self.skipWaiting());");return;}
 const file=files[path];
 if(!file){res.writeHead(404);res.end();return;}
 res.setHeader('content-type',file.endsWith('.png')?'image/png':file.endsWith('.webmanifest')?'application/manifest+json':'text/html; charset=utf-8');
 try{res.end(readFileSync(resolve(site,file)));}catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
let browser;
const egress=[];
const capture=process.env.SOP_CAPTURE_DIR;
const android=process.env.SOP_ANDROID==='1';
const ios=process.env.SOP_MOBILE==='1';
assert.ok(!(android&&ios));
const mobile=android||ios;
const device=android?'android':ios?'ios':'desktop';
const mobileOpts=android?{...devices['Pixel 7']}:ios?{...devices['iPhone 13']}:{ };
async function image(page,name){if(capture){mkdirSync(capture,{recursive:true});await page.screenshot({path:resolve(capture,(mobile?'mobile-':'')+name),scale:mobile?'css':'device'});}}
try{
 browser=await (ios?webkit:chromium).launch({headless:true});
 console.log('Browser device',android?'Android Pixel 7 emulated Chromium':ios?'iPhone 13 emulated WebKit':'desktop Chromium',browser.version());
 const context=await browser.newContext({...mobileOpts,...(mobile?{}:{viewport:{width:1100,height:900}}),acceptDownloads:true});
 await context.route('**/*',async route=>{
 const url=route.request().url();
 if(!url.startsWith(base+'/')&&!url.startsWith('file:')&&!url.startsWith('data:')&&!url.startsWith('blob:')){egress.push('blocked');await route.abort();return;}
 await route.continue();
 });
 const page=await context.newPage();
 page.on('dialog',d=>d.accept());
 const browserErrors=[];page.on('pageerror',()=>browserErrors.push('pageerror'));
 const legacy={title:'F20緊急應變資訊整合系統',activeTabId:'demo',tabs:[{id:'demo',name:'合成分頁',source:'',uploadedHtml:'<!doctype html><p>合成介面測試</p>',uploadedFileName:'synthetic.html'}]};
 await page.goto(base+'/legacy/');
 await page.evaluate(v=>localStorage.setItem('f20_emergency_hub_config_v1',JSON.stringify(v)),legacy);
 await page.goto(base+'/app/');
 assert.equal(await page.locator('#appTitle').innerText(),'緊急應變資訊整合系統');
 await page.frameLocator('#viewerFrame').getByText('合成介面測試').waitFor();
 await image(page,'01-synthetic-tab.png');
 await page.locator('#openSettingsBtn').click();
 await page.locator('#settingsModal').waitFor({state:'visible'});
 // The persistent status must remain available outside settings, but never
 // paint over the foreground modal/action controls.
 const statusPolicy=await page.evaluate(()=>{const status=document.getElementById('saveStatus'),modal=document.getElementById('settingsModal');return {statusVisible:getComputedStyle(status).display!=='none'&&getComputedStyle(status).visibility!=='hidden',statusUnderModal:Number(getComputedStyle(status).zIndex)<Number(getComputedStyle(modal).zIndex)};});
 assert.deepEqual(statusPolicy,{statusVisible:true,statusUnderModal:true},'persistent status must not cover foreground settings controls');
 for(const id of ['saveSettingsBtn','cancelSettingsBtn','addTabBtn']){
  const target=page.locator('#'+id);await target.scrollIntoViewIfNeeded();
  assert.equal(await target.evaluate(e=>{const b=e.getBoundingClientRect(),hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);return !!hit&&(hit===e||e.contains(hit));}),true,'actual foreground hit '+id);
 }


 await image(page,'02-settings.png');
 if(mobile){await page.locator('#saveSettingsBtn').scrollIntoViewIfNeeded();await image(page,'02b-settings-actions.png');}
 await page.locator('#importSettingsInput').setInputFiles({name:'synthetic-settings.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({schema:'f20_emergency_hub_config',config:{...legacy,title:'合成設定',tabs:[{...legacy.tabs[0],name:'合成新分頁'}]}}))});
 await page.getByPlaceholder('分頁名稱').first().waitFor();
 await page.waitForFunction(()=>document.querySelector('input[placeholder="分頁名稱"]')?.value==='合成新分頁');
 await page.locator('#saveSettingsBtn').click();
 await page.waitForFunction(()=>document.getElementById('appTitle').textContent==='合成設定');
 await page.locator('#saveStatus').getByText(/已儲存/).waitFor();
 // Diagnose the actual reload boundary separately from iframe rendering.
 // Only emit fixed synthetic booleans, not saved source contents.
 const persistenceWitness=()=>page.evaluate(async ({expected,tabId})=>{
  const state=JSON.parse(localStorage.getItem('f20_emergency_hub_config_v1')||'null');
  const iframe=document.querySelector('#viewerFrame');
  const stored=await new Promise(resolve=>{
   const request=indexedDB.open('f20_emergency_hub_uploads');
   request.onerror=()=>resolve(false);request.onblocked=()=>resolve(false);
   request.onupgradeneeded=()=>{request.transaction.abort();resolve(false);};
   request.onsuccess=()=>{const db=request.result;try{const tx=db.transaction('uploaded_html_by_tab','readonly'),get=tx.objectStore('uploaded_html_by_tab').get(tabId);get.onerror=()=>resolve(false);get.onsuccess=()=>resolve(get.result?.uploadedHtml===expected);tx.oncomplete=()=>db.close();tx.onabort=()=>db.close();}catch{db.close();resolve(false);}};
  });
  return {meta:!!(state?.title==='合成設定'&&state?.activeTabId===tabId&&state?.tabs?.some(t=>t.id===tabId&&t.name==='合成新分頁')),stored,srcdoc:iframe?.getAttribute('srcdoc')===expected,loaded:/本機設定已載入/.test(document.getElementById('saveStatus')?.textContent||''),visibleText:!!iframe?.contentDocument?.body?.textContent?.includes('合成介面測試'),iframeBlank:iframe?.getAttribute('src')==='about:blank'};
 },{expected:legacy.tabs[0].uploadedHtml,tabId:legacy.activeTabId});
 // Keep original save -> immediate reload -> same visible-frame assertion.
 // Additional observation happens only afterward, never delays the reload.
 await page.reload();
 try{await page.frameLocator('#viewerFrame').getByText('合成介面測試').waitFor();}
 catch(error){
  const witness=await Promise.race([persistenceWitness().catch(()=>({diagnosticHeld:true})),new Promise(resolve=>setTimeout(()=>resolve({diagnosticTimeout:true}),3000))]);
  console.log('Actual reload witness',JSON.stringify(witness));throw error;
 }
 assert.equal(await page.locator('#appTitle').innerText(),'合成設定');
 await page.locator('#saveStatus').getByText(/本機設定已載入/).waitFor();
 const afterReload=await Promise.race([persistenceWitness(),new Promise(resolve=>setTimeout(()=>resolve({diagnosticTimeout:true}),3000))]);
 assert.deepEqual([afterReload.meta,afterReload.stored,afterReload.srcdoc,afterReload.loaded,afterReload.visibleText],[true,true,true,true,true],'exact post-reload metadata, IndexedDB and iframe source admission');
 assert.equal(afterReload.iframeBlank,false,'hydrated source must not retain competing explicit about:blank navigation');
 assert.equal(await page.locator('#saveStatus').isVisible(),true,'persistent readback outside modal');
 await image(page,'03-saved-readback.png');
 await page.locator('#openSettingsBtn').click();
 const downloaded=page.waitForEvent('download');await page.locator('#exportSettingsBtn').click();const d=await downloaded;
 assert.match(d.suggestedFilename(),/\.json$/);
 // Appendix follows a complete configuration and backup, using only our invented tabs.
 const appendix=appendixCapture(page,site,mobile?'mobile':'desktop');
 const first=page.locator('.tab-editor-item').first();
 await appendix.capture('delete-tab','刪除',first.getByRole('button',{name:'刪除',exact:true}));
 await appendix.capture('clear-upload','清除上傳',first.getByRole('button',{name:'清除上傳',exact:true}));
 await first.getByRole('button',{name:'清除上傳',exact:true}).click();
 await appendix.capture('cancel-settings','取消',page.locator('#cancelSettingsBtn'));
 await page.locator('#cancelSettingsBtn').click();
 await page.frameLocator('#viewerFrame').getByText('合成介面測試').waitFor();
 await page.locator('#openSettingsBtn').click();
 await appendix.capture('restore-default','還原預設',page.locator('#resetDefaultsBtn'));
 await page.locator('#resetDefaultsBtn').click();
 await page.locator('#cancelSettingsBtn').click();
 assert.equal(await page.locator('#appTitle').innerText(),'合成設定');
 await page.locator('#openSettingsBtn').click();
 await page.locator('#addTabBtn').click();
 const second=page.locator('.tab-editor-item').nth(1);
 await second.getByPlaceholder('分頁名稱').fill('合成網址分頁');
 await second.getByPlaceholder(/來源：/).fill(base+'/legacy/');
 await appendix.capture('embed-check','內嵌檢查',second.getByRole('button',{name:'內嵌檢查',exact:true}));
 await second.getByRole('button',{name:'內嵌檢查',exact:true}).click();
 await second.locator('.check-result').getByText(/系統沒有找到可自動轉換規則.*X-Frame-Options\/CSP/).waitFor();
 await page.locator('#saveSettingsBtn').click();
 await page.getByRole('tab',{name:'合成網址分頁',exact:true}).click();
 await appendix.capture('open-new-tab','在新分頁開啟',page.locator('#openExternalBtn'));
 const popupPromise=page.waitForEvent('popup');await page.locator('#openExternalBtn').click();
 const popup=await popupPromise;await popup.waitForLoadState();assert.equal(popup.url(),base+'/legacy/');await popup.close();
 await page.getByRole('tab',{name:'合成新分頁',exact:true}).click();
 await page.locator('#openSettingsBtn').click();await page.locator('.tab-editor-item').nth(1).getByRole('button',{name:'刪除',exact:true}).click();
 await page.locator('#saveSettingsBtn').click();
 await page.getByRole('tab',{name:'合成新分頁',exact:true}).waitFor();assert.equal(await page.getByRole('tab',{name:'合成網址分頁',exact:true}).count(),0);
 appendix.finish();

 assert.deepEqual(egress,[],'unexpected external request');
 assert.deepEqual(browserErrors,[],'uncaught UI script error');
 if(mobile)await verifyResponsiveApp(page,'f20',device);
 await context.close();
 const offline=await browser.newContext({...mobileOpts,...(mobile?{}:{viewport:{width:900,height:780}}),offline:!ios});
 // WebKit 26 headless cannot navigate a local file while Playwright offline emulation is enabled.
 // Keep ALL network schemes denied from the start; then emulate offline after actual local-file load.
 const offlineEgress=[];
 if(ios)await offline.route('**/*',async route=>{const u=route.request().url();if(u.startsWith('file:')||u.startsWith('blob:')||u.startsWith('data:'))await route.continue();else{offlineEgress.push('blocked');await route.abort();}});
 const offlinePage=await offline.newPage();
 await offlinePage.goto(pathToFileURL(resolve(site,'index.single.html')).href);
 if(ios)await offline.setOffline(true);
 await offlinePage.locator('#openSettingsBtn').waitFor({state:'visible'});
 assert.deepEqual(offlineEgress,[],'local single-file made an external request');
 await offline.close();
 await verifyGuideBrowser(browser,site,mobile,mobileOpts,18);
 console.log('Actual isolated browser hosted and single-file synthetic regression PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
