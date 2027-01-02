'use strict';
// Save robustness/property checks. These tests exercise the real boot/merge/write code in
// src/p_sound.js without changing save format or behavior.
const fs = require('fs');
const path = require('path');

const code = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_sound.js'), 'utf8');
const start = code.indexOf('let save=');
const end = code.indexOf('let anaRun=');
if (start < 0 || end < 0) throw new Error('save code boundaries not found');
const saveCode = code.slice(start, end);

let fail = 0;
function ok(cond, msg) {
  console.log((cond ? 'ok   ' : 'FAIL ') + msg);
  if (!cond) fail++;
}
function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

function boot(store = {}, native = null, opts = {}) {
  const ls = {
    getItem(k) {
      if (opts.failGet && opts.failGet(k)) throw new Error('get failed: ' + k);
      return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null;
    },
    setItem(k, v) {
      if (opts.failSet && opts.failSet(k, v)) throw new Error('quota: ' + k);
      store[k] = String(v);
    },
    removeItem(k) {
      if (opts.failRemove && opts.failRemove(k)) throw new Error('remove failed: ' + k);
      delete store[k];
    },
  };
  const fn = new Function(
    'localStorage', 'window', 'navigator',
    saveCode + '\nreturn {save, mergeSave, readJSON, writeSave};'
  );
  return fn(ls, {ParkleNative: native}, {});
}

const valid = (over = {}) => Object.assign({
  v: 1, level: 12, max: 12, coins: 340, sound: true,
  won: {1: 1, 11: 1},
  ch: {lift: 2, sort: 1},
  own: {style: ['classic', 'gold'], hat: ['none'], theme: ['meadow']},
  eq: {style: 'gold', hat: 'none', theme: 'meadow'},
}, over);

// Non-object JSON roots fall back to a fresh, playable save.
for (const raw of ['null', '42', '"hello"', 'true']) {
  const {save} = boot({parkle2: raw});
  ok(save.level === 1 && save.max === 1 && save.coins === 20, `non-object root ${raw} boots fresh`);
}
{
  const {save} = boot({parkle2: '[1,2,3]'});
  ok(save.level === 1 && save.max === 1 && save.own.style.includes('classic'),
    'array root does not break defaults');
}

// Corrupted copies are set aside and other copies still recover progress.
{
  const store = {parkle2: '{broken', 'parkle2.prev': JSON.stringify(valid({max: 9, level: 9, coins: 50}))};
  const {save} = boot(store);
  ok(save.max === 9 && save.coins === 50, 'corrupted main recovers from prev');
  ok(Object.keys(store).some(k => k.startsWith('parkle2.unreadable.main.')),
    'corrupted main is set aside, not overwritten');
}
{
  const store = {
    parkle2: '{broken',
    'parkle2.import': JSON.stringify(valid({max: 18, level: 18, coins: 90})),
  };
  const native = {getSave: () => JSON.stringify(valid({max: 15, level: 15, coins: 700,
    own: {style: ['classic'], hat: ['none', 'crown'], theme: ['meadow']}}))};
  const {save, writeSave} = boot(store, native);
  ok(save.max === 18 && save.coins === 700 && save.own.hat.includes('crown'),
    'corrupted main merges import + native copies');
  ok('parkle2.import' in store, 'import hand-over kept until durable write');
  writeSave();
  ok(!('parkle2.import' in store), 'import hand-over is cleared after durable write');
}

// Partial, old, future, and unknown-field saves.
{
  const {save} = boot({parkle2: JSON.stringify({max: 7, level: 7})});
  ok(save.max === 7 && save.coins === 20 && save.won[6] === 1 && save.ch &&
     save.own.style.includes('classic'), 'partial old save gets safe defaults');
}
{
  const future = valid({v: 99, futureThing: {nested: [1, 2], label: 'keep me'}});
  const {save} = boot({parkle2: JSON.stringify(future)});
  ok(save.v === 99 && save.futureThing.label === 'keep me' && eq(save.futureThing.nested, [1, 2]),
    'future version and unknown fields are preserved');
}
{
  const big = valid({blob: 'x'.repeat(200000), won: Object.fromEntries(
    Array.from({length: 1000}, (_, i) => [i + 1, 1]))});
  const {save} = boot({parkle2: JSON.stringify(big)});
  ok(save.blob.length === 200000 && save.won[1000] === 1, 'oversized-ish save still loads');
}
{
  const {save} = boot({parkle2: JSON.stringify(valid({ch: null, own: null, eq: null, ana: 'bad', anaQ: 'bad'}))});
  ok(eq(save.ch, {}) && save.own.style.includes('classic') && save.eq.style === 'classic' &&
     eq(save.ana, {lv: {}}) && eq(save.anaQ, []), 'null/wrong-type containers are normalized');
}
{
  let threw = false;
  try {
    boot({parkle2: JSON.stringify({level: 'x', max: 'x', coins: 'x', v: 'x',
      ch: 'bad', own: 'bad', eq: [], won: 'bad'})});
  } catch (_) { threw = true; }
  ok(!threw, 'hostile wrong-type save does not crash boot');
}

