'use strict';
// Analytics ingestion (hardened): the client sends aggregated batches only
// through the authenticated parkle2_ana_ingest RPC, persists the batch
// before transmitting, moves the batch's source events out of the queue
// at build time (so later queue churn can never corrupt the accounting),
// and stays completely silent without a live sign-in session.
const fs = require('fs');
const noop = () => {};
const ctxP = new Proxy({}, {
  get: (t, k) => k === 'measureText' ? (() => ({width: 100})) : (k in t ? t[k] : noop),
  set: (t, k, v) => { t[k] = v; return true; },
});
const handlers = {}, els = {};
function el(id) {
  return {id, style: {}, classList: {add: noop, remove: noop, toggle: noop},
    setAttribute: noop, offsetWidth: 1,
    addEventListener: (t, f) => { handlers[id + ':' + t] = f; },
    set onclick(f) { handlers[id + ':click'] = f; },
    querySelector: () => ({focus: noop}), select: noop, focus: noop,
    hidden: true, textContent: '', innerHTML: '', dataset: {},
    getContext: () => ctxP, toDataURL: () => 'data:', width: 0, height: 0};
}
global.document = {getElementById: id => els[id] || (els[id] = el(id)),
  createElement: () => el('c'), addEventListener: noop, hidden: false,
  body: {appendChild: noop, style: {}}, documentElement: {style: {setProperty: noop}}};
global.window = global;
global.matchMedia = () => ({matches: false});
const store = {};
global.localStorage = {getItem: k => store[k] || null,
  setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; }};
global.innerWidth = 412; global.innerHeight = 915; global.devicePixelRatio = 2.6;
global.addEventListener = noop;
let raf = null, T = 0;
global.requestAnimationFrame = f => { raf = f; };
global.performance = {now: () => T};
Object.defineProperty(global, 'navigator', {value: {}, configurable: true});
const timers = [];
global.setTimeout = (f, ms) => { timers.push([T + ms, f]); };
global.clearTimeout = noop;
global.PARKLE2_SB = {url: 'https://x.supabase.co', key: 'k'};

const calls = [];
let responder = async () => ({ok: true, status: 200, json: async () => ({ok: true, accepted: 1, rejected: 0})});
global.fetch = async (url, opts) => { calls.push({url, opts}); return responder(url, opts); };

