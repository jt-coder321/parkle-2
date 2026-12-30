// Analytics pipes fix (Dec 30, 2026): regression coverage for the
// audit findings F1/F2 (a poison row blackholing a device's queue),
// F3 (duplicate delivery double-counting), F8 (balance freshness).
//   - a batch rejected over one bad row still delivers the good rows;
//     the bad row lands in the dead-letter store and leaves the queue
//   - queue entries carry persistent unique ids, and a re-folded,
//     re-sent row reproduces the SAME server event_id
//   - a missing event_id column on the server flips the client to
//     legacy posts instead of dead-lettering good rows
//   - balance comes from the session row with the greatest day key,
//     even when an older day's row was inserted later (backlog flush)
//   - session folding is unchanged by the id work
// Standalone: node tests/analytics-pipes.js
const fs = require('fs'), vm = require('vm');
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };

const sound = fs.readFileSync('src/p_sound.js', 'utf8');
const mech = fs.readFileSync('src/p_mech.js', 'utf8');
const aggSrc = mech.slice(mech.indexOf('let anaBusy'), mech.indexOf("if(SB)setTimeout(()=>{nameChecked=true"));

function makeCtx() {
  const store = {};
  const ctx = {console, localStorage: {getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; }}, window: {}, navigator: {}, setTimeout, fetch: null};
  ctx.playerKey = () => 'a'.repeat(32);
  ctx.ownerKey = () => 'f'.repeat(32);
  vm.createContext(ctx);
  const a = sound.indexOf('let save='), b = sound.indexOf('// ===== sound');
  vm.runInContext(sound.slice(a, b) + ';this.save=save;this.anaQueue=anaQueue;this.anaEco=anaEco;', ctx);
  vm.runInContext(aggSrc + ';this.anaAggregateQueue=anaAggregateQueue;this.anaFlush=anaFlush;this.anaAggregate=anaAggregate;this.__resetFlush=()=>{anaNextTry=0;anaBackoff=0};', ctx);
  ctx.SB = {url: 'https://example.invalid', key: 'k'};
  ctx.persistLocal = () => {};
  ctx.sbAuth = async () => ({token: 'tok-1', uid: 'u-1'});
  ctx.save.lbName = 'Tester';
  return ctx;
}
const entry = (o) => Object.assign({level: 1, event: 'win', booster: null, version: '5.56', moves: 3, sec: 9, pid: 'p1'}, o);

