'use strict';
(function(){
const D=window.DATA,FIG=window.FIG||{},KEY='lastword.v1',$=s=>document.querySelector(s);
const U=n=>D.units[n-1],LES={},KP={},V={},IT={};
D.units.forEach(u=>u.lessons.forEach(l=>{LES[l.id]=l;l.u=u.n}));
D.kps.forEach(k=>KP[k.id]=k);D.vocab.forEach(v=>V[v.id]=v);D.items.forEach(i=>IT[i.id]=i);
/* ---------- state ---------- */
const fresh=()=>({v:1,start:day(),unit:1,day:1,view:1,done:{},kp:{},seen:{},pts:0,mins:{},letters:[],clues:[],pre:{},boss:{},write:{},fin:null,solved:0,last:'',sound:1,over:0,era:0,at:{},asked:{},tests:{},best:{},wk:null,gm:15,pv:1,hit:{}});
/* copies from before the daily goal existed were made for 60 minutes a day */
const old=s=>mig(Object.assign(fresh(),{gm:60,pv:0},s));
/* every unit keeps its own day, [day, when it was set]; 8 = finished. Older saves had one unit and one day */
/* what was proved under the first rules stays proved, and the best rounds start again because points changed */
const keepP=s=>{if(!s.pv){s.pv=1;s.best={};for(const id in s.kp){const k=s.kp[id],e=k.e!=null?k.e:k.b>=2?3:k.o>k.x?1:0;if(e>=(id[0]==='v'?2:3)||k.b>=3)k.q=1}}return s};
const mig=s=>{keepP(s);if(!Object.keys(s.at).length)for(let n=1;n<=5;n++)if(n<=s.unit)s.at[n]=[n<s.unit?8:s.day,1];return s};
const dayOf=u=>(S.at[u]||[1])[0],setDay=(u,d)=>{S.at[u]=[d,Date.now()]};
let S=load();
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.v===1)return old(s)}catch(e){}return fresh()}
let warned=0;
function save(){dirty=1;later();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){if(!warned){warned=1;toast('This phone can’t save anything right now, so your progress will be lost when you close the app. Free some space or leave private browsing.')}}}
function day(d){const x=d?new Date(d):new Date();return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')}
function addDays(n){const x=new Date();x.setDate(x.getDate()+n);return day(x)}
/* ---------- spaced repetition: 0 new, 5 mastered ---------- */
const GAP=[0,1,3,7,14,30];
function mark(id,ok,ev,wrote,sure){const t=day(),k=S.kp[id]||(S.kp[id]={b:0,d:t,l:'',o:0,x:0});
  const had=evid(id);if(ok){k.o++;k.e=Math.min(9,had+(ev||1));if(wrote)k.w=1;if(sure)k.q=1;if(k.b===0||(k.l!==t&&k.d<=t)){k.b=Math.min(5,k.b+1);k.d=addDays(GAP[k.b])}}
  else{k.x++;k.e=0;k.w=0;k.q=0;k.b=Math.max(1,k.b-(k.b>2?2:1));k.d=addDays(1)}
  k.l=t}
/* evidence: right answers since the last mistake, wherever they happen. The harder it is to guess, the more it counts */
/* points: writing is worth more than tapping, and the same question again on the same day is worth one */
const PT={b:4,sort:4,vm:6,vn:6,g:6,e:8,o:10,vc:10,w:15,vt:15,vx:15,t:20};
const hits=()=>S.hit&&S.hit.d===day()?S.hit.x:(S.hit={d:day(),x:{}}).x,hid=c=>(c.v?c.v.id:c.i?c.i.id:c.w||'')+(c.v?c.k:'');
const EV={b:.5,sort:.5,g:1,vm:1,vn:1,e:1.5,o:2,vc:2,w:2,t:2,vt:2,vx:2},WROTE={w:1,t:1,vt:1,vx:1};
const evid=id=>{const k=S.kp[id];return!k?0:k.e!=null?k.e:k.b>=2?3:k.o>k.x?1:0};
/* proved: enough evidence, and part of it written, in a test or on a second day. Minutes-old memory isn't enough */
const enough=id=>evid(id)>=(V[id]?2:3)||box(id)>=3;
const proved=id=>box(id)>=3||enough(id)&&!!(S.kp[id].w||S.kp[id].q||box(id)>=2);
const share=(a,f)=>a.length?a.filter(f).length/a.length:0;
const box=id=>(S.kp[id]||{b:0}).b;
const idsOf=(u,l)=>[...D.kps,...D.vocab].filter(k=>l?k.l===l:k.u===u).map(k=>k.id);
const lvl=i=>box(i)>=3?1:proved(i)?(box(i)===2?.8:.6):evid(i)>0||box(i)===2?.3:S.kp[i]&&S.kp[i].o?.1:0;
const pct=ids=>Math.round(100*ids.reduce((a,i)=>a+lvl(i),0)/ids.length);
const isDue=i=>{const k=S.kp[i];return+(!!k&&k.b>0&&k.d<=day())};
const due=()=>{const t=day();return Object.keys(S.kp).filter(i=>S.kp[i].b>0&&S.kp[i].d<=t&&(V[i]||KP[i]))};
/* old cases in a round: fewer when you come back after some days away */
const away=()=>![0,1,2,3].some(i=>S.mins[addDays(-i)]>60),cap=()=>away()?15:S.gm>=60?48:S.gm>=30?36:24,late=()=>{const t=Date.now(),z=i=>{const k=S.kp[i];return(t-new Date(k.d+'T00:00'))/864e5/GAP[k.b]};return shuf(due()).sort((a,b)=>z(b)-z(a))};
const today=()=>Math.round((S.mins[day()]||0)/60);
const RANKS=[[0,'Reader'],[1500,'Proofreader'],[5000,'Sub-editor'],[11000,'Lexicographer'],[19000,'Senior editor'],[28000,'Editor-in-chief']];
const rank=()=>RANKS.filter(r=>S.pts>=r[0]).pop()[1];
/* ---------- progress in the owner's private repository ---------- */
const CLOUD={repo:'daviposi-lab/progreso-ingles',file:'last-word.json'},KK='lastword.key';
let key='',dirty=0,busy=0,cst='off',cwhen='',timer=0;try{key=localStorage.getItem(KK)||''}catch(e){}
const b64=t=>{const b=new TextEncoder().encode(t);let o='';for(let i=0;i<b.length;i+=8192)o+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(o)};
const unb64=t=>new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g,'')),c=>c.charCodeAt(0)));
/* joins two copies without losing anything: the later answer wins, the furthest day wins */
function join(a,b){if((a.era||0)!==(b.era||0))return(a.era||0)>(b.era||0)?a:b;const o=Object.assign({},b,a),uni=(x,y)=>[...new Set([...(x||[]),...(y||[])])],top=(x,y)=>{const m=Object.assign({},x);for(const k in y)m[k]=Math.max(m[k]||0,y[k]);return m};
 o.kp=Object.assign({},b.kp);for(const k in a.kp){const x=a.kp[k],y=o.kp[k];if(!y||x.l>y.l||(x.l===y.l&&x.o+x.x>=y.o+y.x))o.kp[k]=x}
 o.seen=top(b.seen,a.seen);o.asked=top(b.asked,a.asked);o.at=Object.assign({},b.at);for(const u in a.at)if(!o.at[u]||a.at[u][1]>=o.at[u][1])o.at[u]=a.at[u];
 o.best=top(b.best,a.best);o.wk=!a.wk?b.wk:!b.wk||a.wk.w>b.wk.w?a.wk:b.wk.w>a.wk.w?b.wk:{w:a.wk.w,v:Math.max(a.wk.v,b.wk.v)};o.tests=Object.assign({},b.tests);for(const k in a.tests){const x=a.tests[k],y=o.tests[k];o.tests[k]=y?Object.assign({},x.t>=y.t?x:y,{b:Math.max(x.b,y.b),n:Math.max(x.n,y.n)}):x}if(!Object.keys(a.kp).length){o.view=b.view;o.gm=b.gm}o.mins=top(b.mins,a.mins);o.boss=top(b.boss,a.boss);o.done=Object.assign({},b.done,a.done);o.pre=Object.assign({},a.pre,b.pre);
 o.letters=uni(b.letters,a.letters);o.clues=uni(b.clues,a.clues);o.pts=Math.max(a.pts,b.pts);o.over=Math.max(a.over||0,b.over||0);o.solved=Math.max(a.solved||0,b.solved||0);o.tin=Math.max(a.tin||0,b.tin||0);o.ns=Math.max(a.ns||0,b.ns||0);if(a.epi||b.epi)o.epi=1;
 o.write=Object.assign({},b.write);for(const k in a.write){const x=a.write[k],y=o.write[k];if(!y||x.x&&!y.x||(x.x||!y.x)&&x.d>=y.d)o.write[k]=x}
 const f=a.unit*10+a.day>=b.unit*10+b.day?a:b;o.unit=f.unit;o.day=f.day;o.last=a.last>b.last?a.last:b.last;o.start=a.start<b.start?a.start:b.start;o.fin=!a.fin?b.fin:!b.fin?a.fin:a.fin.d>=b.fin.d?a.fin:b.fin;return o}
const sorted=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((o,i)=>(o[i]=v[i],o),{}):v);
const gh=(m,body,path)=>fetch('https://api.github.com/repos/'+CLOUD.repo+(path===undefined?'/contents/'+CLOUD.file:path),{method:m,cache:'no-store',keepalive:!!body&&body.length<60000,headers:Object.assign({Authorization:'Bearer '+key,Accept:'application/vnd.github+json'},body?{'Content-Type':'application/json'}:{}),body});
function later(){if((key||online())&&!timer)timer=setTimeout(()=>{timer=0;both()},25000)}
const both=()=>{csync();return sync()};
async function sync(again){if(!key||busy&&!again)return cst;busy=1;const first=cst;
 try{let r=await gh('GET'),sha,rem=null;
  if(r.status===401){cst='key'}else if(r.status===403||r.status===429){cst='limit'}
  else{if(r.status===404){const q=await gh('GET',undefined,'');if(!q.ok){cst=q.status===401?'key':'repo';throw 0}}
   else if(r.ok){const j=await r.json();sha=j.sha;rem=JSON.parse(unb64(j.content))}else throw 1;
   dirty=0;if(rem&&rem.v===1){const m=join(S,old(rem));if(sorted(m)!==sorted(S)){S=m;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(!P)calm()}}
   if(!rem||sorted(rem)!==sorted(S)){const body={message:'Progress '+day(),content:b64(JSON.stringify(S))};if(sha)body.sha=sha;r=await gh('PUT',JSON.stringify(body));
    if((r.status===409||r.status===422)&&!again)return await sync(1);if(r.status===403||r.status===404){cst='write';throw 0}if(!r.ok)throw 1}
   cst='ok';cwhen=new Date().toTimeString().slice(0,5)}
 }catch(e){if(e!==0){cst='wait';dirty=1}}finally{busy=0}
 if(!P&&(tab==='progress'||first!==cst))calm();return cst}
