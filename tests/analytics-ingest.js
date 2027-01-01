// Analytics upload reliability (Jan 1, 2027 security release).
// Drives the real anaFlush/anaCut/anaGroups from src/p_mech.js against a
// simulated parkle2_ana_ingest server that dedups by batch id, so lost
// replies, restarts, parallel calls, rate limits and offline play are checked
// end to end on the client: nothing lost, nothing sent twice, no sign-in
// started, no progress touched, never a throw into gameplay.
// Standalone: node tests/analytics-ingest.js
'use strict';
const fs = require('fs'), vm = require('vm');
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const mech = fs.readFileSync('src/p_mech.js', 'utf8');
const aggSrc = mech.slice(mech.indexOf('let anaBusy'), mech.indexOf('async function anaAggregate(){'));
const PID = 'a'.repeat(32);

function server() {
  const S = {batches: new Set(), rows: [], calls: 0, mode: 'ok', lose: 0, retryAfter: 120, bodies: []};
  S.handle = (o) => {
    S.calls++;
    const b = JSON.parse(o.body); S.bodies.push(b);
    if (S.mode === 'http500') return {ok: false, status: 500, headers: {get: () => null}};
    if (S.mode === 'http401') return {ok: false, status: 401, headers: {get: () => null}};
    if (S.mode === 'http404') return {ok: false, status: 404, headers: {get: () => null}};
    if (S.mode === 'rate') return {ok: true, status: 200, json: async () => ({ok: false, code: 'rate', retry_after: S.retryAfter})};
    if (S.mode === 'disabled') return {ok: true, status: 200, json: async () => ({ok: false, code: 'disabled', retry_after: 3600})};
    if (S.mode === 'invalid') return {ok: true, status: 200, json: async () => ({ok: false, code: 'invalid', reason: 'shape'})};
    let res;
    if (S.batches.has(b.p_batch)) res = {ok: true, dup: true, accepted: 0};
    else { S.batches.add(b.p_batch); for (const r of b.p_rows) S.rows.push(r); res = {ok: true, accepted: b.p_rows.length}; }
    return {ok: true, status: 200, json: async () => res};
  };
  return S;
}

function client(S, opts = {}) {
  const store = opts.store || {};
  const persisted = {n: 0, last: null};
  const ctx = {console, Math, Date, JSON, Set, Array, Object, String, Number, Uint8Array, crypto: require('crypto').webcrypto,
    localStorage: {getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; }},
    setTimeout: () => 0, window: {}, navigator: {}};
  ctx.SB = {url: 'https://example.invalid', key: 'anon-key'};
  ctx.save = opts.save || {max: 40, coins: 1234, own: {hat: ['tophat']}, anaQ: []};
  ctx.persistLocal = () => { persisted.n++; persisted.last = JSON.stringify(ctx.save); store.parkle2 = persisted.last; };
  ctx.saveOk = true;
  ctx.writeSave = () => { if (!ctx.saveOk) return {main: false, native: false}; ctx.persistLocal(); return {main: true, native: null}; };
  ctx.authCalls = 0;
  ctx.sbAuth = async () => { ctx.authCalls++; throw new Error('analytics must never call sbAuth'); };
  ctx.fetchHook = null;
  ctx.fetch = async (u, o) => {
    if (!/\/rest\/v1\/rpc\/parkle2_ana_ingest$/.test(u)) throw new Error('unexpected url ' + u);
    if (ctx.fetchHook) await ctx.fetchHook(u, o);
    if (S.lose > 0) { S.lose--; S.handle(o); throw new TypeError('network lost after the server stored it'); }
    if (S.mode === 'offline') throw new TypeError('Failed to fetch');
    return S.handle(o);
  };
  vm.createContext(ctx);
  vm.runInContext(aggSrc + ';this.anaFlush=anaFlush;this.anaCut=anaCut;this.anaGroups=anaGroups;this.anaPending=anaPending;this.anaAggregateQueue=anaAggregateQueue;this.__t=()=>anaNextTry;this.__reset=()=>{anaNextTry=0;anaBackoff=0};', ctx);
  ctx.persisted = persisted; ctx.store = store;
  return ctx;
}
const live = (store) => { store['parkle2.sb'] = JSON.stringify({token: 'tok', refresh: 'r', exp: Math.floor(Date.now() / 1000) + 3600, uid: 'u1'}); };
const ev = (i, o = {}) => Object.assign({level: 1 + (i % 7), event: ['start', 'win', 'dead_end', 'booster'][i % 4], booster: i % 4 === 3 ? 'lift' : null, version: '5.57', moves: i % 9, sec: 10 + i % 50, pid: PID}, o);

