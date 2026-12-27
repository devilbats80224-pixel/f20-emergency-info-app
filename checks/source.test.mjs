import { test } from 'node:test';
import assert from 'node:assert/strict';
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