const CMSG={off:'Your progress lives only on this phone. Save it online and it will be safe if you lose or change it.',ok:'',wait:'Waiting for a connection. Everything is saved on this phone and will go online by itself.',key:'GitHub no longer accepts this key. Create a new one and paste it here.',repo:'The key can’t open the repository “progreso-ingles”. Check that it exists and that the key has access to it.',write:'The key can read but not write. Create it again with “Contents: Read and write”.',limit:'GitHub has asked us to slow down. We’ll try again later.'};
/* ---------- helpers ---------- */
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const md=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>');
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const glue=s=>s.replace(/ (’|')(?=(ve|re|s|d|ll|m)\b)/g,'’');
const pick=(a,n)=>shuf(a).slice(0,n);
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),3200)}
function forms(s){s=s.toLowerCase().replace(/[’‘`´]/g,"'").replace(/\(.*?\)/g,' ').replace(/[“”".,!?;:…]/g,' ').replace(/\s+/g,' ').trim();
  s=s.replace(/\bcan't\b/g,'cannot').replace(/\bcan not\b/g,'cannot').replace(/\bwon't\b/g,'will not').replace(/n't\b/g,' not').replace(/'re\b/g,' are').replace(/'ve\b/g,' have').replace(/'ll\b/g,' will').replace(/\bi'm\b/g,'i am');
  let o=[s];if(/'s\b/.test(s))o.push(s.replace(/'s\b/g,' is'),s.replace(/'s\b/g,' has'));
  const p=[];o.forEach(x=>{if(/'d\b/.test(x))p.push(x.replace(/'d\b/g,' had'),x.replace(/'d\b/g,' would'));p.push(x)});return p}
const loose=s=>s.replace(/\b(somebody|someone)\b/g,'sb').replace(/\bsomething\b/g,'sth').replace(/\bsb's\b|\b(my|your|his|her|their|our|one's)\b/g,'POS').replace(/\b(myself|yourself|himself|herself|themselves|ourselves|oneself)\b/g,'REF').replace(/^(to|a|an|the|be) /,'').replace(/-/g,' ').trim();
function lev(a,b){if(Math.abs(a.length-b.length)>1)return 9;let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=c}return p[b.length]}
function check(given,answers,soft){const g=forms(given).map(x=>soft?loose(x):x),a=answers.flatMap(x=>forms(x).map(y=>soft?loose(y):y));
  if(g.some(x=>a.includes(x)))return 2;
  if(g[0].length>4&&a.some(y=>y.length>4&&lev(g[0],y)===1))return 1;return 0}
const fits=v=>v.e.match(/\{(.+?)\}/)[1];
const term=v=>v.t.replace(/ \(.*\)$/,'');
const vAns=v=>[fits(v),term(v),...v.alt];
const gapEx=v=>esc(v.e).replace(/\b(a|A)n? \{.+?\}/,'$1(n) <span class="gap">&nbsp;</span>').replace(/\{.+?\}/,'<span class="gap">&nbsp;</span>');
const fullEx=v=>esc(v.e).replace(/\{(.+?)\}/g,'<strong>$1</strong>');
/* in a test, only the first letter: no length */
const init0=t=>t.split(' ').map(w=>w[0]+'…').join('  '),hintT=t=>P&&(P.o.test||P.o.boss)?init0(t):init(t);
const init=t=>t.split(' ').map(w=>w[0]+'_'.repeat(Math.max(1,Math.min(11,w.replace(/[^\p{L}]/gu,'').length-1)))).join('  ');
const NEAR=[['sack','lay off','make redundant'],['broke','penniless','hard up'],['affluent','well-off','loaded'],['challenging','demanding'],['monotonous','repetitive','tedious'],['rewarding','fulfilling'],['keep sth at bay','ward off'],['hold-up','delay'],['at times','from time to time'],['retreat','retreat (of water)'],['gripping','intriguing'],['haunting','moving'],['get over','get by'],['bubble','concoct'],['capture','defeat'],['chat','chat up'],['creak','rattle'],['yell','scream'],['kick off','break out'],['frustration','disappointment'],['get through to','get the message'],['on time','in time'],['save time','in no time'],['time on your hands','time to spare'],['be short of time','run out of time'],['put off','play for time'],['legendary','mythical'],['down to earth','steady'],['put together','concoct'],['out loud','blare'],['bang','crash'],['break out','blow up','blow up (of a crisis)'],['thorough','conscientious'],['in debt','in the red']];
const near=(a,b)=>NEAR.some(g=>g.includes(a)&&g.includes(b));
const ODD={'wouldn’t hurt a fly':['won’t get a move on','can’t get the message','doesn’t lift a finger'],'can’t afford':['can’t inherit','won’t donate','don’t owe']};
function distract(v,n){if(ODD[v.t])return ODD[v.t];const out=[],ok=w=>w.id!==v.id&&w.t!==v.t&&!near(w.t,v.t)&&!out.some(x=>x.t===w.t)&&fits(w).toLowerCase()!==fits(v).toLowerCase();
  for(const f of[w=>w.p===v.p&&w.set===v.set,w=>w.p===v.p&&w.l===v.l,w=>w.p===v.p&&w.u===v.u,w=>w.p===v.p,w=>w.l===v.l])for(const w of shuf(D.vocab.filter(f)))if(out.length<n&&ok(w))out.push(w);
  return out.map(fits)}
/* ---------- sound and speech ---------- */
let AC;function tone(f,t,d,type,g){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const o=AC.createOscillator(),v=AC.createGain();o.type=type||'sine';o.frequency.value=f;v.gain.setValueAtTime(g||.07,AC.currentTime+t);v.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+t+d);o.connect(v).connect(AC.destination);o.start(AC.currentTime+t);o.stop(AC.currentTime+t+d)}catch(e){}}
const snd={ok(c){if(S.sound){tone(560+Math.min(c,8)*45,0,.12);tone(840+Math.min(c,8)*45,.08,.16)}},bad(){if(S.sound)tone(150,0,.22,'triangle',.12)},win(){if(S.sound)[523,659,784,1047].forEach((f,i)=>tone(f,i*.11,.28))},tick(){if(S.sound)tone(900,0,.03,'square',.02)}};
function say(t){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t.replace(/\bsb’s\b/g,'somebody’s').replace(/\bsb\b/g,'somebody').replace(/\bsth\b/g,'something'));u.lang='en-GB';const v=speechSynthesis.getVoices().find(v=>/en[-_]GB/.test(v.lang));if(v)u.voice=v;u.rate=.92;speechSynthesis.speak(u)}catch(e){toast('This device has no English voice.')}}
const pic=(v,c)=>v.pic&&window.PICS?`<div class="pic ${c||''}" aria-hidden="true">${v.pic.map(n=>`<svg viewBox="0 0 32 32">${PICS[n]}</svg>`).join('')}</div>`:'';
const SB={},WS=D.vocab.filter(v=>v.snd);let AU;
function hear(k){try{AU=AU||new Audio();AU.src=SB[k]||'sounds/'+k+'.mp3';const p=AU.play();if(p)p.catch(()=>{})}catch(e){}}
setTimeout(()=>WS.forEach(v=>fetch('sounds/'+v.snd+'.mp3').then(r=>r.blob()).then(b=>{SB[v.snd]=URL.createObjectURL(b)}).catch(()=>{})),1200);
const btns=v=>`<button class="say" data-say="${esc(term(v))}">Say it</button>${v.snd?`<button class="say" data-hear="${v.snd}">Hear the sound</button>`:''}`;
document.addEventListener('click',e=>{const b=e.target.closest('[data-say],[data-hear]');if(b){e.stopPropagation();b.dataset.hear?hear(b.dataset.hear):say(b.dataset.say)}});
const ALIKE=[['bang','crash','slam','slap','rattle'],['sob','groan','sigh','sniff','scream'],['buzz','hum','snore','roar'],['tap','tick','click','drip','slap'],['creak','screech','scream'],['drip','bubble','splash','slurp'],['scream','yell','roar'],['whisper','mumble','stammer','yell'],['whistle','hum'],['hoot','screech','blare'],['crunch','rattle','slurp']];
/* ---------- cards ---------- */
const gi=(f)=>D.items.filter(i=>!i.boss&&f(i));
const fewest=(a,n)=>shuf(a).sort((x,y)=>(S.seen[x.id]||0)-(S.seen[y.id]||0)).slice(0,n);
const it=i=>({k:i.t,i,kp:i.k});
const inn=arg=>x=>/[AB]$/.test(arg)?x.l===arg:x.u===+arg;
const vc=(v,k)=>({k,v,kp:v.id});
function vcard(v,hard){const b=box(v.id);if(b<=0)return vc(v,'vm');if(hard)return vc(v,Math.random()<.35?'vx':'vt');if(b<2&&v.snd&&Math.random()<.4)return vc(v,'vn');return vc(v,b===1?(Math.random()<.5?'vm':'vc'):Math.random()<.4?'vx':'vt')}
function gcard(kid){const a=gi(i=>i.k===kid),h=box(kid)>=2?a.filter(i=>!'bg'.includes(i.t)):[];return it(fewest(h.length?h:a,1)[0])}
function spread(a){const out=[],p=shuf(a);while(p.length){let j=p.findIndex(c=>!out.length||c.k!==out[out.length-1].k);if(j<0)j=0;out.push(p.splice(j,1)[0])}return out}
function facts(arg){const f=inn(arg),fill=(s,x)=>glue(s.replace('___',x));const a=gi(i=>f(i)&&i.t==='b').map(i=>({i,s:i.s,r:i.r,y:i.y}));
  gi(i=>f(i)&&i.t==='g'&&i.s.split('___').length===2).forEach(i=>{const r=Math.random()<.5;a.push({i,s:fill(i.s,r?i.o[0]:i.o[1]),r:r?1:0,y:r?i.y:fill(i.s,i.o[0])})});
  gi(i=>f(i)&&i.t==='e'&&!/nothing/.test(i.o[0])).forEach(i=>{const r=Math.random()<.5;a.push({i,s:glue(i.s.replace(/\[(.+?)\]/,r?i.o[0]:'$1')),r:r?1:0,y:r?i.y:glue(i.s.replace(/\[.+?\]/,i.o[0]))})});
  return shuf(a).map(x=>({k:'b',i:x.i,kp:x.i.k,s:x.s,r:x.r,y:x.y}))}
const batch=(l,n)=>{if(!/[AB]$/.test(l)){const w=shuf(D.vocab.filter(v=>v.u===+l));return w.sort((x,y)=>proved(x.id)-proved(y.id)).slice(0,n===9?10:14)}const w=D.vocab.filter(v=>v.l===l),z=Math.ceil(w.length/3);return w.slice(n*z,(n+1)*z)};
const chunk=(a,n)=>a.reduce((o,x,i)=>{i%n?o[o.length-1].push(x):o.push([x]);return o},[]);
/* ---------- tests: every attempt is new ---------- */
/* nothing from the last attempt comes back; then what isn't proved yet goes first, and what was asked longest ago */
const lastQ=k=>new Set((S.tests[k]||{}).q||[]),ask=id=>S.asked[id]||0,qid=c=>c.v?c.v.id:c.i.id;
function ruleQ(k,no,boss){const a=shuf(D.items.filter(i=>i.k===k&&!no.has(i.id))),w=i=>(ask(i.id)?8:0)+(i.t==='b'?4:i.t==='g'?2:0)+(boss&&!i.boss?1:0);return a.sort((x,y)=>w(x)-w(y)||ask(x.id)-ask(y.id))[0]}
function exam(key,units,nr,nw){const no=lastQ(key),out=[];for(const u of units){
  const heard=k=>Math.max(...D.items.filter(i=>i.k===k).map(i=>ask(i.id))),ks=shuf(D.kps.filter(k=>k.u===u).map(k=>k.id)).sort((x,y)=>proved(x)-proved(y)||heard(x)-heard(y));
  const q=ks.map(k=>ruleQ(k,no)).filter(Boolean).slice(0,nr),w=shuf(D.vocab.filter(v=>v.u===u&&!no.has(v.id))).sort((x,y)=>proved(x.id)-proved(y.id)||ask(x.id)-ask(y.id)).slice(0,nr+nw-q.length);
  out.push(...q.map(it),...w.map((v,i)=>vc(v,i%4===3?'vc':i%4===1&&v.pic?'vx':'vt')))}return spread(out)}
function interview(u){const no=lastQ('b'+u),w=shuf(D.vocab.filter(v=>v.u===u&&!no.has(v.id))).sort((x,y)=>box(x.id)-box(y.id)),q=shuf(D.kps.filter(k=>k.u===u).map(k=>k.id)).map(k=>ruleQ(k,no,1)).filter(i=>i&&i.t!=='b').slice(0,10);
 return spread([...q.map(it),...[...w.slice(0,5),...pick(w.slice(5),15-q.length)].map(v=>vc(v,box(v.id)>1?'vt':'vc'))])}
const tkey=r=>r.t==='boss'?'b'+r.a:r.t==='quick'?'q'+r.a:r.t==='fin'?'all':r.a;
function sit(){if(P.o.test)dropT();const k=tkey(P.r),o=S.tests[k]||{b:0,n:0},t=Date.now();S.tests[k]=Object.assign({},o,{n:o.n+1,t,d:day(),q:P.cards.map(qid)});save()}
/* ---------- the story: chapters open in order, with what you prove in any unit ---------- */
const CH=D.units.flatMap(u=>u.lessons.map(l=>l.id)),NEED=[0,10,25,45,65,90,115,145,175,205];
const provedN=()=>[...D.kps,...D.vocab].filter(k=>proved(k.id)).length;
/* the story and the class case go by what you get right, so that they never wait for a second day */
const rightN=()=>[...D.kps,...D.vocab].filter(k=>enough(k.id)).length;
const nextCh=()=>CH.find(l=>!S.clues.includes(l)),wait=l=>S.clues.includes(l)?0:l!==nextCh()?-1:Math.max(0,NEED[CH.indexOf(l)]-rightN());
/* ---------- rounds ---------- */
const R={
 first:{t:'First impressions',d:'12 questions before you study. Your “before” photo.',m:4,make:u=>[...spread([...pick(gi(i=>i.u===+u&&'gb'.includes(i.t)),6).map(it),...pick(D.vocab.filter(v=>v.u===+u),6).map(v=>vc(v,'vm'))])],o:{exam:1}},
 scene:{t:'The scene',d:'Read, spot the grammar, find the clue.',m:4,make:l=>[{k:'scene',l:LES[l]}]},
 rules:{t:'The rules',d:'Short cards. Each one is tested at once.',m:7,make:l=>[{k:'goal',l:LES[l]}].concat(LES[l].rules.flatMap(r=>{const q=fewest(gi(i=>i.k===r.k&&'bg'.includes(i.t)),1)[0]||fewest(gi(i=>i.k===r.k),1)[0];return[{k:'rule',r},it(q)]}))},
 gaps:{t:'Fill the gaps',d:'Choose, then type. No clues from the options.',m:6,make:l=>[...fewest(gi(i=>i.l===l&&i.t==='g'),5).map(it),...fewest(gi(i=>i.l===l&&i.t==='w'),6).map(it)]},
 build:{t:'Rebuild it',d:'Put the torn sentence back together.',m:3,make:a=>fewest(gi(i=>inn(a)(i)&&i.t==='o'),6).map(it)},
 sort:{t:'Sort it out',d:'Left or right? Go with your ear.',m:3,make:l=>LES[l].sorts.flatMap(s=>shuf(s.items).map(x=>({k:'sort',s,w:x[0],r:x[1],kp:s.k})))},
 blitz:{t:'Beat the clock',d:'60 seconds. Is the sentence right or wrong?',m:3,make:a=>facts(a),o:{clock:60,noretry:1}},
 red:{t:'Red pencil',d:'Tap the mistake, then correct it.',m:5,make:a=>fewest(gi(i=>inn(a)(i)&&i.t==='e'),/[AB]/.test(a)?5:9).map(it)},
 trans:{t:'Say it another way',d:'Same meaning, new structure, one key word.',m:7,make:a=>{const x=fewest(gi(i=>inn(a)(i)&&i.t==='t'),9);return[{k:'model',i:x.pop()},...x.map(it)]}},
 meet:{t:'New words',d:'Guess first. Then read the entry.',m:6,make:a=>{const[l,n]=a.split(':');return batch(l,+n).map(v=>vc(v,'vm'))},o:{entry:1}},
 pairs:{t:'Pair them up',d:'Five words, five definitions, as fast as you can.',m:3,make:a=>{const[l,n]=a.split(':');const w=batch(l,+n);return chunk(shuf(w),5).filter(c=>c.length>2).map((c,i)=>({k:'pairs',w:c,pic:i%2===1&&c.every(v=>v.pic)}))}},
 cipher:{t:'Crack the word',d:'Rebuild each word from its pieces.',m:5,make:a=>{const[l,n]=a.split(':');return shuf(batch(l,+n)).slice(0,14).map(v=>vc(v,'vc'))}},
 ears:{t:'Name that sound',d:'Sound on. What do you hear?',m:4,make:()=>shuf(WS).sort((x,y)=>box(x.id)-box(y.id)).slice(0,14).map(v=>vc(v,'vn'))},
 bets:{t:'Place your bets',d:'How sure are you? Bet before you see the answers.',m:5,make:a=>{const vs=shuf(D.vocab.filter(v=>inn(a)(v)&&box(v.id)>0)).sort((x,y)=>isDue(y.id)-isDue(x.id)||box(x.id)-box(y.id)).slice(0,6);const v2=vs.length<6?pick(D.vocab.filter(inn(a)),6):vs;return spread([...v2.map(v=>vc(v,'vm')),...fewest(gi(i=>inn(a)(i)&&i.t==='g'),5).map(it)])},o:{bet:1}},
 sprint:{t:'From memory',d:'Definitions in, words out. All typed.',m:7,make:a=>{const w=shuf(D.vocab.filter(inn(a))),seen=w.filter(v=>box(v.id)>0).sort((x,y)=>isDue(y.id)-isDue(x.id)||proved(x.id)-proved(y.id)||box(x.id)-box(y.id));return[...seen,...w.filter(v=>box(v.id)<=0)].slice(0,18).map((v,i)=>vc(v,i%3===2?'vx':'vt'))}},
 review:{t:'Old cases',d:'What you’re about to forget, just in time.',m:9,make:()=>{const d=late().slice(0,cap());return spread(d.map(i=>V[i]?vcard(V[i]):gcard(i)))}},
 weak:{t:'Weak spots',d:'The words and rules that escape you most.',m:9,make:a=>{const ids=idsOf(+a).filter(i=>S.kp[i]).sort((x,y)=>(S.kp[y].x-S.kp[y].o*.4-S.kp[y].b)-(S.kp[x].x-S.kp[x].o*.4-S.kp[x].b)).slice(0,24);return spread(ids.map(i=>V[i]?vcard(V[i],1):gcard(i)))}},
 write:{t:'Your turn to write',d:'Use the language to say something of your own.',m:10,make:a=>{const[l,n]=a.split(':');return[{k:'write',l,n:+n}]}},
 field:{t:'Field work',d:'',m:20,make:a=>{const[u,d]=a.split(':');return[{k:'field',u:+u,d:+d}]}},
 boss:{t:'Interrogation',d:'20 questions. Too many mistakes and you’re out.',m:12,make:u=>interview(+u),o:{boss:1,noretry:1}},
 test:{t:'Unit test',d:'30 questions. What you get right is proved at once.',m:12,make:u=>exam(u,[+u],12,18),o:{noretry:1,test:1}},
 quick:{t:'Quick test',d:'10 questions. What you get right is proved at once.',m:4,make:u=>exam('q'+u,[+u],4,6),o:{noretry:1,test:1,quick:1}},
 fin:{t:'Course test',d:'40 questions across all five units.',m:16,make:()=>exam('all',[1,2,3,4,5],3,5),o:{noretry:1,test:1,fin:1}}};
function plan(u,d){const A=u+'A',B=u+'B',f=['field',u+':'+(d-1)];
 return({1:[['first',''+u],...(u>1?[['review','']]:[]),['scene',A],['rules',A],['build',A],['gaps',A],['sort',A],f],
 2:[['review',''],['meet',A+':0'],['pairs',A+':0'],['blitz',A],['meet',A+':1'],['cipher',A+':1'],['red',A],f],
 3:[['review',''],['scene',B],['rules',B],['build',B],['gaps',B],['sort',B],f],
 4:[['review',''],['meet',B+':0'],['pairs',B+':0'],['blitz',B],['meet',B+':1'],['cipher',B+':1'],[u===4?'ears':'red',B],f],
 5:[['review',''],['trans',A],['meet',A+':2'],['bets',''+u],['meet',B+':2'],['write',A+':0'],f],
 6:[['review',''],['trans',B],['blitz',''+u],['sprint',''+u],['boss',''+u],f],
 7:u===5?[['review',''],['weak','5'],['cipher',B+':2'],['fin',''],f,...(S.letters.includes(u)?[]:[['boss',''+u]])]:[['review',''],['weak',''+u],['cipher',B+':2'],['write',B+':0'],['build',''+u],f,...(S.letters.includes(u)?[]:[['boss',''+u]])]})[d].map(([t,a],i)=>({key:`${u}.${d}.${i}`,t,a}))}
function shown(r){const L=/[AB]$/.test(r.a)?[r.a]:r.a?[r.a+'A',r.a+'B']:[],g=L.flatMap(l=>D.kps.filter(k=>k.l===l).map(k=>k.id)),w=L.flatMap(l=>D.vocab.filter(v=>v.l===l).map(v=>v.id));
 switch(r.t){case'meet':case'pairs':case'cipher':{const[l,n]=r.a.split(':');return share(batch(l,+n).map(v=>v.id),proved)>=.8}
 case'rules':case'gaps':case'sort':case'blitz':case'red':case'build':return share(g,proved)>=.8;
 case'trans':return share(g,i=>proved(i)&&S.kp[i].w)>=.8;case'ears':return share(WS.map(v=>v.id),proved)>=.8;
 case'bets':return share(g,proved)>=.8&&share(w,proved)>=.8;case'sprint':return share(w,i=>proved(i)&&S.kp[i].w)>=.8}return false}
function credit(){const out=[];for(const u of D.units)for(let d=1;d<=7;d++)for(const r of plan(u.n,d))if(!S.done[r.key]&&shown(r)){S.done[r.key]=2;out.push(Object.assign({u:u.n,d},r))}return out}
const unitProved=u=>share(idsOf(u),proved)>=.8;
const mins=r=>r.t==='field'?U(+r.a.split(':')[0]).field[+r.a.split(':')[1]][2]:r.t==='review'?Math.max(1,Math.round(Math.min(cap(),due().length)/4.5)):R[r.t].m;
const isDone=r=>S.done[r.key]||(r.t==='scene'&&S.clues.includes(r.a))||(r.t==='boss'&&S.letters.includes(+r.a))||(r.t==='review'&&!due().length&&'empty')||(r.t==='scene'&&wait(r.a)&&'locked');
/* ---------- views ---------- */
let tab='today',filt={u:0,q:''};
function tabs(){$('#tabs').innerHTML=[['today','Today'],['case','Case file'],['index','Index'],...(FB?[['class','Class']]:[]),['progress','Progress']].map(([k,n])=>`<button data-tab="${k}" ${tab===k?'aria-current="page"':''}>${n}</button>`).join('')}
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(b){tab=b.dataset.tab;draw();scrollTo(0,0);listen()}};
function draw(){const f=document.activeElement,k=f&&f.closest&&f.closest('#view,#tabs')&&[...f.attributes].filter(x=>x.name.startsWith('data-')&&x.name!=='data-sure').map(x=>`[${x.name}="${CSS.escape(x.value)}"]`).join('');document.body.dataset.u=S.view;tabs();({today:vToday,case:vCase,index:vIndex,class:vClass,progress:vProg,help:vHelp})[tab]();if(k){const n=document.querySelector('#view '+k)||document.querySelector('#tabs '+k);if(n)n.focus({preventScroll:true})}else if(gone){gone=0;$('#view').focus({preventScroll:true})}}
let gone=0;
const standalone=()=>navigator.standalone||matchMedia('(display-mode: standalone)').matches;
const UA=navigator.userAgent,isIOS=/iPhone|iPad|iPod/.test(UA)||/Macintosh/.test(UA)&&navigator.maxTouchPoints>1,isAnd=/Android/.test(UA);
let IP=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();IP=e;if(!P&&(tab==='today'||tab==='class'))calm()});window.addEventListener('appinstalled',()=>{IP=null;if(!P)calm()});
/* a form somebody is filling in is never redrawn under their fingers */
const typing=()=>[...document.querySelectorAll('#view form input')].some(i=>i.type==='radio'?0:i.value!==i.defaultValue),calm=()=>{if(!typing())draw()};
function installHTML(){if(standalone())return'';const b=x=>`<div class="box" id="inst" style="margin:0 0 14px">${x}</div>`;
 if(isIOS){if(!/Safari\//.test(UA))return b('<p><strong>Open this page in Safari first.</strong></p><p class="note">Copy the link, paste it in Safari and install the app from there.</p>');
  const steps='<ol class="steps"><li>Tap Share. If you can’t see it, tap the three dots first.</li><li>Scroll down and tap “Add to Home Screen”. Leave “Open as Web App” on.</li><li>Tap “Add”, and from now on open it from its icon.</li></ol>';
  return b(me?`<p><strong>You’ve joined in Safari.</strong> To carry on in the app: copy your key, install the app, open it from its icon and choose Class, “I already have a key”. Don’t join again.</p>${steps}<button class="btn small ghost" data-act="ckey">Copy my key</button>`:`<p><strong>Install it before you start</strong></p>${steps}<p class="note">What you do here in Safari doesn’t carry over to the app.</p>`)}
 if(isAnd)return b(`<p><strong>Install it: it takes one minute</strong></p>${IP?'<p class="note">It opens from its own icon and works without a connection.</p><button class="btn small" style="margin-top:10px" data-act="inst">Install the app</button>':'<ol class="steps"><li>In Chrome, tap the three dots.</li><li>Tap “Install and create shortcut” or “Add to Home screen”.</li><li>Tap “Install”, and open it from its icon.</li></ol>'}`);return''}
/* until you say you've saved it, your key stays in view */
function keyHTML(){if(!me||me.ks!==0||isIOS&&!standalone())return'';const own=me.own;return`<div class="box" id="mykey" style="margin:0 0 14px"><p><strong>Your key</strong></p><p class="key">${showKey(me.key)}</p><p class="note">It’s the only way to get your progress back if you change phones or delete the app. Paste it in your notes or in a chat with yourself. ${own?'If you lose it, nobody can manage the class.':'Nobody can recover it for you.'}</p>${me.bad?'<p class="note" style="color:var(--bad)">This phone can’t save data, so copy your key now.</p>':''}${me.dup?`<p class="note">There’s already a ${esc(me.n)} in the class. If that’s you on another phone, leave the class here and come back with that key.</p>`:''}<div class="two"><button class="btn small ghost" data-act="ckey">Copy my key</button><button class="btn small" data-act="saved">I’ve saved it: start playing</button></div></div>`}
/* the class already exists; ?new shows the form again, for tests or another project */
const NEWC=/[?&]new/.test(location.search);
const FIELDN='Optional, with your book. ';
function vToday(){const u=S.view,un=U(u),dd=dayOf(u),ids=idsOf(u),solid=ids.filter(i=>box(i)>=3).length,prov=ids.filter(proved).length,m=today();
 const over=D.units.every(x=>dayOf(x.n)>7),p=dd<8?plan(u,dd):null,next=p&&must(p).find(r=>!isDone(r)),nc=nextCh(),ch=nc&&!wait(nc)?nc:'',first=!S.clues.length&&ch,n=due().length,ins=installHTML(),
 g=S.gm||15,big=first?`<button class="btn" data-free="scene:${ch}">Read chapter 1</button>`:next?`<button class="btn" data-round="${next.key}">Start: ${title(next)}</button>`:p?`<button class="btn" data-close>Close day ${dd}</button>`:'';
 $('#view').innerHTML=`<div class="top"><h1>The Last Word</h1><span>${rank()}, ${S.pts} pts</span></div>
 ${ins}${keyHTML()}
 ${online()?newsHTML():''}
 <section class="leaf"><h2>${['one','two','three','four','five'][u-1]}</h2><p class="pos">unit, noun</p>
 <ol class="senses"><li><b>1</b>${esc(un.name)}</li>
 <li><b>2</b>${dd<8?`day ${dd} of 7`:'finished'}</li>
 <li><b>3</b>${prov} of ${ids.length} words and rules proved, ${solid} mastered</li></ol>
 <div class="thumbs">${D.units.map(x=>`<button data-u="${x.n}" data-go="${x.n}" aria-label="Unit ${x.n}${S.letters.includes(x.n)?', letter won':''}" aria-pressed="${x.n===u}">${x.n}${S.letters.includes(x.n)?'<sup>✓</sup>':''}</button>`).join('')}</div></section>
 ${ch?`<div class="box" id="story"><p><strong>${first?'Ada Penhallow, a dictionary editor, has vanished.':`Chapter ${CH.indexOf(ch)+1} is open: ${esc(LES[ch].scene.title)}`}</strong></p>${first?'<p class="note">You have ten chapters, five suspects and one missing word. Chapter 1 takes two minutes.</p>':`<button class="btn small ghost" style="margin-top:10px" data-free="scene:${ch}">Read it</button>`}</div>`:''}
 ${big?`<div class="go">${big}</div>`:''}
 <p class="note" style="margin:14px 0 6px">${m?`${m} min today${m>=g?'. That’s your goal done.':` of ${g}`}`:g>30?`Your goal is ${g} minutes a day.`:`${g} minutes a day is plenty.`}</p><div class="bar"><i style="width:${Math.min(100,m/g*100)}%"></i></div>
 ${!ins&&!(online()&&cstat!=='out')&&(!key||['key','repo','write'].includes(cst))?`<div class="box" ><p class="note">${FB&&!key?'Your progress lives only on this phone. Join your class and it will be saved online with your own key.':CMSG[key?cst:'off']}</p><button class="link" data-act="${FB&&!key?'toclass':'cloud'}" style="padding-bottom:0">${FB&&!key?'Join my class':'Save my progress online'}</button></div>`:''}
 ${dd<8&&unitProved(u)&&u<5?`<div class="box"><p><strong>You’ve proved Unit ${u}.</strong> You know at least 80% of it. Its words will still come back in “Old cases”.</p><button class="btn small ghost" style="margin-top:12px" data-act="jump">Go to Unit ${u+1}</button></div>`:''}
 ${n>48?`<div class="box"><p class="note">${n} old cases are waiting. A round of these will do more for you today than new words.</p><button class="btn small ghost" style="margin-top:10px" data-free="review">Play a round</button></div>`:''}
 <h2 class="h">Plan by days</h2><p class="note">Go to any day you like, in any unit.</p><div class="days">${[1,2,3,4,5,6,7].map(n=>{const w=must(plan(u,n)).every(isDone);return`<button data-day="${n}" aria-label="Day ${n}${w?', done':''}" aria-pressed="${n===dd}" class="${w?'won':''}">${n}${w?'<sup>✓</sup>':''}</button>`}).join('')}</div>
 ${p?`<h3 class="h" style="font-size:20px;margin-top:20px">Day ${dd}</h3>${S.last===day()&&!p.some(r=>S.done[r.key])?'<p class="note" style="margin-bottom:8px">You’ve finished a day today. Sleep helps your memory more than another round, but the door is open.</p>':''}
 <ol class="plan">${p.map(r=>{const z=isDone(r);return`<li class="${z==='locked'?'':z?'done':r===next?'now':''}"><button data-round="${r.key}"><span class="tick">${z&&z!=='locked'?'✓':''}</span><span><strong>${title(r)}</strong><small>${desc(r)}</small></span><span class="m">${z==='empty'?'nothing due':z==='locked'?'not yet':S.done[r.key]===3?'skipped':S.done[r.key]===2?'proved':mins(r)+' min'}</span></button></li>`}).join('')}</ol>
 ${next?`<button class="link" data-close>${dd<7?`Skip to day ${dd+1}`:u<5?`Skip to Unit ${u+1}`:'Finish the unit here'}</button>`:''}`:
 over?`<h2 class="h">All five units are done</h2><p>${n?'Clear one or two rounds of old cases every day until none are due. After that, every few days is enough.':'Keep your memory alive: open the app every few days and clear your old cases.'}</p><button class="btn" style="margin-top:14px" data-free="review">Old cases (${n} due)</button>`:
 `<p style="margin-top:16px">You’ve finished the plan for this unit. Tap a day to go back to it.</p>${u<5?`<button class="btn" style="margin-top:14px" data-act="jump">Go to Unit ${u+1}</button>`:''}`}
 ${online()?goalHTML():''}
 <h2 class="h">Tests</h2><p class="note">In a hurry? What you get right in a test is proved at once. No two attempts are the same.</p>
 ${[['quick','q'+u,'Quick test, unit '+u,'10 questions'],['test',''+u,'Unit '+u+' test','30 questions'],['fin','all','Course test','40 questions, all five units']].map(([k,id,n,x])=>{const y=S.tests[id],o=openT&&tkey(openT.r)===id;return`<div class="row"><span><strong>${n}</strong><br><span class="note">${o?`You’re on question ${openT.i+1} of ${openT.cards.length}.`:y?`${x}. ${y.f||y.b?`Best: ${y.b}%`:'Not finished yet'}`:x}</span>${o?`<br><button class="link" data-free="${k}">Start a new one instead</button>`:''}</span>${o?'<button class="btn small" data-act="carry">Carry on</button>':`<button class="btn small ghost" data-free="${k}">${y?'New test':'Start'}</button>`}</div>`}).join('')}
 <h2 class="h">Free play</h2><p class="note">Pick any game from this unit. What you prove here also completes your lessons.</p><div class="chips wrap">${[...(u===4?[['ears','Name that sound']]:[]),['meet','New words'],['cipher','Crack the word'],['pairs','Pair them up'],['blitz','Beat the clock'],['bets','Place your bets'],['sprint','From memory'],['trans','Say it another way'],['red','Red pencil'],['build','Rebuild it'],['write','Your turn to write'],['weak','Weak spots'],['review','Old cases'+(n?` (${n})`:'')],['boss','Interrogation']].map(([k,n])=>`<button data-free="${k}">${n}</button>`).join('')}</div>
 <button class="link" data-help>How it works</button>`}
const title=r=>r.t==='field'?U(+r.a.split(':')[0]).field[+r.a.split(':')[1]][0]:r.t==='boss'?'Interrogation: '+U(+r.a).suspect.name.replace('Dr ',''):r.t==='rules'?'The rules: '+LES[r.a].gram.split(':')[0]:r.t==='scene'?LES[r.a].scene.title:R[r.t].t;
const desc=r=>r.t==='field'?FIELDN+U(+r.a.split(':')[0]).field[+r.a.split(':')[1]][1]:r.t==='scene'?'Read the story, find the clue.':R[r.t].d;
$('#view').onclick=e=>{const q=s=>e.target.closest(s);let b;
 if(b=q('[data-go]')){S.view=+b.dataset.go;draw()}
 else if(b=q('[data-round]')){const r=plan(S.view,dayOf(S.view)).find(x=>x.key===b.dataset.round),z=r.t==='scene'?wait(r.a):0;if(z)return toast(z<0?`The story goes in order. Chapter ${CH.indexOf(nextCh())+1} comes first: see the Case file.`:`This chapter opens when you get ${z} more right.`);if(r.t==='review'&&!due().length)return toast('Nothing to review yet. Come back tomorrow.');play(r)}
 else if(b=q('[data-day]')){setDay(S.view,+b.dataset.day);save();draw()}
 else if(q('[data-close]'))closeDay();
 else if(b=q('[data-free]')){const[t,les]=b.dataset.free.split(':');const a=les?les:t==='review'?'':t==='write'?S.view+'AB'[Math.random()*2|0]+':'+(Math.random()*2|0):S.view+({meet:':0',cipher:':0',pairs:':9'}[t]||'');if(!R[t].make(a).length)return toast(t==='review'?'Nothing is due today.':'Learn a few words from this unit first.');play({key:'free',t,a})}
 else if(q('[data-help]')){tab='help';draw();scrollTo(0,0)}
 else if(b=q('[data-act]'))act[b.dataset.act](b)};
/* the work with the book is optional: it never holds up a day */
const must=p=>p.filter(r=>r.t!=='field');
function closeDay(){const u=S.view,d=dayOf(u),open=must(plan(u,d)).some(r=>!isDone(r));if(!open)S.last=day();setDay(u,d+1);if(d===7&&u<5)S.view=u+1;save();draw();both();scrollTo(0,0);toast(open?(d<7?'Day '+(d+1)+'.':u<5?'Unit '+(u+1)+'.':'Unit finished.'):'Day closed. Well done.')}
function vCase(){const L=S.letters,n=nextCh(),all=L.length===5&&!n,z=n&&wait(n);
 $('#view').innerHTML=`<div class="top"><h1>Case file</h1><span>${S.clues.length} of 10 clues</span></div>
 <p>Ada Penhallow has vanished on the day her dictionary goes to press, and the last entry of one page is missing. Every chapter hides a clue. Every suspect you beat hands over a letter.</p>
 <h2 class="h">The story</h2>${n?`<p><strong>Chapter ${CH.indexOf(n)+1} of 10${z?'':': '+esc(LES[n].scene.title)}</strong></p>${z?`<p class="note">It opens when you get ${z} more ${z===1?'word or rule':'words or rules'} right, in any game or test of any unit.</p>`:`<button class="btn" style="margin-top:12px" data-free="scene:${n}">Read it</button>`}`:'<p>You’ve read all ten chapters.</p>'}
 <h2 class="h">The missing word</h2><div class="letters">${D.units.map(u=>`<div class="lt ${L.includes(u.n)?'on':''}">${L.includes(u.n)?u.letter:'?'}</div>`).join('')}</div>
 ${all?(S.solved?'<p>Case solved: the word was TRUTH.</p><button class="btn" data-act="epi" style="margin-top:12px">Read the ending again</button>':'<button class="btn" data-act="solve">Solve the case</button>'):`<p class="note">${L.length<5?5-L.length+' still to find. Win the interrogation of each unit, or get 80% in its test.':'You have the letters. Read the rest of the story to solve the case.'}</p>`}
 <h2 class="h">The note on the desk</h2><div class="typed">It is with regret that I resign. One cannot edit for ever. Never again shall I open a dictionary. I have had my desk cleared; do not look for me.<br>A.</div>
 <h2 class="h">Clues</h2>${S.clues.length?D.units.flatMap(u=>u.lessons).filter(l=>S.clues.includes(l.id)).map(l=>`<div class="clue"><b>${CH.indexOf(l.id)+1}</b> ${esc(l.scene.clue)}</div>`).join(''):'<p class="note">None yet. Read the first chapter.</p>'}
 ${tinHTML()}
 <h2 class="h">Suspects</h2>${D.units.map(u=>`<div class="row" data-u="${u.n}"><span><strong>${esc(u.suspect.name)}</strong><br><span class="note">${esc(u.suspect.role)}</span></span><span class="note">${L.includes(u.n)?'questioned':'waiting'}</span></div>`).join('')}`}
const LV=id=>box(id)>=3?'mastered':proved(id)?'proved':S.kp[id]?'learning':'new';
function vIndex(){const q=forms(filt.q)[0],has=x=>!q||x.toLowerCase().replace(/’/g,"'").includes(q);
 const words=D.vocab.filter(v=>(!filt.u||v.u===filt.u)&&(has(v.t)||has(v.d))).sort((a,b)=>a.t.toLowerCase()<b.t.toLowerCase()?-1:1);
 const rules=D.units.flatMap(u=>u.lessons).filter(l=>!filt.u||l.u===filt.u).flatMap(l=>l.rules.map(r=>[l,r])).filter(([l,r])=>has(r.h)||has(r.p)||has(l.gram)||has(r.ex.join(' ')));
 const list=filt.q||filt.u?words:words.slice(0,60);
 $('#view').innerHTML=`<div class="top"><h1>Index</h1><span>${words.length} ${words.length===1?'word':'words'}, ${rules.length} ${rules.length===1?'rule':'rules'}</span></div>
 <input class="search" type="search" placeholder="Search words and rules" value="${esc(filt.q)}" aria-label="Search">
 <div class="chips">${['All units',1,2,3,4,5].map((n,i)=>`<button data-act="fu" data-n="${i}" aria-pressed="${filt.u===i}">${i?'Unit '+n:n}</button>`).join('')}</div>
 ${rules.length&&(filt.q||filt.u)?`<h2 class="h">Grammar</h2>${rules.map(([l,r])=>`<details class="entry"><summary><b class="hw" style="font-size:18px">${esc(r.h)}</b> <span class="lvl">${l.id}, ${LV(r.k)}</span></summary><p>${md(r.p)}</p>${FIG[r.k]?`<figure>${FIG[r.k]}</figure>`:''}${r.ex.map(x=>`<p><i>${esc(x)}</i></p>`).join('')}${r.tip?`<p class="sub">${esc(r.tip)}</p>`:''}</details>`).join('')}<h2 class="h">Vocabulary</h2>`:''}
 ${list.map(v=>`<div class="entry"><span class="lvl">${v.l}, ${LV(v.id)}</span>${pic(v,'side')}<b class="hw">${esc(v.t)}</b>${btns(v)}<p>${esc(v.d)}</p><p><i>${fullEx(v)}</i></p></div>`).join('')||'<p class="note">No matches. Try a shorter word.</p>'}
 ${list.length<words.length?'<p class="note" style="margin-top:14px">Search or choose a unit to see the rest.</p>':''}`;
 const s=$('.search');s.oninput=()=>{filt.q=s.value;clearTimeout(vIndex.t);vIndex.t=setTimeout(()=>{const p=s.selectionStart;vIndex();const n=$('.search');n.focus();n.setSelectionRange(p,p)},300)}}
/* the GitHub copy belongs to the owner of the repository: nobody else sees it */
const ghOn=()=>!FB||key||me&&me.own||/[?&]gh/.test(location.search);
function vProg(){const d=[...Array(7)].map((_,i)=>addDays(i-6)),mx=Math.max(60,...d.map(x=>(S.mins[x]||0)/60));const tot=Math.round(Object.values(S.mins).reduce((a,b)=>a+b,0)/60);
 const all=D.kps.length+D.vocab.length,sol=Object.values(S.kp).filter(k=>k.b>=3).length;
 $('#view').innerHTML=`<div class="top"><h1>Progress</h1><span>${rank()}</span></div>
 <p><strong>${sol} of ${all}</strong> words and rules mastered. Something is proved when you write it correctly, get it right in a test or get it right on two different days. It’s mastered when you get it right on three.</p>
 <div class="week">${d.map(x=>`<div><i style="height:${((S.mins[x]||0)/60)/mx*66}px"></i>${Math.round((S.mins[x]||0)/60)}<br>${['Su','Mo','Tu','We','Th','Fr','Sa'][new Date(x+'T12:00').getDay()]}</div>`).join('')}</div>
 <p class="note" style="margin-top:8px">Minutes a day. ${Object.keys(S.mins).length} ${Object.keys(S.mins).length===1?'day':'days'} on the case, ${Math.floor(tot/60)} h ${tot%60} min in total.</p>
 ${D.units.map(u=>`<h2 class="h" data-u="${u.n}">Unit ${u.n}: ${esc(u.name)}</h2>${S.pre[u.n]!=null?`<p class="note">Before studying (multiple choice): ${S.pre[u.n]}%. ${S.boss[u.n]?`Best interrogation: ${S.boss[u.n]}%.`:'Interrogation still to come.'}</p>`:''}${S.tests[u.n]?`<p class="note">${S.tests[u.n].f||S.tests[u.n].b?`Best unit test: ${S.tests[u.n].b}% (${S.tests[u.n].n} ${S.tests[u.n].n===1?'attempt':'attempts'}).`:'Unit test: started, not finished yet.'}</p>`:''}
 ${u.lessons.map(l=>{const g=D.kps.filter(k=>k.l===l.id).map(k=>k.id),w=D.vocab.filter(k=>k.l===l.id).map(k=>k.id);return`<div class="row" data-u="${u.n}"><span>${l.id} ${esc(l.gram)}</span><span>${pct(g)}%</span><div class="bar"><i style="width:${pct(g)}%"></i></div></div><div class="row" data-u="${u.n}"><span>${l.id} vocabulary</span><span>${pct(w)}%</span><div class="bar"><i style="width:${pct(w)}%"></i></div></div>`}).join('')}`).join('')}
 ${S.fin?`<h2 class="h">Course test</h2><p>${S.fin.p}%. ${S.fin.weak.length?'To review: '+S.fin.weak.map(esc).join('; ')+'.':'No weak areas.'}</p>`:''}
 <h2 class="h">Your writing</h2>${Object.keys(S.write).length?`<p class="note">${Object.keys(S.write).length} texts saved. Copy them all at once and ask for a single correction.</p><button class="btn ghost" style="margin-top:10px" data-act="copyall">Copy all my texts</button>`:'<p class="note">Nothing yet. The first task comes on day 5.</p>'}
 <h2 class="h" id="cloud">Online saving</h2>${FB?online()?`<p>${cstat==='ok'?`<strong style="color:var(--ok)">Saved online at ${cAt}</strong> with your class key. It saves by itself after every round.`:cstat==='out'?'You’re no longer in the class, so your progress lives only on this phone.':cstat==='off'?'Connecting…':'Waiting for a connection. Everything is saved on this phone and will go online by itself.'}</p>`:`<p>Your progress lives only on this phone. Join your class and it will be saved online with your own key.</p><button class="btn" style="margin-top:12px" data-act="toclass">Join my class</button>`:''}
 ${ghOn()?`${FB&&!key?'<details style="margin-top:14px"><summary>Use a GitHub key instead</summary>':FB?'<h3 class="h" style="font-size:20px">Also in your GitHub</h3>':''}${key?`<p>${cst==='ok'?`<strong style="color:var(--ok)">Saved online at ${cwhen}.</strong> It saves by itself after every round, and you can carry on from any device with the same key.`:cst==='off'?'Connecting…':CMSG[cst]}</p>`:`<p>${CMSG.off}</p>`}
 ${!key||['key','repo','write'].includes(cst)?`<ol style="padding-left:22px;display:grid;gap:6px;margin-top:10px"><li>Create the private repository: <a href="https://github.com/new?owner=daviposi-lab&name=progreso-ingles&visibility=private" target="_blank" rel="noopener">open GitHub</a> and tap “Create repository”.</li><li>Create the key: <a href="https://github.com/settings/personal-access-tokens/new?name=The+Last+Word&description=Saves+my+English+progress&target_name=daviposi-lab&expires_in=none&contents=write" target="_blank" rel="noopener">open GitHub</a>. Under “Repository access”, choose “Only select repositories” and pick “progreso-ingles”. Check that it says “No expiration” and “Contents: Read and write”. Tap “Generate token” and copy it.</li><li>Paste it here.</li></ol>
 <form id="kf"><input type="text" name="username" autocomplete="username" value="The Last Word" hidden><input class="in" type="password" name="password" autocomplete="current-password" placeholder="Paste your key" aria-label="Your GitHub key"><button class="btn" style="margin-top:10px">Save my progress online</button></form>`:`<button class="btn ghost" style="margin-top:10px" data-act="now">Save now</button><button class="link" data-act="unkey">Disconnect this device</button>`}${FB&&!key?'</details>':''}`:''}
 <h2 class="h">Backup and settings</h2><p class="note">You can also keep a copy as a file.</p>
 <button class="btn ghost" style="margin-top:10px" data-act="exp">Save a copy</button><button class="btn ghost" data-act="imp">Restore a copy</button>
 <button class="btn ghost" data-act="gm">Daily goal: ${S.gm||15} minutes</button><button class="btn ghost" data-act="snd">Sound: ${S.sound?'on':'off'}</button><button class="btn ghost" data-act="upd">Check for updates</button><p class="note" style="margin-top:10px">Version ${VER}. The app updates by itself. Never delete it to update it: that also deletes any progress that isn’t saved online.</p><button class="link" data-help>How it works</button><button class="link" data-act="wipe" style="color:var(--bad);display:block">Erase everything</button>
 <input type="file" id="file" accept=".json,application/json" hidden>`;
 const kf=$('#kf');if(kf)kf.onsubmit=async e=>{e.preventDefault();const v=kf.password.value.trim();if(!/^(github_pat_|ghp_)\w{20,}$/.test(v))return toast('That doesn’t look like a GitHub key. It starts with github_pat_');key=v;try{localStorage.setItem(KK,key)}catch(x){}toast('Connecting…');const c=await sync();draw();toast(c==='ok'?'Connected. Your progress is now saved online.':CMSG[c]);const h=$('#cloud');h&&h.scrollIntoView()};
 const fi=$('#file');fi.onchange=async e=>{try{const s=JSON.parse(await e.target.files[0].text());if(s.v!==1||!s.kp)throw 0;S=old(Object.assign({},s,{era:Math.max(S.era||0,s.era||0)+1}));save();draw();toast('Copy restored.')}catch(x){toast('That file isn’t a copy of this app.')}}}
function vHelp(){$('#view').innerHTML=`<div class="top"><h1>How it works</h1></div>
 ${FB?'<h2 class="h">Your class</h2><p>Join from the Class tab with the class code. You get a key of your own: it saves your progress online and brings it back on any phone. You can see who’s online and rankings for progress, points, every game, every test and every unit. Game rankings count your best round, from the moment you got this version.</p><p><strong>The class case:</strong> every week the class has a shared goal: 30 right answers for each of you who has played by Wednesday. Each word or rule counts once per person. If you reach it together, a slip opens in Grandfather’s biscuit tin, in the Case file.</p><p><strong>Nudges:</strong> tap Nudge next to a classmate to send “Well done!” or “Your turn!”. You can nudge each classmate once a day, and they’ll see it when they open the app. If you’d rather not receive nudges, turn them off in the Class tab.</p><p>You can leave and delete your class data whenever you like.</p>':''}<h2 class="h">Install it on Android</h2><ol><li>Open the link in Chrome.</li><li>Tap the three dots.</li><li>Tap “Install and create shortcut” or “Add to Home screen”.</li><li>Tap “Install”.</li></ol><h2 class="h">Install it on your iPhone</h2><ol><li>Open the link in Safari.</li><li>Tap Share. If you can’t see it, tap the three dots first.</li><li>Tap “Add to Home Screen” and leave “Open as Web App” on.</li><li>Tap “Add”.</li><li>Open it from the icon. It works offline.</li></ol><p>You only do this once. New versions arrive by themselves when you open the app. Don’t delete it to update it: that also deletes any progress that isn’t saved online.</p>
 <h2 class="h">Every day</h2><p>Tap the big button and follow the plan. Ten or fifteen minutes is enough to make progress; a whole day of the plan takes about 40. The work with the book is optional. Every round is a different game. When you finish, tap “Close day”. You can change your daily goal in Progress.</p>
 <h2 class="h">Every week</h2><p>Days 1 and 2: first lesson. Days 3 and 4: second lesson. Day 5: transformations and writing. Day 6: interrogation. Day 7: working on your weak spots. That makes 7 days a unit and 35 days in all. If you miss a day, the plan waits for you.</p><h2 class="h">If you’re in a hurry</h2><p>Everything is open. Tap any unit or any day, or skip to the next one. The fastest way forward is a test: the quick test has 10 questions, the unit test 30 and the course test 40. What you get right is proved at once, and any round you’ve already covered is ticked off. If you leave a test, you can carry on later. Every attempt is different.</p><h2 class="h">The story</h2><p>Its ten chapters open in order as you get words and rules right, in any unit. You’ll find them in the Case file. The letters come from the interrogations, or from 80% in a unit test. You need both to solve the case.</p>
 <h2 class="h">What everything means</h2><p><strong>Proved:</strong> since your last mistake, you’ve written it correctly, got it right in a test, or got it right on two different days. When you prove 80% of what a round covers, that round is done, even if you never opened it.</p><p><strong>Mastered:</strong> you’ve got it right on three different days. If you get it wrong, it drops a level and comes back the next day.</p><p><strong>Old cases:</strong> spaced revision after 1, 3, 7, 14 and 30 days.</p><p><strong>×2 and ×3:</strong> double points after 3 right answers in a row, triple after 6. Writing is worth more than tapping, and the same question again on the same day is worth one point.</p><p><strong>Red strikethrough and blue text:</strong> your mistake and its correction, as on a printer’s proof.</p><p><strong>sb, sth:</strong> somebody, something. <strong>BrE:</strong> British English.</p><p><strong>Interrogation:</strong> 20 questions and no more than 4 mistakes. If you haven’t proved 60% of the unit yet, the limit drops to 2.</p>
 <h2 class="h">If you want to know more</h2><p>After any answer, tap “Explain this”. You’ll see the whole rule or word, with examples, and what your answer means if it was another word. “Back to the exercise” takes you exactly where you were. You can also open it from the list of mistakes at the end of a round.</p><h2 class="h">If your answer was right too</h2><p>Tap “My answer is also right”. Written answers accept contractions, but not every possible variant. In a test or an interrogation, that question simply isn’t counted, up to three times.</p>
 <h2 class="h">Your progress</h2><p>It is saved on this phone after every answer. Once you join the class, it is also saved online with your key, and you can carry on from any phone with that key. If two phones were used without a connection, both sets of answers are kept.</p><h2 class="h">What it doesn’t cover</h2><p>This app trains the grammar and vocabulary of Units 1 to 5, and some writing. It doesn’t train listening or speaking, so keep using the audio and talking in class.</p>
 <button class="btn" style="margin-top:20px" data-act="home">Back to Today</button>`}
function copy(t,ok){const f=()=>{const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();try{document.execCommand('copy');toast(ok)}catch(e){toast('Couldn’t copy. Select the text and copy it by hand.')}a.remove()};navigator.clipboard?navigator.clipboard.writeText(t).then(()=>toast(ok),f):f()}
const ASK='Correct these C1 English texts. For each one: list my mistakes with the correction and a one-line reason, then give two more natural or advanced alternatives. Don’t rewrite the whole text.\n\n';
/* a second tap to confirm, and it goes back to normal after a few seconds */
const sure=(b,x)=>{if(b.dataset.sure)return true;const o=b.textContent;b.dataset.sure=1;b.textContent=x;setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent=o}},6000);return false};
const act={carry(){carry()},gm(){S.gm={15:30,30:60}[S.gm]||15;save();vProg()},async inst(){const e=IP;IP=null;if(e)try{e.prompt();await e.userChoice}catch(x){}calm()},saved(){me.ks=1;keepMe();tab='today';draw();scrollTo(0,0);hush()},
 tell(){const g=goal(),x='This week’s class case in The Last Word: '+sumN()+' of '+g.n+'. Every right answer counts. '+location.origin+location.pathname;navigator.share?navigator.share({text:x}).catch(()=>{}):copy(x,'Copied. Paste it in your group.')},trial(){trial()},tin(){tab='case';draw();const h=$('#tin');h&&h.scrollIntoView()},nok(){S.ns=Math.max(0,...Object.values(nudges).map(x=>x.at||0));save();draw()},async nback(){const l=news();act.nok();for(const[u]of l)if(canN(u))await nudge(u,'w')},async quiet(){me.q=me.q?0:1;keepMe();vClass();toast(me.q?'Classmates can’t nudge you now.':'Classmates can nudge you again.');csync()},jump(){S.view++;save();draw();scrollTo(0,0)},async upd(){if(!REG)return toast('Updates work when you open the app from its link or its icon.');toast('Looking for a new version…');await look(1);setTimeout(()=>{if(!fresher&&!(REG.installing||REG.waiting))toast('You have the latest version.')},1500)},toclass(){tab='class';draw();scrollTo(0,0);listen()},async forget(){try{await idp('delete',{idToken:(await signIn(me.key)).idToken})}catch(e){}forget()},async leave(b){if(!sure(b,'Tap again to leave and delete your data'))return;try{await leave()}catch(e){toast(emsg(e))}},ckey(){copy(showKey(me.key),'Key copied.')},invite(){const t='Join my English class in The Last Word: '+location.origin+location.pathname+' Class code: '+me.code;navigator.share?navigator.share({text:t}).catch(()=>{}):copy(t,'Invitation copied.')},async now(){const c=await sync();toast(c==='ok'?'Saved online.':CMSG[c])},unkey(){key='';cst='off';try{localStorage.removeItem(KK)}catch(e){}draw();toast('This device no longer saves online.')},cloud(){tab='progress';draw();const h=$('#cloud');h&&h.scrollIntoView()},home(){tab='today';draw();scrollTo(0,0)},fu(b){filt.u=+b.dataset.n;vIndex()},snd(){S.sound=S.sound?0:1;save();vProg()},
 copyall(){copy(ASK+Object.values(S.write).map((w,i)=>`TEXT ${i+1}. Task: ${w.p}\n${w.x}`).join('\n\n'),'Copied. Paste it wherever you want the correction.')},
 async exp(){const n='last-word-'+day()+'.json',b=new Blob([JSON.stringify(S)],{type:'application/json'});try{const f=new File([b],n,{type:'application/json'});if(navigator.canShare&&navigator.canShare({files:[f]}))return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')return}const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click()},
 imp(){$('#file').click()},
 wipe(b){if(!sure(b,online()||key?'Tap again: this also erases your online copy, and your key won’t bring it back':'Tap again to erase all your progress'))return;const era=(S.era||0)+1;S=fresh();S.era=era;openT=null;putT();save();draw();toast('Erased.')},
 solve(){solve()},epi(){epilogue()}};
/* ---------- player ---------- */
let P=null;const PL=$('#player');
function play(r){clearInterval(P&&P.tm);const def=R[r.t],o=def.o||{};let cards=def.make(r.a);
 if(!cards.length){toast('Nothing to play here yet: learn a few words first.');if(r.key!=='free'){S.done[r.key]=1;save();draw()}return}
 P={r,def,o,cards,i:0,n:cards.length,ok:0,bad:0,combo:0,best:0,pts:0,miss:[],mark:Date.now(),t0:Date.now(),chips:0,over:0,p0:provedN(),wn0:weekN(),w0:nextCh()&&wait(nextCh())};
 if(o.boss){const u=+r.a,ids=idsOf(u);P.max=share(ids,i=>proved(i)||box(i)>=2)>=.6?4:2;P.u=u}
 document.body.dataset.u=r.t==='review'||r.t==='fin'?S.view:+(r.a[0])||S.view;PL.hidden=false;PL.dataset.u=document.body.dataset.u;deep();
 if(o.boss)return bossIntro();if(o.test)return testIntro();if(o.clock)return clockIntro();show()}
function clockTime(){const n=Date.now();let s=(n-P.mark)/1000;P.mark=n;if(s>120)s=120;S.mins[day()]=(S.mins[day()]||0)+s}
/* a test you leave is waiting for you: which cards, how far you got and what went wrong */
const OK_='lastword.open';let openT=null;try{openT=JSON.parse(localStorage.getItem(OK_)||'null')}catch(e){}
function keepT(){if(!P||!P.o.test)return;const c=P.cards[P.i],i=P.i+(c&&c.res!=null?1:0);openT=i&&i<P.cards.length?{r:P.r,i,p0:P.p0,ok:P.ok,bad:P.bad,vd:P.vd||0,pts:P.pts,best:P.best,n:P.cards.length,cards:P.cards.map(c=>[c.k,qid(c),c.res]),miss:P.miss.map(m=>[P.cards.indexOf(m.c),m.info])}:null;putT()}
const putT=()=>{try{openT?localStorage.setItem(OK_,JSON.stringify(openT)):localStorage.removeItem(OK_)}catch(e){}};
function dropT(){if(openT&&openT.pts>0)S.pts+=openT.pts;openT=null;putT()}
function carry(){const o=openT;if(!o)return;const cards=o.cards.map(([k,id,res])=>Object.assign(V[id]?vc(V[id],k):IT[id]?it(IT[id]):{},res==null?{}:{res}));if(cards.some(c=>!c.k)){dropT();save();draw();return toast('That test has changed since then. Start a new one.')}
 clearInterval(P&&P.tm);P={r:o.r,sat:1,def:R[o.r.t],o:R[o.r.t].o,cards,i:o.i,n:cards.length,ok:o.ok,bad:o.bad,vd:o.vd||0,combo:0,best:o.best,pts:o.pts,miss:o.miss.map(([j,info])=>({c:cards[j],info})),mark:Date.now(),t0:Date.now(),chips:0,over:0,p0:o.p0,wn0:weekN(),w0:nextCh()&&wait(nextCh())};
 document.body.dataset.u=o.r.t==='fin'?S.view:+o.r.a;PL.hidden=false;PL.dataset.u=document.body.dataset.u;deep();show()}
function bank(){if(!P||!(P.pts>0)||!P.def)return 0;const n=P.pts;S.pts+=n;tally(P);P.pts=0;return n}
function quit(){clearInterval(P&&P.tm);if(P){clockTime();const n=bank();keepT();credit();if(n)toast('+'+n+' points. What you answered is saved.')}P=null;gone=1;PL.hidden=true;PL.innerHTML='';save();draw();swap();if(tab==='class')listen()}
/* leaving halfway through a test: say what is already safe */
function leaveR(){const c=P&&P.cards[P.i],n=P?P.i+(c&&c.res!=null?1:0):0;if(!P||!P.o.test||!P.sat||!n||n>=P.cards.length||PL.querySelector('.halt'))return quit();
 const g=P.cards.filter(c=>c.res&&proved(c.kp)).length,x=P.cards.length-n;frame(`<div class="halt"><p class="big">You’ve answered ${n} of ${P.cards.length}</p><p style="font-size:18px;margin-top:14px">${g?`<strong>${g}</strong> ${g===1?'word or rule is':'words and rules are'} proved, and ${g===1?'it stays':'they stay'} proved.`:'What you’ve answered is saved.'} You can finish the other ${x} whenever you like.</p></div>`,'<button class="btn">Keep going</button><button class="btn ghost">Stop here</button>');
 $('.pf .btn').onclick=()=>P.cards[P.i].res!=null?next():show();$('.pf .ghost').onclick=quit}
/* the Back gesture closes the explanation first, then the round; only from Today does it leave the app */
function deep(){try{if(!history.state||!history.state.lw)history.pushState({lw:1},'')}catch(e){}}
window.addEventListener('popstate',()=>{const m=$('#more');if(m){m.querySelector('.btn').click();deep()}else if(P){if(P.o&&P.o.test&&P.sat&&!PL.querySelector('.halt')){leaveR();if(P)deep()}else quit()}else if(tab!=='today'){tab='today';draw();scrollTo(0,0);hush()}});
function frame(body,foot,right){const p=P.o.clock?Math.max(0,P.left/P.o.clock):P.i/P.cards.length;
 PL.innerHTML=`<div class="ph"><button class="x" aria-label="Leave this round">×</button><div class="bar"><i style="width:${p*100}%"></i></div><div class="r">${right!=null?right:P.o.boss?`${P.max-P.bad+1} left`:P.o.clock?Math.ceil(P.left)+' s':P.o.bet?P.chips+' pts':P.combo>=6?'×3':P.combo>=3?'×2':''}</div></div><div class="pb" tabindex="-1">${body.replace(/(<span class="gap">&nbsp;<\/span>)([,.;:!?’”)]+)/g,'<span class="nb">$1$2</span>')}</div>${foot?`<div class="pf">${foot}</div>`:''}`;
 $('.x').onclick=leaveR;if(!PL.querySelector('.in'))PL.querySelector('.pb').focus({preventScroll:true})}
function testIntro(){const u=P.o.fin?0:+P.r.a;frame(`<p class="big">${P.o.quick?'Quick test, unit '+u:u?'Unit '+u+' test':'Course test'}</p><ul style="font-size:18px;line-height:1.5;margin-top:14px;padding-left:20px;display:grid;gap:8px"><li>${P.cards.length} questions${u?'':', eight from each unit'}. No limit on mistakes.</li><li>What you get right is proved at once. Only right-or-wrong questions count for less.</li><li>What you get wrong comes back tomorrow.</li><li>Every attempt is different: nothing from your last one is repeated.</li>${u&&!P.o.quick&&!S.letters.includes(u)?`<li>With 80% you also win the letter of ${esc(U(u).suspect.name)}.</li>`:''}</ul><p class="note" style="margin-top:14px">If you leave halfway, what you’ve answered counts and the rest waits for you.</p>`,'<button class="btn">Begin</button>','');$('.pf .btn').onclick=()=>{sit();P.sat=1;P.mark=Date.now();show()}}
function bossIntro(){const s=U(P.u).suspect;frame(`<div class="who"><div class="plate">${U(P.u).suspect.name.replace('Dr ','')[0]}</div><div><b>${esc(s.name)}, ${esc(s.role)}</b><p>${esc(s.intro)}</p></div></div><p class="big">20 questions</p><p style="margin-top:12px">You can make ${P.max} mistakes. One more and the interview is over.</p>${P.max===2?'<p class="note" style="margin-top:10px">You haven’t proved 60% of this unit yet, so the limit is stricter. Practise a bit more and you’ll have 4.</p>':''}`,'<button class="btn">Begin</button>','');$('.pf .btn').onclick=()=>{sit();P.mark=Date.now();show()}}
function clockIntro(){P.left=P.o.clock;frame(`<p class="big">60 seconds</p><p style="margin-top:14px;font-size:19px">Read each sentence and decide: right or wrong? Three in a row double your points. A mistake costs you 3 seconds.</p>`,'<button class="btn">Go</button>','');
 $('.pf .btn').onclick=()=>{P.end=Date.now()+P.o.clock*1000;P.mark=Date.now();P.tm=setInterval(()=>{P.left=(P.end-Date.now())/1000;const b=$('.ph .bar i'),r=$('.ph .r');if(b)b.style.width=Math.max(0,P.left/P.o.clock*100)+'%';if(r)r.textContent=Math.max(0,Math.ceil(P.left))+' s';if(P.left<=0){clearInterval(P.tm);finish()}},200);show()}}
function show(){if(P.o.boss&&P.bad>P.max)return finish();if(P.i>=P.cards.length)return finish();const c=P.cards[P.i];
 if(P.o.bet&&!c.bet&&!c.again)return bet(c);C[c.k](c);const b=$('.pb');if(b)b.scrollTop=0}
function next(){clockTime();P.i++;show()}
/* win, lose: “Certain” only pays if you’re right more than 8 times in 10 */
const BET={5:[5,0],15:[10,10],40:[15,35]};
function bet(c){frame(`<p class="ask">How sure are you?</p>${stem(c)}<div class="bet">${[[5,'A guess'],[15,'Fairly sure'],[40,'Certain']].map(([n,t])=>`<button class="opt" data-n="${n}"><strong>${t}</strong><small>+${BET[n][0]} or ${BET[n][1]?'−'+BET[n][1]:'0'}</small></button>`).join('')}</div><p class="note" style="margin-top:14px">Right, and you win the first number. Wrong, and you lose the second.</p>`);
 $('.bet').onclick=e=>{const b=e.target.closest('button');if(b){c.bet=+b.dataset.n;P.bets=(P.bets||[]).concat(c);show()}}}
const blank='<span class="gap">&nbsp;</span>';
const stem=c=>c.v?`${c.k==='vm'&&!P.o.boss&&!P.o.exam&&!P.o.fin&&!P.o.bet?pic(c.v):''}<p class="def">${esc(c.v.d)}</p><p class="eg">${gapEx(c.v)}</p>`:`<p class="q">${esc(c.i.s).replace(/___/g,blank)}</p>`;
/* result of a card */
function done(ok,c,info){info=info||{};if(c.kp)c.had=evid(c.kp);if(c.i)S.seen[c.i.id]=(S.seen[c.i.id]||0)+1;
 if(c.kp&&!c.again){c.was=S.kp[c.kp]?Object.assign({},S.kp[c.kp]):null;mark(c.kp,ok,P.o.test?(c.k==='b'?1:3):EV[c.k],WROTE[c.k],P.o.test&&c.k!=='b')}c.res=ok;if(P.o.test||P.o.boss)S.asked[qid(c)]=Date.now();
 if(ok){if(!c.again)P.ok++;P.combo++;P.best=Math.max(P.best,P.combo);const m=P.combo>=6?3:P.combo>=3?2:1;const h=hits(),id=hid(c);c.won=c.again||h[id]?1:c.bet?BET[c.bet][0]:Math.round((PT[c.k]||10)*(P.o.boss?1.5:1)*m);h[id]=1;P.pts+=c.won;if(c.bet)P.chips+=c.won;snd.ok(P.combo)}
 else{c.combo=P.combo;P.combo=0;snd.bad();if(!c.again){P.bad++;P.miss.push({c,info})}if(c.bet){P.chips-=BET[c.bet][1];P.pts-=BET[c.bet][1]}if(!P.o.noretry&&!P.o.exam&&!c.again)P.cards.push(Object.assign({},c,{again:1,bet:0}))}
 try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}keepT();
 if(P.o.clock){const p=P,w=ok?250:900;P.end+=w-(ok?0:3000);setTimeout(()=>{if(P===p)next()},w);return}
 sheet(ok,c,info)}
function sheet(ok,c,info){const s=P.o.boss?U(P.u).suspect:null,line=s?pick(ok?s.hit:s.miss,1)[0]:'';
 const f=$('.pf');if(f)f.remove();document.activeElement&&document.activeElement.blur();
 const d=document.createElement('div');d.className='sheet'+(ok?'':' bad');
 d.innerHTML=`<div><h3 id="res">${s?esc(line):ok?(P.combo>=3?P.combo+' in a row':['Right','Yes','Exactly'][P.i%3]):info.close?'Nearly':'Not this time'}</h3>
 ${info.given&&!ok?`<p class="proof" id="pr"><s>${esc(info.given)}</s> <ins>${esc(info.right)}</ins></p>`:info.right?`<p class="proof" id="pr">${esc(info.right)}</p>`:''}
 ${info.why?`<p class="why">${esc(info.why)}</p>`:''}${c.v?`${c.k==='vx'||c.k==='vm'&&!P.o.boss&&!P.o.bet&&!P.o.exam?'':pic(c.v)}<p class="why"><strong>${esc(c.v.t)}</strong> ${btns(c.v)}${c.k==='vx'||c.k==='vn'?'<br>'+esc(c.v.d):''}</p><p class="why"><em>${fullEx(c.v)}</em></p>`:''}
 ${c.kp?`<button class="${ok?'link':'btn ghost'}" data-why>Explain this</button>`:''}<button class="btn" data-next aria-describedby="res pr">Continue</button>${!ok&&info.typed&&!(P.o.noretry&&P.vd>2)?`<button class="link" data-also>${P.o.noretry?'My answer was right too: don’t count this one':'My answer is also right'}</button>`:''}</div>`;
 const w=PL.querySelector('.in');if(w)w.blur();PL.append(d);if(c.v&&c.v.snd&&c.k!=='vn'&&S.sound&&!P.o.boss)setTimeout(()=>hear(c.v.snd),350);d.querySelector('[data-next]').onclick=next;const y=d.querySelector('[data-why]');if(y)y.onclick=()=>explain(c,info,'Back to the exercise');setTimeout(()=>{const b=d.querySelector('[data-next]');b&&b.focus({preventScroll:true})},60);
 const l=d.querySelector('[data-also]');if(l)l.onclick=()=>{const back=()=>{if(c.kp&&!c.again)c.was?S.kp[c.kp]=c.was:delete S.kp[c.kp]};
  if(P.o.noretry){back();P.bad--;P.miss.pop();P.vd=(P.vd||0)+1;c.res='void';P.combo=c.combo||0;keepT();return next()}
  S.over++;P.over++;if(!c.again){P.bad--;P.ok++;P.miss.pop();const j=P.cards.length-1;if(P.cards[j].again&&P.cards[j].kp===c.kp)P.cards.pop();back();mark(c.kp,true,1)}c.res=true;P.pts+=5;P.combo=(c.combo||0)+1;next()}}
/* the full explanation, on a page of its own on top of the round: nothing underneath changes, so going back is exact */
const RULE={};D.units.forEach(u=>u.lessons.forEach(l=>l.rules.forEach(r=>RULE[r.k]=[r,l])));
const wordBox=v=>`<div class="entry">${pic(v,'side')}<b class="hw">${esc(v.t)}</b>${btns(v)}<p>${esc(v.d)}</p><p><i>${fullEx(v)}</i></p></div>`;
function like(k,c){const now=new Set((P&&P.cards||[]).filter(x=>x.i).map(x=>x.i.id));if(c.i)now.add(c.i.id);
 return shuf(D.items.filter(i=>i.k===k&&!i.boss&&!now.has(i.id)&&(i.t==='b'&&i.r||(i.t==='g'||i.t==='w')&&i.s.split('___').length===2||i.t==='e'&&!/nothing/.test(i.o[0])))).slice(0,3).map(i=>`<div class="entry"><p><i>${esc(glue(i.t==='b'?i.s:i.t==='e'?i.s.replace(/\[.+?\]/,i.o[0]):i.s.replace('___',i.t==='g'?i.o[0]:best({i}))))}</i></p><p class="sub">${esc(i.y)}</p></div>`).join('')}
function explain(c,info,back){if($('#more'))return;if(P&&P.mark)clockTime();const was=document.activeElement,v=c.v,k=!v&&c.kp,m=document.createElement('div');let h='';
 if(v){const own=[fits(v),term(v)].flatMap(x=>forms(x).map(loose)),more=v.alt.filter(x=>!own.includes(loose(forms(x)[0]))),g=(info.given||'').trim().toLowerCase(),o=g&&D.vocab.filter(x=>x.id!==v.id&&(fits(x).toLowerCase()===g||term(x).toLowerCase()===g)).sort((x,y)=>(y.l===v.l)-(x.l===v.l))[0],used=new Set((P&&P.cards||[]).filter(x=>x.v).map(x=>x.v.id)),n=[...new Set(NEAR.filter(a=>a.includes(v.t)).flat())].map(t=>D.vocab.find(x=>x.t===t)).filter(x=>x&&x.id!==v.id&&(!o||x.id!==o.id)),g2=shuf(D.vocab.filter(x=>x.set===v.set&&x.id!==v.id&&!used.has(x.id)&&x!==o&&!n.includes(x))).slice(0,4);
  h=`<p class="ask">Vocabulary, ${v.l}</p>${wordBox(v)}${more.length?`<p class="note">Also accepted as an answer: ${more.map(esc).join(', ')}.</p>`:''}${o?`<h2 class="h">Your answer means something else</h2>${wordBox(o)}`:''}${n.length?`<h2 class="h">Close in meaning</h2>${n.map(wordBox).join('')}`:''}${g2.length?`<h2 class="h">From the same group</h2>${g2.map(wordBox).join('')}`:''}`}
 else{const[R1,l]=RULE[k],i=c.i,ex=like(k,c),q=c.txt||(i?(i.t==='o'?'':i.s.replace(/[\[\]]/g,'').replace(/___/g,'…')):c.w||'').replace(/___/g,'…');
  h=`<p class="ask">Grammar, ${l.id} ${esc(l.gram)}</p><div class="rule">${q||info.right?`<div class="trap" style="margin:0 0 22px">${q?`<b>The exercise</b>${i&&i.p?esc(i.p)+'<br>':''}${esc(glue(q))}`:''}${info.given&&info.given!==info.right?`<b style="margin-top:8px">Your answer</b>${esc(info.given)}`:''}${info.right?`<b style="margin-top:8px">Right answer</b>${esc(info.right)}`:''}${info.why?`<b style="margin-top:8px">Why</b>${esc(info.why)}`:''}</div>`:''}
  <p class="big">${esc(R1.h)}</p><p>${md(R1.p)}</p><div class="ex">${R1.ex.map(x=>`<span>${esc(x)}</span>`).join('')}</div>${FIG[k]?`<figure>${FIG[k]}</figure>`:''}${R1.tip?`<div class="trap"><b>Watch out</b>${esc(R1.tip)}</div>`:''}</div>${ex?`<h2 class="h">More sentences with this rule</h2>${ex}`:''}`}
 m.id='more';m.dataset.u=(v||KP[k]).u;m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-label','Explanation');
 m.innerHTML=`<div class="ph"><button class="link">‹ ${back}</button></div><div class="pb" tabindex="-1">${h}</div><div class="pf"><button class="btn">${back}</button></div>`;
 const shut=()=>{document.removeEventListener('keydown',esck);m.remove();PL.inert=false;if(P)P.mark?clockTime():0;was&&was.isConnected&&was.focus({preventScroll:true})},esck=e=>{if(e.key==='Escape')shut()};
 m.querySelector('.link').onclick=shut;m.querySelector('.btn').onclick=shut;document.addEventListener('keydown',esck);document.body.append(m);PL.inert=true;m.querySelector('.pb').focus({preventScroll:true})}
function choice(opts,right,cb,cls){const el=$('.opts');el.onclick=e=>{const b=e.target.closest('.opt');if(!b||el.dataset.x)return;el.dataset.x=1;const ok=b.dataset.v===right;[...el.children].forEach(x=>{x.disabled=true;if(x.dataset.v===right)x.classList.add('good')});if(!ok)b.classList.add('wrong');cb(ok,b.dataset.v)}}
const optHTML=(a,two)=>`<div class="opts ${two?'two':''}">${a.map(o=>`<button class="opt" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
function typed(c,ask,body,answers,right,soft,hint,why){let tries=0;
 frame(`<p class="ask">${ask}</p>${body}<form><input class="in" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" enterkeyhint="go" aria-label="Your answer" placeholder="Type here">${hint?`<p class="hint">${hint}</p>`:''}<p class="hint" id="nr" role="status" style="color:var(--bad)"></p></form>`,'<button class="btn">Check</button><button class="btn ghost">I don’t know</button>');
 const i=$('.in');i.focus({preventScroll:true});
 const go=()=>{const g=i.value.trim();if(!g)return i.focus();let r=check(g,answers,soft);if(r<2&&c.i&&c.i.s&&check(g,answers.map(a=>c.i.s.replace('___',a)))===2)r=2;
  if(r===1&&!tries){tries=1;$('#nr').textContent='One letter away. Look again.';return i.focus()}
  done(r===2,c,{given:g,right,typed:1,why,close:r===1})};
 $('form').onsubmit=e=>{e.preventDefault();go()};$('.pf .btn').onclick=go;$('.pf .ghost').onclick=()=>done(false,c,{right,why})}
const best=(c)=>{const a=c.i.a[0];return a.replace(/\bi\b/g,'I').replace(/\bdan\b/,'Dan').replace(/\bcannot have\b/,'can’t have').replace(/\bdoyles\b/,'Doyles')};
const C={
 g(c){const i=c.i;frame(`<p class="ask">Choose the best option.</p><p class="q">${esc(i.s).replace(/___/g,blank)}</p>${optHTML(shuf(i.o))}`);
  choice(0,i.o[0],(ok,v)=>done(ok,c,{why:i.y,right:ok?'':i.o[0],given:v}))},
 w(c){const i=c.i;typed(c,'Type the missing word.',`<p class="q">${esc(i.s).replace(/___/g,blank)}</p>`,i.a,best(c),0,'',i.y)},
 t(c){const i=c.i;typed(c,'Finish the second sentence so that it means the same. Use the key word without changing it.',`<p class="def">${esc(i.p)}</p><span class="key">${esc(i.key)}</span><p class="q">${esc(i.s).replace('___',blank)}</p>`,i.a,best(c),0,'Type only the missing part.',i.y)},
 b(c){const s=c.s||c.i.s,r=c.s?c.r:c.i.r,y=c.y||c.i.y;frame(`<p class="ask">Right or wrong English?</p><p class="q" style="font-size:26px;min-height:112px">${esc(s)}</p>${optHTML(['Right','Wrong'],1)}`);
  choice(0,r?'Right':'Wrong',(ok)=>{c.i&&(c.txt=s);done(ok,c,{why:y,head:s})})},
 e(c){const i=c.i,m=glueTok(i.s);frame(`<p class="ask">One part is wrong. Tap it.</p><p class="words">${m.map((w,j)=>`<button data-j="${j}">${esc(w.t)}</button>`).join(' ')}</p><div id="fix"></div>`);
  $('.words').onclick=e=>{const b=e.target.closest('button');if(!b||$('#fix').dataset.x)return;const hit=m[+b.dataset.j].h;$('#fix').dataset.x=1;
   [...$('.words').children].forEach((x,j)=>m[j].h&&x.classList.add('hit'));if(!hit)b.classList.add('off');else snd.tick();
   $('.ask').textContent=hit?'Found it. How do you put it right?':'It was the part in red. How do you put it right?';
   $('#fix').innerHTML=optHTML(shuf(i.o));choice(0,i.o[0],ok=>done(ok&&hit,c,{right:glue(i.s.replace(/\[.+?\]/,/nothing/.test(i.o[0])?'':i.o[0])).replace(/\s+/g,' '),why:i.y}))}},
 o(c){const i=c.i,all=shuf([...i.s,...(i.d?i.d.split('|'):[])]).map((t,j)=>({t,j}));tileGame(c,'Put the sentence in order.'+(i.d?' One piece doesn’t belong.':''),'',all,i.s.length,a=>a.join(' ')===i.s.join(' '),i.s.join(' '),i.y,'')},
 vm(c){const v=c.v,o=shuf([fits(v),...distract(v,3)]);frame(`<p class="ask">Which word or phrase fits?</p>${stem(c)}${optHTML(o)}`);
  choice(0,fits(v),(ok,g)=>done(ok,c,{given:g,right:ok?'':fits(v)}))},
 vn(c){const v=c.v,bad=new Set(ALIKE.filter(g=>g.includes(v.snd)).flat()),o=shuf([v,...pick(WS.filter(x=>x.id!==v.id&&!bad.has(x.snd)),3)]);frame(`<p class="ask">What do you hear?</p><button class="btn ghost hear" data-hear="${v.snd}">Play it again</button>${optHTML(o.map(x=>x.t))}`);hear(v.snd);
  choice(0,v.t,(ok,g)=>done(ok,c,{given:g,right:ok?'':v.t}))},
 vc(c){const v=c.v,t=fits(v),w=t.split(' ');if(w.length>1){const ex=pick([...new Set(D.vocab.filter(x=>x.l===v.l&&x.id!==v.id).flatMap(x=>fits(x).split(' ')))].filter(x=>!w.includes(x)&&x.length>1),2);
   tileGame(c,'Build the expression. Two pieces don’t belong.',stem(c),shuf([...w,...ex]).map((t,j)=>({t,j})),w.length,a=>a.join(' ')===t,t,'','')}
  else{const l=[...t],s=shuf(l);tileGame(c,'Spell the word.',stem(c),s.map((t,j)=>({t,j})),l.length,a=>a.join('')===t,t,'','l')}},
 vt(c){const v=c.v;typed(c,'Type the word or phrase that fits.',stem(c),vAns(v),fits(v),1,box(v.id)>=4?'':hintT(fits(v)),'')},
 vx(c){const v=c.v;typed(c,v.pic?'Complete it from the drawing and the context.':'No definition this time. Complete it from the context.',`${pic(v,'big')}<p class="q">${gapEx(v)}</p>`,vAns(v),fits(v),1,hintT(fits(v)),'')},
 sort(c){const s=c.s;frame(`<p class="ask">${esc(s.title)}</p><p class="sortword">${esc(c.w)}</p>${optHTML([s.l,s.r],1)}`);choice(0,c.r?s.r:s.l,ok=>done(ok,c,{right:c.w.replace('___',c.r?s.r.replace('…',''):s.l.replace('…',''))+(/___/.test(c.w)?'':': '+(c.r?s.r:s.l).toLowerCase()),why:s.why}))},
 pairs(c){const L=shuf(c.w),Rr=shuf(c.w);let a=null,b=null,n=0;const bad=new Set(),t0=Date.now();
  frame(`<p class="ask">Match each word with its ${c.pic?'drawing':'definition'}.</p><div class="pairs"><div class="col">${L.map(v=>`<button class="t" data-s="a" data-id="${v.id}">${esc(v.t)}</button>`).join('')}</div><div class="col">${Rr.map(v=>`<button data-s="b" data-id="${v.id}" ${c.pic?`aria-label="${esc(v.d)}"`:''}>${c.pic?pic(v):esc(v.d)}</button>`).join('')}</div></div>`);
  $('.pairs').onclick=e=>{const x=e.target.closest('button');if(!x||x.classList.contains('gone'))return;const side=x.dataset.s;
   $('.pairs').querySelectorAll(`[data-s=${side}]`).forEach(y=>{y.classList.remove('sel');y.removeAttribute('aria-pressed')});x.classList.add('sel');x.setAttribute('aria-pressed','true');side==='a'?a=x:b=x;snd.tick();
   if(a&&b){if(a.dataset.id===b.dataset.id){[a,b].forEach(y=>{y.classList.remove('sel');y.removeAttribute('aria-pressed');y.classList.add('gone');y.disabled=true});P.combo++;P.best=Math.max(P.best,P.combo);const h=hits(),pk=a.dataset.id+'p';P.pts+=h[pk]?1:5;h[pk]=1;snd.ok(P.combo);if(++n===c.w.length){const s=Math.round((Date.now()-t0)/1000);c.w.forEach(v=>{const ok=!bad.has(v.id);mark(v.id,ok);if(ok)P.ok++;else{P.bad++;P.miss.push({c:{v},info:{}})}});if(s<25)P.pts+=15;toast(s+' seconds'+(s<25?', 15 bonus points':''));setTimeout(()=>P&&next(),700)}}
    else{bad.add(a.dataset.id);P.combo=0;snd.bad();const q=[a,b];q.forEach(y=>{y.classList.remove('sel');y.classList.add('no')});setTimeout(()=>q.forEach(y=>y.classList.remove('no')),350)}a=b=null}}},
 goal(c){const l=c.l;frame(`<div class="rule"><p class="big">${esc(l.name)}</p><p>When you finish this lesson, you’ll be able to:</p><ul style="font-size:19px;line-height:1.5;margin:12px 0 0;padding-left:22px;display:grid;gap:8px">${l.can.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`,'<button class="btn">Show me the rules</button>');$('.pf .btn').onclick=next},
 model(c){const i=c.i;frame(`<p class="ask">Watch one first.</p><p class="def">${esc(i.p)}</p><span class="key">${esc(i.key)}</span><p class="q">${esc(i.s).replace('___',`<strong style="color:var(--pencil)">${esc(best(c))}</strong>`)}</p><div class="rule"><p><strong>1.</strong> What does the first sentence really say?</p><p><strong>2.</strong> Which structure does <strong>${esc(i.key)}</strong> belong to? ${esc(i.y)}</p><p><strong>3.</strong> Write it, keep the key word as it is, and check tense and subject.</p></div>`,'<button class="btn">My turn</button>');$('.pf .btn').onclick=next},
 rule(c){const r=c.r;frame(`<div class="rule"><p class="big">${esc(r.h)}</p><p>${md(r.p)}</p><div class="ex">${r.ex.map(x=>`<span>${esc(x)}</span>`).join('')}</div>${FIG[r.k]?`<figure>${FIG[r.k]}</figure>`:''}${r.tip?`<div class="trap"><b>Watch out</b>${esc(r.tip)}</div>`:''}</div>`,'<button class="btn">Test me</button>');$('.pf .btn').onclick=next},
 scene(c){const s=c.l.scene;frame(`<div class="scene"><p class="big" style="margin:0">${esc(s.title)}</p>${s.text.split('\n').map(p=>`<p>${md(p)}</p>`).join('')}</div>`,'<button class="btn">What does it tell you?</button>');
  $('.pf .btn').onclick=()=>{clockTime();frame(`<p class="ask">Read between the lines.</p><p class="q">${esc(s.q[0])}</p>${optHTML(shuf(s.q[1]))}`);choice(0,s.q[1][0],ok=>{P.pts+=20;ok?(P.ok++,snd.ok(3)):(P.bad++,snd.bad());
   const f=document.createElement('div');f.className='pf';f.innerHTML=`<p class="why" id="res" role="status" style="margin-bottom:12px"><strong style="color:var(--${ok?'ok':'bad'})">${ok?'Right.':'Not this time.'}</strong>${ok?'':' '+esc(s.q[1][0])}</p><button class="btn" aria-describedby="res">See the clue</button>`;PL.append(f);const b=f.querySelector('.btn');b.focus({preventScroll:true});
   b.onclick=()=>{if(!S.clues.includes(c.l.id))S.clues.push(c.l.id);save();frame(`<p class="ask">New clue in your case file</p><p class="q reveal" style="font-size:26px">${esc(s.clue)}</p>`,'<button class="btn">Got it</button>');$('.pf .btn').onclick=next}})}},
 write(c){const l=LES[c.l],k=c.l+'.'+c.n;let p=l.write[c.n];const old=S.write[k],ask=+(p.match(/(\d+)(?: to \d+)? words/)||[])[1]||0,min=ask?Math.ceil(ask*.6):25;
  frame(`<p class="ask">${c.l} ${esc(l.name)}</p><p class="q">${esc(p)}</p><textarea class="in" aria-label="Your text" placeholder="Write here">${old?esc(old.x):''}</textarea><p class="hint" id="wc"></p><details style="margin-top:10px"><summary>Words you could use</summary><p class="note" style="margin-top:6px">${pick(D.vocab.filter(v=>v.l===c.l),14).map(v=>esc(v.t)).join(', ')}</p></details><button class="link">Give me the other task</button>`,'<button class="btn">Save and check it</button>');
  const t=$('textarea'),wc=()=>{$('#wc').textContent=(t.value.trim().match(/\S+/g)||[]).length+' words'};t.oninput=wc;wc();
  $('.pb .link').onclick=()=>{c.n=1-c.n;C.write(c)};
  $('.pf .btn').onclick=()=>{const n=(t.value.trim().match(/\S+/g)||[]).length;if(n<min)return toast('A bit more: at least '+min+' words.');if(new Set(t.value.toLowerCase().match(/[a-z’']+/g)||[]).size<min/3)return toast('Use more different words.');const low=' '+forms(t.value)[0]+' ',used=D.vocab.filter(v=>v.l===c.l&&[fits(v),term(v)].some(x=>low.includes(' '+forms(x)[0]+' '))).map(v=>v.t);S.write[k]={p,x:t.value.trim(),d:day()};if(!old)P.pts+=60;P.ok++;clockTime();save();
   frame(`<p class="big">Now be your own editor</p><div class="rule"><p>Read your text aloud once. Then check:</p></div><ul style="font-size:18px;line-height:1.6;margin-top:10px;padding-left:20px"><li>Is every item the task asks for there?</li><li>Does every sentence have a subject?</li><li>Are the tenses consistent?</li><li>Could you swap two plain words for new ones from this lesson?</li></ul><p style="margin-top:14px">${used.length?`You used <strong>${used.length}</strong> ${used.length===1?'word or phrase':'words or phrases'} from this lesson: ${used.map(esc).join(', ')}.`:'You haven’t used any words from this lesson yet.'}${used.length<3?' Try to work in a couple more.':''}</p><details style="margin-top:12px"><summary>Read a possible answer</summary><p style="font:400 18px/1.55 var(--serif);margin-top:8px">${esc(l.model[c.n])}</p></details>`,'<button class="btn">Done</button><button class="btn ghost">Copy it for correction</button>');
   $('.pf .btn').onclick=next;$('.pf .ghost').onclick=()=>copy(ASK+'Task: '+p+'\n'+S.write[k].x,'Copied. Tip: wait and send several texts at once.')}},
 field(c){const f=U(c.u).field[c.d];frame(`<p class="big">${esc(f[0])}</p><p style="font-size:20px;line-height:1.5;margin-top:16px">${esc(f[1])}</p><p class="note" style="margin-top:16px">About ${f[2]} minutes, with your coursebook and a pen. It’s optional: the day closes without it. Put the phone down and come back when you’ve finished.</p>`,'<button class="btn">I’ve done it</button><button class="btn ghost">Skip this task</button>');
  $('.pf .btn').onclick=()=>{P.mark=Date.now();S.mins[day()]=(S.mins[day()]||0)+f[2]*60;P.pts+=20;P.ok++;P.i++;finish()};$('.pf .ghost').onclick=()=>{if(P.r.key!=='free')S.done[P.r.key]=3;quit()}}};
function glueTok(s){const o=[];let h=false;s.replace(/ \[’/g,'[’').split(/\s+/).forEach(w=>{let x=h;if(w.includes('[')){h=true;x=true}const end=/\]/.test(w);o.push({t:w.replace(/[\[\]]/g,''),h:x});if(end)h=false});return o}
function tileGame(c,ask,body,tiles,need,test,right,why,cls){let sel=[];frame(`<p class="ask">${ask}</p>${body}<div class="slots" aria-label="Your answer"></div><div class="tiles">${tiles.map(t=>`<button class="tile ${cls}" data-j="${t.j}">${esc(t.t)}</button>`).join('')}</div>`,'<button class="btn" disabled>Check</button>');
 const sl=$('.slots'),tl=$('.tiles'),bt=$('.pf .btn');const upd=()=>{sl.innerHTML=sel.map(j=>`<button class="tile ${cls}" data-j="${j}">${esc(tiles.find(t=>t.j===j).t)}</button>`).join('');[...tl.children].forEach(b=>b.classList.toggle('used',sel.includes(+b.dataset.j)));bt.disabled=sel.length!==need};
 tl.onclick=e=>{const b=e.target.closest('.tile');if(b&&sel.length<need){sel.push(+b.dataset.j);snd.tick();upd()}};sl.onclick=e=>{const b=e.target.closest('.tile');if(b){sel=sel.filter(j=>j!==+b.dataset.j);upd()}};
 bt.onclick=()=>{const a=sel.map(j=>tiles.find(t=>t.j===j).t),ok=test(a);[tl,sl].forEach(x=>x.onclick=null);done(ok,c,{given:ok?'':a.join(cls?'':' '),right,why})}}
/* ---------- the class: a key for each person, who is online and the rankings (Firebase, over plain requests) ---------- */
const FB={"key": "AIzaSyB6yEgQB1YhZAz6U6d-7BfYBhFKOgpEY6g", "db": "https://the-last-word-1c333-default-rtdb.europe-west1.firebasedatabase.app", "auth": "https://identitytoolkit.googleapis.com/v1", "tok": "https://securetoken.googleapis.com/v1"},CK='lastword.class',AV=['owl','cat','rabbit','lion','frog','turtle','fish','pig','snake','unicorn','dragon','see-no-evil-monkey','honeybee','mouse','baby-chick','snail','spider','lady-beetle'];
let me=null,tok='',tokT=0,tokP=null,ppl={},seen={},cls=null,off=0,es=[],esN=0,cbusy=0,cstat='off',cAt='',roll=null,cat='wp';
try{me=JSON.parse(localStorage.getItem(CK)||'null')}catch(e){}
const online=()=>!!(FB&&me),keepMe=()=>{try{me?localStorage.setItem(CK,JSON.stringify(me)):localStorage.removeItem(CK);if(me)delete me.bad}catch(e){if(me)me.bad=1}};
const cleanKey=k=>String(k).toUpperCase().replace(/[^A-Z0-9]/g,''),showKey=k=>k.match(/.{4}/g).join('-'),mail=k=>k.slice(0,6).toLowerCase()+'@lastword.example';
const newKey=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(x=>'23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[x%32]).join('');
const oops=c=>Object.assign(new Error(c),{c});
async function idp(m,body){let r;try{r=await fetch(FB.auth+'/accounts:'+m+'?key='+FB.key,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})}catch(e){throw oops('net')}const j=await r.json().catch(()=>({}));if(!r.ok)throw oops((j.error&&j.error.message||'').split(' ')[0]||'net');return j}
const took=(j,t,rt,x)=>{tok=t;tokT=Date.now()+(+x-120)*1000;if(me&&me.rt!==rt){me.rt=rt;keepMe()}return tok};
const signIn=k=>idp('signInWithPassword',{email:mail(k),password:k,returnSecureToken:true});
function token(force){if(tok&&!force&&Date.now()<tokT)return Promise.resolve(tok);if(tokP)return tokP;return tokP=(async()=>{try{
  if(me.rt&&!force){let r;try{r=await fetch(FB.tok+'/token?key='+FB.key,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(me.rt)})}catch(e){throw oops('net')}if(r.ok){const j=await r.json();return took(j,j.id_token,j.refresh_token,j.expires_in)}}
  const j=await signIn(me.key);return took(j,j.idToken,j.refreshToken,j.expiresIn)}finally{tokP=null}})()}
async function db(path,method,body,t,again){const a=t||await token(again);let r;const b=body===undefined?undefined:JSON.stringify(body);try{r=await fetch(FB.db+path+'.json?auth='+a+(method==='PUT'&&/^\/(saves|players)/.test(path)?'&print=silent':''),{method:method||'GET',cache:'no-store',body:b,keepalive:!!b&&b.length<50000})}catch(e){throw oops('net')}
 if(r.status===401||r.status===403){if(t||again)throw oops('denied');return db(path,method,body,t,1)}if(!r.ok)throw oops(r.status===400?'bad':'net');return r.status===204?null:r.json()}
const SV={'.sv':'timestamp'};
/* what the others can see: a name, a drawing and numbers. Never the answers nor the texts */
const monday=()=>{const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);return iso(d)};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const back=n=>{const d=new Date();d.setDate(d.getDate()-n);return iso(d)};
function streak(){let n=0,i=S.mins[day()]?0:1;const from=i;while(S.mins[back(i)]){n++;i++}return[n,n?back(from):'']}
const weekN=()=>{const w=monday();return[...D.kps,...D.vocab].filter(k=>evid(k.id)>0&&S.kp[k.id].l>=w).length};
function card(){const all=[...D.kps,...D.vocab].map(k=>k.id),[sk,sd]=streak(),o={n:me.n,a:me.a,p:pct(all),pt:S.pts,pr:provedN(),ms:all.filter(i=>box(i)>=3).length,le:S.letters.length,ch:S.clues.length,sk,sd,wk:monday(),wp:S.wk&&S.wk.w===monday()?S.wk.v:0,wn:weekN(),u:{},t:{},b:{},g:{}};
 D.units.forEach(u=>{o.u['u'+u.n]=pct(idsOf(u.n));if(S.tests[u.n])o.t['u'+u.n]=S.tests[u.n].b;if(S.boss[u.n])o.b['u'+u.n]=S.boss[u.n]});if(S.tests.all)o.t.all=S.tests.all.b;for(const k in S.best)if(GAMES.includes(k))o.g[k]=Math.min(5000,S.best[k]);if(me.q)o.q=1;return o}
const GAMES=['blitz','pairs','ears','gaps','red','build','sort','trans','meet','cipher','sprint','bets','rules','review','weak'];
/* the saved copy goes without the texts you write: those stay on the phone */
const lean=s=>{const w={};for(const k in s.write)w[k]=Object.assign({},s.write[k],{x:''});return Object.assign({},s,{write:w})};
async function csync(){if(!online()||cbusy)return cstat;cbusy=1;const was=cstat;
 try{if(me.half){await db('/members/'+me.uid,'PUT',{code:me.code,at:SV});delete me.half;keepMe()}const raw=await db('/saves/'+me.uid),rem=raw?JSON.parse(raw):null;if(rem&&rem.v===1){const m=join(S,old(rem));if(sorted(m)!==sorted(S)){S=m;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(!P)calm()}}
  const out=lean(S);if(!rem||sorted(rem)!==sorted(out))await db('/saves/'+me.uid,'PUT',JSON.stringify(out));
  const c=card(),j=sorted(c);if(j!==me.sent||!ppl[me.uid]){await db('/players/'+me.uid,'PUT',c);me.sent=j;keepMe()}cstat='ok';await quest();cAt=new Date().toTimeString().slice(0,5)
 }catch(e){if(e.c==='denied'){let m=1;try{m=await db('/members/'+me.uid)}catch(x){}cstat=m?'wait':'out'}else cstat='wait'}finally{cbusy=0}
 if(!P&&was!==cstat&&(tab==='progress'||tab==='class'))calm();return cstat}
async function beat(){if(!online()||document.hidden||cstat==='out')return;try{const t=await db('/seen/'+me.uid,'PUT',SV);if(typeof t==='number'){off=t-Date.now();seen[me.uid]=t}}catch(e){}}
const clock=()=>Date.now()+off,isOn=u=>seen[u]&&clock()-seen[u]<100000;
/* live lists, only while the class is on screen */
function hush(){es.forEach(e=>e.close());es=[];esN++}
async function listen(){hush();if(!online()||tab!=='class'||document.hidden||cstat==='out')return;const n=esN;let t;try{t=await token()}catch(e){return setTimeout(()=>n===esN&&listen(),8000)}if(n!==esN)return;
 [['/players',x=>{ppl=x||{}},()=>ppl],['/seen',x=>{seen=x||{}},()=>seen]].forEach(([p,set,get])=>{const e=new EventSource(FB.db+p+'.json?auth='+t),on=(ev,patch)=>{const d=JSON.parse(ev.data);if(!d)return;const path=d.path.split('/').filter(Boolean);
   if(!path.length&&!patch)set(d.data);else{let o=get();for(const k of patch?path:path.slice(0,-1))o=o[k]=o[k]||{};if(patch)Object.entries(d.data||{}).forEach(([k,v])=>v===null?delete o[k]:o[k]=v);else{const k=path[path.length-1];d.data===null?delete o[k]:o[k]=d.data}}fillClass()};
  e.addEventListener('put',ev=>on(ev));e.addEventListener('patch',ev=>on(ev,1));const again=()=>{if(n===esN){hush();tokT=0;const m=esN;setTimeout(()=>m===esN&&listen(),4000)}};e.addEventListener('auth_revoked',again);e.addEventListener('cancel',again);e.onerror=()=>{if(e.readyState===2)again()};es.push(e)});
 try{cls={name:await db('/class/name'),owner:await db('/class/owner')};if(n!==esN)return;const h=$('#cname');if(h)h.textContent=cls.name||'Class';if(cls.owner===me.uid){me.own=1;const c=await db('/class/code');if(n!==esN)return;const f=$('#cf');if(c&&c!==me.code){me.code=c;if(f&&!typing())f.code.value=f.code.defaultValue=c}keepMe();if(!$('#boss')&&tab==='class')calm()}}catch(e){}}
/* ---------- the class case: a goal for everybody, and nudges ---------- */
const TIN=[["Grandfather would hide a slip like this one every morning, and whoever found it got the first slice of toast. This is the oldest. I’d been looking for twenty minutes when I noticed Ada staring at the washing line.", "I get wetter the more I dry. What am I?", "A towel"], ["The cook was always complaining about this one. We’d left it on her chopping board so as to make her laugh. She didn’t.", "Take off my coat and you’re the one who’ll cry. What am I?", "An onion"], ["We spent just one Christmas with Grandfather. It had been snowing since dawn, and Ada had only one of these. She claimed that the other had run away.", "I’ve got four fingers and a thumb, but not a drop of blood. What am I?", "A glove"], ["Ada shouted the answer down the well by accident. Grandfather laughed so much that he had to sit down.", "I always have the last word, yet I never start a conversation. What am I?", "An echo"], ["I begged him to tell us the answer. “I’ll tell you tomorrow,” he said. It took us a week to realize that he already had.", "I’m always on my way, but I never get here. What am I?", "Tomorrow"], ["We’d dug one in the garden, despite having been told not to. The slip was at the bottom.", "The more you take away from me, the bigger I get. What am I?", "A hole"], ["This one came by post, which was a clue in itself. It’s the only slip with a stamp on.", "I begin and end with the same letter, and I usually have only one inside. What am I?", "An envelope"], ["Grandfather wrote this the summer the neighbours stopped speaking to each other. He’s said to have known why, but he never told anyone.", "I grow every time I’m passed on, and nobody admits to starting me. What am I?", "A rumour"]];
let goals={},nudges={},openN='',qs='',whoO=0;
const sumN=()=>Object.values(ppl).reduce((t,p)=>t+(p&&p.wk===monday()&&+p.wn||0),0),goal=()=>goals[monday()],opened=()=>Math.min(TIN.length,Math.max(S.tin||0,Object.values(goals).filter(g=>g&&g.d).length));
async function quest(){const w=monday();try{const[g,p,n]=await Promise.all([db('/goal'),db('/players'),db('/nudge/'+me.uid)]);goals=g||{};ppl=p||ppl;nudges=n||{};
  /* 30 for each of you who has played this week; it can grow until Wednesday, or all through the very first week */
  const k=Object.values(ppl).filter(x=>x&&x.wk===w&&+x.wn>0).length,want=Math.min(900,30*k),d=new Date().getDay(),grow=d>0&&d<4||Object.keys(goals).length===1,had=goals[w];
  if(k>=3&&(!had||!had.d&&grow&&want>had.n))try{goals[w]=await db('/goal/'+w,'PUT',{n:want})}catch(e){goals=await db('/goal')||{}}
  const q=goals[w];if(q&&!q.d&&sumN()>=q.n){try{goals[w]=await db('/goal/'+w,'PUT',{n:q.n,d:SV})}catch(e){}}
  const t=opened();if(t>(S.tin||0)){const first=S.tin!=null;S.tin=t;save();if(first&&!P)toast('Your class did it. A new slip is open in the Case file.')}
  const z=[!!goal(),opened(),news().map(x=>x[0]+x[1].at)]+'';if(!P&&z!==qs&&(tab==='today'||tab==='case'))calm();else fillGoal();qs=z}catch(e){if(e.c==='denied'){let m=1;try{m=await db('/members/'+me.uid)}catch(x){}if(!m)throw e}}}
const news=()=>Object.entries(nudges).filter(([u,x])=>x&&x.at>(S.ns||0)&&x.at>clock()-6048e5&&ppl[u]).sort((a,b)=>b[1].at-a[1].at);
const canN=u=>u!==me.uid&&!(ppl[u]&&ppl[u].q)&&!((me.nt||{})[u]>clock()-648e5);
const NW={w:'Well done!',y:'Your turn!'};
async function nudge(u,k){try{const x=await db('/nudge/'+u+'/'+me.uid,'PUT',{k,at:SV});me.nt=Object.assign({},me.nt,{[u]:x.at||clock()});keepMe();toast('Sent to '+ppl[u].n+'.')}catch(e){if(e.c==='denied'){me.nt=Object.assign({},me.nt,{[u]:clock()});keepMe();toast('Not now. One nudge a day for each classmate.')}else toast(emsg(e))}openN='';fillClass()}
function goalHTML(){const g=goal();if(!g)return cstat==='ok'&&!opened()?`<div class="box" id="goal"><p><strong>This week’s class case</strong></p><p class="note">A goal for the whole class. It starts when three of you have played.</p></div>`:'';const n=sumN(),mine=weekN();return`<div class="box" id="goal"><p><strong>This week’s class case</strong></p><p>${g.d?`<strong style="color:var(--ok)">Your class did it.</strong> ${n} right so far.`:`${n} of ${g.n} right answers`}</p><div class="bar" style="margin-top:8px"><i style="width:${g.d?100:Math.min(100,n/g.n*100)}%"></i></div><p class="note" style="margin-top:8px">You: ${mine}. Every word or rule you get right this week counts once.${g.d?' The next case starts on Monday.':' Reach the goal together and a new slip opens.'}</p><div class="two">${g.d?'':'<button class="btn small ghost" data-act="tell">Tell the group</button>'}${opened()?'<button class="btn small ghost" data-act="tin">Open the biscuit tin</button>':''}</div></div>`}
function newsHTML(){const l=news();if(!l.length)return'';return`<div class="box" id="news">${l.slice(0,4).map(([u,x])=>`<p class="nw">${face(ppl[u].a)}<span><strong>${esc(ppl[u].n)}</strong> says: ${NW[x.k]||NW.w}</span></p>`).join('')}${l.length>4?`<p class="note">And ${l.length-4} more.</p>`:''}<div class="two">${l.some(([u])=>canN(u))?'<button class="btn small ghost" data-act="nback">Say “Well done!” back</button>':''}<button class="btn small ghost" data-act="nok">OK</button></div></div>`}
function fillGoal(){const g=$('#goal'),h=goalHTML();if(g&&!P&&g._h!==h){g.outerHTML=h;const n=$('#goal');if(n)n._h=h}}
const tinHTML=()=>{const k=online()||S.tin?opened():0;if(!online()&&!k)return'';return`<h2 class="h" id="tin">Grandfather’s biscuit tin</h2><p class="note">Iris has posted your class a tin with eight of Grandfather’s slips. One opens each week that you reach the class goal together. ${k} of 8 open.</p>${TIN.slice(0,k).map((x,i)=>`<div class="clue"><b>${i+1}</b> ${esc(x[0])}<p style="margin-top:8px"><i>${esc(x[1])}</i></p><details><summary>Show the answer</summary><p>${esc(x[2])}.</p></details></div>`).join('')}${k===8?'<div class="typed">Take the first letter of each answer, without a or an, and put them together. That’s Grandfather’s last word, and it was for all of us.<details><summary>Show the word</summary><p>TOGETHER</p></details></div>':''}`};
/* a trial, only for the person who runs the class: can this phone receive notices? */
async function trial(){const o=$('#tr'),say=t=>{o.textContent=t};if(!('Notification'in window)||!REG||!('pushManager'in REG))return say('No: this phone or browser doesn’t offer notifications to the app. Open it from its icon and try again.');
 const p=await Notification.requestPermission();if(p!=='granted')return say('Permission not given, so nothing can be sent. Result: '+p+'.');
 try{const k='BJtPVR7c2y5GjIzA2c_2NbD5GEtLsURUiIXAy7AakyTrDfZ0eeG9SZr8x1DRwffLuMe0zhTIjMUskXRMXWFhg5I',b=atob(k.replace(/-/g,'+').replace(/_/g,'/')),s=await REG.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(b,c=>c.charCodeAt(0))});const h=new URL(s.endpoint).host;await s.unsubscribe();await REG.showNotification('The Last Word',{body:'This is what a notification would look like.',icon:'icon-192.png'});say('Yes: this phone accepts notifications ('+h+'). You should have just seen one.')}catch(e){say('Not possible: '+(e.name||'')+' '+(e.message||''))}}
/* ---------- rankings ---------- */
const fresh7=p=>p.sd&&p.sd>=back(1)?p.sk:0;
const CATS=[['Overall',[['p','Progress in the course',p=>p.p,'%'],['pt','Points',p=>p.pt,''],['wp','Points this week',p=>p.wk===monday()?p.wp:0,''],['pr','Words and rules proved',p=>p.pr,''],['ms','Words and rules mastered',p=>p.ms,''],['sk','Days in a row',fresh7,''],['le','Letters won',p=>p.le,' of 5'],['ch','Chapters read',p=>p.ch,' of 10']]],
 ['Games, best round',GAMES.map(g=>['g.'+g,R[g].t,p=>p.g&&p.g[g],' pts'])],
 ['Tests, best result',[...D.units.map(u=>['t.u'+u.n,'Unit '+u.n+' test',p=>p.t&&p.t['u'+u.n],'%']),['t.all','Course test',p=>p.t&&p.t.all,'%']]],
 ['Interrogations, best result',D.units.map(u=>['b.u'+u.n,title({t:'boss',a:''+u.n}).replace('Interrogation: ',''),p=>p.b&&p.b['u'+u.n],'%'])],
 ['Progress by unit',D.units.map(u=>['u.u'+u.n,'Unit '+u.n,p=>p.u&&p.u['u'+u.n],'%'])]];
const CAT={};CATS.forEach(g=>g[1].forEach(c=>CAT[c[0]]=c));
function rankBy(id){const f=CAT[id][2],a=Object.entries(ppl).filter(([,p])=>p&&p.n).map(([u,p])=>({u,p,v:+f(p)||0})).sort((x,y)=>y.v-x.v||String(x.p.n).localeCompare(y.p.n));a.forEach((x,i)=>x.r=!x.v?0:i&&a[i-1].v===x.v?a[i-1].r:i+1);return a}
const face=a=>`<svg class="face" viewBox="0 0 32 32" aria-hidden="true">${PICS[AV.includes(a)?a:'owl']}</svg>`;
function ago(u){const t=seen[u];if(!t)return'not seen yet';const m=Math.max(1,Math.round((clock()-t)/6e4));return m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)===1?'yesterday':Math.round(m/1440)+' days ago'}
function row(u,p,st){const no=u===me.uid||p.q,x=openN===u;return`<li class="${x?'opn':''}">${face(p.a)}<span>${esc(p.n)}${u===me.uid?' (you)':''}</span>${st}${no?'':canN(u)?`<button class="say" data-n="${esc(u)}" aria-expanded="${x}">Nudge</button>`:'<span class="note">Sent</span>'}${x?`<div class="two"><button class="btn small ghost" data-nk="w">Well done!</button><button class="btn small ghost" data-nk="y">Your turn!</button></div>`:''}</li>`}
const put=(e,h)=>{if(e&&e._h!==h){e._h=h;e.innerHTML=h}};
function fillClass(){if(tab!=='class'||P||!$('#who'))return;fillGoal();const L=Object.entries(ppl).filter(([,p])=>p&&p.n),on=L.filter(([u])=>isOn(u)).sort((a,b)=>a[1].n.localeCompare(b[1].n)),rest=L.filter(([u])=>!isOn(u)).sort((a,b)=>(seen[b[0]]||0)-(seen[a[0]]||0));
 $('#count').textContent=L.length?`${on.length} online of ${L.length}`:'';
 put($('#who'),L.length?`<ul class="people">${on.map(([u,p])=>row(u,p,'<b class="on">Online</b>')).join('')}</ul>${rest.length?`<details${whoO?' open':''}><summary>${rest.length} not connected</summary><ul class="people">${rest.map(([u,p])=>row(u,p,`<span class="note">${ago(u)}</span>`)).join('')}</ul></details>`:''}`:`<p class="note">${cstat==='wait'?'Waiting for a connection…':'Loading…'}</p>`);
 const a=rankBy(cat),c=CAT[cat],val=x=>x.v?x.v.toLocaleString('en-GB')+c[3]:'none yet';
 put($('#rank'),a.map(x=>`<li class="${x.u===me.uid?'mine':''}"><b class="pos">${x.r||''}</b>${face(x.p.a)}<span>${esc(x.p.n)}${x.u===me.uid?' (you)':''}</span><span class="val">${val(x)}</span></li>`).join(''));
 put($('#best'),CATS.map(g=>{const rows=g[1].map(k=>{const w=rankBy(k[0]).filter(x=>x.r===1);return w.length?`<button class="row champ" data-cat="${k[0]}"><span>${esc(k[1])}</span><span class="val">${w[0].v.toLocaleString('en-GB')+k[3]}</span><span class="note">${w.slice(0,2).map(x=>esc(x.p.n)).join(' and ')}${w.length>2?` and ${w.length-2} more`:''}</span></button>`:''}).join('');return rows?`<h3 class="h" style="font-size:20px">${g[0]}</h3>${rows}`:''}).join('')||(L.length?'<p class="note">Nobody has played yet.</p>':'<p class="note">You’ll see it when you’re online.</p>'))}
const EMSG={net:'There’s no connection. Try again when you’re online.',denied:'That class code isn’t right. Check it and try again.',EMAIL_NOT_FOUND:'That key doesn’t exist. Check it letter by letter.',INVALID_PASSWORD:'That key doesn’t exist. Check it letter by letter.',INVALID_LOGIN_CREDENTIALS:'That key doesn’t exist. Check it letter by letter.',TOO_MANY_ATTEMPTS_TRY_LATER:'Too many attempts. Wait a few minutes.',out:'That key no longer belongs to this class.'};
const emsg=e=>EMSG[e.c]||'Something went wrong. Try again in a moment.';
const facesHTML=sel=>`<div class="faces" role="radiogroup" aria-label="Your drawing">${AV.map(a=>`<label><input type="radio" name="a" value="${a}" ${a===sel?'checked':''}><span>${face(a)}<span class="sronly">${a.replace(/-/g,' ')}</span></span></label>`).join('')}</div>`,anyAV=()=>AV[Math.random()*AV.length|0];
function vClass(){const ins=installHTML();
 if(!me){$('#view').innerHTML=`<div class="top"><h1>Class</h1></div><p>Study with your class: see who’s online, compare scores and keep your progress safe with a key of your own.</p>
 ${ins?'<div style="height:14px"></div>'+ins:''}${isIOS&&ins?'<details><summary>I can’t install it: join here anyway</summary>':''}<form id="jf"><h2 class="h">Join with a class code</h2><label class="fl">Class code<input class="in" name="code" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="16" required></label><label class="fl">Your name in the class<input class="in" name="n" autocomplete="nickname" maxlength="20" required></label><p class="note" style="margin-top:6px">A nickname is fine. No surname needed.</p>
 <p class="fl">Your drawing</p>${facesHTML(anyAV())}
 <p class="note" style="margin-top:14px">Everyone in the class will see your name, your drawing, your scores and when you were last connected. Nobody in the class sees your answers. The person who runs the class could open your saved progress, but not the texts you write, which aren’t uploaded. Your data is kept in Google Firebase (the database in Belgium, the sign-in in the United States) until you leave or the class is closed. You can leave and delete it whenever you like.</p><button class="btn" style="margin-top:14px">Join the class</button></form>${isIOS&&ins?'</details>':''}
 <details style="margin-top:22px"><summary>I already have a key</summary><form id="hk"><label class="fl">Your key<input class="in" name="k" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX" required></label><button class="btn" style="margin-top:12px">Carry on with my key</button></form></details>
 ${NEWC?`<details style="margin-top:14px"><summary>Start a new class</summary><form id="nf"><p class="note">Only the first person can do this. You’ll choose the code and be able to remove people.</p><label class="fl">Class name<input class="in" name="cn" maxlength="40" required></label><label class="fl">Class code, 4 to 16 letters or numbers<input class="in" name="code" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="16" required></label><label class="fl">Your name in the class<input class="in" name="n" maxlength="20" required></label><button class="btn" style="margin-top:12px">Start the class</button></form></details>`:''}`;
  const go=(f,job)=>{$(f).onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('.btn');if(b.disabled)return;const x=Object.fromEntries(new FormData(e.target));b.disabled=true;toast('One moment…');try{await job(x)}catch(z){toast(emsg(z));b.disabled=false}}};
  go('#jf',x=>enter(x));if(NEWC)go('#nf',x=>enter(x,x.cn));go('#hk',x=>resume(x.k));return}
 if(cstat==='out'){$('#view').innerHTML=`<div class="top"><h1>Class</h1></div><p>You’re no longer in this class. Your progress is still on this phone.</p><button class="btn" style="margin-top:16px" data-act="forget">Join a class</button>`;return}
 const own=cls&&cls.owner===me.uid;
 $('#view').innerHTML=`<div class="top"><h1 id="cname">${esc(cls&&cls.name||'Class')}</h1><span id="count"></span></div>
 ${isIOS&&!standalone()?ins:''}${keyHTML()}${goalHTML()}<div id="who"></div>
 <h2 class="h">Ranking</h2><label class="sronly" for="cat">Category</label><select id="cat">${CATS.map(g=>`<optgroup label="${g[0]}">${g[1].map(c=>`<option value="${c[0]}" ${c[0]===cat?'selected':''}>${esc(c[1])}</option>`).join('')}</optgroup>`).join('')}</select><ol class="people ranked" id="rank"></ol>
 <h2 class="h">Best in each category</h2><p class="note">Tap one to see the whole ranking.</p><div id="best"></div>
 ${own?`<div id="boss"><h2 class="h">Your class</h2><p class="note">You run this class. Only you can see this part.</p><form id="cf"><label class="fl">Class code<input class="in" name="code" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="16" value="${esc(me.code||'')}"></label><button class="btn ghost" style="margin-top:12px">Change the code</button></form><details id="mem" style="margin-top:16px"><summary>Who has joined</summary><ul class="people" id="roll"></ul></details><details style="margin-top:14px"><summary>Try out notifications</summary><p class="note">Checks whether this phone could receive one notification a day. Nothing is switched on.</p><button class="btn ghost" style="margin-top:10px" data-act="trial">Try it on this phone</button><p id="tr" role="status" style="margin-top:10px"></p></details></div>`:''}
 <h2 class="h">Your key</h2><p class="key">${showKey(me.key)}</p><p class="note">Keep it safe. With it you can carry on from another phone, or get your progress back if you delete the app. Don’t share it.</p><button class="btn ghost" style="margin-top:12px" data-act="ckey">Copy my key</button><button class="btn ghost" data-act="quiet">Nudges from classmates: ${me.q?'off':'on'}</button><details style="margin-top:14px"><summary>Change my name or drawing</summary><form id="mf"><label class="fl">Your name in the class<input class="in" name="n" maxlength="20" value="${esc(me.n)}" required></label><p class="fl">Your drawing</p>${facesHTML(me.a)}<button class="btn ghost" style="margin-top:12px">Save</button></form></details>${own&&me.code?'<button class="btn ghost" style="margin-top:10px" data-act="invite">Invite a classmate</button>':''}
 ${own?'<p class="note" style="margin-top:10px">You run this class, so you can’t leave it.</p>':'<button class="link" data-act="leave" style="color:var(--bad);display:block;margin-top:10px">Leave the class and delete my data</button>'}`;
 $('#mf').onsubmit=async e=>{e.preventDefault();const n=e.target.n.value.trim().replace(/\s+/g,' ').slice(0,20),a=e.target.a.value;if(!n)return toast(EMSG.name);me.n=n;me.a=a||me.a;delete me.dup;keepMe();e.target.n.defaultValue=e.target.n.value=n;const c=await csync();calm();toast(c==='ok'?'Changed.':'Changed here. The class will see it when you’re online.')};
 $('#who').addEventListener('toggle',e=>{if(e.target.tagName==='DETAILS')whoO=e.target.open},true);
 $('#who').onclick=e=>{const a=e.target.closest('[data-n]'),b=e.target.closest('[data-nk]');if(a){openN=openN===a.dataset.n?'':a.dataset.n;fillClass()}else if(b){b.disabled=true;nudge(openN,b.dataset.nk)}};
 $('#cat').onchange=e=>{cat=e.target.value;fillClass()};$('#best').onclick=e=>{const b=e.target.closest('[data-cat]');if(b){cat=b.dataset.cat;$('#cat').value=cat;fillClass();$('#cat').scrollIntoView({block:'center'})}};
 if(own){$('#cf').onsubmit=async e=>{e.preventDefault();const c=cleanKey(e.target.code.value);if(!/^[A-Z0-9]{4,16}$/.test(c))return toast('Use 4 to 16 letters or numbers.');if(c===me.code)return toast('That’s already the code.');if(!sure(e.target.querySelector('.btn'),'Tap again: the old code will stop working'))return;try{await db('/class/code','PUT',c);me.code=c;keepMe();e.target.code.defaultValue=e.target.code.value=c;toast('The new code is '+c+'.')}catch(z){toast(emsg(z))}};
  $('#mem').ontoggle=async e=>{if(!e.target.open)return;try{roll=await db('/members')||{};members()}catch(z){toast(emsg(z))}}}
 fillClass()}
function members(){const r=$('#roll');if(!r)return;r.innerHTML=Object.entries(roll||{}).sort((a,b)=>a[1].at-b[1].at).map(([u,m])=>{const p=ppl[u]||{n:'(no name)'};return`<li>${face(p.a)}<span>${esc(p.n)}<br><span class="note">Joined ${iso(new Date(m.at))}. ${p.pt||0} points. ${isOn(u)?'Online':'Last seen '+ago(u)}</span></span>${u===me.uid?'':`<button class="link" data-out="${esc(u)}" style="color:var(--bad)">Remove</button>`}</li>`}).join('');
 r.onclick=async e=>{const b=e.target.closest('[data-out]');if(!b)return;const u=b.dataset.out;if(!sure(b,`Remove ${(ppl[u]||{}).n||'them'} and delete their online progress? Tap again`))return;try{await db('/out/'+u,'PUT',true);for(const k of['members','players','seen','saves'])await db('/'+k+'/'+u,'DELETE');await db('/nudge/'+u,'DELETE');for(const o in roll)if(o!==u)await db('/nudge/'+o+'/'+u,'DELETE');delete roll[u];delete ppl[u];members();fillClass();toast('Removed. Change the code if you don’t want them to come back.')}catch(z){toast(emsg(z))}}}
async function enter(x,cn){const n=x.n.trim().replace(/\s+/g,' ').slice(0,20),code=cleanKey(x.code);if(!n)return Promise.reject(oops('name'));if(!/^[A-Z0-9]{4,16}$/.test(code))throw oops('denied');let j,k;for(let i=0;!j;i++){k=newKey();try{j=await idp('signUp',{email:mail(k),password:k,returnSecureToken:true})}catch(e){if(e.c!=='EMAIL_EXISTS'||i>3)throw e}}
 let made=0;try{if(cn){await db('/class','PUT',{name:cn.trim().slice(0,40),code,owner:j.localId},j.idToken).catch(e=>{throw e.c==='denied'?oops('taken'):e});made=1}await db('/members/'+j.localId,'PUT',{code,at:SV},j.idToken)}catch(e){if(!made){idp('delete',{idToken:j.idToken}).catch(()=>{});throw e}}
 me={key:k,uid:j.localId,rt:j.refreshToken,code,n,a:x.a||anyAV(),ks:0};if(cn)me.own=1;if(made)me.half=1;took(j,j.idToken,j.refreshToken,j.expiresIn);await arrive('You’re in.')}
EMSG.taken='This class already exists. Join it with its code.';EMSG.name='Write the name the others will see.';
async function resume(v){const k=(cleanKey(v).match(/[A-Z0-9]{12}$/)||[''])[0];if(!k)throw oops('INVALID_PASSWORD');const j=await signIn(k),m=await db('/members/'+j.localId,'GET',undefined,j.idToken);if(!m)throw oops('out');const p=await db('/players/'+j.localId,'GET',undefined,j.idToken).catch(()=>null)||{};
 me={key:k,uid:j.localId,rt:j.refreshToken,code:m.code,n:p.n||'Reader',a:p.a||AV[0],q:p.q||0};took(j,j.idToken,j.refreshToken,j.expiresIn);await arrive('Welcome back. Your progress is here.')}
async function arrive(msg){keepMe();cstat='off';cls=null;ppl={};seen={};await beat();await csync();if(me.ks===0&&Object.entries(ppl).some(([u,p])=>u!==me.uid&&p&&String(p.n).toLowerCase()===me.n.toLowerCase())){me.dup=1;keepMe()}if(cstat==='ok')toast(msg);tab='class';draw();listen();scrollTo(0,0)}
async function leave(){const u=me.uid;await db('/nudge/'+u,'DELETE').catch(()=>{});for(const o in ppl)if(o!==u&&(me.nt||{})[o])await db('/nudge/'+o+'/'+u,'DELETE').catch(()=>{});for(const k of['players','seen','saves','members'])await db('/'+k+'/'+u,'DELETE');let gone=1;try{await idp('delete',{idToken:(await signIn(me.key)).idToken})}catch(e){gone=0}forget();toast(gone?'Done. Your data has been deleted. Your progress is still on this phone.':'You’ve left and your data has been deleted, but the empty sign-in couldn’t be removed. Tell the person who runs the class.')}
function forget(){hush();me=null;goals={};nudges={};tok='';tokT=0;cls=null;ppl={};seen={};roll=null;cstat='off';keepMe();draw()}
/* ---------- end of a round ---------- */
function tally(p){const w=monday(),v=Math.max(0,p.pts);S.wk=S.wk&&S.wk.w===w?{w,v:S.wk.v+v}:{w,v};if(GAMES.includes(p.r.t)&&v)S.best[p.r.t]=Math.max(S.best[p.r.t]||0,v)}
function finish(){clearInterval(P.tm);clockTime();if(P.o.test){openT=null;putT()}const p=P,o=p.o,tot=p.ok+p.bad,pc=tot?Math.round(100*p.ok/tot):100;S.pts+=Math.max(0,p.pts);let extra='',big=pc+'%',won=0,head=pc>=90?'Superb':pc>=75?'Good work':pc>=50?'Getting there':'Hard one. It’ll come back tomorrow.';
 let complete=true;
 if(o.exam){S.pre[+p.r.a]=pc;head='That’s your starting point';extra='Multiple choice only: guessing gives about 30%.'}
 if(o.boss){const s=U(p.u).suspect,win=p.bad<=p.max&&p.i>=p.cards.length,of=p.cards.length-(p.vd||0),bp=Math.round(100*p.ok/of);S.boss[p.u]=Math.max(S.boss[p.u]||0,bp);complete=win;big=p.ok+' / '+of;head=win?'“'+s.win+'”':'“'+s.lose+'”';
  if(win){snd.win();if(!S.letters.includes(p.u)){S.letters.push(p.u);p.pts+=300;S.pts+=300}extra=`<div class="letters"><div class="lt on reveal">${U(p.u).letter}</div></div>${S.letters.length===5?'You have all five letters. Open the case file.':'A letter for your case file.'}`}else extra='Go through your mistakes below, play “Weak spots” and try again today or tomorrow.'}
 if(o.test||o.boss){const t=S.tests[tkey(p.r)];if(t)t.b=Math.max(t.b||0,o.boss?Math.round(100*p.ok/(p.cards.length-(p.vd||0))):pc),t.f=1}
 if(o.test){const g=provedN()-p.p0,u=+p.r.a;head=pc>=80?'You know this':pc>=50?'More than half of it is yours':'Now you know where to look';extra=`<p>${g>0?`<strong>${g} more</strong> words and rules proved.`:'Nothing new proved this time.'}</p>`;
  if(!o.fin&&!o.quick&&pc>=80&&!S.letters.includes(u)){S.letters.push(u);extra+=`<div class="letters"><div class="lt on reveal">${U(u).letter}</div></div>${S.letters.length===5?'You have all five letters.':'A letter for your case file.'}`}
  if(o.fin)extra+=`<p>${D.units.map(x=>{const c=p.cards.filter(c=>(c.v||c.i).u===x.n);return`Unit ${x.n}: ${c.filter(c=>c.res===true).length} of ${c.length}`}).join('<br>')}</p>`}
 if(o.bet&&p.bets){const L=[[40,'Certain'],[15,'Fairly sure']].map(([n,x])=>{const c=p.bets.filter(c=>c.bet===n);return c.length?`When you said “${x}”, you were right ${c.filter(c=>c.res===true).length} ${c.length===1?'time out of 1':'times out of '+c.length}.`:''}).filter(Boolean);if(L.length)extra=`<p>${L.join('<br>')}</p>`}
 if(o.fin){const w={};p.miss.forEach(m=>{const l=m.c.i?m.c.i.l+' '+LES[m.c.i.l].gram:m.c.v.l+' vocabulary';w[l]=(w[l]||0)+1});S.fin={p:pc,d:day(),weak:Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x[0])};extra+=S.fin.weak.length?`<p>Weakest: ${S.fin.weak.map(esc).join('; ')}</p>`:''}
 if(p.r.key!=='free'&&complete)S.done[p.r.key]=1;const got=credit(),nc=nextCh(),ch=nc&&p.r.t!=='scene'&&p.w0>0&&!wait(nc);tally(p);save();both();if(!o.boss&&pc>=75)snd.win();
 const[pu,pd]=p.r.key.split('.'),nx=p.r.key!=='free'?must(plan(+pu,+pd)).find(r=>!isDone(r)):null;const solo=['scene','write','field'].includes(p.r.t);
 P={r:p.r,def:p.def,o:{},cards:[1],i:1,combo:0,mark:Date.now()};
 frame(`${solo?`<p class="big">${p.r.t==='scene'?'Clue filed':'Done'}</p>`:`<div class="score">${big}</div><p class="big" style="font-size:25px;margin-top:8px">${esc(head)}</p>`}
 <p class="note" style="margin-top:10px">${p.pts>=0?'+':''}${p.pts} points${p.best>2?`, longest run ${p.best}`:''}${p.over?`, ${p.over} counted by you`:''}</p>${online()&&goal()&&weekN()>p.wn0?`<p style="margin-top:6px"><strong>+${weekN()-p.wn0}</strong> for the class case</p>`:''}${extra?`<div style="margin-top:12px">${extra}</div>`:''}${got.length?`<div class="box"><p><strong>You’ve also proved ${got.length===1?'this round':'these rounds'}:</strong></p><ul style="margin:6px 0 0;padding-left:20px">${got.slice(0,8).map(x=>`<li>${title(x)}${/^\d[AB]/.test(x.a)?' '+x.a.slice(0,2):''} <span class="note">(Unit ${x.u}, day ${x.d})</span></li>`).join('')}${got.length>8?`<li>and ${got.length-8} more</li>`:''}</ul></div>`:''}${ch?`<div class="box"><p><strong>Chapter ${CH.indexOf(nc)+1} of the story is open.</strong> You’ll find it in the Case file.</p></div>`:''}
 ${p.miss.length?`<h2 class="h">To look at again</h2>${p.miss.map((m,mi)=>m.c.v?`<div class="entry">${pic(m.c.v,'side')}<b class="hw">${esc(m.c.v.t)}</b><p>${esc(m.c.v.d)}</p><p><i>${fullEx(m.c.v)}</i></p>${m.c.v||m.c.kp?`<button class="link" data-why="${mi}">Explain this</button>`:''}</div>`:`<div class="entry"><p>${esc(m.c.txt||m.c.w||(m.c.i&&m.c.i.t!=='e'&&m.c.i.t!=='o'?(m.c.i.p?m.c.i.p+' ':'')+m.c.i.s:'')||'')}</p>${m.c.k==='b'?`<p><b class="hw" style="font-size:18px">This sentence is ${(m.c.s?m.c.r:m.c.i.r)?'right':'wrong'}.</b></p>`:''}${m.info.right?`<p><b class="hw" style="font-size:18px">${esc(m.info.right)}</b></p>`:''}<p class="sub">${esc(m.info.why||'')}</p>${m.c.v||m.c.kp?`<button class="link" data-why="${mi}">Explain this</button>`:''}</div>`).join('')}`:''}`,
 `${p.r.t==='review'&&due().length>=10?`<button class="btn ghost" data-more>Another round of old cases (${due().length} left)</button>`:''}${nx?`<button class="btn" data-nx>Next: ${title(nx)}</button>`:''}<button class="btn ${nx?'ghost':''}" data-q>${nx?'Take a break':'Back'}</button>`,'');
 $('[data-q]').onclick=quit;PL.querySelectorAll('[data-why]').forEach(b=>b.onclick=()=>{const m=p.miss[+b.dataset.why];explain(m.c,m.info,'Back to your results')});if(nx)$('[data-nx]').onclick=()=>play(nx);const mr=$('[data-more]');if(mr)mr.onclick=()=>play({key:'free',t:'review',a:''})}
