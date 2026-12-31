import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {InputState,mobileLayout,renderProfile} from '../dist/controls.mjs';
const s=new InputState(['left','right','gas','brake','forward','reverse','fire','turretLeft','turretRight']);
s.set('pointer:1','left');s.set('pointer:2','gas');assert(s.value.left&&s.value.gas);
s.set('pointer:1','right');assert(!s.value.left&&s.value.right&&s.value.gas);
s.set('key:g','gas');s.release('pointer:2');assert(s.value.gas);s.release('key:g');assert(!s.value.gas);
s.set('pointer:10','reverse');s.set('pointer:11','left');assert(s.value.reverse&&s.value.left);s.set('pointer:10','forward');assert(!s.value.reverse&&s.value.forward&&s.value.left);s.release('pointer:10');s.release('pointer:11');
s.set('pointer:3','fire');s.set('pointer:4','turretRight');s.clear();assert(Object.values(s.value).every(v=>!v));
assert(mobileLayout(390,844));assert(mobileLayout(844,390));assert(!mobileLayout(1280,720));assert(mobileLayout(1280,800,true));
assert(renderProfile(false,'ultra').ultra);assert(!renderProfile(true,'ultra').ultra);
assert(renderProfile(true,'auto').interval>renderProfile(false,'auto').interval);
assert(renderProfile(true,'smooth').far<renderProfile(true,'auto').far);
assert(renderProfile(true,'auto',.1).scale>=.72);
console.log('Multi-touch, source release, viewport classification, render profiles: PASS');

// The two directional pedals stay on the right, reverse first, and manual gear widgets are hidden.
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8'),css=readFileSync(new URL('../dist/style.css',import.meta.url),'utf8');
const pair=html.match(/id="pedalPair"[\s\S]*?<\/div>/)?.[0]||'';
assert.match(pair,/data-key="reverse"[^>]*><b>倒退<\/b>/);
assert.match(pair,/data-key="forward"[^>]*><b>油門<\/b>/);
assert(pair.indexOf('data-key="reverse"')<pair.indexOf('data-key="forward"'));
assert.match(css,/#app\.mobile-layout \.gear-panel,#app\.mobile-layout #vehicleGear\{display:none!important\}/);
