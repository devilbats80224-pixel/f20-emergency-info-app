import { test } from 'node:test';
import assert from 'node:assert/strict';
import {verifyAppendixSource} from './appendix-source.mjs';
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

test('illustrated SOP holds three exact actual synthetic browser figures',()=>{
 const names=Object.entries({"01-synthetic-tab.png": "04381469daf0b892bd25ccd345dd017e91162d33796c59ea2f3b02cd6f7e592d", "02-settings.png": "e5478b2c755bf0379afa22cbb536b873eedbc2508a07961751bf850638ebaef2", "03-saved-readback.png": "ee004b2da4acd5b3956bfe4fd1e96299a491515e6c037cffba68a9a7d85c0a99"});
 assert.equal(names.length,3);
 for(const [name,sha] of names){
  const bytes=readFileSync(new URL('sop/assets/'+name,root));
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(bytes.readUInt32BE(16),1100);assert.equal(bytes.readUInt32BE(20),900);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),sha);
  assert.ok(read('sop/index.html').includes('src="assets/'+name+'"'));
 }
});

test('paired illustrated SOP has exact actual mobile and desktop figures with red boxes for every step',()=>{
 const sop=read('sop/index.html');
 const names={"mobile-01-synthetic-tab.png": "672856e67990565e22140631c52dac4aba606a7087505b5f4d5256d279c4e093", "mobile-02-settings.png": "f9402b79287692d175957527f6d2ce8b7b2ecd7ce35b71534b23a510cebb8068", "mobile-02b-settings-actions.png": "c661649302764086a5aa3c3c47273a6514cc40536c5e4be4a940505c8a73a2ce", "mobile-03-saved-readback.png": "d9aeed96fa24a37588adc2ebf6537ea17bc4d29f47d5215be88cbd341e58038b"};
 const steps=[...sop.matchAll(/<section class="sop-step">([\s\S]*?)<\/section>/g)];
 assert.equal(steps.length,6);
 for(const [,step] of steps){
  assert.match(step,/電腦操作/);assert.match(step,/手機操作/);
  for(const [,figure] of step.matchAll(/<figure class="shot-panel"[^>]*>([\s\S]*?)<\/figure>/g))assert.match(figure,/class="red-box"/);
 }
 for(const [name,sha] of Object.entries(names)){
  const bytes=readFileSync(new URL('sop/assets/'+name,root));
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(bytes.readUInt32BE(16),390);assert.equal(bytes.readUInt32BE(20),664);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),sha);
  assert.ok(sop.includes('src="assets/'+name+'"'));
 }
 assert.equal(readdirSync(new URL('sop/assets/',root)).filter(n=>n.endsWith('.png')).length,19);
});

test('original image crop and exact named control rectangles; reject old broad/no-name outline',()=>{
 const root=new URL('../site/',import.meta.url),sop=readFileSync(new URL('sop/index.html',root),'utf8');
 assert.ok(verifyGuideSource(sop,root,6,29).boxes>=29);
 assert.throws(()=>verifyGuideSource(sop.replace(/data-control="[^"]+"/,'data-control=""'),root,6,29));
 assert.throws(()=>verifyGuideSource(sop.replace(/data-rect="[^"]+"/,'data-rect="0,0,99999,99999"'),root,6,29));
 assert.throws(()=>verifyGuideSource(sop.replace('電腦操作','桌面版'),root,6,29));
});

test('exact paired appendix captures, all named configuration controls',()=>{assert.equal(verifyAppendixSource(read('sop/index.html'),root,['刪除','清除上傳','取消','還原預設','內嵌檢查','在新分頁開啟']),12);});
