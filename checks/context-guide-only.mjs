import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {chromium,webkit,devices} from 'playwright';
import {verifyGuideBrowser} from './guide-browser.mjs';
assert.ok(process.env.SOP_GUIDE_CAPTURE_DIR,'explicit synthetic guide review path');
const mobile=process.env.SOP_MOBILE==='1',site=fileURLToPath(new URL('../site/',import.meta.url));
let browser;
try{browser=await (mobile?webkit:chromium).launch({headless:true});await verifyGuideBrowser(browser,site,mobile,mobile?{...devices['iPhone 13']}:{},18);}
finally{await browser?.close();}

const redHTML=(await import('node:fs/promises')).readFile;const red=await redHTML(new URL('../site/sop/index.html',import.meta.url),'utf8');assert.ok(red.includes(">2. 開啟頁面配置<"));assert.ok(!red.includes(">2. 點設定<"));
