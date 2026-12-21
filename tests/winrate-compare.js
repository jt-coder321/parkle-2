// Random-tap win rates per tier, old build vs new build, side by side (Jonathan's targets, Dec 20 8:40 PM:
// easy 50-70%, medium 30-50%, hard 15-30%, super hard 5-15%).
// Each side is built from its own git ref (in a temporary worktree) and measured with THIS branch's tests/research.js
// (STRAT=1: the no-booster solver plus TRIALS random-tapping games per level), so both sides use the same measure.
// The measure plays the queue in the order riders line up: lineUp() when the build has it, otherwise lv.queue.
// Usage (from the repo root):
//   node tests/winrate-compare.js                         old = origin/main, new = this working tree, levels 11-200 (1-10 are teaching levels)
//   node tests/winrate-compare.js origin/main my-branch   any two refs ('.' = this working tree, uncommitted edits included)
//   A=1 B=100 TRIALS=100 node tests/winrate-compare.js    narrower range, more random games per level (less noise)
//   OLDJSON=/tmp/x.json node tests/winrate-compare.js     reuse a saved result for the old side
//   node tests/winrate-compare.js my-branch+qoff my-branch  same build with globalThis.__qOff=true (queue/loop change off) vs on
// Results are saved as /tmp/parkle-winrate/<sha>-<A>-<B>-<TRIALS>.json and reused for committed refs.
// Takes about 5 minutes per side on 4 cores for levels 1-300. Exits 1 if the new side has a level the solver can't win
// that the old side could.
const {execSync,spawnSync}=require('child_process'),fs=require('fs'),path=require('path'),os=require('os');
const root=path.resolve(__dirname,'..'),sh=(c,o={})=>execSync(c,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe'],...o}).trim();
const A=+(process.env.A||11),B=+(process.env.B||200),TR=+(process.env.TRIALS||40),CACHE='/tmp/parkle-winrate';fs.mkdirSync(CACHE,{recursive:true});
const [oldRef,newRef]=[process.argv[2]||'origin/main',process.argv[3]||'.'];
const TGT={e:[.5,.7],m:[.3,.5],h:[.15,.3],x:[.05,.15]},NAME={e:'easy',m:'medium',h:'hard',x:'super hard'};
const research=path.join(__dirname,'research.js');
function measure(ref,label){
 if(label==='old'&&process.env.OLDJSON)return JSON.parse(fs.readFileSync(process.env.OLDJSON,'utf8'));
 if(label==='new'&&process.env.NEWJSON)return JSON.parse(fs.readFileSync(process.env.NEWJSON,'utf8'));
 let dir,sha,tmp=null,qoff=false;if(ref.endsWith('+qoff')){qoff=true;ref=ref.slice(0,-5)}const tag=qoff?'-qoff':'';
 if(ref==='.'){dir=root;sha='worktree'}
 else{try{sh('git fetch -q origin')}catch(e){}sha=sh('git rev-parse --short=7 '+JSON.stringify(ref+'^{commit}'));
  const out=path.join(CACHE,sha+tag+'-'+A+'-'+B+'-'+TR+'.json');if(fs.existsSync(out)){console.log(label+' '+ref+' ('+sha+'): using saved result '+out);return JSON.parse(fs.readFileSync(out,'utf8'))}
  tmp=fs.mkdtempSync(path.join(os.tmpdir(),'parkle-wr-'));sh('git worktree add -q --detach '+JSON.stringify(tmp)+' '+sha);dir=tmp}
 try{
  sh('python3 build.py',{cwd:dir});
  // the solver must see the order riders really line up in: expose the build's lineUp (if it has one) to the tests' copy of the game
  {const gj=path.join(dir,'tests','game.js');let g=fs.readFileSync(gj,'utf8');if(/function lineUp\(/.test(g)&&!/[{,]lineUp[,}]/.test(g.slice(g.indexOf('window.__p2={')))){g=g.replace('window.__p2={','window.__p2={lineUp,');fs.writeFileSync(gj,g)}}const runner=path.join(dir,'tests','research-wr.js');if(path.resolve(runner)!==research)fs.copyFileSync(research,runner);
  const out=path.join(CACHE,sha+tag+'-'+A+'-'+B+'-'+TR+'.json');console.log(label+' '+ref+(qoff?' with __qOff':'')+' ('+sha+'): measuring levels '+A+'-'+B+', '+TR+' random games each...');const t0=Date.now();
  const pre=path.join(CACHE,'qoff-preload.js');if(qoff)fs.writeFileSync(pre,'globalThis.__qOff=true;\n');
  const r=spawnSync(process.execPath,[runner],{cwd:dir,env:{...process.env,...(qoff?{NODE_OPTIONS:((process.env.NODE_OPTIONS||'')+' --require '+pre).trim()}:{}),STRAT:'1',NOPLAY:'1',NOHITS:'1',A:String(A),B:String(B),TRIALS:String(TR),OUT:out},encoding:'utf8',maxBuffer:1<<26});
  if(!fs.existsSync(out)){console.log(r.stdout,r.stderr);throw new Error('research run failed for '+ref)}
  console.log('  done in '+Math.round((Date.now()-t0)/1000)+' s');const res=JSON.parse(fs.readFileSync(out,'utf8'));if(ref==='.')fs.unlinkSync(out);return res}
 finally{if(tmp){try{sh('git worktree remove --force '+JSON.stringify(tmp))}catch(e){}}if(ref==='.'){try{fs.unlinkSync(path.join(dir,'tests','research-wr.js'))}catch(e){}}}}
const O=measure(oldRef,'old'),N=measure(newRef,'new');
const by=a=>{const m=new Map();for(const r of a)m.set(r.n,r);return m},OM=by(O),NM=by(N);
const pct=x=>x==null?'  - ':String(Math.round(x*100)).padStart(3)+'%';
const stat=(arr,t)=>{const rs=arr.filter(r=>r.tier===t&&r.rnd!=null);if(!rs.length)return null;const av=rs.reduce((a,r)=>a+r.rnd,0)/rs.length,[lo,hi]=TGT[t];
 return{n:rs.length,av,inT:rs.filter(r=>r.rnd>=lo-1e-9&&r.rnd<=hi+1e-9).length,lo:rs.filter(r=>r.rnd<lo).length,hi:rs.filter(r=>r.rnd>hi).length}};
const row=(name,a,b,t)=>{const[lo,hi]=TGT[t];const f=s=>s?(pct(s.av)+'  in target '+String(s.inT).padStart(3)+'/'+String(s.n).padEnd(3)+' (too hard '+s.lo+', too easy '+s.hi+')'):'none';
 return name.padEnd(22)+' target '+Math.round(lo*100)+'-'+Math.round(hi*100)+'%'+(hi<.1?' ':'')+' | old '+f(a)+' | new '+f(b)};
console.log('\nRandom tapping wins, levels '+A+'-'+B+' (old '+oldRef+', new '+newRef+'), '+TR+' games per level');
for(const t of['e','m','h','x'])console.log(row(NAME[t],stat(O,t),stat(N,t),t));
for(let c=Math.floor((A-1)/100)*100+1;c<=B;c+=100){const lo=Math.max(A,c),hi=Math.min(B,c+99),o=O.filter(r=>r.n>=lo&&r.n<=hi),nw=N.filter(r=>r.n>=lo&&r.n<=hi);
 console.log('\nLevels '+lo+'-'+hi+':');for(const t of['e','m','h','x'])console.log(' '+row(NAME[t],stat(o,t),stat(nw,t),t))}
const tierCh=N.filter(r=>OM.get(r.n)&&OM.get(r.n).tier!==r.tier).length;if(tierCh)console.log('\nnote: '+tierCh+' level(s) changed tier between the two builds');
const lost=N.filter(r=>r.solve!=='win'&&(OM.get(r.n)||{}).solve==='win').map(r=>r.n),still=N.filter(r=>r.solve!=='win'&&(OM.get(r.n)||{}).solve!=='win').map(r=>r.n);
if(still.length)console.log('not proven winnable in both builds (solver ran out or found no win): '+still.join(', '));
console.log(lost.length?'FAIL: new build has '+lost.length+' level(s) the solver can no longer win: '+lost.join(', '):'no level lost its winning line');
const out=path.join(CACHE,'compare-last.txt');console.log('saved per-level results under '+CACHE);process.exit(lost.length?1:0);