// Merge properties over deterministic generated valid saves.
{
  const {mergeSave} = boot({});
  let seed = 123456789;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const ri = n => Math.floor(rnd() * n);
  let propertiesHold = true;
  for (let i = 0; i < 250; i++) {
    const mk = () => ({
      v: 1 + ri(3), level: 1 + ri(100), max: 1 + ri(100), coins: ri(5000),
      won: Object.fromEntries(Array.from({length: ri(20)}, () => [1 + ri(100), 1])),
      ch: {lift: ri(10), sort: ri(10), mix: ri(10)},
      own: {
        style: ['classic', ...['gold', 'stripes', 'dots'].filter(() => rnd() < .5)],
        hat: ['none', ...['cap', 'crown'].filter(() => rnd() < .5)],
        theme: ['meadow', ...['snow', 'autumn'].filter(() => rnd() < .5)],
      },
      future: {count: ri(100), tags: ['a', 'b', 'c'].filter(() => rnd() < .5)},
    });
    const a = mk(), b = mk();
    const m = mergeSave(structuredClone(a), structuredClone(b));
    const m2 = mergeSave(structuredClone(b), structuredClone(a));
    const again = mergeSave(structuredClone(m), structuredClone(m));
    const union = (x, y) => [...new Set([...(x || []), ...(y || [])])].sort();
    const progress = x => ({
      max: x.max, coins: x.coins, ch: x.ch,
      won: Object.keys(x.won).sort((p, q) => p - q),
      own: Object.fromEntries(Object.entries(x.own).map(([k, v]) => [k, [...v].sort()])),
      future: {count: x.future.count, tags: [...x.future.tags].sort()},
    });
    propertiesHold &&=
      m.max === Math.max(a.max, b.max) &&
      m.coins === Math.max(a.coins, b.coins) + union(a.own.theme,b.own.theme).reduce((n,k)=>n+({autumn:100,candy:120,snow:140}[k]||0),0) &&
      m.ch.lift === Math.max(a.ch.lift, b.ch.lift) &&
      eq(Object.keys(m.won).sort((p, q) => p - q),
         union(Object.keys(a.won), Object.keys(b.won)).sort((p, q) => p - q)) &&
      eq([...m.own.hat].sort(), union(a.own.hat, b.own.hat)) &&
      eq(progress(m), progress(m2)) &&
      eq(again, m);
    if (!propertiesHold) break;
  }
  ok(propertiesHold, 'merge is monotonic, commutative for progress, idempotent, and loses no owned items (250 cases)');
  ok(mergeSave(valid(), null).max === 12, 'merge with null keeps valid save');
  ok(mergeSave(null, valid()).max === 12, 'merge from null takes valid save');
}

