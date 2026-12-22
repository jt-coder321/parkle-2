const P=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}});
let nodes=0;const N=()=>{nodes++;return{connect(){},disconnect(){},start(){},stop(){},gain:P(),frequency:P(),detune:P(),Q:P(),delayTime:P(),type:'',buffer:null,loop:false}};
global.AC={currentTime:0,state:'running',sampleRate:44100,destination:{},createGain:N,createOscillator:N,createBiquadFilter:N,createBufferSource:N,createDelay:N,createBuffer:()=>({getChannelData:()=>new Float32Array(100)}),resume(){}};
global.save={};global.persist=()=>{};global.env=()=>{};global.mtof=m=>440*Math.pow(2,(m-69)/12);let iv=null;global.setInterval=f=>{iv=f};global.setTimeout=f=>f();global.document={hidden:false};
const src=require('fs').readFileSync('../src/p_music.js','utf8');eval(src+';global.M=MUSIC');
M.init();let errs=0;const orig=console.error;
for(let k=0;k<M.count;k++){M.next();const before=nodes;for(let s=0;s<80;s++){AC.currentTime+=0.06;try{iv()}catch(e){errs++;console.log(e.message)}}if(nodes===before)console.log('silent song',M.name())}
console.log('songs played',M.count,'errors',errs,'nodes',nodes);
if(M.count!==94){console.log('FAIL count',M.count);process.exit(1)}
if(errs){console.log('FAIL errors');process.exit(1)}
