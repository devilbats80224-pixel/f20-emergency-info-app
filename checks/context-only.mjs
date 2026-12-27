import assert from 'node:assert/strict';
import { contextualCapture } from './context-capture.mjs';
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
 const appendix=contextualCapture(page,site,mobile?'mobile':'desktop');
 await appendix.group('main-start',[['合成分頁',page.getByRole('tab',{name:'合成分頁',exact:true})],['設定',page.locator('#openSettingsBtn')]]);
 await image(page,'01-synthetic-tab.png');
 await page.locator('#openSettingsBtn').click();
 await page.locator('#settingsModal').waitFor({state:'visible'});
 await appendix.group('main-settings',[[mobile?'頁面標題':'頁面標題輸入處',page.locator('#titleInput')],[mobile?'分頁名稱':'分頁名稱輸入處',page.getByPlaceholder('分頁名稱').first()],[mobile?'來源':'來源輸入處',page.getByPlaceholder(/來源：/).first()],['上傳 HTML',page.getByRole('button',{name:'上傳 HTML',exact:true}).first()],['匯出設定',page.locator('#exportSettingsBtn')],['匯入設定',page.locator('#importSettingsBtn')],['新增分頁',page.locator('#addTabBtn')],['儲存套用',page.locator('#saveSettingsBtn')]]);
 await image(page,'02-settings.png');
 if(mobile){await page.locator('#saveSettingsBtn').scrollIntoViewIfNeeded();await image(page,'02b-settings-actions.png');}
 await page.locator('#importSettingsInput').setInputFiles({name:'synthetic-settings.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({schema:'f20_emergency_hub_config',config:{...legacy,title:'合成設定',tabs:[{...legacy.tabs[0],name:'合成新分頁'}]}}))});
 await page.getByPlaceholder('分頁名稱').first().waitFor();
 await page.waitForFunction(()=>document.querySelector('input[placeholder="分頁名稱"]')?.value==='合成新分頁');
 await page.locator('#saveSettingsBtn').click();
 await page.waitForFunction(()=>document.getElementById('appTitle').textContent==='合成設定');
 await page.locator('#saveStatus').getByText(/已儲存/).waitFor();
 await page.reload();
 await page.frameLocator('#viewerFrame').getByText('合成介面測試').waitFor();
 assert.equal(await page.locator('#appTitle').innerText(),'合成設定');
 await page.locator('#saveStatus').getByText(/本機設定已載入/).waitFor();
 await appendix.group('main-readback',[['合成設定標題',page.locator('#appTitle')],['合成新分頁',page.getByRole('tab',{name:'合成新分頁',exact:true})],['本機設定已載入',page.locator('#saveStatus'),'f20-persistent-readback']]);
 await image(page,'03-saved-readback.png');
 await page.locator('#openSettingsBtn').click();
 const downloaded=page.waitForEvent('download');await page.locator('#exportSettingsBtn').click();const d=await downloaded;
 assert.match(d.suggestedFilename(),/\.json$/);
 // Appendix follows a complete configuration and backup, using only our invented tabs.
 const first=page.locator('.tab-editor-item').first();
 await appendix.group('tab-edit',[['刪除',first.getByRole('button',{name:'刪除',exact:true})],['清除上傳',first.getByRole('button',{name:'清除上傳',exact:true})],['取消',page.locator('#cancelSettingsBtn')],['還原預設',page.locator('#resetDefaultsBtn')]]);
 await first.getByRole('button',{name:'清除上傳',exact:true}).click();
 await page.locator('#cancelSettingsBtn').click();
 await page.frameLocator('#viewerFrame').getByText('合成介面測試').waitFor();
 await page.locator('#openSettingsBtn').click();
 await page.locator('#resetDefaultsBtn').click();
 await page.locator('#cancelSettingsBtn').click();
 assert.equal(await page.locator('#appTitle').innerText(),'合成設定');
 await page.locator('#openSettingsBtn').click();
 await page.locator('#addTabBtn').click();
 const second=page.locator('.tab-editor-item').nth(1);
 await second.getByPlaceholder('分頁名稱').fill('合成網址分頁');
 await second.getByPlaceholder(/來源：/).fill(base+'/legacy/');
 await appendix.group('embed-check',[['內嵌檢查',second.getByRole('button',{name:'內嵌檢查',exact:true})]]);
 await second.getByRole('button',{name:'內嵌檢查',exact:true}).click();
 await page.locator('#saveSettingsBtn').click();
 await page.getByRole('tab',{name:'合成網址分頁',exact:true}).click();
 await appendix.group('open-new-tab',[['在新分頁開啟',page.locator('#openExternalBtn')]]);
 const popupPromise=page.waitForEvent('popup');await page.locator('#openExternalBtn').click();
 const popup=await popupPromise;await popup.waitForLoadState();assert.equal(popup.url(),base+'/legacy/');await popup.close();
 await page.getByRole('tab',{name:'合成新分頁',exact:true}).click();
 await page.locator('#openSettingsBtn').click();await page.locator('.tab-editor-item').nth(1).getByRole('button',{name:'刪除',exact:true}).click();
 await page.locator('#saveSettingsBtn').click();
 await page.getByRole('tab',{name:'合成新分頁',exact:true}).waitFor();assert.equal(await page.getByRole('tab',{name:'合成網址分頁',exact:true}).count(),0);
 appendix.finish();

 assert.deepEqual(egress,[],'unexpected external request');
 assert.deepEqual(browserErrors,[],'uncaught UI script error');
 await context.close();
 console.log('Actual synthetic contextual operation states captured; not full deployment validation.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