function boot() {
  eval(fs.readFileSync(__dirname + '/game.js', 'utf8')
    .replace('window.PARKLE2_SB={', 'window.PARKLE2_SB_X={'));
  return window.__p2;
}
let G = boot(), S = G.save;
let T2 = G.sbTest();
let fail = 0;
const ok = (c, m) => { console.log(c ? 'ok' : 'FAIL', m); if (!c) fail++; };
const ev = (over) => Object.assign({level: 10, event: 'win', booster: null, version: '5.56',
  moves: 3, sec: 40, pid: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', pname: 'Tester'}, over || {});

(async () => {
  ok(typeof T2.anaFlush === 'function', 'anaFlush is exported for the ingest checks');

  // 1. No sign-in session anywhere: analytics stays silent, queue untouched.
  S.anaQ = [ev(), ev()];
  await T2.anaFlush();
  ok(calls.length === 0, 'no session: zero network calls (no sign-in/CAPTCHA triggered)');
  ok(S.anaQ.length === 2, 'no session: queue kept intact');

  // 2. Live session: one RPC call, aggregated rows, batch persisted first.
  const exp = Math.floor(Date.now() / 1000) + 3600;
  store['parkle2.sb'] = JSON.stringify({token: 'tok123', refresh: 'r1', exp, uid: 'u1'});
  let batchDuringFlight = null;
  responder = async () => {
    batchDuringFlight = store['parkle2.anaBatch'] || null;
    S.anaQ.push(ev({event: 'start'}));  // event generated during the upload
    return {ok: true, status: 200, json: async () => ({ok: true, accepted: 1, rejected: 0})};
  };
  await T2.anaFlush();
  ok(calls.length === 1, 'one upload call for the flush');
  const c0 = calls[0];
  ok(c0.url === 'https://x.supabase.co/rest/v1/rpc/parkle2_ana_ingest', 'upload goes to the ingestion RPC, not the table');
  ok(!/\/parkle2_analytics(\?|$)/.test(c0.url), 'direct table endpoint is never called');
  ok(c0.opts.headers.Authorization === 'Bearer tok123', 'upload carries the live session token');
  const body = JSON.parse(c0.opts.body);
  ok(/^ana-[0-9a-z]{8,}$/.test(body.p_batch_id), 'batch id has the stable ana- shape');
  ok(Array.isArray(body.p_rows) && body.p_rows.length === 1 && body.p_rows[0].count === 2,
     'two identical queued events fold into one row with count 2');
  ok(!!batchDuringFlight && JSON.parse(batchDuringFlight).id === body.p_batch_id,
     'batch was persisted before transmitting');
  ok(S.anaQ.length === 1 && S.anaQ[0].event === 'start',
     'accepted entries removed; the during-flight event survives');
  ok(!store['parkle2.anaBatch'], 'batch record cleared after acceptance');

  // 3. App restart, then a rate-limited response: the batch is built and
  // persisted, the queue survives, and the batch is retained for retry.
  // (The restarted game also queues its own boot events, e.g. a
  // crash:reload error report when the previous exit was unclean; the
  // assertions below are about the pre-restart event and the batch, not
  // about the queue holding nothing else.)
  G = boot(); S = G.save; T2 = G.sbTest();
  ok(S.anaQ.some(e => e.event === 'start' && e.level === 10), 'restart: pre-restart queued event restored from the save');
  const qBefore = S.anaQ.length;
  calls.length = 0;
  responder = async () => ({ok: true, status: 200, json: async () => ({ok: false, reason: 'rate_limited'})});
  await T2.anaFlush();
  const kept = store['parkle2.anaBatch'] ? JSON.parse(store['parkle2.anaBatch']) : null;
  const sentBody = calls.length ? JSON.parse(calls[0].opts.body) : {};
  ok(calls.length === 1, 'after restart the flush retries the upload');
  ok(!!kept && S.anaQ.length + kept.src.length === qBefore,
     'rate limited: every event kept whole across the queue and the held batch');
  ok(!!kept && kept.src.some(e => e.event === 'start' && e.level === 10),
     'rate limited: the pre-restart event is held in the batch record, not lost');
  ok(!!kept && kept.id === sentBody.p_batch_id && JSON.stringify(kept.rows) === JSON.stringify(sentBody.p_rows),
     'rate limited: the persisted batch is exactly what was sent, retained for retry');

  // 4. Another restart: the retry sends the SAME persisted batch id (the
  // server dedupes on it), and acceptance finally drains the queue.
  const keptId = kept && kept.id;
  G = boot(); S = G.save; T2 = G.sbTest();
  calls.length = 0;
  responder = async () => ({ok: true, status: 200, json: async () => ({ok: true, duplicate: true, accepted: 0, rejected: 0})});
  await T2.anaFlush();
  const body4 = calls.length ? JSON.parse(calls[0].opts.body) : {};
  ok(body4.p_batch_id === keptId, 'retry after restart reuses the persisted batch id verbatim');
  ok(!S.anaQ.some(e => e.event === 'start' && e.level === 10),
     'duplicate-acceptance: the batched events stay out of the queue (none lost, none doubled; newer boot events stay queued)');
  ok(!store['parkle2.anaBatch'], 'batch record cleared after duplicate-acceptance');

  // 5. A win after a paid continue carries 'rescue' in its booster combo;
  // the batch row must keep that exact combo (the server allowlist accepts
  // it; see the staging battery's rescue-combo case).
  G = boot(); S = G.save; T2 = G.sbTest();
  calls.length = 0;
  S.anaQ = [ev({booster: 'lift+rescue'}), ev({event: 'dead_end', booster: 'rescue'})];
  responder = async () => ({ok: true, status: 200, json: async () => ({ok: true, accepted: 2, rejected: 0})});
  await T2.anaFlush();
  const b5 = calls.length ? JSON.parse(calls[0].opts.body) : {p_rows: []};
  ok(b5.p_rows.some(r => r.event === 'win' && r.booster === 'lift+rescue')
     && b5.p_rows.some(r => r.event === 'dead_end' && r.booster === 'rescue'),
     'rescue-tainted booster combos are batched verbatim');

  // 6. Queue churn while a batch is retained cannot lose unsent events:
  // the batch's sources are already out of the queue, so the 500-cap
  // eviction only ever touches unbatched events, and acceptance removes
  // nothing from the queue.
  G = boot(); S = G.save; T2 = G.sbTest();
  calls.length = 0;
  S.anaQ = [ev(), ev(), ev()];
  responder = async () => { throw new Error('offline'); };
  await T2.anaFlush();
  const held6 = store['parkle2.anaBatch'] ? JSON.parse(store['parkle2.anaBatch']) : null;
  ok(!!held6 && held6.src.length === 3 && S.anaQ.length === 0,
     'failed flush: the batch holds its 3 source events, queue drained of exactly those');
  for (let i = 0; i < 600; i++) { S.anaQ.push(ev({level: 99})); if (S.anaQ.length > 500) S.anaQ = S.anaQ.slice(-500); }
  store['parkle2'] = JSON.stringify(S);  // what the game's own save write would persist
  responder = async () => ({ok: true, status: 200, json: async () => ({ok: true, accepted: 1, rejected: 0})});
  // anaFlush is still inside its failure backoff in this boot; force a
  // fresh boot so the retry can run (the batch record survives).
  G = boot(); S = G.save; T2 = G.sbTest();
  const qNow = S.anaQ.length;
  await T2.anaFlush();
  ok(S.anaQ.length === qNow && !S.anaQ.some(e => e.level === 10) && S.anaQ.filter(e => e.level === 99).length >= qNow - 2,
     'acceptance after heavy queue churn removes nothing: every unsent event survives');
  ok(!store['parkle2.anaBatch'], 'batch record cleared after the churned retry is accepted');

  // 7. A batch the server calls undeliverable (bad_*) is dropped, so it
  // can never block the queue forever; the next flush builds a fresh one.
  G = boot(); S = G.save; T2 = G.sbTest();
  calls.length = 0;
  S.anaQ = [ev()];
  responder = async () => ({ok: true, status: 200, json: async () => ({ok: false, reason: 'bad_batch'})});
  await T2.anaFlush();
  const droppedId = calls.length ? JSON.parse(calls[0].opts.body).p_batch_id : null;
  ok(!store['parkle2.anaBatch'], 'undeliverable batch is dropped, not retried forever');
  G = boot(); S = G.save; T2 = G.sbTest();
  calls.length = 0;
  S.anaQ = [ev({event: 'start'})];
  responder = async () => ({ok: true, status: 200, json: async () => ({ok: true, accepted: 1, rejected: 0})});
  await T2.anaFlush();
  const b7 = calls.length ? JSON.parse(calls[0].opts.body) : {};
  ok(!!b7.p_batch_id && b7.p_batch_id !== droppedId, 'the next flush builds a fresh batch after a drop');

  // 8. If the batch record cannot be persisted, nothing is sent and the
  // queue keeps its events (a lost response could otherwise duplicate).
  G = boot(); S = G.save; T2 = G.sbTest();
  calls.length = 0;
  S.anaQ = [ev(), ev()];
  const realSet = global.localStorage.setItem;
  global.localStorage.setItem = (k, v) => { if (k === 'parkle2.anaBatch') throw new Error('quota'); realSet(k, v); };
  responder = async () => ({ok: true, status: 200, json: async () => ({ok: true, accepted: 1, rejected: 0})});
  await T2.anaFlush();
  global.localStorage.setItem = realSet;
  ok(calls.length === 0 && S.anaQ.length === 2,
     'batch persist failure: flush aborts silently, nothing sent, queue intact');

  console.log(fail ? fail + ' failed' : 'ana-ingest all passed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL harness error', e && e.message); process.exit(1); });