// Storage failure paths: boot/write must not crash, and native copy is still attempted.
{
  const native = {getSave: () => JSON.stringify(valid({max: 21, level: 21}))};
  const {save} = boot({}, native, {failGet: () => true});
  ok(save.max === 21, 'localStorage get failures still allow native recovery');
}
{
  const store = {parkle2: '{broken'};
  let threw = false;
  try { boot(store, null, {failSet: k => k.startsWith('parkle2.unreadable.')}); }
  catch (_) { threw = true; }
  ok(!threw, 'unreadable set-aside quota failure does not crash boot');
}
{
  const store = {parkle2: JSON.stringify(valid({max: 4, level: 4})),
    'parkle2.prev': JSON.stringify(valid({max: 3, level: 3}))};
  let nativePut = null;
  const ctx = boot(store, {putSave: v => { nativePut = v; }},
    {failSet: k => k === 'parkle2.prev'});
  ctx.save.max = 30; ctx.save.level = 30;
  let threw = false, r = null;
  try { r = ctx.writeSave(); } catch (_) { threw = true; }
  ok(!threw && JSON.parse(store.parkle2).max === 30,
    'prev-copy quota failure never skips the main progress save');
  ok(r && r.main === true && r.prev === false && r.native === true &&
     nativePut && JSON.parse(nativePut).max === 30 &&
     JSON.parse(store['parkle2.prev']).max === 3,
    'prev failure is isolated: status reported, native written, old spare untouched');
}
{
  const store = {parkle2: JSON.stringify(valid({max: 4, level: 4}))};
  const ctx = boot(store, {putSave: () => { throw new Error('native down'); }});
  ctx.save.max = 31; ctx.save.level = 31;
  let threw = false, r = null;
  try { r = ctx.writeSave(); } catch (_) { threw = true; }
  ok(!threw && JSON.parse(store.parkle2).max === 31 && r.main === true && r.native === false,
    'native write failure does not block local main save');
}
// Main-write quota failure: progress-first recovery frees the redundant spare and retries once.
{
  const store = {parkle2: JSON.stringify(valid({max: 4, level: 4})),
    'parkle2.prev': JSON.stringify(valid({max: 3, level: 3}))};
  let mainAttempts = 0, nativePut = null;
  const ctx = boot(store, {putSave: v => { nativePut = v; }},
    {failSet: k => k === 'parkle2' && ++mainAttempts === 1});
  ctx.save.max = 32; ctx.save.level = 32;
  const r = ctx.writeSave();
  ok(r.main === true && r.recovered === true && JSON.parse(store.parkle2).max === 32 &&
     !('parkle2.prev' in store) && nativePut && JSON.parse(nativePut).max === 32,
    'main quota failure recovers by freeing redundant spare, newest progress in main + native');
}
{
  // Recovery still retries when removing the spare itself throws (transient failure).
  const store = {parkle2: JSON.stringify(valid({max: 4, level: 4})),
    'parkle2.prev': JSON.stringify(valid({max: 3, level: 3}))};
  let mainAttempts = 0;
  const ctx = boot(store, null,
    {failSet: k => k === 'parkle2' && ++mainAttempts === 1,
     failRemove: () => true});
  ctx.save.max = 33; ctx.save.level = 33;
  const r = ctx.writeSave();
  ok(r.main === true && r.recovered === true && JSON.parse(store.parkle2).max === 33,
    'spare-remove failure does not block the main retry');
}
{
  // Main always fails: old main stays intact, native still gets the newest save, no crash.
  const store = {parkle2: JSON.stringify(valid({max: 4, level: 4})),
    'parkle2.prev': JSON.stringify(valid({max: 3, level: 3}))};
  let nativePut = null;
  const ctx = boot(store, {putSave: v => { nativePut = v; }},
    {failSet: k => k === 'parkle2'});
  ctx.save.max = 34; ctx.save.level = 34;
  let threw = false, r = null;
  try { r = ctx.writeSave(); } catch (_) { threw = true; }
  ok(!threw && r.main === false && r.native === true &&
     JSON.parse(store.parkle2).max === 4 && JSON.parse(nativePut).max === 34,
    'persistent main failure keeps old main intact and native holds newest progress');
}
{
  // Main unreadable + main write fails: the spare is the only good copy and must survive.
  const store = {parkle2: '{broken',
    'parkle2.prev': JSON.stringify(valid({max: 9, level: 9, coins: 50}))};
  const ctx = boot(store, null, {failSet: k => k === 'parkle2'});
  ok(ctx.save.max === 9, 'unreadable main recovers from spare before write test');
  ctx.save.max = 35; ctx.save.level = 35;
  const r = ctx.writeSave();
  ok(r.main === false && JSON.parse(store['parkle2.prev']).max === 9,
    'recovery never deletes the spare when main is unreadable');
}
{
  // Unreadable set-aside quota failure: boot recovers from spare and the next write lands.
  const store = {parkle2: '{broken',
    'parkle2.prev': JSON.stringify(valid({max: 9, level: 9, coins: 50}))};
  const ctx = boot(store, null, {failSet: k => k.startsWith('parkle2.unreadable.')});
  ctx.save.max = 36; ctx.save.level = 36;
  const r = ctx.writeSave();
  ok(r.main === true && JSON.parse(store.parkle2).max === 36 &&
     JSON.parse(store['parkle2.prev']).max === 9,
    'set-aside failure does not block recovery write; spare preserved');
}
{
  // getItem failure during write: spare is skipped, main and native still attempted.
  const store = {parkle2: JSON.stringify(valid({max: 4, level: 4}))};
  let failGets = false, nativePut = null;
  const ctx = boot(store, {putSave: v => { nativePut = v; }},
    {failGet: () => failGets});
  failGets = true;
  ctx.save.max = 37; ctx.save.level = 37;
  const r = ctx.writeSave();
  ok(r.main === true && r.prev === null && r.native === true &&
     JSON.parse(store.parkle2).max === 37 && JSON.parse(nativePut).max === 37,
    'getItem failure skips only the spare copy');
}
{
  // Serialization failure: nothing is written anywhere, no crash, status says so.
  const store = {parkle2: JSON.stringify(valid({max: 4, level: 4}))};
  let nativeCalls = 0;
  const ctx = boot(store, {putSave: () => { nativeCalls++; }});
  ctx.save.max = 38; ctx.save.self = ctx.save;
  let threw = false, r = null;
  try { r = ctx.writeSave(); } catch (_) { threw = true; }
  ok(!threw && r.main === false && r.prev === null && r.native === null &&
     nativeCalls === 0 && JSON.parse(store.parkle2).max === 4,
    'serialization failure writes nothing and does not crash');
}

console.log(fail ? `${fail} failed` : 'save fuzz all passed');
process.exit(fail ? 1 : 0);