(async () => {
  // 1. no session: nothing is sent and no sign-in is attempted
  { const S = server(); const c = client(S); c.save.anaQ = [ev(1), ev(2)];
    await c.anaFlush();
    ok(S.calls === 0 && c.authCalls === 0 && c.save.anaQ.length === 2 && !c.save.anaB, '1 no session: no request, no sign-in, queue intact'); }
  // 2. expired stored session: same
  { const S = server(); const store = {'parkle2.sb': JSON.stringify({token: 't', refresh: 'r', exp: Math.floor(Date.now() / 1000) - 10})};
    const c = client(S, {store}); c.save.anaQ = [ev(1)];
    await c.anaFlush();
    ok(S.calls === 0 && c.authCalls === 0 && c.save.anaQ.length === 1, '2 expired session: analytics waits for the game to refresh it'); }
  // 3. batch persisted before send; wire rows carry only allowed fields
  { const S = server(); const store = {}; live(store); const c = client(S, {store});
    c.save.anaQ = [ev(1, {pname: 'Spoof'}), ev(2), ev(1, {pname: 'Spoof'})];
    let snap = null; c.fetchHook = async () => { snap = JSON.parse(c.persisted.last); };
    await c.anaFlush();
    const b = snap && JSON.parse(snap.anaB || 'null');
    ok(b && b.rows.length === 2 && snap.anaQ.length === 0, '3a the batch and the shortened queue were saved together before sending');
    const keys = new Set(); for (const r of S.rows) for (const k of Object.keys(r)) keys.add(k);
    ok([...keys].every(k => ['level', 'event', 'booster', 'version', 'moves', 'sec', 'amount', 'count', 'pid'].includes(k)), '3b wire rows carry only allowed fields (no pname)');
    ok(S.bodies[0] && /^[0-9a-f-]{36}$/.test(S.bodies[0].p_batch), '3c stable uuid batch id');
    ok(!c.save.anaB && c.save.anaQ.length === 0 && S.rows.length === 2, '3d acknowledged batch cleared'); }
  // 4. events queued during an upload are kept
  { const S = server(); const store = {}; live(store); const c = client(S, {store});
    c.save.anaQ = [ev(1), ev(1)];
    c.fetchHook = async () => { c.save.anaQ.push(ev(1)); c.save.anaQ.push(ev(5)); };
    await c.anaFlush();
    ok(c.save.anaQ.length === 2 && S.rows.length === 1 && S.rows[0].count === 2, '4 events generated during the upload stay queued (old client dropped same-key ones)'); }
  // 5. lost reply: retry sends the same id, the server acknowledges it, nothing twice
  { const S = server(); const store = {}; live(store); const c = client(S, {store});
    c.save.anaQ = [ev(1), ev(2), ev(3)]; S.lose = 1;
    await c.anaFlush();
    const id1 = S.bodies[0].p_batch;
    ok(c.anaPending() && c.anaPending().id === id1 && S.rows.length === 3, '5a reply lost after the server stored it: batch kept locally');
    c.__reset(); await c.anaFlush();
    ok(S.bodies[1].p_batch === id1 && S.rows.length === 3 && !c.save.anaB, '5b retry reuses the id; server says duplicate; stored once'); }
  // 6. app restart mid-upload: a fresh client resumes the saved batch with the same id
  { const S = server(); const store = {}; live(store); const c = client(S, {store});
    c.save.anaQ = [ev(1), ev(2)]; S.mode = 'offline';
    await c.anaFlush();
    const saved = JSON.parse(store.parkle2); const idA = JSON.parse(saved.anaB).id;
    S.mode = 'ok'; const c2 = client(S, {store, save: saved}); await c2.anaFlush();
    ok(S.bodies.length === 1 && S.bodies[0].p_batch === idA && S.rows.length === 2 && !c2.save.anaB, '6 restart resumes the saved batch by id, nothing lost or doubled'); }
  // 7. parallel calls in one page never send two batches at once
  { const S = server(); const store = {}; live(store); const c = client(S, {store});
    c.save.anaQ = Array.from({length: 120}, (_, i) => ev(i, {level: i + 1}));
    await Promise.all([c.anaFlush(), c.anaFlush(), c.anaFlush()]);
    ok(S.calls === 1 && S.rows.length === 50, '7 three parallel flushes send one batch'); }
  // 8. backlog drains 50 rows at a time, all rows eventually, each once
  { const S = server(); const store = {}; live(store); const c = client(S, {store});
    c.save.anaQ = Array.from({length: 120}, (_, i) => ev(i, {level: i + 1, event: 'start', booster: null}));
    for (let i = 0; i < 3; i++) { c.__reset(); await c.anaFlush(); }
    ok(S.calls === 3 && S.rows.length === 120 && S.bodies.every(b => b.p_rows.length <= 50) && c.save.anaQ.length === 0, '8 backlog of 120 groups drains as 50+50+20');
    ok(c.__t() - Date.now() > 4 * 60 * 1000, '8b idle cooldown after the queue is empty'); }
  // 9. rate limit: batch kept, waits at least retry_after
  { const S = server(); const store = {}; live(store); const c = client(S, {store}); S.mode = 'rate'; S.retryAfter = 900;
    c.save.anaQ = [ev(1)]; await c.anaFlush();
    const w = c.__t() - Date.now();
    ok(c.anaPending() && w >= 899 * 1000 && w <= 901 * 1000, '9 rate limit: batch kept, next try after retry_after'); }
  // 10. disabled: kept, waits an hour
  { const S = server(); const store = {}; live(store); const c = client(S, {store}); S.mode = 'disabled';
    c.save.anaQ = [ev(1)]; await c.anaFlush();
    ok(c.anaPending() && c.__t() - Date.now() >= 3599 * 1000, '10 kill switch: batch kept, retry in an hour'); }
  // 11. invalid: batch dropped, queue keeps moving
  { const S = server(); const store = {}; live(store); const c = client(S, {store}); S.mode = 'invalid';
    c.save.anaQ = [ev(1), ev(2)]; await c.anaFlush();
    ok(!c.save.anaB && c.save.anaQ.length === 0, '11 invalid: server refused for good, batch dropped, no retry loop'); }
  // 12. 401 / 404 / 500: kept, bounded backoff, no interactive sign-in
  { const S = server(); const store = {}; live(store); const c = client(S, {store});
    c.save.anaQ = [ev(1)]; S.mode = 'http401'; await c.anaFlush();
    const t401 = c.__t() - Date.now();
    c.__reset(); S.mode = 'http404'; await c.anaFlush();
    const t404 = c.__t() - Date.now();
    let max = 0; c.__reset(); S.mode = 'http500';
    for (let i = 0; i < 12; i++) { c.__reset(); await c.anaFlush(); }
    for (let i = 0; i < 12; i++) { vm.runInContext('anaNextTry=0', c); await c.anaFlush(); max = Math.max(max, c.__t() - Date.now()); }
    ok(c.anaPending() && c.anaPending().rows.length === 1, '12a failures keep the batch');
    ok(t401 >= 5 * 60 * 1000 && t404 >= 60 * 60 * 1000, '12b 401 backs off; 404 (endpoint missing) waits an hour');
    ok(max <= 6 * 60 * 60 * 1000 + 30000, '12c exponential backoff capped at 6 hours');
    ok(c.authCalls === 0 && S.calls > 0, '12d analytics never calls sign-in or refresh, even after a 401'); }
  // 13. caps: a group closes before it would pass a server bound
  { const c = client(server());
    const q = Array.from({length: 1500}, () => ({level: 3, event: 'start', version: '5.57', pid: PID}));
    const g = c.anaAggregateQueue(q);
    ok(g.length === 2 && g.every(r => r.count <= 1000) && g.reduce((a, r) => a + r.count, 0) === 1500, '13a count split at 1000');
    const e = Array.from({length: 20}, () => ({level: 3, event: 'coin_earn', booster: 'win_base', version: '5.57', amount: 300, pid: PID}));
    const ge = c.anaAggregateQueue(e);
    ok(ge.every(r => r.amount <= 5000) && ge.reduce((a, r) => a + r.amount, 0) === 6000, '13b coin_earn amount split under 5000');
    const s = Array.from({length: 5}, () => ({level: 1, event: 'bonus_claim', booster: 'x2', version: '5.57', sec: 30000, moves: 0, amount: 10, pid: PID}));
    ok(c.anaAggregateQueue(s).every(r => r.sec <= 86400), '13c seconds split under 86400');
    const ss = [{level: 2, event: 'session', booster: '2027-01-01', version: '5.57', moves: 4, sec: 600, amount: 100, pid: PID}, {level: 1, event: 'session', booster: '2027-01-01', version: '5.57', moves: 2, sec: 300, amount: 150, pid: PID}];
    const sr = c.anaAggregateQueue(ss);
    ok(sr.length === 1 && sr[0].amount === 150 && sr[0].level === 3 && sr[0].sec === 900, '13d session fold unchanged (wins sum, last balance)'); }
  // 14. offline play then reconnect: nothing lost, queue cap respected
  { const S = server(); const store = {}; live(store); const c = client(S, {store}); S.mode = 'offline';
    c.save.anaQ = Array.from({length: 30}, (_, i) => ev(i, {level: i + 1}));
    for (let i = 0; i < 4; i++) { c.__reset(); await c.anaFlush(); }
    ok(S.rows.length === 0 && c.anaPending() && c.anaPending().rows.length === 30, '14a offline: one saved batch, retried in place (no new batches piling up)');
    S.mode = 'ok'; c.__reset(); await c.anaFlush();
    ok(S.rows.length === 30 && !c.save.anaB, '14b reconnect: delivered once'); }
  // 15. progress is never touched, and nothing throws into gameplay
  { const S = server(); const store = {}; live(store); const c = client(S, {store});
    c.save.anaQ = [ev(1)]; const before = JSON.stringify({max: c.save.max, coins: c.save.coins, own: c.save.own});
    const modes = ['offline', 'http500', 'rate', 'invalid', 'ok'];
    let threw = false;
    for (const m of modes) { S.mode = m; c.save.anaQ.push(ev(2)); c.__reset(); try { await c.anaFlush(); } catch (e) { threw = true; } }
    c.fetch = async () => { throw new Error('boom'); }; c.save.anaQ.push(ev(3)); c.__reset(); try { await c.anaFlush(); } catch (e) { threw = true; }
    c.save.anaB = null; c.saveOk = false; c.save.anaQ.push(ev(4)); c.__reset(); try { await c.anaFlush(); } catch (e) { threw = true; } c.saveOk = true;
    ok(!threw, '15a no failure mode throws out of anaFlush');
    ok(JSON.stringify({max: c.save.max, coins: c.save.coins, own: c.save.own}) === before, '15b level, coins and owned items unchanged'); }
  // 16. a broken leftover batch is cleared, not retried forever
  { const S = server(); const store = {}; live(store); const c = client(S, {store});
    c.save.anaB = '{not json'; c.save.anaQ = [ev(1)]; await c.anaFlush();
    ok(!c.save.anaB && S.rows.length === 1, '16 unreadable leftover batch cleared, queue continues'); }
  // 17. cloud save paths never carry the upload batch
  ok((mech.match(/delete up\.anaB;delete up\.anaSent/g) || []).length === 2 && mech.includes('delete proof.anaB') && mech.includes('delete remote.anaB'), '17 cloud uploads, proofs and remote merges strip anaB');
  // 18. the old open-table path is gone
  ok(!mech.includes("'/rest/v1/parkle2_analytics'"), '18 no direct table insert left in the client');

  // 19. copies of the same event (the app copy merged in at launch) are sent once
  { const S = server(); const store = {}; live(store); const c = client(S, {store});
    const base = Array.from({length: 10}, (_, i) => ev(i, {level: i + 1, event: 'start', booster: null, u: 'e' + i}));
    c.save.anaQ = base.concat(base.map(e => Object.assign({}, e)));
    c.__reset(); await c.anaFlush();
    ok(S.rows.length === 10 && S.rows.reduce((a, r) => a + r.count, 0) === 10 && c.save.anaQ.length === 0, '19 duplicated copies (same id) folded away: 10 events sent once'); }
  // 20. events already cut come back through a merge: never sent again
  { const S = server(); const store = {}; live(store); const c = client(S, {store});
    const evs = Array.from({length: 6}, (_, i) => ev(i, {level: i + 1, event: 'start', booster: null, u: 'x' + i}));
    c.save.anaQ = evs.map(e => Object.assign({}, e));
    c.__reset(); await c.anaFlush();
    c.save.anaQ = c.save.anaQ.concat(evs.map(e => Object.assign({}, e)), [ev(99, {level: 99, event: 'start', booster: null, u: 'new1'})]);
    for (let i = 0; i < 3; i++) { c.__reset(); await c.anaFlush(); }
    ok(S.rows.reduce((a, r) => a + r.count, 0) === 7 && c.save.anaQ.length === 0, '20 merged-back copies of sent events skipped; only the new event sent');
    ok(Array.isArray(c.save.anaSent) && c.save.anaSent.includes('x0') && c.save.anaSent.includes('new1'), '20b sent ids remembered'); }
  // 21. the batch is sent only after it was durably saved
  { const S = server(); const store = {}; live(store); const c = client(S, {store}); c.saveOk = false;
    c.save.anaQ = [ev(1, {u: 'q1'}), ev(2, {u: 'q2'})];
    c.__reset(); await c.anaFlush();
    ok(S.calls === 0 && c.save.anaQ.length === 2 && !c.save.anaB && !(c.save.anaSent || []).length, '21 storage full: nothing sent, queue and ids untouched');
    c.saveOk = true; c.__reset(); await c.anaFlush();
    ok(S.rows.length === 2 && c.save.anaQ.length === 0, '21b once storage works, sent normally'); }
  // 22. a 401 never touches the game's session
  { const S = server(); const store = {}; live(store); const c = client(S, {store}); S.mode = 'http401';
    vm.runInContext('var sbSess={token:"tok",refresh:"r",exp:Math.floor(Date.now()/1000)+3600,uid:"u1"}', c);
    c.save.anaQ = [ev(1)]; c.__reset(); await c.anaFlush();
    ok(vm.runInContext('sbSess.exp', c) > Date.now() / 1000 && c.store['parkle2.sb'] && c.authCalls === 0, '22 401: game session and stored session unchanged'); }
  // 23. one out-of-range event is clamped, not refused
  { const c = client(server());
    const g = c.anaAggregateQueue([{level: 1, event: 'bonus_claim', booster: 'x2', version: '5.57', sec: 90000, moves: 20000, amount: 50, pid: PID}, {level: 1500, event: 'start', version: '5.57'}, {level: 2, event: 'coin_earn', booster: 'win_base', version: '5.57', amount: 9999}]);
    ok(g[0].sec === 86400 && g[0].moves === 10000 && g[1].level === 1000 && g[2].amount === 5000, '23 single values clamped to the server bounds'); }
  // 24. backup codes and restores carry no analytics queue
  { const shop = fs.readFileSync('src/p_shop.js', 'utf8');
    ok(/function saveCode\(\)\{const o=Object\.assign\(\{\},save\);delete o\.anaQ;delete o\.anaB;delete o\.anaSent;/.test(shop) && shop.includes('delete o.anaQ;delete o.anaB;delete o.anaSent;save=mergeSave(save,o)'), '24 backup codes and restores strip the analytics queue'); }
  // 25. new events carry an id
  { const sound = fs.readFileSync('src/p_sound.js', 'utf8'); ok(sound.includes('u:anaEid()'), '25 queued events carry a random id'); }

  // 26. another tab's unsent batch pulled in at cut time is sent, never overwritten
  { const S = server(); const store = {}; live(store); const c = client(S, {store});
    const otherB = JSON.stringify({id: '99999999-9999-4999-8999-999999999999', at: 1, rows: [{level: 5, event: 'start', moves: 0, sec: 0, count: 1}]});
    c.save.anaQ = [ev(1, {u: 'm1'})];
    c.writeSave = () => { if (!c.save.anaB) c.save.anaB = otherB; c.persistLocal(); return {main: true, native: null}; };
    c.__reset(); await c.anaFlush();
    ok(S.bodies[0].p_batch === '99999999-9999-4999-8999-999999999999' && c.save.anaQ.length === 1, '26 the other tab\'s pending batch goes first; own events wait'); }
  // 27. once old events have ids, an id-less copy arriving from an old tab is dropped
  { const S = server(); const store = {}; live(store); const c = client(S, {store});
    c.save.anaLegacy = 1; c.save.anaQ = [{level: 4, event: 'start', version: '5.56'}, ev(2, {u: 'k1'})];
    c.__reset(); await c.anaFlush();
    ok(S.rows.length === 1 && S.rows[0].level === 3 && c.save.anaQ.length === 0, '27 id-less copies after the id pass are dropped, not resent'); }

  // 28. A fatal runtime must not begin an analytics transmission or durable queue mutation.
  { const S=server(),store={};live(store);const c=client(S,{store});
    c.save.anaQ=[ev(1,{u:'crash-guard'})];c.window.__p2fatalStop=true;
    const before=JSON.stringify(c.save);await c.anaFlush();
    ok(!S.calls&&!c.persisted.n&&JSON.stringify(c.save)===before,'28 fatal runtime: queued telemetry is untouched and no request starts'); }
  // 29. A request already in flight can commit; the durable idempotent batch must
  // remain available for the next page rather than persisting a damaged runtime.
  { const S=server(),store={};live(store);const c=client(S,{store});
    c.save.anaQ=[ev(1,{u:'inflight'})];let countAtSend=0;c.fetchHook=async()=>{countAtSend=c.persisted.n;c.window.__p2fatalStop=true};
    await c.anaFlush();const pending=c.anaPending(),durable=JSON.parse(store.parkle2);
    ok(S.calls===1&&pending&&durable.anaB===c.save.anaB&&c.persisted.n===countAtSend,'29 crash during analytics request leaves the durable pending batch');
    const resumed=client(S,{store,save:durable});await resumed.anaFlush();
    ok(S.calls===2&&S.rows.length===1&&!resumed.save.anaB,'29b recovery retries the same analytics batch without duplicate rows'); }
  // 30. Crash categories use the existing server-side error-event vocabulary.
  {const sql=fs.readFileSync('supabase/parkle2_ana_v5_ingest.sql','utf8');
    const labels=['crash:frame','crash:startup','crash:home','crash:blocked'];
    ok(sql.includes("^(js|promise|crash):[a-z0-9_-]{1,32}$")&&labels.every(v=>/^(js|promise|crash):[a-z0-9_-]{1,32}$/.test(v)),'30 crash diagnostic labels conform to the live ingestion validator'); }
  console.log(fail ? fail + ' failed' : 'analytics-ingest all passed'); process.exitCode = fail ? 1 : 0;
})();