/* ---------- solving the case ---------- */
function mini(){P={r:{t:''},o:{},cards:[1],i:1,combo:0,mark:Date.now()};PL.hidden=false;PL.dataset.u=S.view;deep()}
function solve(){mini();const L=shuf(['T','R','U','T','H']).map((t,j)=>({t,j}));P.i=0;
 tileGame({k:'x'},'Five letters, one missing entry. It was torn from a page of the letter T.','',L,5,a=>a.join('')==='TRUTH','','','l');
 const b=$('.pf .btn');b.onclick=()=>{const w=[...$('.slots').children].map(x=>x.textContent).join('');if(w!=='TRUTH'){snd.bad();return toast('That isn’t in the dictionary. Try again.')}snd.win();accuse()}}
function accuse(note){mini();frame(`<p class="ask">The word is TRUTH. Now, who typed the note?</p><details><summary>Read your clues</summary>${D.units.flatMap(u=>u.lessons).filter(l=>S.clues.includes(l.id)).map(l=>`<div class="clue"><b>${l.id}</b> ${esc(l.scene.clue)}</div>`).join('')}</details>${note?`<p class="proof" style="margin-top:14px">${esc(note)}</p>`:''}${optHTML(D.units.map(u=>u.suspect.name))}`,'','');
 const why={'Miles Corrigan':'Miles was stuck on a bus while the typewriter was still warm.','Iris Penhallow':'Iris was in Lisbon, with her own key on a ribbon.','Dr Rafe Lindqvist':'Rafe was lecturing two hundred miles away, and he had given his key to someone.','Gideon Marsh':'Gideon was at the dentist’s, and he has never had a key.'};
 $('.opts').onclick=e=>{const b=e.target.closest('.opt');if(!b)return;if(b.dataset.v==='Constance Vail'){S.solved=1;if(!S.epi){S.epi=1;S.pts+=1000}save();snd.win();epilogue()}else{snd.bad();accuse('It can’t have been that person. '+why[b.dataset.v])}}}
