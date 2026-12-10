import test from 'node:test';
import assert from 'node:assert/strict';
import {htmlHeaders} from '../lib/security-headers.mjs';
import {codeInputHint} from '../public/entry.js';
test('HTML protection preserves private cache policy without blocking hosted embedding',()=>{const headers=htmlHeaders({'Cache-Control':'private, no-store','Content-Type':'text/html; charset=utf-8'});assert.equal(headers['Cache-Control'],'private, no-store');assert.equal(headers['X-Content-Type-Options'],'nosniff');assert.equal(headers['Referrer-Policy'],'same-origin');assert.match(headers['Permissions-Policy'],/camera=\(\), microphone=\(\), geolocation=\(\)/);assert.equal(headers['X-Frame-Options'],undefined);assert.equal(headers['Content-Security-Policy'],undefined);});
test('confusable code guidance does not suggest substituting or reject valid legacy codes',()=>{for(const code of ['A1K3','a0k3','O7K3','i7k3'])assert.match(codeInputHint(code),/코드에 없어요/);for(const code of ['A7K3','a7k3','L7K3','ABCD2345EFGH6789'])assert.equal(codeInputHint(code),'');assert.doesNotMatch(codeInputHint('A1K3'),/1→L/);});
