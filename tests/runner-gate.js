'use strict';
// Exercise the actual runner with tiny controlled independent suites in a
// temp directory. Drift failure must prevent rebuild, but ordinary failure
// must not hide later failures or report success.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'parkle-runner-'));
try{
 const dir=path.join(tmp,'tests');fs.mkdirSync(dir);
 const text=fs.readFileSync(path.join(__dirname,'run.js'),'utf8');
 const suite=(id,file)=>({id,name:id,cmd:[process.execPath,[file]],timeout:30000,tiers:['quick','full','browser','all']});
 const suites=[suite('build-drift','drift.js'),suite('legacy-repair-privacy','privacy.js'),suite('bad','bad.js'),suite('later','later.js')];
 const injected=text.replace(/const SUITES = \[[\s\S]*?\n\];/,'const SUITES = '+JSON.stringify(suites)+';');
 assert.notEqual(injected,text);
 fs.writeFileSync(path.join(dir,'run.js'),injected);
 fs.writeFileSync(path.join(tmp,'drift.js'),'process.exit(Number(process.env.TEST_DRIFT_FAIL||0))');
 fs.writeFileSync(path.join(tmp,'privacy.js'),'process.exit(Number(process.env.TEST_PRIVACY_FAIL||0))');
 fs.writeFileSync(path.join(tmp,'bad.js'),'process.exit(1)');
 fs.writeFileSync(path.join(tmp,'later.js'),'console.log("LATER_RAN")');
 fs.writeFileSync(path.join(tmp,'build.py'),'print("REBUILD_RAN")');
 function run(fail,privacyFail=false,args=['--quick']){return spawnSync(process.execPath,[path.join(dir,'run.js'),...args],{cwd:tmp,encoding:'utf8',env:{...process.env,TEST_DRIFT_FAIL:fail?'1':'0',TEST_PRIVACY_FAIL:privacyFail?'1':'0'}})}
 const a=run(false);assert.equal(a.status,1);assert.match(a.stdout,/LATER_RAN/);assert.match(a.stdout,/REBUILD_RAN/);assert.match(a.stdout,/1 failed, 0 suite\(s\) not run/);
 const b=run(true);assert.equal(b.status,1);assert.doesNotMatch(b.stdout,/LATER_RAN|REBUILD_RAN/);assert.match(b.stdout,/1 failed, 3 suite\(s\) not run/);
 const c=run(false,true);assert.equal(c.status,1);assert.doesNotMatch(c.stdout,/LATER_RAN/);assert.match(c.stdout,/1 failed, 2 suite\(s\) not run/);
 const d=run(false,true,['--only=later']);assert.equal(d.status,1);assert.doesNotMatch(d.stdout,/LATER_RAN/);
 console.log('runner gate passed: ordinary failure continues, drift and privacy fail closed including targeted runs');
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