function epilogue(){mini();const T=['Constance Vail looks at the stick in her hand, and then at the round marks on the stairs. “Never have I been so humiliated,” she says. Even now, she can’t resist an inversion.',
 'If the book had been late, two million pounds would have kept Vail Press alive. When she let herself in with Rafe’s old key this morning and found Ada’s office empty, she saw her chance: she sat down and typed a resignation. **Had she signed it “Ada P.”, she might have got away with it.**',
 'You cross the yard, climb a hundred and twelve steps and push open a small wooden door. Ada Penhallow is sitting under the biggest bell, perfectly calm, with a sandwich and the missing corner of the page.',
 '“You took your time,” she says. “I’d known for weeks that somebody wanted the book to be late. I wanted to know who, so I took the one word they couldn’t print without me and left it around in pieces. I’d rather people looked for the truth than were simply given it.”',
 'She hands it to you. It is twenty to twelve. If you run, the printers will still be there.'];
 frame(`<div class="scene"><p class="big" style="margin:0">Up in the tower</p>${T.map(p=>`<p>${md(p)}</p>`).join('')}<div class="box"><p style="margin:0"><strong>truth</strong> <em>noun</em>. What is left when you have checked every word.</p></div></div>`,'<button class="btn">Close the case</button>','');$('.pf .btn').onclick=quit}
