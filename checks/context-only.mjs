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
 await page.goto(base+'/app/');
 const expectedTitle='緊急應變資訊整合系統';
 assert.equal(await page.locator('#appTitle').innerText(),expectedTitle);
 await page.locator('#emptyState').waitFor({state:'visible'});
 for(const label of ['分頁 1','分頁 2'])await page.getByRole('tab',{name:label,exact:true}).waitFor();
 const appendix=contextualCapture(page,site,mobile?'mobile':'desktop',{publicDefaultOnly:true});
 const cfg=()=>page.locator('.tab-editor-item').first();
 const open=async()=>{await page.locator('#openSettingsBtn').click();await page.locator('#settingsModal').waitFor({state:'visible'});};
 await appendix.group('main-start',[['分頁 1',page.getByRole('tab',{name:'分頁 1',exact:true})],['設定',page.locator('#openSettingsBtn')]]);
 await open();
 await appendix.group('main-settings',[[mobile?'頁面標題':'頁面標題輸入處',page.locator('#titleInput')],[mobile?'分頁名稱':'分頁名稱輸入處',cfg().getByPlaceholder('分頁名稱')]]);
 await appendix.group('main-source',[[mobile?'來源':'來源輸入處',cfg().getByPlaceholder(/來源：/)],[ '上傳 HTML',cfg().getByText('上傳 HTML',{exact:true})]]);
 await appendix.group('main-add',[['新增分頁',page.locator('#addTabBtn')],['儲存套用',page.locator('#saveSettingsBtn')]]);
 await appendix.group('main-backup',[['匯出設定',page.locator('#exportSettingsBtn')],['匯入設定',page.locator('#importSettingsBtn')]]);
 const downloaded=page.waitForEvent('download');await page.locator('#exportSettingsBtn').click();const d=await downloaded;
 assert.match(d.suggestedFilename(),/\.json$/);const stream=await d.createReadStream(),chunks=[];for await(const c of stream)chunks.push(c);const data=Buffer.concat(chunks);
 const config=JSON.parse(data.toString('utf8'));assert.equal(config.config.title,expectedTitle);
 assert.deepEqual(config.config.tabs.map(t=>[t.name,t.source,t.uploadedHtml,t.uploadedFileName]),[['分頁 1','','',''],['分頁 2','','','']]);
 await page.locator('#importSettingsInput').setInputFiles({name:d.suggestedFilename(),mimeType:'application/json',buffer:data});
 await page.getByPlaceholder('分頁名稱').first().waitFor();assert.equal(await page.getByPlaceholder('分頁名稱').first().inputValue(),'分頁 1');
 await page.locator('#saveSettingsBtn').click();await page.locator('#saveStatus').getByText(/已儲存/).waitFor();
 await page.reload();await page.locator('#emptyState').waitFor({state:'visible'});assert.equal(await page.locator('#appTitle').innerText(),expectedTitle);
 await page.locator('#saveStatus').getByText(/本機設定已載入/).waitFor();
 await appendix.group('main-readback',[['本機設定已載入',page.locator('#saveStatus'),'f20-persistent-readback']]);
 await open();
 await appendix.group('tab-edit',[['刪除',cfg().getByRole('button',{name:'刪除',exact:true})],['取消',page.locator('#cancelSettingsBtn')],['還原預設',page.locator('#resetDefaultsBtn')]]);
 assert.equal(await cfg().getByRole('button',{name:'清除上傳',exact:true}).count(),0,'no real uploaded source, control absent');
 await appendix.group('embed-check',[['內嵌檢查',cfg().getByRole('button',{name:'內嵌檢查',exact:true})]]);
 await page.locator('#cancelSettingsBtn').click();
 // No source URL or HTML is embedded in the genuine defaults. Never create
 // invented content or make an external request just to display its button.
 assert.equal(await page.locator('#openExternalBtn').isVisible(),false);
 appendix.finish();

 assert.deepEqual(egress,[],'unexpected external request');
 assert.deepEqual(browserErrors,[],'uncaught UI script error');
 await context.close();
 console.log('Actual published default contextual operation states captured; not full deployment validation.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