(async () => {
  // ---------- entry ids: persistent + unique, assigned at queue time
  {
    const ctx = makeCtx();
    ctx.anaEco(0, 'coin_spend', 'flair:badge:cup', 600);
    ctx.anaEco(0, 'coin_spend', 'flair:badge:cup', 600);
    const q = ctx.save.anaQ;
    ok(q.length === 2 && q.every(e => typeof e.eid === 'string' && e.eid.length > 1), 'ids: every queued entry carries an event id');
    ok(q[0].eid !== q[1].eid, 'ids: two identical purchases still get distinct entry ids');
    ok((ctx.save.anaSeq || 0) >= 2, 'ids: the per-save counter advances and persists in the save');
  }

  // ---------- folded event_id is deterministic across re-sends
  {
    const ctx = makeCtx();
    const q = [entry({eid: 'e1aaa'}), entry({eid: 'e2bbb'}), entry({level: 2, eid: 'e3ccc'})];
    const r1 = ctx.anaAggregateQueue(q.map(e => ({...e})));
    const r2 = ctx.anaAggregateQueue(q.map(e => ({...e})));
    ok(r1.length === 2 && r1.every(r => typeof r.event_id === 'string' && r.event_id), 'fold id: every folded row carries an event_id');
    ok(r1.map(r => r.event_id).join() === r2.map(r => r.event_id).join(), 'fold id: re-folding the same entries reproduces the same event_id');
    const r3 = ctx.anaAggregateQueue([entry({eid: 'e9zzz'})]);
    ok(r3[0].event_id !== r1.find(r => r.level === 1).event_id, 'fold id: a different entry set derives a different event_id');
    // a lost acknowledgement, then the flush retried: same id again
    ctx.save.anaQ = q.map(e => ({...e}));
    const sent = [];
    ctx.fetch = async (u, o) => { sent.push(JSON.parse(o.body)); return {ok: false, status: 500, text: async () => ''}; };
    await ctx.anaFlush();
    ctx.__resetFlush();
    ctx.fetch = async (u, o) => { sent.push(JSON.parse(o.body)); return {ok: true, status: 201}; };
    await ctx.anaFlush();
    ok(sent.length === 2 && sent[0].map(r => r.event_id).join() === sent[1].map(r => r.event_id).join(), 'fold id: a re-sent batch after a lost ack carries identical event_ids (server absorbs the duplicate)');
    ok(ctx.save.anaQ.length === 0, 'fold id: the successful retry drains the queue');
  }

  // ---------- poison row: batch rejected, good rows still land
  {
    const ctx = makeCtx();
    ctx.save.anaQ = [
      entry({level: 1, eid: 'e1a'}),
      entry({level: 2, eid: 'e2b', moves: 100, sec: 2}), // the poison shape: pace-breaking fast win
      entry({level: 3, eid: 'e3c'}),
    ];
    const delivered = [];
    ctx.fetch = async (u, o) => {
      const rows = JSON.parse(o.body);
      if (rows.length > 1) return {ok: false, status: 400, text: async () => '{"code":"23514","message":"violates check constraint parkle2_analytics_pace_check"}'};
      if (rows[0].level === 2) return {ok: false, status: 400, text: async () => '{"code":"23514","message":"violates check constraint parkle2_analytics_pace_check"}'};
      delivered.push(rows[0]);
      return {ok: true, status: 201};
    };
    await ctx.anaFlush();
    ok(delivered.length === 2 && delivered.map(r => r.level).sort().join() === '1,3', 'poison: the good rows are delivered individually after the batch rejection');
    ok(ctx.save.anaQ.length === 0, 'poison: the queue fully drains — the bad row no longer blocks the device');
    const dead = ctx.save.anaDead || [];
    ok(dead.length === 1 && dead[0].e === 'win' && dead[0].l === 2 && dead[0].st === 400, 'poison: the rejected row is parked in the dead-letter store with its status');
    ok(ctx.save.anaDeadN === 1, 'poison: the dead-letter total is counted');
    // and a later flush has nothing to re-send: no loop
    let calls = 0;
    ctx.__resetFlush();
    ctx.save.anaQ.push(entry({level: 4, eid: 'e4d'}));
    ctx.fetch = async (u, o) => { calls++; return {ok: true, status: 201}; };
    await ctx.anaFlush();
    ok(calls === 1 && ctx.save.anaQ.length === 0 && (ctx.save.anaDead || []).length === 1, 'poison: the dead-lettered row is never re-sent');
  }

  // ---------- dead-letter store is capped
  {
    const ctx = makeCtx();
    ctx.save.anaQ = Array.from({length: 35}, (_, i) => entry({level: i + 1, eid: 'e' + i}));
    ctx.fetch = async () => ({ok: false, status: 400, text: async () => '{"code":"23514","message":"violates check constraint"}'});
    await ctx.anaFlush();
    ok(ctx.save.anaQ.length === 0 && ctx.save.anaDead.length === 30 && ctx.save.anaDeadN === 35, 'dead-letter: store capped at 30 records while the total counts all 35');
  }

  // ---------- transient failures keep everything (no dead-letter)
  {
    const ctx = makeCtx();
    ctx.save.anaQ = [entry({eid: 'e1a'})];
    ctx.fetch = async () => ({ok: false, status: 403, text: async () => 'forbidden'});
    await ctx.anaFlush();
    ok(ctx.save.anaQ.length === 1 && !(ctx.save.anaDead || []).length, 'transient: a 403 keeps the queue intact and dead-letters nothing');
  }

  // ---------- server without event_id yet: legacy fallback, no loss
  {
    const ctx = makeCtx();
    ctx.save.anaQ = [entry({eid: 'e1a'})];
    const bodies = [];
    ctx.fetch = async (u, o) => {
      bodies.push({u, rows: JSON.parse(o.body)});
      if (bodies.length === 1) return {ok: false, status: 400, text: async () => '{"code":"PGRST204","message":"Could not find the \'event_id\' column of \'parkle2_analytics\' in the schema cache"}'};
      return {ok: true, status: 201};
    };
    await ctx.anaFlush();
    ok(bodies.length === 2 && ctx.save.anaQ.length === 0 && !(ctx.save.anaDead || []).length, 'legacy: a missing event_id column retries without the column and delivers');
    ok(!('event_id' in bodies[1].rows[0]) && !/on_conflict/.test(bodies[1].u), 'legacy: the retry posts plain rows to the plain table URL');
  }

  // ---------- balance freshness: greatest day key wins, any order
  {
    const ctx = makeCtx();
    const srow = (o) => Object.assign({level: 1, event: 'session', booster: '2026-12-29', moves: 1, sec: 60, count: 1, amount: 100, pid: 'p1', pname: 'A', created_at: '2026-12-29T10:00:00Z'}, o);
    const runAgg = async (rows) => {
      ctx.fetch = async (u, o) => {
        if (!/parkle2_ana_read/.test(u)) return {ok: false, status: 404};
        const b = JSON.parse(o.body);
        return {ok: true, status: 200, json: async () => (b.p_offset === 0 ? rows : [])};
      };
      return ctx.anaAggregate();
    };
    // backlog: the OLD day's sitting is inserted LATER (greater created_at)
    let g = await runAgg([
      srow({booster: '2026-12-30', amount: 700, created_at: '2026-12-30T09:00:00Z'}),
      srow({booster: '2026-12-29', amount: 100, created_at: '2026-12-30T18:00:00Z'}),
    ]);
    let P = g.players.find(p => p.pid === 'p1');
    ok(P && P.bal === 700, 'balance: a late-flushed older day never overwrites the newer day balance');
    ok(g.firstDay === '2026-12-30', 'window: the aggregate reports the first recorded day (by insert date) for the tile label');
    // newest-first page order (the new reader): same answer
    g = await runAgg([
      srow({booster: '2026-12-29', amount: 100, created_at: '2026-12-30T18:00:00Z'}),
      srow({booster: '2026-12-30', amount: 700, created_at: '2026-12-30T09:00:00Z'}),
    ]);
    P = g.players.find(p => p.pid === 'p1');
    ok(P && P.bal === 700, 'balance: the day-key rule is arrival-order independent');
    // within one day, the latest insert wins
    g = await runAgg([
      srow({booster: '2026-12-30', amount: 500, created_at: '2026-12-30T09:00:00Z'}),
      srow({booster: '2026-12-30', amount: 900, created_at: '2026-12-30T20:00:00Z'}),
    ]);
    P = g.players.find(p => p.pid === 'p1');
    ok(P && P.bal === 900, 'balance: within a day, the latest sitting wins');
  }

  // ---------- session folding unchanged (with ids attached)
  {
    const ctx = makeCtx();
    const rows = ctx.anaAggregateQueue([
      entry({level: 2, event: 'session', booster: '2026-12-29', moves: 4, sec: 600, amount: 100, eid: 'e1a'}),
      entry({level: 1, event: 'session', booster: '2026-12-29', moves: 2, sec: 300, amount: 150, eid: 'e2b'}),
    ]);
    ok(rows.length === 1 && rows[0].count === 2 && rows[0].amount === 150 && rows[0].sec === 900 && rows[0].level === 3, 'session folding: one row per day, last balance, summed seconds and wins');
    ok(typeof rows[0].event_id === 'string' && rows[0].event_id, 'session folding: the folded session row carries an event_id');
  }

  console.log(fail ? fail + ' failed' : 'analytics-pipes all passed');
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
