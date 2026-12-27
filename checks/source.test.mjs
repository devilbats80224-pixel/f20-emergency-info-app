import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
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