/* ---------- start ---------- */
/* with the keyboard up: the round fills exactly what is left, in a compact layout, and the box you write in is always in view */
if(window.visualViewport){const vv=visualViewport;let full=0,wide=0;
 const see=()=>{const i=PL.querySelector('.in'),b=PL.querySelector('.pb');if(!i||!b||!PL.classList.contains('kb')||i.tagName==='TEXTAREA')return;const f=i.closest('form')||i,over=f.getBoundingClientRect().bottom+8-b.getBoundingClientRect().bottom;if(over>0)b.scrollTop+=over},
 fit=()=>{if(vv.scale>1.01)return;if(vv.width!==wide){wide=vv.width;full=0}full=Math.max(full,vv.height);PL.style.height=vv.height+'px';PL.style.top=vv.offsetTop+'px';PL.classList.toggle('kb',full-vv.height>120);see()};
 vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit);PL.addEventListener('focusin',()=>setTimeout(see,0));new MutationObserver(see).observe(PL,{childList:true,subtree:true});fit()}
new MutationObserver(()=>document.body.classList.toggle('playing',!PL.hidden)).observe(PL,{attributes:true,attributeFilter:['hidden']});
if(!S.view||S.view>5)S.view=1;credit();draw();
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(P&&P.mark)clockTime();save();both();hush()}else{if(P)P.mark=Date.now();else calm();both();beat();listen()}});
window.addEventListener('online',()=>{both();beat();listen()});both();beat();setInterval(()=>{beat();if(online()&&!P&&!document.hidden&&cstat==='ok'&&(tab==='class'||tab==='today'))quest().catch(()=>{})},45000);setInterval(fillClass,30000);
/* updates by itself: looks for a new version on opening, on coming back, on reconnecting and every half hour; never cuts a round short */
let REG=null,fresher=0,looked=0;
const VER='008f98',swap=()=>{if(!fresher||P||typing())return;try{sessionStorage.setItem('lastword.new','1')}catch(e){}save();location.reload()};
function look(force){if(!REG||!force&&Date.now()-looked<60000)return Promise.resolve();looked=Date.now();return REG.update().catch(()=>{})}
if('serviceWorker'in navigator&&/^https?:$/.test(location.protocol)){const had=!!navigator.serviceWorker.controller;
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{REG=r;looked=Date.now();return r.update()}).catch(()=>{});
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had){fresher=1;swap()}});
 window.addEventListener('online',()=>look());document.addEventListener('visibilitychange',()=>{if(!document.hidden){look();swap()}});setInterval(look,18e5)}
try{if(sessionStorage.getItem('lastword.new')){sessionStorage.removeItem('lastword.new');toast('Updated to the latest version. Your progress is still here.')}}catch(e){}
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
window.__lw={get S(){return S},set S(x){S=x;save();draw()},R,plan,play,tally,card,csync,rankBy,get me(){return me},get ppl(){return ppl},get goals(){return goals},get nudges(){return nudges},weekN,quest,dayOf,setDay,wait,nextCh,provedN,exam,interview,check,vAns,fits,term,facts,proved,credit,evid,unitProved,pct,idsOf,distract,get P(){return P},get openT(){return openT},rightN,enough,quit,carry,join,sync,due,isDone,C,D};
})();
