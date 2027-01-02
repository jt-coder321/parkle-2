'use strict';
// Current locked v5 Endless prototype. Test the actual engine in isolation,
// not the retired fixed-wave design. No production traffic or save fixture.
const fs=require('fs'),path=require('path');
const assert=require('node:assert/strict');
const ok=(c,m)=>{assert.ok(c,m);console.log('ok   '+m)};
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function loadGame(seedSave) {
  const noop = () => {};
  const ctxP = new Proxy({}, {get: (t, k) => k === 'measureText' ? () => ({width: 100}) : (k in t ? t[k] : noop),
    set: (t, k, v) => { t[k] = v; return true; }});
  const els = {};
  const el = id => ({id, style: {}, dataset: {}, hidden: true, textContent: '', innerHTML: '', width: 0, height: 0,
    classList: {add: noop, remove: noop, toggle: noop, contains: () => false},
    setAttribute: noop, removeAttribute: noop, addEventListener: noop, appendChild: noop,
    querySelector: () => ({focus: noop, hidden: true, classList: {add: noop, toggle: noop}, setAttribute: noop, removeAttribute: noop}),
    querySelectorAll: () => [], getContext: () => ctxP, toDataURL: () => 'data:'});
  global.document = {getElementById: id => els[id] || (els[id] = el(id)), createElement: () => el('c'),
    addEventListener: noop, hidden: false, body: {appendChild: noop, style: {}},
    documentElement: {style: {setProperty: noop}}, querySelectorAll: () => [], querySelector: () => null};
  global.window = global; global.matchMedia = () => ({matches: false});
  const store = {parkle2: JSON.stringify(seedSave)};
  global.localStorage = {getItem: k => store[k] ?? null, setItem: (k, v) => store[k] = String(v), removeItem: k => delete store[k]};
  global.innerWidth = 390; global.innerHeight = 844; global.devicePixelRatio = 1;
  global.addEventListener = noop; global.requestAnimationFrame = noop; global.performance = {now: () => 0};
  Object.defineProperty(global, 'navigator', {value: {}, configurable: true});
  global.setTimeout = () => 0; global.clearTimeout = noop; global.setInterval = () => 0; global.clearInterval = noop;
  delete global.__p2;
  eval(fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8'));
  return {G: window.__p2, els, store};
}

const seed={level:42,max:42,coins:777,won:{41:1},ch:{lift:2,pull:3},lbName:'FixturePlayer',endless:{best:{score:100,cars:5,lv:1},runs:2}};
const {G,els,store}=loadGame(seed);
const before=JSON.stringify(G.save);
const head=read('src/p_head.html'),g2=read('src/p_game2.js');
ok(/id="btnEndless" type="button" disabled/.test(head),'Endless is locked on home');
ok(g2.includes("if($('btnEndless').disabled)return"),'disabled button cannot activate Endless');
global.__noPresim=true;
G.startEndless(4242);
const E=G.END,J=E._jam;
ok(G.state==='play'&&G.lv.n===120&&E.on&&E.phase==='play','continuous prototype opens on isolated scaffold');
ok(G.slots.filter(s=>s.k==='open'&&s.open).length===4,'four real open bays');
ok(els.bar.style.display==='none','campaign boosters hidden');
ok(G.objRun===null&&G.reqRun===null&&G.mastRun===null,'campaign objectives disabled');
ok(G.buses.length>0&&G.buses.length<=J.constants.LOT&&G.buses.every(b=>G.endParkOk(b)),'initial lot fits without invalid parking');
ok(E.jq.length>0&&E.jq.every(g=>g.left===g.spec.cap),'each initial demand group matches capacity');
ok(J.demand()===E.jq.reduce((n,g)=>n+g.spec.cap,0),'rider demand matches total seats');
const pool=E.pool.length;ok(pool===J.demand(),'initial pool mints exactly one rider per seat');
for(let i=0;i<20;i++)G.update(.1);
ok(E.pool.length<pool,'continuous rider feed drains pool');
ok(G.ringN<=J.snapshot().ringCap,'live ring respects phase cap');
ok(J.demand()===E.jq.reduce((n,g)=>n+g.left,0)+G.jumpers.length,'live rider demand remains consistent');
G.boost(0);G.boost(1);G.slotTap(0);G.slotTap(5);
ok(G.pay('lift',25)===''&&!G.canPay('lift',25),'campaign purchases guarded');
G.win();G.lose();ok(G.state==='play'&&JSON.stringify(G.save)===before,'start, ticks and guards leave campaign save unchanged');
G.pauseMenu();ok(/Restart run/.test(els.mcard.innerHTML)&&/Ranks/.test(els.mcard.innerHTML)&&!/Shop/.test(els.mcard.innerHTML),'Endless pause has no shop');
E.gone=8;E.score=120;E.perfects=4;E.bestStreak=3;E.coinsEarned=10;E.ridersOut=30;
G.endOver('Fixture end');const coins=G.save.coins;
ok(G.state==='lost'&&E.over&&G.save.endless.runs===3&&coins===789,'end credits actual reward and records one run');
ok(JSON.parse(store['parkle2.endv5']).cars===8&&JSON.parse(store['parkle2.endv5']).pct===50,'v5 best is isolated and records accuracy');
G.endOver('Duplicate');ok(G.save.coins===coins&&G.save.endless.runs===3,'duplicate end cannot double credit');
ok(G.save.level===42&&G.save.max===42&&G.save.won[41]===1&&G.save.ch.lift===2,'campaign progress and inventory preserved');
G.goHome();ok(!E.on&&G.state==='title','home exit clears mode');
console.log('endless all passed');
