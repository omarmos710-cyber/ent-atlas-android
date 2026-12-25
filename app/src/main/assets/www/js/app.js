/* ---------------- STATE & SYNC ---------------- */
const KEY="ent-atlas-v1";
let S0={cards:{},read:{},stars:{},notes:{},quiz:[],days:[],t:0};
/* mark matches in plain text, then make each piece safe for display (a search for "amp" never lands inside "&amp;") */
function hlRaw(raw,re,esc){let out="",last=0;raw.replace(re,(m,...a)=>{const i=a[a.length-2];out+=esc(raw.slice(last,i))+"<mark>"+esc(m)+"</mark>";last=i+m.length;return m});return out+esc(raw.slice(last))}
/*SYNC-CORE-BEGIN  (tested by tools/test_sync.js — keep this block free of DOM and network code) */
/* progress read from a backup file, the cloud or storage is checked field by field, so a damaged copy
   cannot break the app: a field of the wrong type falls back to its empty default */
const isObj=o=>!!o&&typeof o==="object"&&!Array.isArray(o);
const BAD_KEY=k=>k==="__proto__"||k==="constructor"||k==="prototype";
const ST_OBJ=["drill","miss","ord","mins","spot","lab","clr","clo","hub","th","dver","thr","thb","sk"];
function stClean(d){const r=JSON.parse(JSON.stringify(S0));if(!isObj(d))return r;
  for(const k in d){if(BAD_KEY(k))continue;const v=d[k],def=S0[k];
    if(k in S0){if(Array.isArray(def)?Array.isArray(v):isObj(def)?isObj(v):typeof v===typeof def)r[k]=v}
    else if(ST_OBJ.includes(k)||k==="mod"){if(isObj(v))r[k]=v}
    else r[k]=v}
  r.quiz=r.quiz.filter(q=>isObj(q)&&typeof q.t==="number");r.days=r.days.filter(x=>typeof x==="string");
  if(r.miss){for(const k of["q","c","d"])if(r.miss[k]!=null&&!isObj(r.miss[k]))delete r.miss[k]}
  if(r.lab&&r.lab.st!=null&&!isObj(r.lab.st))delete r.lab.st;
  if(r.spot&&(typeof r.spot.n!=="number"||typeof r.spot.r!=="number"||!isObj(r.spot.by)))delete r.spot;
  for(const k of["cards","read","stars","notes"])for(const x in r[k])if(k==="notes"?typeof r[k][x]!=="string":r[k][x]==null)delete r[k][x];
  if(r.mod)for(const k in r.mod){const e=r.mod[k];let p=null;try{p=JSON.parse(k)}catch(err){globalThis.logErr?.(err)}
    if(!isObj(e)||typeof e.t!=="number"||!Array.isArray(p)||p.length<2||p.some(x=>typeof x!=="string"||BAD_KEY(x)))delete r.mod[k]}
  return r}

/* Syncing two devices. Each item (a star, a read mark, a note, a theatre log entry, a mistake…) keeps the time it
   last changed in ST.mod, keyed by its path (["stars","abs"]), with d:1 when the change was a deletion. A flashcard
   carries its own change time inside it (card.u), which keeps the list of records short for big decks. When two
   copies merge, the latest change to each item wins, whether it was an edit, an addition or a deletion. Lists that
   are sets (days studied, questions seen) are combined. Items with no record (older data) fall back to "keep
   everything from both, the copy saved last wins". */
const SYNC_DEPTH=k=>k==="cards"?2:3;   // a flashcard is one item; elsewhere items sit up to 3 levels deep (th.log.<op>)
const SYNC_SETS=['["days"]','["hub","seen"]'];   // string lists combined from both devices
const isSetPath=p=>SYNC_SETS.includes(JSON.stringify(p));
const MOD_DAYS=365,MOD_MAX=5000,SKEW=864e5;
function snapOf(st){const s={};for(const k in st)if(k!=="mod"&&k!=="t")s[k]=JSON.stringify(st[k]);return s}
/* compare progress with the snapshot taken at the last save and record what changed; returns the new snapshot */
function syncDiff(prev,st,now){if(!isObj(st.mod))st.mod={};let next=snapOf(st);if(!prev)return next;
  /* a change is stamped with the time now, but never earlier than the item's last change (a device whose clock
     was once ahead can't make later changes look older) */
  const stamp=key=>{const e=st.mod[key];return Math.max(now,e&&e.t<=now+SKEW?e.t+1:0)};
  const rec=(p,del)=>{if(p.some(BAD_KEY)||isSetPath(p))return;const key=JSON.stringify(p);st.mod[key]={d:del?1:0,t:stamp(key)}};
  const cardSet=(id,c)=>{if(isObj(c)){const key=JSON.stringify(["cards",id]);c.u=Math.max(stamp(key),typeof c.u==="number"&&c.u<=now+SKEW?c.u+1:0);if(st.mod[key])delete st.mod[key]}};
  /* an item and everything inside it: items are recorded one by one, so two devices adding to the same new
     section keep each other's items */
  const each=(p,v,del)=>{if(p[0]==="cards"&&p.length===2){if(del)rec(p,1);else cardSet(p[1],v);return}
    if(isObj(v)&&p.length<SYNC_DEPTH(p[0])&&!isSetPath(p)){for(const k in v)each(p.concat(k),v[k],del);return}
    rec(p,del)};
  const walk=(a,b,p)=>{const whole=p.length+1>=SYNC_DEPTH(p[0]);
    for(const k in a)if(!(k in b))each(p.concat(k),a[k],true);
    for(const k in b){const q=p.concat(k);if(!(k in a)){each(q,b[k],false);continue}const x=a[k],y=b[k];
      if(isSetPath(q))continue;
      if(!whole&&isObj(x)&&isObj(y))walk(x,y,q);
      else if(JSON.stringify(x)!==JSON.stringify(y)){if(q[0]==="cards"&&q.length===2&&isObj(y))cardSet(k,y);else each(q,y,false)}}};
  for(const k in prev){if(k in next||BAD_KEY(k))continue;let a;try{a=JSON.parse(prev[k])}catch(e){continue}
    if(isObj(a))walk(a,{},[k])}      // a whole section removed (e.g. by restoring an older backup)
  for(const k in next){if(next[k]===prev[k]||prev[k]===undefined)continue;let a;try{a=JSON.parse(prev[k])}catch(e){continue}
    if(isObj(a)&&isObj(st[k]))walk(a,st[k],[k])}
  if(st.cards&&next.cards!==JSON.stringify(st.cards))next.cards=JSON.stringify(st.cards);   // card change times were added
  pruneMod(st.mod,now);return next}
function pruneMod(mod,now){const old=now-MOD_DAYS*864e5;for(const k in mod)if(!(mod[k].t>old))delete mod[k];
  const ks=Object.keys(mod);if(ks.length>MOD_MAX){ks.sort((x,y)=>mod[x].t-mod[y].t);for(const k of ks.slice(0,ks.length-MOD_MAX))delete mod[k]}}
/* records the other copy may carry: a time more than a day in the future (a clock that was ahead) is replaced by
   the time of this merge, for good, so later changes win again; records from older
   versions of this code that point inside an item are ignored */
function modIn(mod,now){const r={};if(!isObj(mod))return r;
  for(const k in mod){const e=mod[k];let p;try{p=JSON.parse(k)}catch(err){continue}
    if(!isObj(e)||typeof e.t!=="number"||!Array.isArray(p)||p.length<2||p.length>SYNC_DEPTH(p[0])||p.some(x=>typeof x!=="string"||BAD_KEY(x))||isSetPath(p))continue;
    if(p[0]==="cards"&&!e.d)continue;   // a card's change time lives in the card
    r[k]={d:e.d?1:0,t:e.t>now+SKEW?now:e.t}}
  return r}
const cardT=(c,now)=>isObj(c)&&typeof c.u==="number"?(now&&c.u>now+SKEW?now:c.u):0;
/* merge two copies of the progress; "newer" is the copy saved more recently as a whole */
function mergeSt(newer,older,now){newer=JSON.parse(JSON.stringify(newer));older=JSON.parse(JSON.stringify(older));now=now||Date.now();
  const m=(a,b,p)=>{if(isObj(a)&&isObj(b)){const r=Object.assign({},a);for(const k in b){if(BAD_KEY(k))continue;r[k]=k in a?m(a[k],b[k],p.concat(k)):b[k]}return r}
    if(Array.isArray(a)&&Array.isArray(b)){
      if(isSetPath(p))return [...new Set(a.concat(b).filter(x=>typeof x==="string"))].sort();
      /* quiz results from two devices: keep both, once each, oldest first */
      if(p.length===1&&p[0]==="quiz"){const seen=new Map();for(const q of a.concat(b))if(isObj(q))seen.set(q.t+"|"+q.r+"|"+q.s+"|"+q.n,q);return [...seen.values()].sort((x,y)=>x.t-y.t).slice(-300)}}
    return a};
  const M={};for(const k of new Set(Object.keys(newer).concat(Object.keys(older)))){if(BAD_KEY(k)||k==="mod")continue;
    M[k]=k in newer?(k in older?m(newer[k],older[k],[k]):newer[k]):older[k]}
  /* flashcards: the later review of each card wins (cards without a time: the copy saved last) */
  if(isObj(newer.cards)&&isObj(older.cards)){M.cards={};for(const id of new Set(Object.keys(newer.cards).concat(Object.keys(older.cards)))){if(BAD_KEY(id))continue;
    const x=newer.cards[id],y=older.cards[id];M.cards[id]=JSON.parse(JSON.stringify(y!==undefined&&(x===undefined||cardT(y,now)>cardT(x,now))?y:x))}}
  const A=modIn(newer.mod,now),B=modIn(older.mod,now),mod={},from={};
  for(const k of new Set(Object.keys(A).concat(Object.keys(B)))){const x=A[k],y=B[k];
    if(x&&(!y||x.t>=y.t)){mod[k]=x;from[k]=newer}else if(y){mod[k]=y;from[k]=older}}
  const at=(o,p)=>{for(const k of p){if(!isObj(o))return undefined;o=o[k]}return o};
  const paths=Object.keys(mod).map(k=>[k,JSON.parse(k)]).sort((x,y)=>x[1].length-y[1].length);
  for(const [k,p] of paths){const last=p[p.length-1];
    if(mod[k].d){const parent=at(M,p.slice(0,-1));
      if(isObj(parent)&&!(p[0]==="cards"&&cardT(parent[last],now)>mod[k].t))delete parent[last];continue}   // a card reviewed after its deletion stays
    const v=at(from[k],p);if(v===undefined)continue;
    let o=M;for(const x of p.slice(0,-1)){if(!isObj(o[x]))o[x]={};o=o[x]}o[last]=JSON.parse(JSON.stringify(v))}
  pruneMod(mod,now);M.mod=mod;return M}
/* bring this device and the cloud copy together: merge, then decide whether the cloud needs the result */
function syncWith(local,cloud,now){if(!cloud||!cloud.json)return {st:local,upload:true};
  let R;try{R=stClean(JSON.parse(cloud.json))}catch(e){return {st:local,upload:true}}
  const rt=cloud.t||0,lt=local.t||0;const M=rt>=lt?mergeSt(R,local,now):mergeSt(local,R,now);M.t=Math.max(rt,lt);
  return {st:M,upload:JSON.stringify(M)!==cloud.json}}
/* one sync: read the cloud copy, merge, and write back only if nobody else wrote in between (else read again).
   io: row() → {data,updated_at}|null, write(data, updated_at|null) → true, or false when someone else wrote first,
       local() → this device's progress, apply(merged, before) → keep the result on this device */
async function syncCycle(io,now){for(let tries=0;tries<4;tries++){const row=await io.row(),before=JSON.stringify(io.local());
    const r=syncWith(JSON.parse(before),row&&row.data,now());
    if(r.upload&&!(await io.write({json:JSON.stringify(r.st),t:r.st.t||now()},row?row.updated_at:null)))continue;
    return io.apply(r.st,before)}
  throw Object.assign(new Error("busy"),{code:"busy"})}
/*SYNC-CORE-END*/
let ST=stClean(null);
try{const j=localStorage.getItem(KEY);if(j)ST=stClean(JSON.parse(j))}catch(e){globalThis.logErr?.(e)}
try{localStorage.removeItem("ent-sb-replace")}catch(e){globalThis.logErr?.(e)}   // flag used by an earlier version
let DBREF=null,pushT=null,pushing=false,pushAgain=false,syncState="local";
let STPREV=null;const stSnap=()=>{STPREV=snapOf(ST)};
stSnap();
function trackChanges(){STPREV=syncDiff(STPREV,ST,Date.now())}
/* Saving is instant and local; the account copy is updated a little later (20 s after the last change, or at once
   when the app goes to the background), so a burst of taps is one upload. The study-minutes tick saves quietly
   (it reaches the account with the next upload). */
let SAVE_WARNED=0;   /* a failed save is shown once per session, not on every tap */
function save(opt){trackChanges();ST.t=Date.now();try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){globalThis.logErr?.(e,"save");if(!SAVE_WARNED){SAVE_WARNED=1;try{toast("Your progress could not be saved on this device (storage full or blocked). Free some space, or back up your progress from More")}catch(x){}}}
  if(DBREF&&!(opt&&opt.quiet)){clearTimeout(pushT);pushT=setTimeout(push,20000)}}
async function push(){if(!DBREF)return;clearTimeout(pushT);if(pushing){pushAgain=true;return}pushing=true;
  try{if(DBREF===SBREF)await sbSync(true);else{await DBREF.set({json:JSON.stringify(ST),t:ST.t});syncState="synced"}}catch(e){syncState="error"}
  pushing=false;updateSync();if(pushAgain){pushAgain=false;push()}}
document.addEventListener("visibilitychange",()=>{if(document.hidden&&DBREF&&pushT)push()});
function updateSync(){const el=$("#sync");if(el)el.textContent=syncState==="synced"?(typeof SBS!=="undefined"&&SBS?"Progress saved to your account"+(SBLAST?" · synced "+new Date(SBLAST).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):""):"Progress saved to your account"):syncState==="error"?"Couldn't reach your account. Progress is kept on this device and will sync when you reopen the app.":"Progress is saved on this device"}
(async()=>{try{if(!window.claude||!window.claude.use)return;const [db,user]=await Promise.all([window.claude.use("db"),window.claude.use("user")]);
  if(!db||!user)return;const id=await user.id();if(!id)return;
  const ref=db.collection("data/users/"+id).doc("progress");const snap=await ref.get();const d=snap&&snap.data?snap.data():null;
  DBREF=ref;syncState="synced";
  if(d&&d.json&&(d.t||0)>(ST.t||0)){ST=stClean(JSON.parse(d.json));stSnap();try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){globalThis.logErr?.(e)}
    const base=cur.split(":")[0];if(["home","atlas","region","saved"].includes(base))go(cur,{keep:true})}
  else if(ST.t&&(!d||(ST.t||0)>(d.t||0)))push();
  updateSync()}catch(e){globalThis.logErr?.(e)}})();

/* ---------------- ACCOUNT: Supabase sign-in (email code) and progress sync ---------------- */
const SB={url:"https://mpicxskfcchmceiposiw.supabase.co",key:"sb_publishable_yqaPeH9Ong6LgYIJj2aeLw_Fug-e1pa",SK:"ent-sb-session"};
let SBS=null;try{SBS=JSON.parse(localStorage.getItem(SB.SK)||"null")}catch(e){globalThis.logErr?.(e)}
const sbSave=()=>{try{SBS?localStorage.setItem(SB.SK,JSON.stringify(SBS)):localStorage.removeItem(SB.SK)}catch(e){globalThis.logErr?.(e)}};
async function sbFetch(path,opt){opt=opt||{};const h=Object.assign({"apikey":SB.key,"Content-Type":"application/json"},opt.headers||{});
  if(opt.auth){const t=await sbToken();if(!t)throw Object.assign(new Error("signed out"),{code:"auth"});h.Authorization="Bearer "+t}
  const r=await fetch(SB.url+path,{method:opt.method||"GET",headers:h,body:opt.body?JSON.stringify(opt.body):undefined});
  const txt=await r.text();let j=null;try{j=txt?JSON.parse(txt):null}catch(e){globalThis.logErr?.(e)}
  if(!r.ok){const m=(j&&(j.msg||j.message||j.error_description||j.error))||("HTTP "+r.status);throw Object.assign(new Error(m),{status:r.status})}return j}
function sbSession(j){SBS={at:j.access_token,rt:j.refresh_token,exp:Date.now()+((j.expires_in||3600)*1000),uid:j.user&&j.user.id,email:j.user&&j.user.email};sbSave()}
let sbRefreshing=null;
async function sbToken(){if(!SBS)return null;if(Date.now()<SBS.exp-60000)return SBS.at;
  sbRefreshing=sbRefreshing||sbFetch("/auth/v1/token?grant_type=refresh_token",{method:"POST",body:{refresh_token:SBS.rt}}).then(j=>{sbSession(j);return SBS.at})
    .catch(e=>{if(e.status===400||e.status===401){SBS=null;sbSave();DBREF=null;syncState="local";updateSync()}return null}).finally(()=>{sbRefreshing=null});
  return sbRefreshing}
/* merge two progress states without losing anything: the newer wins a conflict, the older fills what the newer lacks */
const SBREF={async row(){const r=await sbFetch("/rest/v1/progress?select=data,updated_at&user_id=eq."+SBS.uid,{auth:true});return r&&r[0]?r[0]:null},
  /* write only if the row is still the one we read (another device may have written meanwhile) */
  async write(v,prevAt){const body={user_id:SBS.uid,data:v,updated_at:new Date().toISOString()};
    if(prevAt==null){try{await sbFetch("/rest/v1/progress",{method:"POST",auth:true,headers:{"Prefer":"return=minimal"},body});return true}
      catch(e){if(e.status===409)return false;throw e}}
    const r=await sbFetch("/rest/v1/progress?user_id=eq."+SBS.uid+"&updated_at=eq."+encodeURIComponent(prevAt)+"&select=updated_at",
      {method:"PATCH",auth:true,headers:{"Prefer":"return=representation"},body:{data:v,updated_at:body.updated_at}});
    return Array.isArray(r)&&r.length>0}};
let sbPulling=false;
let sbAgain=false;
async function sbSync(fromPush){if(!SBS)return;if(sbPulling){if(fromPush)sbAgain=true;return}sbPulling=true;let changed=false;
  try{DBREF=SBREF;
    await syncCycle({row:()=>SBREF.row(),write:(v,at)=>SBREF.write(v,at),local:()=>ST,
      /* keep the merged copy; if progress changed on this device while the cloud was being read, merge again */
      apply:(M,before)=>{const now=JSON.stringify(ST);const next=now===before?M:mergeSt(ST,M);if(now!==before)next.t=Math.max(ST.t||0,M.t||0);
        changed=JSON.stringify(next)!==now;if(changed){ST=next;stSnap();try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){globalThis.logErr?.(e)}}}},()=>Date.now());
    syncState="synced";SBLAST=Date.now();
    if(changed&&!fromPush){const base=cur.split(":")[0];if(base!=="cl"&&base!=="th"||cur==="cl:home")go(cur,{keep:true})}}
  catch(e){syncState=e.code==="auth"?"local":"error"}
  sbPulling=false;updateSync();if(sbAgain){sbAgain=false;setTimeout(()=>sbSync(true),0)}}
let SBLAST=0;
/* signing in from the emailed link: the page opens with #access_token=…&refresh_token=… */
let SBLINK=null;{const h=(location.hash||"").slice(1);if(/(^|&)(access_token|error_description)=/.test(h)){const q=new URLSearchParams(h);
  try{history.replaceState(null,"",location.pathname+location.search)}catch(e){globalThis.logErr?.(e)}
  if(q.get("access_token"))SBLINK={access_token:q.get("access_token"),refresh_token:q.get("refresh_token"),expires_in:+q.get("expires_in")||3600};
  else setTimeout(()=>toast(/expired|invalid/i.test(q.get("error_description")||"")?"That sign-in link has expired. Request a new one from More → Your account.":"Couldn't sign in from that link. Request a new one."),800)}}
if(SBLINK)(async()=>{try{const u=await fetch(SB.url+"/auth/v1/user",{headers:{apikey:SB.key,Authorization:"Bearer "+SBLINK.access_token}}).then(r=>r.ok?r.json():Promise.reject(r));
  sbSession(Object.assign({},SBLINK,{user:u}));setTimeout(()=>toast("Signed in as "+u.email),600);await sbSync();if(cur==="more")acctDraw()}catch(e){setTimeout(()=>toast("Couldn't sign in from that link. Request a new one."),600)}})();
else if(SBS)sbSync();
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&SBS&&Date.now()-SBLAST>30000)sbSync()});
window.addEventListener("online",()=>{if(SBS)sbSync()});
/* the account card on the More page */
let SBSTEP={email:"",sent:false,busy:false,msg:""};
function acctHTML(){if(window.claude&&window.claude.use&&!SBS)return "";
  if(SBS)return `<div class="acct"><div class="acrow"><span class="lico">${ic("check",18)}</span><span class="pt"><strong>Signed in</strong><small>${esc(SBS.email||"")}</small></span></div>
   <div class="two"><button class="btn" data-sb="sync">Sync now</button><button class="btn" data-sb="out">Sign out</button></div></div>`;
  const s=SBSTEP;return `<div class="acct"><p class="lede small">${s.sent?`${window.Android?`We emailed <b>${esc(s.email)}</b>. Enter the code from that email below (the link in it opens the website, not this app).`:`We sent a sign-in link to <b>${esc(s.email)}</b>. Open it on this phone and you're signed in. If the email shows a code instead, enter it below.`}`:"Sign in with your email to keep your progress in your account and on every device. No password: we email you a sign-in link."}</p>
   ${s.sent?`<input class="acin" id="sbcode" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="Code from the email (if shown)"><div class="two"><button class="btn" data-sb="verify"${s.busy?" disabled":""}>Sign in with code</button><button class="btn" data-sb="back">Use another email</button></div>`
   :`<input class="acin" id="sbemail" type="email" aria-label="Your email" inputmode="email" autocomplete="email" placeholder="Your email" value="${esc(s.email)}"><button class="btn primary" data-sb="send"${s.busy?" disabled":""}>Email me a sign-in link</button>`}
   ${s.msg?`<p class="acmsg">${esc(s.msg)}</p>`:""}</div>`}
function acctDraw(){const el=$("#acct");if(el)el.innerHTML=acctHTML();updateSync()}
document.addEventListener("click",async e=>{const b=e.target.closest("[data-sb]");if(!b)return;const a=b.dataset.sb,S=SBSTEP;
  if(a==="send"){const em=($("#sbemail")||{}).value||"";if(!/^\S+@\S+\.\S+$/.test(em.trim())){S.msg="Enter a valid email address.";return acctDraw()}
    S.email=em.trim();S.busy=true;S.msg="";acctDraw();
    try{await sbFetch("/auth/v1/otp?redirect_to="+encodeURIComponent(window.Android?"https://ent-atlas-android.enthnanatomy.workers.dev/":location.origin+location.pathname),{method:"POST",body:{email:S.email,create_user:true}});S.sent=true;S.msg=""}
    catch(err){S.msg=err.status===429?"Too many codes requested. Wait a few minutes and try again.":/signups?.*(not allowed|disabled)/i.test(err.message)?"This email isn't allowed to sign in.":"Couldn't send the code. Check your connection and try again."}
    S.busy=false;return acctDraw()}
  if(a==="verify"){const code=(($("#sbcode")||{}).value||"").replace(/\D/g,"");if(code.length<6){S.msg="Enter the code from the email.";return acctDraw()}
    S.busy=true;S.msg="";acctDraw();
    try{const j=await sbFetch("/auth/v1/verify",{method:"POST",body:{type:"email",email:S.email,token:code}});sbSession(j);SBSTEP={email:"",sent:false,busy:false,msg:""};
      syncState="local";acctDraw();toast("Signed in");await sbSync();acctDraw()}
    catch(err){S.busy=false;S.msg=/expired|invalid/i.test(err.message)?"That code is wrong or has expired. Check the latest email, or request a new code.":"Couldn't sign in. Try again.";acctDraw()}return}
  if(a==="back"){SBSTEP={email:S.email,sent:false,busy:false,msg:""};return acctDraw()}
  if(a==="sync"){b.disabled=true;await sbSync();toast(syncState==="synced"?"Progress synced":"Couldn't reach your account");return acctDraw()}
  if(a==="out"){try{await push()}catch(err){globalThis.logErr?.(err)}try{await sbFetch("/auth/v1/logout",{method:"POST",auth:true})}catch(err){globalThis.logErr?.(err)}
    SBS=null;sbSave();DBREF=null;syncState="local";toast("Signed out. Your progress stays on this device.");acctDraw()}});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.target.id==="sbemail"||e.target.id==="sbcode")){e.preventDefault();const b=$(e.target.id==="sbemail"?'[data-sb="send"]':'[data-sb="verify"]');if(b)b.click()}});

function today(){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function dayStr(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function studied(){const d=today();if(!ST.days.includes(d)){ST.days.push(d);ST.days=ST.days.slice(-200)}save()}
function streak(){const set=new Set(ST.days);let d=new Date(),n=0;if(!set.has(dayStr(d)))d.setDate(d.getDate()-1);while(set.has(dayStr(d))){n++;d.setDate(d.getDate()-1)}return n}
const INT=[0,1,3,7,16,35,80];
const isDue=c=>{const s=ST.cards[c.id];return !s||s.d<=Date.now()};
const isNew=c=>!ST.cards[c.id];
function quizStats(r){const q=ST.quiz.filter(x=>!r||x.r===r);if(!q.length)return null;const s=q.reduce((a,x)=>a+x.s,0),n=q.reduce((a,x)=>a+x.n,0);return{pct:Math.round(100*s/n),n:q.length}}
// per-region accuracy including mixed quizzes (stored per question region in x.by)
function regionAcc(id){let s=0,n=0;ST.quiz.forEach(x=>{if(x.by&&x.by[id]){s+=x.by[id][0];n+=x.by[id][1]}else if(x.r===id&&!x.by){s+=x.s;n+=x.n}});return n?{pct:Math.round(100*s/n),n}:null}

/* ---------------- HELPERS ---------------- */
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const md=s=>esc(s).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>");
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const STAR='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>';
const STAR_O='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>';
/* on screen long enough to read: 4 s, longer for long messages */
function toast(t){const el=document.createElement("div");el.className="toast";el.setAttribute("role","status");el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),Math.max(4000,String(t).length*70))}
const starBtn=(id,label)=>{const on=!!ST.stars[id];return `<button class="star" data-star="${esc(id)}" aria-pressed="${on}" aria-label="${label||"Save"}">${on?STAR:STAR_O}</button>`};

/* ---------------- NAV ---------------- */
const NAV=[["home","Home",'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'],
 ["atlas","Atlas",'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7"/>'],
 ["figures","Figures",'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>'],
 ["tables","Tables",'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M10 4v16"/>'],
 ["cards","Study",'<rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>'],
 ["quiz","Quiz",'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01"/>']];
const navHTML=NAV.map(([id,l,p])=>`<button class="tab" data-go="${id}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>${l}</button>`).join("");
$("#tabs").innerHTML=navHTML;
$("#side").insertAdjacentHTML("beforeend",navHTML);

let cur="home";
const VIEWS_FN=()=>({home:vHome,atlas:vAtlas,region:vRegion,figures:vFigures,cards:vCards,drill:vDrill,tables:vTables,quiz:vQuiz,search:vSearch,saved:vSaved});
function go(v,opt){
  cur=v;const [base,arg]=v.split(":");
  document.querySelectorAll(".tab").forEach(t=>t.setAttribute("aria-current",String(t.dataset.go===base||(base==="region"&&t.dataset.go==="atlas")||(base==="drill"&&t.dataset.go==="cards"))));
  (VIEWS_FN()[base]||vHome)(arg,opt);
  try{history.replaceState(null,"","#"+(base==="region"?arg:base))}catch(e){globalThis.logErr?.(e)}
  if(!opt||!opt.keep)window.scrollTo(0,0);
}
document.addEventListener("click",e=>{const g=e.target.closest("[data-go]");if(g){e.preventDefault();go(g.dataset.go,g.dataset.sec?{sec:g.dataset.sec}:null)}});

/* ---------------- FIGURES & LIGHTBOX ---------------- */
/* a set of figures is stored once and referenced by id: copying 600 keys into every card made huge pages */
const FSETS=new Map(),FSW=new WeakMap();let FSN=0;
function fsetId(arr){let i=FSW.get(arr);if(i==null){i=++FSN;FSW.set(arr,i);FSETS.set(i,arr.slice());if(FSETS.size>300)FSETS.delete(FSETS.keys().next().value)}return "@"+i}
function setOf(s){if(!s)return null;if(s[0]==="@"){const a=FSETS.get(+s.slice(1));return a?a.slice():null}return s.split(",")}
function figCard(k,set,cls){return `<button class="fig ${cls||""}" data-fig="${k}" data-set="${fsetId(set)}"><img src="${figThumb(k)}" alt="${esc(FIG[k][0])}" loading="lazy" decoding="async"><span class="cap">${esc(FIG[k][0])}<small>${figShort(k)}</small></span></button>`}
function figsHTML(keys){keys=keys.filter(k=>FIG[k]);return keys.length?`<div class="figs">${keys.map(k=>figCard(k,keys)).join("")}</div>`:""}
let LB=null;
function openFig(k,set){LB={set:set&&set.length?set:[k],i:Math.max(0,(set||[k]).indexOf(k)),zoom:false};drawLB()}
function drawLB(){} /* the version in use is defined further down */
document.addEventListener("click",e=>{
  const f=e.target.closest("[data-fig]");if(f){openFig(f.dataset.fig,setOf(f.dataset.set));return}
  const b=e.target.closest("[data-lb]");if(!b||!LB)return;const a=b.dataset.lb;
  if(a==="close")LB=null;else if(a==="zoom")LB.zoom=!LB.zoom;else if(a==="prev"&&LB.i>0){LB.i--;LB.zoom=false}else if(a==="next"&&LB.i<LB.set.length-1){LB.i++;LB.zoom=false}
  drawLB()});
document.addEventListener("keydown",e=>{if(!LB)return;if(e.key==="Escape")LB=null;else if(e.key==="ArrowRight"&&LB.i<LB.set.length-1)LB.i++;else if(e.key==="ArrowLeft"&&LB.i>0)LB.i--;else return;drawLB()});
// swipe in lightbox
let sx=null;document.addEventListener("touchstart",e=>{if(LB&&!LB.zoom&&e.target.closest(".lbimg"))sx=e.touches[0].clientX},{passive:true});
document.addEventListener("touchend",e=>{if(sx==null||!LB)return;const dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)<50)return;
  if(dx<0&&LB.i<LB.set.length-1)LB.i++;else if(dx>0&&LB.i>0)LB.i--;else return;drawLB()},{passive:true});

/* ---------------- SHARED ACTIONS ---------------- */
document.addEventListener("change",e=>{const id=e.target.dataset.read;if(id){if(e.target.checked){ST.read[id]=1;studied();toast("Marked as read")}else{delete ST.read[id];save()}}});
document.addEventListener("click",e=>{const b=e.target.closest("[data-star]");if(!b)return;const id=b.dataset.star;
  if(ST.stars[id])delete ST.stars[id];else ST.stars[id]=1;save();toast(ST.stars[id]?"Saved":"Removed from saved");
  if(b.closest("#lb")){drawLB();return}
  b.setAttribute("aria-pressed",String(!!ST.stars[id]));b.innerHTML=ST.stars[id]?STAR:STAR_O});
let noteT;document.addEventListener("input",e=>{const id=e.target.dataset.note;if(!id)return;clearTimeout(noteT);noteT=setTimeout(()=>{const v=e.target.value.trim();if(v)ST.notes[id]=v;else delete ST.notes[id];save()},500)});

/* ---------------- HOME & ATLAS ---------------- */
const V=()=>$("#view");
function regionStats(r){const secs=r.sections,read=secs.filter(s=>ST.read[s.id]).length;
  const cs=CARDS.filter(c=>c.r===r.id),m=cs.filter(c=>(ST.cards[c.id]?.b||0)>=3).length;
  return{secs:secs.length,read,cards:cs.length,mast:m,figs:regionFigs(r.id).length,pct:Math.round(100*((secs.length?read/secs.length:0)*.5+(cs.length?m/cs.length:0)*.5))}}
function regionRow(r){const st=regionStats(r);
  return `<button class="region" data-go="region:${r.id}"><span class="num">${String(r.n).padStart(2,"0")}</span>
  <span class="rmain"><strong>${esc(r.name)}</strong><small>${st.read}/${st.secs} read · ${st.mast}/${st.cards} cards mastered · ${st.figs} figures</small><span class="bar"><i style="width:${st.pct}%"></i></span></span>
  <span class="pill ${st.pct?"live":""}">${st.pct}%</span></button>`}
function groupedRegions(){return GROUPS.map(([g,ids])=>`<div class="group"><h3 class="eyebrow">${esc(g)}</h3><div class="regions">${ids.map(id=>RMAP[id]&&regionRow(RMAP[id])).join("")}</div></div>`).join("")}
function vHome(){} /* replaced by the current version further down */
function vAtlas(){} /* the version in use is defined further down */

function secHTML(s){
  const kind=s.x==="In theatre"?"theatre":s.x==="On imaging"?"imaging":"";const disc=DISC.filter(d=>d.r===s.r&&d.t===s.t);
  return `<article class="sec ${kind}" id="${s.id}"><header>${kind?`<span class="kind">${kind==="theatre"?"Surgical anatomy":"Radiological anatomy"}</span>`:""}<h3>${esc(s.t)}</h3>${starBtn(s.id,"Save section")}</header>
  <ul>${s.p.map(p=>`<li>${md(p)}</li>`).join("")}</ul>${figsHTML(s.f)}${DIAG_FOR[s.t]&&DG[DIAG_FOR[s.t]]?DG[DIAG_FOR[s.t]]():""}${s.t==="Intrinsic muscles"?diagramMuscles():""}
  ${s.k?`<p class="pearl"><span>Clinical pearl</span>${md(s.k)}</p>`:""}
  ${disc.map(d=>`<p class="disc"><span>Sources differ</span>${md(d.x)}</p>`).join("")}
  <div class="secfoot"><label><input type="checkbox" data-read="${s.id}" ${ST.read[s.id]?"checked":""}> Mark as read</label>
  <details class="mynotes" ${ST.notes[s.id]?"open":""}><summary>My notes${ST.notes[s.id]?" · saved":""}</summary>
  <textarea class="notes" id="n-${s.id}" data-note="${s.id}" aria-label="My notes for ${esc(s.t)}" placeholder="Mnemonics, page numbers, what your consultant asked…">${esc(ST.notes[s.id]||"")}</textarea></details></div></article>`}
function diagramMuscles(){
 const fold=(open)=>{const ax=open?62:16;return `
  <path d="M100 18 L${100-ax} 150" stroke="var(--ink)" stroke-width="7" stroke-linecap="round" opacity=".85"/>
  <path d="M100 18 L${100+ax} 150" stroke="var(--ink)" stroke-width="7" stroke-linecap="round" opacity=".85"/>
  <ellipse cx="${100-ax-6}" cy="160" rx="16" ry="12" fill="var(--soft)" stroke="var(--muted)"/>
  <ellipse cx="${100+ax+6}" cy="160" rx="16" ry="12" fill="var(--soft)" stroke="var(--muted)"/>`};
 return `<div class="diagram"><svg viewBox="0 0 440 210" role="img" aria-label="Superior view of the glottis: PCA opens the cords, adductors close them">
  <g transform="translate(10,0)">${fold(true)}<text x="100" y="200" text-anchor="middle" font-size="13" fill="var(--muted)" font-family="Manrope,sans-serif">Abducted · PCA</text></g>
  <g transform="translate(230,0)">${fold(false)}<text x="100" y="200" text-anchor="middle" font-size="13" fill="var(--muted)" font-family="Manrope,sans-serif">Adducted · LCA, IA, TA</text></g>
  <text x="110" y="12" text-anchor="middle" font-size="11" fill="var(--muted)" font-family="Manrope,sans-serif">ANTERIOR COMMISSURE</text>
  <text x="330" y="12" text-anchor="middle" font-size="11" fill="var(--muted)" font-family="Manrope,sans-serif">ANTERIOR COMMISSURE</text></svg></div>`}
function vRegion(){} /* the version in use is defined further down */
document.addEventListener("click",e=>{/* a plain #link would change the address, and the back logic would take that for a step back to Today */
  const j=e.target.closest('[data-jump],a[href^="#"]');if(!j)return;e.preventDefault();const el=document.getElementById(j.dataset.jump||j.getAttribute("href").slice(1));if(el)el.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})});

/* ---------------- FIGURES VIEW ---------------- */
let FIGF="all";
let FIGSRC="all";
function vFigures(){} /* the version in use is defined further down */

/* ---------------- FLASHCARDS ---------------- */
let FC=null;
function deckCards(r){return CARDS.filter(c=>r==="all"||c.r===r)}
function startDeck(r,mode){const all=deckCards(r);let q;
  const due=all.filter(c=>isDue(c)&&!isNew(c)),fresh=all.filter(isNew);
  if(mode==="due")q=shuffle(due);else if(mode==="new")q=shuffle(fresh).slice(0,20);else if(mode==="all")q=shuffle(all);
  else q=shuffle(due).concat(shuffle(fresh).slice(0,Math.max(0,20-due.length)));
  if(!q.length){q=shuffle(all);mode="all"}
  FC={r,mode,q,i:0,flip:false,seen:0};go("cards")}
document.addEventListener("click",e=>{const b=e.target.closest("[data-deck]");if(b){e.preventDefault();startDeck(b.dataset.deck,b.dataset.mode||"smart")}});
function vCards(){
  if(!FC){const rows=REGIONS.map(r=>{const cs=deckCards(r.id),d=cs.filter(c=>isDue(c)&&!isNew(c)).length,n=cs.filter(isNew).length,m=cs.filter(c=>(ST.cards[c.id]?.b||0)>=3).length;
      return `<div class="deckrow"><span><strong>${esc(r.name)}</strong><small>${d} due · ${n} new · ${m}/${cs.length} mastered</small></span><button class="btn" data-deck="${r.id}" data-mode="smart">Study</button></div>`}).join("");
    const all=CARDS,d=all.filter(c=>isDue(c)&&!isNew(c)).length,n=all.filter(isNew).length;
    V().innerHTML=`${studySwitch("cards")}<div class="hero"><span class="eyebrow">Flashcards</span><h1>Spaced repetition</h1><p class="lede">Rate each card honestly. Cards you know come back after longer gaps (1, 3, 7, 16, 35, then 80 days); cards you miss come back in the same session.</p></div>
    <div class="actions"><button class="btn primary" data-deck="all" data-mode="smart">Study all regions (${d} due, ${n} new)</button>${d?`<button class="btn" data-deck="all" data-mode="due">Due only</button>`:""}<button class="btn" data-deck="all" data-mode="all">Cram everything</button></div>
    <div class="h2row"><h2>By region</h2><span class="eyebrow">${CARDS.length} cards</span></div><div class="decks">${rows}</div>`;return}
  const c=FC.q[FC.i];
  if(!c){V().innerHTML=`<div class="hero"><span class="eyebrow">Flashcards</span><h1>Session complete</h1><p class="lede">You reviewed ${FC.seen} cards. Next reviews are scheduled automatically.</p></div><div class="actions"><button class="btn primary" data-deck="${FC.r}" data-mode="smart">Study more</button><button class="btn" data-cardsmenu>All decks</button></div>`;return}
  const s=ST.cards[c.id],r=RMAP[c.r];
  V().innerHTML=`<div class="hero"><span class="eyebrow">${FC.r==="all"?"All regions":esc(RMAP[FC.r].name)} · ${FC.mode==="all"?"cram":FC.mode==="due"?"due":"study"}</span></div>
  <div class="deck"><span class="counter">${FC.i+1} / ${FC.q.length} · ${esc(r.name)}${s?` · box ${s.b}`:" · new"}</span>
  <button class="fcard" id="flip" aria-label="Flip card"><span class="eyebrow">Question</span><span class="q">${esc(c.q)}</span>
   ${FC.flip?`<span class="a"><span class="eyebrow">Answer</span><br>${esc(c.a)}</span>`:`<span class="counter">Tap to reveal</span>`}</button>
  ${FC.flip?`<div class="rate"><button class="again" data-rate="0">Again<small>&lt;5 min</small></button><button data-rate="1">Hard<small>1 d</small></button><button data-rate="2">Good<small>${INT[Math.min((s?.b||0)+1,6)]} d</small></button><button class="easy" data-rate="3">Easy<small>${INT[Math.min((s?.b||0)+2,6)]} d</small></button></div>`:""}
  <div class="deckfoot">${starBtn(c.id,"Save card")}<button class="linkbtn" data-go="region:${c.r}">Open ${esc(r.name)} notes</button><button class="linkbtn" data-cardsmenu>End session</button></div></div>`;
}
document.addEventListener("click",e=>{
  if(e.target.closest("[data-cardsmenu]")){FC=null;vCards();return}
  if(e.target.closest("#flip")){FC.flip=!FC.flip;vCards();return}
  const r=e.target.closest("[data-rate]");if(!r||!FC)return;const g=+r.dataset.rate,c=FC.q[FC.i],s=ST.cards[c.id]||{b:0};
  const b=g===0?0:g===1?Math.max(1,s.b):Math.min(6,s.b+(g===2?1:2));
  ST.cards[c.id]={b,d:g===0?Date.now()+3e5:Date.now()+(g===1?1:INT[b])*864e5};
  if(g===0)FC.q.push(c);FC.i++;FC.seen++;FC.flip=false;studied();vCards();window.scrollTo(0,0);
});

/* ---------------- QUIZ ---------------- */
let QZ=null,QSEL="all",QLEN=10;
function startQuiz(r,n){const pool=QUIZ.filter(q=>r==="all"||q.r===r);QZ={r,qs:shuffle(pool).slice(0,Math.min(n,pool.length)).map(q=>({...q,order:shuffle(q.o.map((_,i)=>i))})),i:0,ans:[]};go("quiz")}
document.addEventListener("click",e=>{const b=e.target.closest("[data-qregion]");if(b){e.preventDefault();QSEL=b.dataset.qregion;startQuiz(QSEL,QLEN)}});
function vQuiz(){
  if(!QZ){const hist=ST.quiz.slice(-8).reverse();
    V().innerHTML=`<div class="hero"><span class="eyebrow">Quiz</span><h1>Clinical MCQs</h1><p class="lede">Single best answer questions with explanations. Scores feed the weakest-area tracker on the home screen.</p></div>
    <div class="qcard qsetup"><label class="fieldlabel" for="qreg">Region</label>
    <select id="qreg" class="select"><option value="all">All regions (${QUIZ.length} questions)</option>${REGIONS.map(r=>{const n=QUIZ.filter(q=>q.r===r.id).length,a=regionAcc(r.id);return `<option value="${r.id}">${esc(r.name)} (${n})${a?` · ${a.pct}%`:""}</option>`}).join("")}</select>
    <span class="fieldlabel">Number of questions</span><div class="seg" role="group" aria-label="Number of questions">${[5,10,20].map(n=>`<button class="chip" data-qlen="${n}" aria-pressed="${QLEN===n}">${n}</button>`).join("")}</div>
    <div class="actions"><button class="btn primary" id="qgo">Start quiz</button></div></div>
    ${hist.length?`<div class="h2row"><h2>Recent attempts</h2></div>${hist.map(x=>`<div class="res"><b>${x.s}/${x.n}</b> · ${x.r==="all"?"All regions":esc(RMAP[x.r]?.name||x.r)} <small>· ${new Date(x.t).toLocaleDateString()}</small></div>`).join("")}`:""}`;
    $("#qreg").value=QSEL;$("#qreg").onchange=e=>QSEL=e.target.value;$("#qgo").onclick=()=>startQuiz(QSEL,QLEN);return}
  if(QZ.i>=QZ.qs.length){const s=QZ.ans.filter((a,i)=>a===QZ.qs[i].c).length;
    if(!QZ.saved){const by={};QZ.qs.forEach((q,i)=>{by[q.r]=by[q.r]||[0,0];by[q.r][1]++;if(QZ.ans[i]===q.c)by[q.r][0]++});
      ST.quiz.push({r:QZ.r,s,n:QZ.qs.length,t:Date.now(),by});ST.quiz=ST.quiz.slice(-300);QZ.saved=1;studied()}
    const miss=QZ.qs.filter((q,i)=>QZ.ans[i]!==q.c);
    V().innerHTML=`<div class="hero"><span class="eyebrow">Result · ${QZ.r==="all"?"All regions":esc(RMAP[QZ.r].name)}</span><div class="score">${s}/${QZ.qs.length}</div><p class="lede">${Math.round(100*s/QZ.qs.length)}% correct</p></div>
    ${miss.length?`<div class="h2row"><h2>Review what you missed</h2></div>${miss.map(q=>`<div class="qcard" style="margin:10px 0"><span class="eyebrow">${esc(RMAP[q.r].name)}</span><p class="q">${esc(q.q)}</p><p><b>Answer:</b> ${esc(q.o[q.c])}</p><div class="explain">${esc(q.x)}</div><button class="linkbtn" data-go="region:${q.r}">Open the notes</button></div>`).join("")}`:`<p class="lede">Perfect score.</p>`}
    <div class="actions"><button class="btn primary" data-qregion="${QZ.r}">New quiz, same region</button><button class="btn" data-qmenu>Choose another region</button></div>`;return}
  const q=QZ.qs[QZ.i],a=QZ.ans[QZ.i];
  V().innerHTML=`<div class="hero"><span class="eyebrow">Question ${QZ.i+1} of ${QZ.qs.length} · ${esc(RMAP[q.r].name)}</span></div><div class="qcard">
  <div class="bar"><i style="width:${100*QZ.i/QZ.qs.length}%"></i></div><p class="q">${esc(q.q)}</p>
  ${q.order.map(k=>`<button class="opt ${a!=null?(k===q.c?"right":k===a?"wrong":""):""}" data-opt="${k}" ${a!=null?"disabled":""}>${esc(q.o[k])}</button>`).join("")}
  ${a!=null?`<div class="explain"><b>${a===q.c?"Correct.":"Not quite."}</b> ${esc(q.x)}</div><div class="actions"><button class="btn primary" data-qnext>${QZ.i+1<QZ.qs.length?"Next question":"See results"}</button></div>`:""}</div>
  <div class="actions"><button class="linkbtn" data-qmenu>Quit quiz</button></div>`;
}
document.addEventListener("click",e=>{
  const l=e.target.closest("[data-qlen]");if(l){QLEN=+l.dataset.qlen;document.querySelectorAll("[data-qlen]").forEach(x=>x.setAttribute("aria-pressed",String(+x.dataset.qlen===QLEN)));return}
  if(e.target.closest("[data-qmenu]")){QZ=null;vQuiz();return}
  const o=e.target.closest("[data-opt]");if(o&&QZ){QZ.ans[QZ.i]=+o.dataset.opt;vQuiz();return}
  if(e.target.closest("[data-qnext]")){QZ.i++;vQuiz();window.scrollTo(0,0)}
});

/* ---------------- SEARCH & SAVED ---------------- */
let QTXT="";
function vSearch(){} /* the version in use is defined further down */
function vSaved(){const secs=SECTIONS.filter(s=>ST.stars[s.id]),cards=CARDS.filter(c=>ST.stars[c.id]),figs=ALLFIGS.filter(k=>ST.stars["fig:"+k]);
  V().innerHTML=`<div class="hero"><span class="eyebrow">Saved</span><h1>Your starred items</h1></div>
  ${secs.length+cards.length+figs.length?
   (secs.length?`<div class="h2row"><h2>Notes</h2></div>`+secs.map(s=>`<button class="res" data-go="region:${s.r}" data-sec="${s.id}"><small>${esc(RMAP[s.r].name)}</small><br><b>${esc(s.t)}</b></button>`).join(""):"")+
   (figs.length?`<div class="h2row"><h2>Figures</h2></div><div class="figs">${figs.map(k=>figCard(k,figs)).join("")}</div>`:"")+
   (cards.length?`<div class="h2row"><h2>Flashcards</h2></div>`+cards.map(c=>`<div class="res"><small>${esc(RMAP[c.r].name)}</small><br><b>${esc(c.q)}</b><br>${esc(c.a)}</div>`).join(""):"")
  :`<p class="empty">Tap the star on any section, figure or flashcard to keep it here for quick revision.</p>`}`}

/* ===== DIAGRAMS drawn for gaps the handout figures don't cover ===== */
const DG={};
function dgWrap(id,w,h,label,body,caption){
  return `<figure class="dg"><div class="diagram"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}" style="max-width:${w}px">
  <defs><marker id="ar-${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--muted)"/></marker>
  <marker id="arn-${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--nerve)"/></marker></defs>
  ${body}</svg></div><figcaption>${caption}</figcaption></figure>`}
function bx(x,y,w,h,lines,o){o=o||{};const fill=o.fill||"var(--surface)",st=o.stroke||"var(--line)",fs=o.fs||12;
  const ty=y+h/2-((lines.length-1)*(fs+3))/2+fs*0.35;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="${fill}" stroke="${st}" stroke-width="${o.sw||1.2}"/>`+
   lines.map((t,i)=>`<text x="${x+w/2}" y="${ty+i*(fs+3)}" text-anchor="middle" font-size="${i===0&&o.bold!==false?fs:fs-1}" font-weight="${i===0&&o.bold!==false?600:400}" fill="${i===0?"var(--ink)":"var(--muted)"}">${esc(t)}</text>`).join("")}
function ln(x1,y1,x2,y2,id,o){o=o||{};return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.c||"var(--muted)"}" stroke-width="${o.w||1.4}" ${o.dash?'stroke-dasharray="4 3"':""} marker-end="url(#${o.n?"arn":"ar"}-${id})"/>`}
function tx(x,y,t,o){o=o||{};return `<text x="${x}" y="${y}" font-size="${o.fs||11.5}" text-anchor="${o.a||"start"}" fill="${o.c||"var(--muted)"}" font-weight="${o.b?600:400}">${esc(t)}</text>`}

/* 1. Facial nerve course */
DG.facialCourse=()=>{const id="fc",L=20,W=176,H=40,G=16,BX=232,BW=158;
  const rows=[["Cerebellopontine angle","VII + nervus intermedius",null],
   ["Meatal segment","8–10 mm · anterosuperior IAC",null],
   ["Labyrinthine segment","3–5 mm · narrowest canal",null],
   ["Geniculate ganglion","1st genu",["Greater petrosal n.","→ lacrimal, nasal glands"]],
   ["Tympanic segment","8–11 mm · above oval window",null],
   ["Second genu","below lateral canal",null],
   ["Mastoid segment","15–20 mm",["N. to stapedius","Chorda tympani → taste, SMG"]],
   ["Stylomastoid foramen","",["Posterior auricular,","digastric, stylohyoid"]],
   ["Parotid (pes anserinus)","",["Temporal, zygomatic, buccal,","marginal mandibular, cervical"]]];
  let b="",y=12;rows.forEach((r,i)=>{const hl=i===2||i===4;
    b+=bx(L,y,W,H,r[1]?[r[0],r[1]]:[r[0]],{stroke:hl?"var(--accent)":"var(--line)",sw:hl?1.8:1.2});
    if(i<rows.length-1)b+=ln(L+W/2,y+H,L+W/2,y+H+G-1,id,{c:"var(--nerve)",w:2.2,n:1});
    if(r[2]){b+=ln(L+W,y+H/2,BX-2,y+H/2,id,{c:"var(--nerve)",n:1});b+=bx(BX,y,BW,H,r[2],{fill:"var(--soft)",fs:11.5,bold:false})}
    y+=H+G});
  b+=tx(L,y+4,"Red outline: narrowest segment and commonest dehiscence.",{fs:11});
  return dgWrap(id,400,y+14,"Course of the facial nerve from brainstem to face with segment lengths and branches",b,
   "Facial nerve course: each segment with its length, and the branch that leaves at each level. Lesion level predicts which functions are lost (tears, stapedial reflex, taste).")};

/* 2. Vidian nerve and pterygopalatine ganglion */
DG.vidian=()=>{const id="vd",H=38,W=176,G=14;let b="";
  const left=[["Superior salivatory nucleus","pons"],["Nervus intermedius (VII)",""],["Geniculate ganglion","no synapse"],["Greater petrosal nerve","preganglionic parasympathetic"]];
  const right=[["T1–T2 spinal cord","lateral horn"],["Superior cervical ganglion","synapse here"],["Plexus on the ICA",""],["Deep petrosal nerve","postganglionic sympathetic"]];
  let y=28;b+=tx(20,18,"PARASYMPATHETIC",{b:1,c:"var(--accent)",fs:11});b+=tx(212,18,"SYMPATHETIC",{b:1,c:"var(--vein)",fs:11});
  left.forEach((r,i)=>{b+=bx(20,y+i*(H+G),W,H,r[1]?r:[r[0]]);if(i<3)b+=ln(108,y+i*(H+G)+H,108,y+(i+1)*(H+G)-1,id)});
  right.forEach((r,i)=>{b+=bx(204,y+i*(H+G),W,H,r[1]?r:[r[0]]);if(i<3)b+=ln(292,y+i*(H+G)+H,292,y+(i+1)*(H+G)-1,id)});
  const yv=y+4*(H+G)+14;b+=ln(108,y+3*(H+G)+H,170,yv-1,id);b+=ln(292,y+3*(H+G)+H,230,yv-1,id);
  b+=bx(90,yv,220,H,["Vidian nerve","in the pterygoid canal (foramen lacerum)"],{stroke:"var(--nerve)",sw:1.8});
  const yg=yv+H+G+6;b+=ln(200,yv+H,200,yg-1,id);
  b+=bx(70,yg,260,H+6,["Pterygopalatine ganglion","only parasympathetic fibres synapse"],{fill:"var(--soft)"});
  const yo=yg+H+6+G+8;b+=ln(140,yg+H+6,100,yo-1,id);b+=ln(260,yg+H+6,300,yo-1,id);
  b+=bx(14,yo,180,H+6,["Nasal and palatal glands","secretion + vasodilation"]);b+=bx(206,yo,180,H+6,["Lacrimal gland","via V2 → zygomatic → lacrimal n."]);
  b+=tx(200,yo+H+28,"Sympathetic fibres pass through unrelayed → vasoconstriction (decongestion)",{a:"middle",fs:11});
  return dgWrap(id,400,yo+H+40,"Autonomic supply of the nose and lacrimal gland through the vidian nerve and pterygopalatine ganglion",b,
   "Where the two autonomic streams meet. Cutting the vidian nerve reduces watery rhinorrhoea but also tear secretion on that side.")};

/* 3. Salivary secretomotor pathways */
DG.salivaryPaths=()=>{const id="sp",H=36,W=180,G=12;let b="";
  const p=[["Inferior salivatory nucleus","medulla"],["Glossopharyngeal nerve (IX)",""],["Tympanic (Jacobson's) nerve","on the promontory"],["Lesser petrosal nerve","through foramen ovale"],["Otic ganglion","synapse"],["Auriculotemporal nerve (V3)",""],["Parotid gland",""]];
  const s=[["Superior salivatory nucleus","pons"],["Nervus intermedius (VII)",""],["Chorda tympani","across the TM"],["Lingual nerve (V3)",""],["Submandibular ganglion","synapse"],["Submandibular and","sublingual glands"]];
  b+=tx(14,16,"PAROTID",{b:1,c:"var(--accent)",fs:11});b+=tx(208,16,"SUBMANDIBULAR · SUBLINGUAL",{b:1,c:"var(--accent)",fs:11});
  const col=(arr,x)=>arr.forEach((r,i)=>{const y=24+i*(H+G),syn=r[1]==="synapse";b+=bx(x,y,W,H,r[1]?r:[r[0]],{fill:syn?"var(--soft)":"var(--surface)",stroke:syn?"var(--nerve)":"var(--line)",sw:syn?1.8:1.2});
    if(i<arr.length-1)b+=ln(x+W/2,y+H,x+W/2,y+H+G-1,id,{c:i<4?"var(--accent)":"var(--muted)",dash:i>=4})});
  col(p,10);col(s,210);const hh=24+7*(H+G);
  b+=tx(200,hh+4,"Solid: preganglionic · dashed: postganglionic",{a:"middle",fs:11});
  return dgWrap(id,400,hh+16,"Secretomotor pathways to the parotid and to the submandibular and sublingual glands",b,
   "Two parallel routes. Frey syndrome happens when the dashed parotid fibres in the auriculotemporal nerve regrow into skin sweat glands after parotidectomy.")};

/* 4. Tonotopy of the basilar membrane */
DG.tonotopy=()=>{const id="tt";let b="";
  b+=`<path d="M40 70 L360 52 L360 112 L40 94 Z" fill="var(--soft)" stroke="var(--line)"/>`;
  b+=`<path d="M40 74 L120 69.5 L120 90.5 L40 90 Z" fill="var(--accent)" opacity=".18"/>`;
  [[40,"20 kHz"],[120,"8 kHz"],[150,"4 kHz"],[210,"2 kHz"],[270,"1 kHz"],[320,"250 Hz"],[360,"20 Hz"]].forEach(([x,t])=>{b+=`<line x1="${x}" y1="118" x2="${x}" y2="126" stroke="var(--muted)"/>`+tx(x,140,t,{a:"middle",fs:11})});
  b+=tx(40,40,"BASE",{b:1,c:"var(--ink)",fs:11})+tx(40,26,"Narrow, stiff",{fs:11})+tx(360,40,"APEX",{b:1,c:"var(--ink)",a:"end",fs:11})+tx(360,26,"Wide, floppy",{a:"end",fs:11});
  b+=tx(40,166,"Oval and round windows at the base",{fs:11})+tx(360,166,"Helicotrema at the apex",{a:"end",fs:11});
  b+=`<line x1="150" y1="60" x2="150" y2="104" stroke="var(--accent)" stroke-width="2" stroke-dasharray="3 3"/>`+tx(150,186,"4 kHz notch: noise damage",{a:"middle",c:"var(--accent)",fs:11,b:1});
  return dgWrap(id,400,196,"The basilar membrane widens from base to apex; high frequencies are coded at the base and low at the apex",b,
   "Tonotopy. High-frequency hair cells at the base meet every sound first, which is why presbycusis, ototoxicity and noise damage start in the high frequencies.")};

/* 5. Cernea classification */
DG.cernea=()=>{const id="ce";let b="";
  const panel=(x,label,ny,desc)=>{let s="";
    s+=`<ellipse cx="${x+60}" cy="150" rx="46" ry="34" fill="var(--soft)" stroke="var(--line)"/>`+tx(x+60,176,"upper pole",{a:"middle",fs:10.5});
    s+=`<line x1="${x+60}" y1="22" x2="${x+60}" y2="118" stroke="var(--artery)" stroke-width="3"/>`;
    s+=`<path d="M${x+6} ${ny-26} Q ${x+60} ${ny-6} ${x+112} ${ny+12}" fill="none" stroke="var(--nerve)" stroke-width="2.4"/>`;
    s+=`<line x1="${x+4}" y1="116" x2="${x+116}" y2="116" stroke="var(--muted)" stroke-dasharray="3 3"/>`;
    s+=tx(x+60,206,label,{a:"middle",b:1,c:"var(--ink)",fs:12.5})+tx(x+60,222,desc,{a:"middle",fs:10.5});return s};
  b+=panel(6,"Type 1",62,"crosses > 1 cm above");b+=panel(136,"Type 2a",104,"crosses < 1 cm above");b+=panel(266,"Type 2b",140,"crosses below pole top");
  b+=tx(8,14,"Superior thyroid artery",{c:"var(--artery)",fs:11,b:1})+tx(392,14,"External laryngeal n.",{a:"end",c:"var(--nerve)",fs:11,b:1});
  return dgWrap(id,400,232,"Cernea classification of where the external laryngeal nerve crosses the superior thyroid artery relative to the upper pole",b,
   "Cernea classification. The lower the nerve crosses the superior thyroid vessels, the higher the risk at upper-pole ligation; type 2b is the most dangerous.")};

/* 6. Parathyroid and thymus descent */
DG.pouches=()=>{const id="pp";let b="";
  b+=tx(20,18,"EMBRYO: pharyngeal pouches",{b:1,c:"var(--ink)",fs:11.5})+tx(236,18,"ADULT POSITION",{b:1,c:"var(--ink)",fs:11.5});
  [["1st","middle ear, ET"],["2nd","tonsillar fossa"],["3rd","inferior parathyroid + thymus"],["4th","superior parathyroid + C cells"]].forEach((r,i)=>{
    const y=30+i*52;b+=bx(20,y,164,40,[r[0]+" pouch",r[1]],{stroke:i>=2?"var(--accent)":"var(--line)",sw:i>=2?1.8:1.2})});
  b+=`<ellipse cx="300" cy="120" rx="44" ry="62" fill="var(--soft)" stroke="var(--line)"/>`+tx(300,124,"thyroid lobe",{a:"middle",fs:10.5});
  b+=`<circle cx="320" cy="78" r="9" fill="var(--nerve)"/>`+tx(334,74,"superior",{fs:10.5,c:"var(--ink)"});
  b+=`<circle cx="320" cy="168" r="9" fill="var(--nerve)"/>`+tx(334,172,"inferior",{fs:10.5,c:"var(--ink)"});
  b+=bx(250,214,100,30,["Thymus","mediastinum"],{fill:"var(--surface)",fs:11});
  b+=`<path d="M184 136 C 240 140, 260 160, 309 168" fill="none" stroke="var(--accent)" stroke-width="1.8" marker-end="url(#ar-${id})"/>`;
  b+=`<path d="M184 140 C 220 180, 250 200, 298 214" fill="none" stroke="var(--accent)" stroke-width="1.4" stroke-dasharray="4 3" marker-end="url(#ar-${id})"/>`;
  b+=`<path d="M184 190 C 240 160, 270 100, 309 80" fill="none" stroke="var(--vein)" stroke-width="1.8" marker-end="url(#ar-${id})"/>`;
  b+=tx(200,268,"The 3rd pouch starts higher but its gland ends lower:",{a:"middle",fs:11})+tx(200,284,"pulled down by the thymus, so inferior glands are the ectopic ones.",{a:"middle",fs:11});
  return dgWrap(id,400,294,"The third pouch gives the inferior parathyroid and thymus and migrates past the fourth pouch, whose gland becomes superior",b,
   "Why the inferior parathyroid comes from the 3rd pouch: it descends with the thymus past the 4th-pouch gland. Look for missing inferior glands in the thymus.")};

/* 7. Middle ear transformer */
DG.transformer=()=>{const id="tf";let b="";
  b+=`<ellipse cx="80" cy="84" rx="54" ry="62" fill="var(--soft)" stroke="var(--line)"/>`+tx(80,80,"TM",{a:"middle",b:1,c:"var(--ink)",fs:13})+tx(80,96,"~55 mm² effective",{a:"middle",fs:10.5});
  b+=`<ellipse cx="318" cy="84" rx="12" ry="6" fill="var(--soft)" stroke="var(--accent)" stroke-width="1.8"/>`+tx(318,108,"Footplate",{a:"middle",b:1,c:"var(--ink)",fs:12})+tx(318,123,"~3.2 mm²",{a:"middle",fs:10.5});
  b+=ln(140,84,300,84,id,{w:2});b+=tx(220,74,"area ratio ≈ 17 : 1",{a:"middle",b:1,c:"var(--ink)",fs:12});
  b+=`<line x1="150" y1="150" x2="290" y2="150" stroke="var(--ink)" stroke-width="3"/><polygon points="230,150 222,164 238,164" fill="var(--muted)"/>`;
  b+=tx(186,144,"malleus handle",{a:"middle",fs:10.5})+tx(262,144,"incus",{a:"middle",fs:10.5})+tx(220,184,"ossicular lever ≈ 1.3 : 1",{a:"middle",b:1,c:"var(--ink)",fs:12});
  b+=tx(200,214,"17 × 1.3 ≈ 22× pressure gain ≈ 25–30 dB",{a:"middle",b:1,c:"var(--accent)",fs:12.5});
  return dgWrap(id,400,226,"Middle ear impedance matching: tympanic membrane to footplate area ratio and ossicular lever",b,
   "Why a total ossicular discontinuity behind an intact drum gives a maximal conductive loss of about 60 dB, while a perforation alone causes much less.")};

const DIAG_FOR={"Intratemporal segments":"facialCourse","Nerve supply and lymphatics":"vidian","Parotid duct and nerves":"salivaryPaths",
 "Membranous labyrinth":"tonotopy","Arterial supply":"cernea","Parathyroid glands":"pouches","Ossicles":"transformer"};

/* 8. Eustachian tube: infant vs adult */
DG.etAge=()=>{const id="et";let b="";
  const panel=(x,title,ang,len,sub)=>{let s="";const ox=x+150,oy=56,rad=ang*Math.PI/180,ex=ox-len*Math.cos(rad),ey=oy+len*Math.sin(rad);
    s+=tx(x+8,18,title,{b:1,c:"var(--ink)",fs:13});
    s+=`<line x1="${x+8}" y1="${oy}" x2="${ox}" y2="${oy}" stroke="var(--line)" stroke-dasharray="3 3"/>`;
    s+=`<line x1="${ox}" y1="${oy}" x2="${ex}" y2="${ey}" stroke="var(--accent)" stroke-width="${ang<20?8:5}" stroke-linecap="round"/>`;
    s+=`<circle cx="${ox}" cy="${oy}" r="9" fill="var(--soft)" stroke="var(--muted)"/>`+tx(ox,oy-16,"middle ear",{a:"middle",fs:10.5});
    s+=`<circle cx="${ex}" cy="${ey}" r="9" fill="var(--soft)" stroke="var(--muted)"/>`+tx(ex,ey+24,"nasopharynx",{a:"middle",fs:10.5});
    s+=tx(ox-40,oy+(ang<20?-6:18),ang+"°",{a:"middle",b:1,c:"var(--accent)",fs:12});
    s+=tx(x+95,190,sub,{a:"middle",fs:11});return s};
  b+=panel(0,"Infant",10,120,"~18 mm · wide · nearly horizontal");b+=panel(205,"Adult",45,120,"~36 mm · narrow · steep");
  b+=`<line x1="200" y1="8" x2="200" y2="176" stroke="var(--line)"/>`;
  b+=tx(200,216,"Short, wide, flat tube: easy reflux in, poor drainage out",{a:"middle",b:1,c:"var(--ink)",fs:11.5});
  return dgWrap(id,400,226,"Eustachian tube in the infant is shorter, wider and nearly horizontal compared with the adult",b,
   "Infant versus adult Eustachian tube. The angle and length change explain why otitis media peaks in early childhood and settles as the skull base grows.")};

/* 9. Thyroglossal tract */
DG.thyroDescent=()=>{const id="tg";let b="";
  b+=`<path d="M40 44 Q 120 22 210 52" fill="none" stroke="var(--line)" stroke-width="12" stroke-linecap="round"/>`+tx(130,20,"tongue",{a:"middle",fs:10.5});
  b+=`<circle cx="96" cy="38" r="5" fill="var(--accent)"/>`;
  b+=`<rect x="78" y="118" width="64" height="12" rx="6" fill="var(--soft)" stroke="var(--muted)"/>`+tx(110,146,"hyoid",{a:"middle",fs:10.5});
  b+=`<path d="M96 40 C 94 80, 92 106, 104 116 C 120 128, 96 136, 100 154 L 102 214" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 3"/>`;
  b+=`<path d="M84 214 q 18 -14 36 0 q 0 28 -18 32 q -18 -4 -18 -32z" fill="var(--soft)" stroke="var(--line)"/>`+tx(102,262,"thyroid (week 7)",{a:"middle",fs:10.5});
  const lab=(x,y,t1,t2)=>`<circle cx="${x}" cy="${y}" r="7" fill="none" stroke="var(--nerve)" stroke-width="2"/><line x1="${x+8}" y1="${y}" x2="214" y2="${y}" stroke="var(--line)"/>`+tx(220,y-2,t1,{fs:11,c:"var(--ink)",b:1})+tx(220,y+12,t2,{fs:10.5});
  b+=lab(96,38,"Foramen caecum","origin of the thyroid");b+=lab(94,80,"Lingual thyroid","failure to descend");
  b+=lab(104,124,"At or below hyoid","commonest cyst site");b+=lab(102,184,"Pyramidal lobe","lower end of the duct");
  b+=tx(200,288,"Sistrunk's operation removes the middle of the hyoid with the tract.",{a:"middle",fs:11});
  return dgWrap(id,400,298,"Descent of the thyroid from the foramen caecum past the hyoid, with the sites of thyroglossal anomalies",b,
   "Thyroglossal tract. Remnants along the path explain the midline neck cyst that rises with tongue protrusion, and why the hyoid body is removed with it.")};

/* 10. Facial prominences */
DG.faceProm=()=>{const id="fp";let b="";
  b+=`<ellipse cx="200" cy="58" rx="120" ry="44" fill="var(--soft)" stroke="var(--line)"/>`+tx(200,34,"Frontonasal prominence",{a:"middle",b:1,c:"var(--ink)",fs:12});
  b+=`<ellipse cx="176" cy="80" rx="18" ry="20" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/><ellipse cx="224" cy="80" rx="18" ry="20" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>`;
  b+=tx(200,62,"medial nasal",{a:"middle",fs:10.5,c:"var(--accent)",b:1});
  b+=`<ellipse cx="132" cy="72" rx="13" ry="18" fill="var(--surface)" stroke="var(--line)"/><ellipse cx="268" cy="72" rx="13" ry="18" fill="var(--surface)" stroke="var(--line)"/>`;
  b+=tx(118,48,"lateral nasal",{a:"end",fs:10.5})+tx(282,48,"lateral nasal",{fs:10.5});
  b+=`<ellipse cx="88" cy="132" rx="52" ry="26" fill="var(--soft)" stroke="var(--line)"/><ellipse cx="312" cy="132" rx="52" ry="26" fill="var(--soft)" stroke="var(--line)"/>`+tx(88,136,"maxillary",{a:"middle",b:1,c:"var(--ink)",fs:11})+tx(312,136,"maxillary",{a:"middle",b:1,c:"var(--ink)",fs:11});
  b+=`<rect x="146" y="124" width="108" height="10" rx="5" fill="var(--bg)" stroke="var(--line)"/>`+tx(200,152,"stomodeum",{a:"middle",fs:10.5});
  b+=`<path d="M60 176 Q 200 214 340 176 L 340 194 Q 200 234 60 194 Z" fill="var(--soft)" stroke="var(--line)"/>`+tx(200,202,"mandibular prominences (fuse)",{a:"middle",b:1,c:"var(--ink)",fs:11});
  b+=`<line x1="150" y1="104" x2="140" y2="116" stroke="var(--artery)" stroke-width="3" stroke-linecap="round"/>`;
  b+=`<line x1="118" y1="88" x2="108" y2="108" stroke="var(--vein)" stroke-width="2" stroke-dasharray="3 2"/>`;
  b+=tx(14,252,"Red: cleft lip site (maxillary + medial nasal fail to fuse)",{fs:11,c:"var(--artery)"});
  b+=tx(14,270,"Blue dashed: nasolacrimal groove (maxillary + lateral nasal)",{fs:11,c:"var(--vein)"});
  b+=tx(14,288,"Medial nasal prominences fuse: philtrum, premaxilla, primary palate",{fs:11});
  return dgWrap(id,400,298,"Facial prominences around the stomodeum, with the site of cleft lip between the maxillary and medial nasal prominences",b,
   "Facial prominences at about week 5. Cleft lip forms where the maxillary and medial nasal prominences fail to fuse, beside the philtrum.")};
Object.assign(DIAG_FOR,{"Infant vs adult tube":"etAge","Development of the thyroid and parathyroids":"thyroDescent","Development of the face":"faceProm"});

/* ---------------- TABLES & MNEMONICS ---------------- */
function tableHTML(t){return `<section class="tbl" id="tb-${t.id}"><header><h3>${esc(t.title)}</h3>${starBtn("tb:"+t.id,"Save table")}</header>
  <div class="tscroll"><table><thead><tr>${t.head.map(h=>`<th scope="col">${esc(h)}</th>`).join("")}</tr></thead>
  <tbody>${t.rows.map(r=>`<tr>${r.map((c,i)=>i===0?`<th scope="row">${esc(c)}</th>`:`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
  ${t.note?`<p class="tnote">${esc(t.note)}</p>`:""}<p class="tregions">${t.regions.map(id=>RMAP[id]?`<button class="linkbtn" data-go="region:${id}">${esc(RMAP[id].name)}</button>`:"").join(" · ")}</p></section>`}
function mnemHTML(list){return `<div class="mnems">${list.map(m=>`<div class="mnem"><span class="eyebrow">${esc(m.topic)}</span><b>${esc(m.m)}</b><span>${esc(m.x)}</span></div>`).join("")}</div>`}
function regionTablesHTML(id){const ts=TABLES.filter(t=>t.regions.includes(id)),ms=MNEM.filter(m=>m.r===id);if(!ts.length&&!ms.length)return"";
  return (ts.length?`<div class="h2row"><h2>Tables</h2><span class="eyebrow">${ts.length}</span></div>${ts.map(tableHTML).join("")}`:"")+
   (ms.length?`<div class="h2row"><h2>Mnemonics</h2><span class="eyebrow">${ms.length}</span></div>${mnemHTML(ms)}`:"")}
let TBF="all";
function vTables(arg,opt){
  const ts=TABLES.filter(t=>TBF==="all"||t.regions.includes(TBF)),ms=MNEM.filter(m=>TBF==="all"||m.r===TBF);
  V().innerHTML=`<div class="hero"><span class="eyebrow">Tables &amp; mnemonics</span><h1>Compare and remember</h1><p class="lede">${TABLES.length} comparison tables and ${MNEM.length} mnemonics for the facts examiners love to contrast.</p></div>
  <label class="fieldlabel" for="tbf">Region</label><select id="tbf" class="select"><option value="all">All regions</option>${REGIONS.map(r=>`<option value="${r.id}">${esc(r.name)}</option>`).join("")}</select>
  <nav class="jump" aria-label="Tables">${ts.map(t=>`<a href="#tb-${t.id}" data-jump="tb-${t.id}">${esc(t.title)}</a>`).join("")}${ms.length?`<a href="#mnemonics" data-jump="mnemonics">Mnemonics</a>`:""}</nav>
  ${ts.map(tableHTML).join("")||`<p class="empty">No tables for this region yet.</p>`}
  ${ms.length?`<div class="h2row" id="mnemonics"><h2>Mnemonics</h2><span class="eyebrow">${ms.length}</span></div>${mnemHTML(ms)}`:""}`;
  $("#tbf").value=TBF;$("#tbf").onchange=e=>{TBF=e.target.value;vTables()};
  if(opt&&opt.sec)setTimeout(()=>{const el=document.getElementById(opt.sec);if(el)el.scrollIntoView({block:"start"})},40)}

/* ---------------- LABEL DRILLS ---------------- */
const DRILLKEYS=Object.keys(OCC).filter(k=>FIG[k]);
const drillCount=id=>DRILLKEYS.filter(k=>FIG[k][3]===id).length;
const drillDue=k=>{const s=ST.drill&&ST.drill[k];return !s||s.d<=Date.now()};
const drillNew=k=>!(ST.drill&&ST.drill[k]);
function studySwitch(){} /* the version in use is defined further down */
let DR=null;
function startDrill(r){const all=DRILLKEYS.filter(k=>r==="all"||FIG[k][3]===r);
  const due=shuffle(all.filter(k=>drillDue(k)&&!drillNew(k))),fresh=shuffle(all.filter(drillNew));
  let q=due.concat(fresh).slice(0,12);if(!q.length)q=shuffle(all).slice(0,12);
  DR={r,q,i:0};loadFig();go("drill")}
function loadFig(){const k=DR.q[DR.i];if(!k)return;const n=OCC[k].length;DR.order=shuffle([...Array(n).keys()]);DR.t=0;DR.shown=new Set();DR.known=0;DR.zoom=DR.zoom||false;DR.revealAll=false}
document.addEventListener("click",e=>{const b=e.target.closest("[data-drill]");if(b){e.preventDefault();startDrill(b.dataset.drill)}});
function vDrill(){
  if(!DR){ST.drill=ST.drill||{};
    const rows=REGIONS.filter(r=>drillCount(r.id)).map(r=>{const ks=DRILLKEYS.filter(k=>FIG[k][3]===r.id),d=ks.filter(k=>drillDue(k)&&!drillNew(k)).length,n=ks.filter(drillNew).length;
      return `<div class="deckrow"><span><strong>${esc(r.name)}</strong><small>${ks.length} figures · ${d} due · ${n} new</small></span><button class="btn" data-drill="${r.id}">Drill</button></div>`}).join("");
    const masks=DRILLKEYS.reduce((a,k)=>a+OCC[k].length,0);
    V().innerHTML=`${studySwitch("drill")}<div class="hero"><span class="eyebrow">Label drills</span><h1>Name the hidden structure</h1><p class="lede">The labels on ${DRILLKEYS.length} figures are covered (${masks} labels in all). One label at a time is highlighted: say its name, reveal it, and mark whether you knew it. Figures you know well come back less often.</p></div>
    <div class="actions"><button class="btn primary" data-drill="all">Drill all regions</button></div>
    <div class="h2row"><h2>By region</h2></div><div class="decks">${rows}</div>
    <p class="sync">Labels on the ENT Steps and Doss figures were checked by hand. Covers on the El-Fiky plates were placed automatically from the text on each plate: a label printed over two or three lines is one item, and titles and captions are left visible. If a cover looks off, use "Reveal all" to see the original figure.</p>`;return}
  const k=DR.q[DR.i];
  if(!k){V().innerHTML=`${studySwitch("drill")}<div class="hero"><span class="eyebrow">Label drills</span><h1>Session complete</h1><p class="lede">${DR.q.length} figures drilled. They'll come back on a spaced schedule.</p></div><div class="actions"><button class="btn primary" data-drill="${DR.r}">Drill more</button><button class="btn" data-drillmenu>All regions</button></div>`;return}
  const ms=OCC[k],tgt=DR.order[DR.t],done=DR.t>=ms.length||DR.revealAll;
  const masks=ms.map((g,i)=>{const shown=DR.revealAll||DR.shown.has(i),isT=i===tgt&&!done;
    return g.map((m,j)=>`<button class="mask ${shown?"open":""} ${isT?"target":""}" data-mask="${i}" style="left:${m[0]*100}%;top:${m[1]*100}%;width:${m[2]*100}%;height:${m[3]*100}%" aria-label="${shown?"Revealed label":isT?"Hidden label to name":"Hidden label"}">${isT&&j===0?"?":""}</button>`).join("")}).join("");
  V().innerHTML=`<div class="hero"><span class="eyebrow">Figure ${DR.i+1} of ${DR.q.length} · ${esc(RMAP[FIG[k][3]].name)}</span><h2 class="dtitle">${esc(FIG[k][0])}</h2></div>
  <div class="dwrap ${DR.zoom?"zoom":""}"><div class="dstage"><img src="${figSrc(k)}" alt="${esc(FIG[k][0])}">${masks}</div></div>
  <div class="dbar"><span class="counter">${done?`${DR.known} of ${ms.length} known`:`Label ${DR.t+1} of ${ms.length} · known so far ${DR.known}`}</span>
   <button class="linkbtn" data-dzoom>${DR.zoom?"Fit to screen":"Zoom in"}</button></div>
  ${done?`<div class="actions"><button class="btn primary" data-dnext>${DR.i+1<DR.q.length?"Next figure":"Finish"}</button><button class="btn" data-dredo>Drill this figure again</button></div>`:
   DR.shown.has(tgt)?`<div class="rate2"><button class="again" data-dmark="0">Missed it</button><button class="easy" data-dmark="1">Knew it</button></div>`:
   `<div class="actions"><button class="btn primary" data-dshow>Reveal the highlighted label</button></div>`}
  <div class="actions"><span class="sp"></span>${done?"":`<button class="linkbtn" data-dall>Reveal all and skip</button>`}<button class="linkbtn" data-fig="${k}">Open full figure</button><button class="linkbtn" data-drillmenu>End drill</button></div>`;
}
function finishFig(){const k=DR.q[DR.i],ms=OCC[k],p=DR.revealAll&&DR.t<ms.length?0:DR.known/ms.length;ST.drill=ST.drill||{};
  const s=ST.drill[k]||{b:0};const b=p>=.9?Math.min(6,s.b+1):p>=.6?Math.max(1,s.b):0;
  ST.drill[k]={b,d:b===0?Date.now()+6e5:Date.now()+INT[b]*864e5};studied()}
document.addEventListener("click",e=>{if(!DR&&!e.target.closest("[data-drillmenu]"))return;
  if(e.target.closest("[data-drillmenu]")){DR=null;vDrill();return}
  if(e.target.closest("[data-dzoom]")){DR.zoom=!DR.zoom;vDrill();return}
  if(e.target.closest("[data-dshow]")){DR.shown.add(DR.order[DR.t]);vDrill();return}
  const mk=e.target.closest("[data-mask]");if(mk){const i=+mk.dataset.mask;if(i===DR.order[DR.t]&&!DR.shown.has(i)){DR.shown.add(i);vDrill()}return}
  const m=e.target.closest("[data-dmark]");if(m){if(m.dataset.dmark==="1")DR.known++;DR.t++;if(DR.t>=OCC[DR.q[DR.i]].length)finishFig();vDrill();return}
  if(e.target.closest("[data-dall]")){DR.revealAll=true;finishFig();vDrill();return}
  if(e.target.closest("[data-dredo]")){loadFig();vDrill();return}
  if(e.target.closest("[data-dnext]")){DR.i++;loadFig();vDrill();window.scrollTo(0,0)}
});

/* ---------------- PDF DOWNLOADS ---------------- */
document.addEventListener("click",async e=>{const b=e.target.closest("[data-pdf]");if(!b)return;e.preventDefault();
  const id=b.dataset.pdf,r=RMAP[id],name=(b.dataset.pdfname||("ENT Anatomy - "+r.name)).replace(/[&]/g,"and").replace(/[^\w ,.-]/g,"")+".pdf";
  const label=b.innerHTML;b.disabled=true;b.classList.add("pdfbusy");
  if(window.Android){try{Android.openPdf(id,name)}catch(err){toast("Couldn't open the PDF")}b.disabled=false;b.classList.remove("pdfbusy");b.innerHTML=label;return}
  try{const dl=window.claude&&window.claude.use?await window.claude.use("downloads"):null;
    /* fetch the file first (from the offline copy when there is one), so a slow or failed download never navigates away from the app */
    const res=await fetch("pdf/"+id+".pdf");if(!res.ok)throw new Error("fetch");const blob=await res.blob();
    if(blob.size<1000||!/pdf/i.test(blob.type||"application/pdf"))throw new Error("fetch");
    if(dl){await dl.save({filename:name,data:blob});toast("PDF saved")}
    else{const file=new Blob([blob],{type:"application/pdf"}),u=URL.createObjectURL(file),ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
      if(ios){if(!window.open(u,"_blank"))location.href=u}
      else{const a=document.createElement("a");a.href=u;a.download=name;a.rel="noopener";document.body.appendChild(a);a.click();a.remove();toast("PDF saved to your downloads")}
      setTimeout(()=>URL.revokeObjectURL(u),60000)}}
  catch(err){const c=err&&err.code;toast(c==="declined"?"Download cancelled":c==="rate_limited"?"Another download is waiting for your answer":navigator.onLine===false?"This PDF isn't saved offline yet. Connect to the internet and try again.":"Couldn't prepare the PDF. Try again in a moment.")}
  b.disabled=false;b.classList.remove("pdfbusy");b.innerHTML=label});

/* ================= v8 FEATURES: zoom & pan, mistake notebook, tracer, build the order ================= */

/* ---------------- PAN & ZOOM ---------------- */
class PZ{
  constructor(box,stage,o={}){this.box=box;this.stage=stage;this.o=o;this.s=o.s||1;this.x=o.x||0;this.y=o.y||0;this.max=o.max||6;
    this.p=new Map();this.drag=false;this.lastTap=0;
    stage.style.transformOrigin="0 0";
    box.addEventListener("pointerdown",e=>this.down(e));
    this.mv=e=>this.move(e);this.up=e=>this.release(e);
    box.addEventListener("wheel",e=>{if(o.wheelNeedsCtrl&&!e.ctrlKey)return;e.preventDefault();const r=box.getBoundingClientRect();
      this.zoomAt(e.clientX-r.left,e.clientY-r.top,this.s*Math.exp(-e.deltaY*(e.ctrlKey?0.01:0.0025)))},{passive:false});
    box.addEventListener("click",e=>{if(this.drag){e.stopPropagation();e.preventDefault();this.drag=false}},true);
    this.apply()}
  down(e){if(e.button>0)return;if(e.target.closest(".pzctl"))return;
    this.p.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY});
    if(this.p.size===1){this.start={x:this.x,y:this.y,cx:e.clientX,cy:e.clientY,t:Date.now()};this.drag=false;this.pinched=false;
      window.addEventListener("pointermove",this.mv);window.addEventListener("pointerup",this.up);window.addEventListener("pointercancel",this.up)}
    if(this.p.size===2){const [a,b]=[...this.p.values()];this.pin={d:Math.hypot(a.x-b.x,a.y-b.y),s:this.s};this.pinched=true}}
  move(e){const q=this.p.get(e.pointerId);if(!q)return;q.x=e.clientX;q.y=e.clientY;
    if(this.p.size>=2){const [a,b]=[...this.p.values()].slice(0,2);const d=Math.hypot(a.x-b.x,a.y-b.y);const r=this.box.getBoundingClientRect();
      this.zoomAt((a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top,this.pin.s*d/Math.max(1,this.pin.d));this.drag=true;e.preventDefault();return}
    const dx=e.clientX-this.start.cx,dy=e.clientY-this.start.cy;
    if(Math.hypot(dx,dy)>6)this.drag=true;
    if(this.s>1.01&&this.drag){this.x=this.start.x+dx;this.y=this.start.y+dy;this.clamp();this.apply();e.preventDefault()}}
  release(e){const q=this.p.get(e.pointerId);this.p.delete(e.pointerId);
    if(this.p.size===1&&this.pinched){const r=[...this.p.values()][0];this.start={x:this.x,y:this.y,cx:r.x,cy:r.y,t:Date.now()};return}
    if(this.p.size)return;
    window.removeEventListener("pointermove",this.mv);window.removeEventListener("pointerup",this.up);window.removeEventListener("pointercancel",this.up);
    if(!q)return;const dx=q.x-q.x0,dy=q.y-q.y0;
    if(!this.pinched&&this.s<=1.01&&this.o.onSwipe&&Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5){this.drag=true;this.o.onSwipe(dx<0?1:-1);return}
    if(!this.drag&&!this.pinched){const now=Date.now();
      if(now-this.lastTap<320&&Math.hypot(q.x-this.tapX,q.y-this.tapY)<30){const r=this.box.getBoundingClientRect();
        if(this.s>1.05)this.reset();else this.zoomAt(q.x-r.left,q.y-r.top,2.5);this.lastTap=0;this.drag=true}
      else{this.lastTap=now;this.tapX=q.x;this.tapY=q.y}}
    this.save()}
  zoomAt(px,py,ns){ns=Math.max(1,Math.min(this.max,ns));this.x=px-(px-this.x)*(ns/this.s);this.y=py-(py-this.y)*(ns/this.s);this.s=ns;this.clamp();this.apply();this.save()}
  zoomBy(f){this.zoomAt(this.box.clientWidth/2,this.box.clientHeight/2,this.s*f)}
  reset(){this.s=1;this.x=0;this.y=0;this.clamp();this.apply();this.save()}
  clamp(){const W=this.box.clientWidth,H=this.box.clientHeight,sw=this.stage.offsetWidth*this.s,sh=this.stage.offsetHeight*this.s;
    this.x=sw<=W?(W-sw)/2:Math.min(0,Math.max(W-sw,this.x));this.y=sh<=H?(H-sh)/2:Math.min(0,Math.max(H-sh,this.y))}
  apply(){this.stage.style.transform=`translate(${this.x}px,${this.y}px) scale(${this.s})`;
    this.box.classList.toggle("zoomed",this.s>1.01);if(this.o.touchIdle)this.box.style.touchAction=this.s>1.01?"none":this.o.touchIdle;
    const l=this.box.querySelector(".pzpct");if(l)l.textContent=Math.round(this.s*100)+"%"}
  save(){if(this.o.onChange)this.o.onChange({s:this.s,x:this.x,y:this.y})}}
const PZCTL=`<div class="pzctl" role="group" aria-label="Zoom controls"><button type="button" data-pz="out" aria-label="Zoom out">−</button><span class="pzpct">100%</span><button type="button" data-pz="in" aria-label="Zoom in">+</button><button type="button" data-pz="fit" aria-label="Fit to screen">Fit</button></div>`;
let PZLB=null,PZDR=null;
document.addEventListener("click",e=>{const b=e.target.closest("[data-pz]");if(!b)return;e.preventDefault();e.stopPropagation();
  const box=b.closest(".pzbox"),z=box&&box._pz;if(!z)return;const a=b.dataset.pz;if(a==="in")z.zoomBy(1.5);else if(a==="out")z.zoomBy(1/1.5);else z.reset()},true);

/* lightbox with pinch, wheel, double-tap and buttons */
drawLB=function(){let el=$("#lb");if(!LB){if(el)el.remove();document.body.style.overflow="";PZLB=null;return}
  if(!el){el=document.createElement("div");el.id="lb";el.className="lb";el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");document.body.appendChild(el)}
  document.body.style.overflow="hidden";LB.zoom=true;const k=LB.set[LB.i],n=LB.set.length,r=RMAP[FIG[k][3]];
  el.innerHTML=`<div class="lbbar"><span class="counter">${LB.i+1} / ${n}</span><span class="sp"></span>
   <button class="iconbtn" data-star="fig:${k}" aria-pressed="${!!ST.stars["fig:"+k]}">${ST.stars["fig:"+k]?"Saved":"Save"}</button>
   <button class="iconbtn" data-lb="close" aria-label="Close">Close</button></div>
   <div class="lbimg pzbox" id="pzbox"><div class="pzstage"><img src="${figSrc(k)}" alt="${esc(FIG[k][0])}" draggable="false"></div>${PZCTL}</div>
   <div class="lbcap"><b>${esc(FIG[k][0])}</b><small>${figCite(k)}${r?` · ${esc(r.name)}`:""} · pinch, scroll or double-tap to zoom</small>
   ${n>1?`<span class="lbnav"><button class="btn" data-lb="prev" ${LB.i?"":"disabled"}>Previous</button><button class="btn" data-lb="next" ${LB.i<n-1?"":"disabled"}>Next</button></span>`:""}</div>`;
  const box=$("#pzbox",el),stg=box.querySelector(".pzstage"),im=stg.querySelector("img");
  const fit=()=>{if(!im.naturalWidth)return;const W=box.clientWidth-16,H=box.clientHeight-16,f=Math.min(W/im.naturalWidth,H/im.naturalHeight,2.5);
    stg.style.width=im.naturalWidth*f+"px";stg.style.height=im.naturalHeight*f+"px";if(PZLB){PZLB.clamp();PZLB.apply()}};
  PZLB=box._pz=new PZ(box,stg,{max:8,onSwipe:d=>{const ni=LB.i+d;if(ni>=0&&ni<LB.set.length){LB.i=ni;drawLB()}}});LB.fit=fit;
  if(im.complete)fit();else im.addEventListener("load",fit);
  const c=el.querySelector('[data-lb="close"]');if(c)c.focus({preventScroll:true})};
document.addEventListener("keydown",e=>{if(!LB||!PZLB)return;if(e.key==="+"||e.key==="=")PZLB.zoomBy(1.5);else if(e.key==="-")PZLB.zoomBy(1/1.5);else if(e.key==="0")PZLB.reset()});
window.addEventListener("resize",()=>{if(PZLB){if(LB&&LB.fit)LB.fit();PZLB.clamp();PZLB.apply()}if(PZDR){PZDR.clamp();PZDR.apply()}});

/* ---------------- MISTAKE NOTEBOOK: tracking ---------------- */
function MS(){ST.miss=ST.miss||{q:{},c:{},d:{}};ST.miss.q=ST.miss.q||{};ST.miss.c=ST.miss.c||{};ST.miss.d=ST.miss.d||{};return ST.miss}
const QMAP={};QUIZ.forEach(q=>QMAP[q.id]=q);const CMAP={};CARDS.forEach(c=>CMAP[c.id]=c);
function missCounts(r){const m=MS();
  const q=Object.keys(m.q).filter(id=>QMAP[id]&&(!r||QMAP[id].r===r)).length;
  const c=Object.keys(m.c).filter(id=>CMAP[id]&&(!r||CMAP[id].r===r)).length;
  const dk=Object.keys(m.d).filter(k=>OCC[k]&&FIG[k]&&(m.d[k].l||[]).length&&(!r||FIG[k][3]===r));
  const d=dk.reduce((a,k)=>a+m.d[k].l.filter(i=>i<OCC[k].length).length,0);
  return {q,c,d,df:dk.length,total:q+c+d}}
document.addEventListener("click",e=>{
  if(e.target.closest("[data-opt]")&&QZ&&QZ.ans[QZ.i]!=null){const q=QZ.qs[QZ.i];if(!q._lg){q._lg=1;const m=MS();
      if(QZ.ans[QZ.i]===q.c){if(m.q[q.id]){delete m.q[q.id];if(QZ.mist)toast("Cleared from your mistakes")}}else m.q[q.id]={t:Date.now(),n:((m.q[q.id]||{}).n||0)+1};save()}}
  const rt=e.target.closest("[data-rate]");if(rt&&FC){const c=FC.q[FC.i-1];if(c){const g=+rt.dataset.rate,m=MS();
      if(g===0)m.c[c.id]={t:Date.now(),n:((m.c[c.id]||{}).n||0)+1};else if(g>=2)delete m.c[c.id];save()}}
  const dm=e.target.closest("[data-dmark]");if(dm&&DR){const k=DR.q[DR.i],idx=DR.order[DR.t-1];if(k!=null&&idx!=null){const m=MS();
      const rec=m.d[k]||{l:[],t:0};const set=new Set(rec.l);if(dm.dataset.dmark==="0")set.add(idx);else set.delete(idx);
      rec.l=[...set];rec.t=Date.now();if(rec.l.length)m.d[k]=rec;else delete m.d[k];save();
      if(DR.mist&&DR.t>=DR.mcount&&!DR.revealAll){DR.revealAll=true;vDrill()}}}
});
/* drill in mistake mode: only the missed labels are asked; the rest stay visible as context */
const _loadFig=loadFig;
loadFig=function(){_loadFig();if(!DR||!DR.mist)return;const k=DR.q[DR.i];if(!k)return;const n=OCC[k].length;
  const miss=((MS().d[k]||{}).l||[]).filter(i=>i<n);const others=[...Array(n).keys()].filter(i=>!miss.includes(i));
  DR.order=shuffle(miss).concat(others);DR.shown=new Set(others);DR.mcount=miss.length||n;if(!miss.length){DR.order=shuffle([...Array(n).keys()]);DR.shown=new Set()}};

/* drill view: pan & zoom stage, mistake-mode counter */
let DRZ={};
const _vDrill=vDrill;
vDrill=function(){_vDrill.apply(this,arguments);PZDR=null;if(!DR)return;const k=DR.q[DR.i];const wrap=$(".dwrap");if(!k||!wrap)return;
  DR.zoom=false;wrap.classList.remove("zoom");wrap.classList.add("pzbox");const z=$("[data-dzoom]");if(z)z.remove();
  wrap.insertAdjacentHTML("beforeend",PZCTL);const st=DRZ.k===k?DRZ:{};
  PZDR=wrap._pz=new PZ(wrap,wrap.querySelector(".dstage"),{max:6,s:st.s,x:st.x,y:st.y,wheelNeedsCtrl:true,touchIdle:"pan-y",onChange:v=>{DRZ={k,...v}}});
  const tm=wrap.querySelector(".mask.target");
  if(tm&&PZDR.s>1.01){const W=wrap.clientWidth,H=wrap.clientHeight,cx=(tm.offsetLeft+tm.offsetWidth/2)*PZDR.s,cy=(tm.offsetTop+tm.offsetHeight/2)*PZDR.s;
    PZDR.x=W/2-cx;PZDR.y=H/2-cy;PZDR.clamp();PZDR.apply();PZDR.save()}
  const hint=$(".dbar .counter");
  if(DR.mist&&hint){const done=DR.t>=DR.mcount||DR.revealAll;hint.textContent=done?`${DR.known} of ${DR.mcount} missed labels known`:`Missed label ${DR.t+1} of ${DR.mcount} · known so far ${DR.known}`}};

/* ---------------- MISTAKE NOTEBOOK: view & redo ---------------- */
let MSR="all";
function startMistakes(kind,r){const m=MS(),inR=x=>r==="all"||x===r;
  if(kind==="q"){const pool=Object.keys(m.q).map(id=>QMAP[id]).filter(q=>q&&inR(q.r));if(!pool.length)return toast("No missed questions here");
    QZ={r:r==="all"?"all":r,qs:shuffle(pool).map(q=>({...q,order:shuffle(q.o.map((_,i)=>i))})),i:0,ans:[],mist:true};go("quiz")}
  else if(kind==="c"){const pool=Object.keys(m.c).map(id=>CMAP[id]).filter(c=>c&&inR(c.r));if(!pool.length)return toast("No missed cards here");
    FC={r:r==="all"?"all":r,mode:"all",q:shuffle(pool),i:0,flip:false,seen:0};go("cards")}
  else{const ks=Object.keys(m.d).filter(k=>OCC[k]&&FIG[k]&&inR(FIG[k][3])&&(m.d[k].l||[]).some(i=>i<OCC[k].length));if(!ks.length)return toast("No missed labels here");
    DR={r:r==="all"?"all":r,q:shuffle(ks),i:0,mist:true};loadFig();go("drill")}}
function vMistakes(){const m=MS(),R=MSR==="all"?null:MSR,cn=missCounts(R),inR=x=>!R||x===R;
  const qs=Object.keys(m.q).map(id=>[QMAP[id],m.q[id]]).filter(([q])=>q&&inR(q.r)).sort((a,b)=>b[1].t-a[1].t);
  const cs=Object.keys(m.c).map(id=>[CMAP[id],m.c[id]]).filter(([c])=>c&&inR(c.r)).sort((a,b)=>b[1].t-a[1].t);
  const ds=Object.keys(m.d).filter(k=>OCC[k]&&FIG[k]&&inR(FIG[k][3])&&(m.d[k].l||[]).length).sort((a,b)=>m.d[b].t-m.d[a].t);
  const regs=REGIONS.map(r=>[r,missCounts(r.id).total]).filter(x=>x[1]);
  V().innerHTML=`${studySwitch("mistakes")}<div class="hero"><span class="eyebrow">Mistake notebook</span><h1>What you got wrong</h1><p class="lede">Every MCQ you answered wrongly, every card you rated "Again" and every drill label you missed is collected here. Get it right later and it clears itself.</p></div>
  <div class="stats"><div class="stat"><b>${cn.q}</b><span>Missed MCQs</span></div><div class="stat"><b>${cn.c}</b><span>Cards rated "Again"</span></div><div class="stat"><b>${cn.d}</b><span>Missed labels on ${cn.df} figures</span></div></div>
  <label class="fieldlabel" for="msr">Region</label><select id="msr" class="select"><option value="all">All regions (${missCounts().total})</option>${regs.map(([r,n])=>`<option value="${r.id}">${esc(r.name)} (${n})</option>`).join("")}</select>
  <div class="actions"><button class="btn primary" data-mredo="q" ${cn.q?"":"disabled"}>Redo missed MCQs (${cn.q})</button><button class="btn" data-mredo="c" ${cn.c?"":"disabled"}>Review missed cards (${cn.c})</button><button class="btn" data-mredo="d" ${cn.d?"":"disabled"}>Drill missed labels (${cn.df} figures)</button></div>
  ${!cn.total?`<p class="empty">Nothing here yet. Mistakes from quizzes, flashcards and label drills will appear automatically.</p>`:""}
  ${qs.length?`<div class="h2row"><h2>MCQs</h2><span class="eyebrow">${qs.length}</span></div>${qs.map(([q,s])=>`<details class="mist"><summary><span class="eyebrow">${esc(RMAP[q.r].name)}${s.n>1?` · missed ${s.n}×`:""}</span><span>${esc(q.q)}</span></summary><p><b>Answer:</b> ${esc(q.o[q.c])}</p><div class="explain">${esc(q.x)}</div><div class="actions"><button class="linkbtn" data-go="region:${q.r}">Open the notes</button><button class="linkbtn" data-mrm="q:${q.id}">Remove</button></div></details>`).join("")}`:""}
  ${cs.length?`<div class="h2row"><h2>Flashcards</h2><span class="eyebrow">${cs.length}</span></div>${cs.map(([c,s])=>`<details class="mist"><summary><span class="eyebrow">${esc(RMAP[c.r].name)}${s.n>1?` · again ${s.n}×`:""}</span><span>${esc(c.q)}</span></summary><p>${esc(c.a)}</p><div class="actions"><button class="linkbtn" data-go="region:${c.r}">Open the notes</button><button class="linkbtn" data-mrm="c:${c.id}">Remove</button></div></details>`).join("")}`:""}
  ${ds.length?`<div class="h2row"><h2>Label drills</h2><span class="eyebrow">${ds.length} figures</span></div><div class="mfigs">${ds.map(k=>`<div class="mfig"><button class="fig" data-fig="${k}"><img src="${figThumb(k)}" alt="${esc(FIG[k][0])}" loading="lazy"><span class="cap">${esc(FIG[k][0])}<small>${m.d[k].l.length} label${m.d[k].l.length>1?"s":""} missed · ${figShort(k)}</small></span></button><button class="linkbtn" data-mrm="d:${k}">Remove</button></div>`).join("")}</div>`:""}`;
  $("#msr").value=MSR;$("#msr").onchange=e=>{MSR=e.target.value;vMistakes()}}
document.addEventListener("click",e=>{const b=e.target.closest("[data-mredo]");if(b){e.preventDefault();startMistakes(b.dataset.mredo,MSR);return}
  const r=e.target.closest("[data-mrm]");if(r){const [t,...id]=r.dataset.mrm.split(":");delete MS()[t][id.join(":")];save();vMistakes();toast("Removed")}});

/* ---------------- NERVE & VESSEL TRACER ---------------- */
const TMAP={};TRACE.forEach(t=>TMAP[t.id]=t);
const KIND={nerve:["Nerves","var(--nerve)"],artery:["Arteries","var(--artery)"],vein:["Veins","var(--vein)"]};
let TRSTEP=null;
function vTracer(id){
  if(!id||!TMAP[id]){TRSTEP=null;
    V().innerHTML=`<div class="hero"><span class="eyebrow">Nerve &amp; vessel tracer</span><h1>Follow the course</h1><p class="lede">${TRACE.length} nerves and vessels traced from origin to ending, one landmark at a time, with the figures for each step. Every course is also a "Build the order" puzzle.</p></div>
    ${Object.entries(KIND).map(([k,[lab,col]])=>{const ts=TRACE.filter(t=>t.kind===k);return ts.length?`<div class="h2row"><h2>${lab}</h2><span class="eyebrow">${ts.length}</span></div><div class="trlist">${ts.map(t=>`<button class="trcard" data-go="tracer:${t.id}" style="--k:${col}"><strong>${esc(t.name)}</strong><span>${esc(t.intro)}</span><small>${t.steps.length} steps · ${t.regions.map(r=>RMAP[r]?esc(RMAP[r].name):"").filter(Boolean).join(", ")}</small></button>`).join("")}</div>`:""}).join("")}`;return}
  const t=TMAP[id],col=KIND[t.kind][1],all=[...new Set(t.steps.flatMap(s=>s.f).filter(k=>FIG[k]))];
  const stepHTML=(s,i)=>`<li class="trstep ${TRSTEP===i?"on":""}" id="trs-${i}"><span class="trnum">${i+1}</span><div class="trbody"><span class="eyebrow">${esc(s.w)}</span><h3>${esc(s.n)}</h3><p>${md(s.d)}</p>
    ${s.f.filter(k=>FIG[k]).length?`<div class="trfigs">${s.f.filter(k=>FIG[k]).map(k=>`<button class="trfig" data-fig="${k}" data-set="${fsetId(all)}"><img src="${figThumb(k)}" alt="${esc(FIG[k][0])}" loading="lazy"><small>${esc(FIG[k][0])}</small></button>`).join("")}</div>`:""}</div></li>`;
  if(TRSTEP!=null){const s=t.steps[TRSTEP],n=t.steps.length;
    V().innerHTML=`<div class="hero"><span class="eyebrow">${esc(t.name)} · step ${TRSTEP+1} of ${n}</span></div>
    <div class="trbar" style="--k:${col}">${t.steps.map((x,i)=>`<button class="${i===TRSTEP?"on":i<TRSTEP?"past":""}" data-trstep="${i}" aria-label="Step ${i+1}: ${esc(x.n)}"></button>`).join("")}</div>
    <ol class="trtime single" style="--k:${col}">${stepHTML(s,TRSTEP)}</ol>
    <div class="actions"><button class="btn" data-trstep="${TRSTEP-1}" ${TRSTEP?"":"disabled"}>Previous</button><button class="btn primary" data-trstep="${TRSTEP+1<n?TRSTEP+1:"end"}">${TRSTEP+1<n?"Next step":"Finish"}</button><span class="sp"></span><button class="linkbtn" data-trstep="all">Show the whole course</button></div>`;return}
  V().innerHTML=`<div class="hero"><span class="eyebrow">Nerve &amp; vessel tracer · ${esc(KIND[t.kind][0].slice(0,-1).replace(/ie$/,"y"))}</span><h1>${esc(t.name)}</h1><p class="lede">${esc(t.intro)}</p></div>
  <div class="actions"><button class="btn primary" data-trstep="0">Walk through step by step</button><button class="btn" data-go="order:tr-${t.id}">Quiz me on the order</button>${t.regions.map(r=>RMAP[r]?`<button class="btn" data-go="region:${r}">${esc(RMAP[r].name)} notes</button>`:"").join("")}</div>
  <ol class="trtime" style="--k:${col}">${t.steps.map(stepHTML).join("")}</ol>
  <div class="actions"><button class="linkbtn" data-go="tracer">All nerves and vessels</button></div>`}
document.addEventListener("click",e=>{const b=e.target.closest("[data-trstep]");if(!b)return;e.preventDefault();const v=b.dataset.trstep,id=cur.split(":")[1];
  TRSTEP=v==="all"||v==="end"?null:+v;vTracer(id);window.scrollTo(0,0)});

/* ---------------- BUILD THE ORDER ---------------- */
const OMAP={};ORDERS.forEach(o=>OMAP[o.id]=o);
let OG=null,ORF="all";
function startOrder(id){const o=OMAP[id];if(!o)return;let p;do{p=shuffle(o.items.map((_,i)=>i))}while(o.items.length>2&&p.every((v,i)=>v===i));OG={id,p,checked:false}}
function vOrder(id){ST.ord=ST.ord||{};
  if(!id||!OMAP[id]){OG=null;const list=ORDERS.filter(o=>ORF==="all"||o.regions.includes(ORF));
    const regs=REGIONS.filter(r=>ORDERS.some(o=>o.regions.includes(r.id)));
    V().innerHTML=`${studySwitch("order")}<div class="hero"><span class="eyebrow">Build the order</span><h1>Put it in sequence</h1><p class="lede">Drag the items into the right order (or use the arrows), then check. Branches, segments, layers and pathways that examiners ask you to list.</p></div>
    <label class="fieldlabel" for="orf">Region</label><select id="orf" class="select"><option value="all">All regions (${ORDERS.length})</option>${regs.map(r=>`<option value="${r.id}">${esc(r.name)} (${ORDERS.filter(o=>o.regions.includes(r.id)).length})</option>`).join("")}</select>
    <div class="actions"><button class="btn primary" data-orand>Random puzzle</button></div>
    <div class="decks">${list.map(o=>{const s=ST.ord[o.id];return `<div class="deckrow"><span><strong>${esc(o.title)}</strong><small>${o.items.length} items${s?` · best ${s.best}%`:""}</small></span><button class="btn" data-go="order:${o.id}">${s?"Again":"Play"}</button></div>`}).join("")}</div>`;
    $("#orf").value=ORF;$("#orf").onchange=e=>{ORF=e.target.value;vOrder()};return}
  const o=OMAP[id];if(!OG||OG.id!==id)startOrder(id);
  const right=OG.p.filter((v,i)=>v===i).length,n=o.items.length,tr=id.startsWith("tr-")?id.slice(3):null;
  V().innerHTML=`${studySwitch("order")}<div class="hero"><span class="eyebrow">Build the order${ST.ord[id]?` · best ${ST.ord[id].best}%`:""}</span><h1>${esc(o.title)}</h1><p class="lede">${esc(o.prompt)}</p></div>
  <ol class="olist ${OG.checked?"checked":""}" id="olist">${OG.p.map((v,i)=>`<li class="oitem ${OG.checked?(v===i?"ok":"bad"):""}" data-oi="${i}"><span class="ohandle" aria-hidden="true">⋮⋮</span><span class="onum">${i+1}</span><span class="otext">${esc(o.items[v])}</span>
    ${OG.checked?"":`<span class="oarrows"><button type="button" data-omove="${i}:-1" aria-label="Move up" ${i?"":"disabled"}>↑</button><button type="button" data-omove="${i}:1" aria-label="Move down" ${i<n-1?"":"disabled"}>↓</button></span>`}</li>`).join("")}</ol>
  ${OG.checked?`<div class="qcard oresult"><div class="score">${right}/${n}</div><p class="lede">${right===n?"Perfect order.":"in the right place. The correct order:"}</p>
    ${right===n?"":`<ol class="ocorrect">${o.items.map(t=>`<li>${esc(t)}</li>`).join("")}</ol>`}${o.note?`<div class="explain">${esc(o.note)}</div>`:""}</div>
    <div class="actions"><button class="btn primary" data-oagain>Try again</button><button class="btn" data-orand>Next puzzle</button>${tr?`<button class="btn" data-go="tracer:${tr}">Open the tracer</button>`:""}<button class="linkbtn" data-go="order">All puzzles</button></div>`:
   `<div class="actions"><button class="btn primary" data-ocheck>Check my order</button><button class="linkbtn" data-go="order">All puzzles</button></div>`}`;
  if(!OG.checked)dragList($("#olist"))}
function dragList(ol){let it=null,startY=0,idx=0,h=0,items=[];
  ol.querySelectorAll(".ohandle,.otext").forEach(hd=>{hd.style.touchAction="none";hd.addEventListener("pointerdown",e=>{if(e.button>0)return;it=hd.closest(".oitem");items=[...ol.children];idx=items.indexOf(it);
    const r=it.getBoundingClientRect();h=r.height+8;startY=e.clientY;it.classList.add("dragging");hd.setPointerCapture(e.pointerId);e.preventDefault()});
    hd.addEventListener("pointermove",e=>{if(!it)return;const dy=e.clientY-startY;it.style.transform=`translateY(${dy}px)`;
      const target=Math.max(0,Math.min(items.length-1,idx+Math.round(dy/h)));
      items.forEach((li,j)=>{if(li===it)return;let s=0;if(idx<target&&j>idx&&j<=target)s=-h;if(idx>target&&j<idx&&j>=target)s=h;li.style.transform=s?`translateY(${s}px)`:""});it._t=target});
    const end=()=>{if(!it)return;const t=it._t!=null?it._t:idx;items.forEach(li=>li.style.transform="");it.classList.remove("dragging");
      if(t!==idx){const v=OG.p.splice(idx,1)[0];OG.p.splice(t,0,v)}it=null;vOrder(OG.id)};
    hd.addEventListener("pointerup",end);hd.addEventListener("pointercancel",end)})}
document.addEventListener("click",e=>{
  const mv=e.target.closest("[data-omove]");if(mv&&OG){const [i,d]=mv.dataset.omove.split(":").map(Number),j=i+d;if(j<0||j>=OG.p.length)return;[OG.p[i],OG.p[j]]=[OG.p[j],OG.p[i]];vOrder(OG.id);
    const b=document.querySelector(`[data-omove="${j}:${d}"]`)||document.querySelector(`[data-omove="${j}:${-d}"]`);if(b)b.focus({preventScroll:true});return}
  if(e.target.closest("[data-ocheck]")&&OG){OG.checked=true;const o=OMAP[OG.id],pct=Math.round(100*OG.p.filter((v,i)=>v===i).length/o.items.length);
    ST.ord=ST.ord||{};const s=ST.ord[OG.id]||{best:0,n:0};ST.ord[OG.id]={best:Math.max(s.best,pct),n:s.n+1};studied();vOrder(OG.id);return}
  if(e.target.closest("[data-oagain]")&&OG){startOrder(OG.id);vOrder(OG.id);window.scrollTo(0,0);return}
  if(e.target.closest("[data-orand]")){const pool=ORDERS.filter(o=>(ORF==="all"||o.regions.includes(ORF))&&(!OG||o.id!==OG.id));const o=pool[Math.floor(Math.random()*pool.length)];if(o){OG=null;go("order:"+o.id)}}
});

/* ---------------- ROUTING & ENTRY POINTS ---------------- */
studySwitch=function(on){return `<div class="seg studyseg" role="group" aria-label="Study mode">${[["cards","Flashcards"],["drill","Label drills"],["practical","Bench exam"],["lab","More tests"],["order","Build the order"],["mistakes","Mistakes"]].map(([v,l])=>`<button class="chip" data-go="${v}" aria-pressed="${on===v}">${l}${v==="mistakes"&&missCounts().total?` <b class="badge">${missCounts().total}</b>`:""}</button>`).join("")}</div>`};
const EXTRA={tracer:vTracer,order:vOrder,mistakes:vMistakes};
const _go=go;
go=function(v,opt){const [base,arg]=v.split(":");if(!EXTRA[base])return _go(v,opt);
  cur=v;document.querySelectorAll(".tab").forEach(t=>t.setAttribute("aria-current",String(t.dataset.go===base||(base==="tracer"?t.dataset.go==="atlas":t.dataset.go==="cards"))));
  $("#view").hidden=false;EXTRA[base](arg,opt);
  try{history.replaceState(null,"","#"+v.replace(":","-"))}catch(e){globalThis.logErr?.(e)}if(!opt||!opt.keep)window.scrollTo(0,0)};
document.addEventListener("click",e=>{const g=e.target.closest("[data-go^='tracer:']");if(g)TRSTEP=null},true);
$("#side").insertAdjacentHTML("beforeend",`<button class="tab" data-go="tracer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19c4 0 3-6 7-6s3 6 7 6M4 5c4 0 3 6 7 6s3-6 7-6"/><circle cx="4" cy="5" r="1.5"/><circle cx="20" cy="19" r="1.5"/></svg>Tracer</button>`);







/* ================= v9 LAYOUT: Today home, tabbed regions, Study hub, More ================= */
GROUPS.forEach(([g,ids])=>ids.forEach(id=>{if(RMAP[id])RMAP[id].g=g}));
const GCOL={"Ear":"var(--g-ear)","Nose & sinuses":"var(--g-nose)","Mouth & throat":"var(--g-throat)","Larynx & neck":"var(--g-neck)","Face, jaw & development":"var(--g-face)","Bones":"var(--g-bone)"};
const GSHORT={"Ear":"Ear","Nose & sinuses":"Nose","Mouth & throat":"Throat","Larynx & neck":"Neck","Face, jaw & development":"Face"};
const ICON={
check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
flag:'<path d="M5 21V4h12l-2 4 2 4H5"/>',
cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
 atlas:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7"/>',
 study:'<rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>',
 imaging:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="12" cy="12" r="3.5"/><path d="M7 8h.01M17 16h.01"/>',
 spot:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
 lesion:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
 figures:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
 bone:'<path d="M8 3a3 3 0 0 0-2.900 3.800A3 3 0 0 0 7 12.500l4.500 4.500a3 3 0 1 0 5.700 1 3 3 0 1 0-1-5.700L11.700 7.800A3 3 0 0 0 8 3z"/>',test:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.800 3h10.400a2 2 0 0 0 1.800-3l-5-9V3M8 15h8"/>',
 "cl:home":'<path d="M8 3v6a4 4 0 0 0 8 0V3M6 3h3M15 3h3M12 13v3a4 4 0 0 0 8 0v-2"/><circle cx="20" cy="12" r="2"/>',"th:home":'<path d="M4 20L14 10M14 4l6 6-5 5-6-6zM3 21l3-1-2-2z"/>',
 more:'<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
 tables:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M10 4v16"/>',
 tracer:'<path d="M5 19c1-6 5-7 7-4s6 2 7-6"/><circle cx="5" cy="19" r="1.8"/><circle cx="19" cy="9" r="1.8"/>',
 quiz:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01"/>',
 drill:'<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="7" y="8" width="6" height="3" rx="1"/><rect x="11" y="14" width="6" height="3" rx="1"/>',
 order:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
 mistakes:'<path d="M12 3 2 20h20L12 3zM12 10v4M12 17v.01"/>',
 saved:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
 pdf:'<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
 back:'<path d="M15 18l-6-6 6-6"/>',chev:'<path d="M9 6l6 6-6 6"/>'};
const ic=(n,s=22)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
const HAS_PDF=typeof FIGDATA==="undefined";

/* ---------- navigation ---------- */
/* Search sits in the middle of the dock, as its own tab */
const TABS5=[["home","Today"],["atlas","Anatomy"],["cl:home","Clinical"],["search","Search"],["imaging","Imaging"],["th:home","Surgical"],["study","Study"]];
const SIDE=[["home","Today"],["search","Search"],["atlas","Anatomy"],["cl:home","Clinical"],["imaging","Imaging"],["th:home","Surgical"],["study","Study"],["figures","Figures"],["tables","Tables"],["tracer","Tracer"],["quiz","Quiz"],["practical","Bench exam"],["more","More"]];
$("#tabs").innerHTML=TABS5.map(([v,l])=>v==="search"?`<button class="tab tabq" data-go="search" aria-label="Search"><span class="tabqi">${ic("search")}</span></button>`:`<button class="tab" data-go="${v}">${ic(v)}${l}</button>`).join("");
document.querySelectorAll("#side .tab").forEach(b=>b.remove());
$("#side").insertAdjacentHTML("beforeend",SIDE.map(([v,l])=>`<button class="tab" data-go="${v}">${ic(v)}${l}</button>`).join(""));
const TABOF={ipath:"imaging",home:"home",atlas:"atlas",region:"atlas",tracer:"atlas",study:"study",cards:"study",drill:"study",order:"study",mistakes:"study",quiz:"study",figures:"atlas",cl:"cl:home",imaging:"imaging",iarea:"imaging",series:"imaging",cond:"imaging",spot:"imaging",howto:"imaging",more:"home",tables:"atlas",saved:"home",search:"search"};
function markTabs(base){const t=TABOF[base]||"home";
  document.querySelectorAll("#tabs .tab").forEach(b=>b.setAttribute("aria-current",String(b.dataset.go===t)));
  document.querySelectorAll("#side .tab").forEach(b=>b.setAttribute("aria-current",String(b.dataset.go===base||(base==="region"&&b.dataset.go==="atlas")||(["cards","drill","order","mistakes"].includes(base)&&b.dataset.go==="study")||(base==="saved"&&b.dataset.go==="more"))))}
EXTRA.study=vStudy;EXTRA.more=vMore;
const _go3=go;
go=function(v,opt){_go3(v,opt);markTabs(/^cl:t-im_|^cl:g-imgl/.test(v)?"imaging":v.split(":")[0])};

/* ---------- preferences (per device) ---------- */
let PREF={fs:"m",theme:"auto",pbar:true,offl:"wifi"};
try{Object.assign(PREF,JSON.parse(localStorage.getItem("ent-atlas-prefs")||"{}"))}catch(e){globalThis.logErr?.(e)}
function applyPrefs(){const r=document.documentElement;r.dataset.fsz=PREF.fs;if(PREF.theme==="auto")r.removeAttribute("data-theme");else r.dataset.theme=PREF.theme;r.classList.toggle("nopbar",!PREF.pbar)}
function savePrefs(){try{localStorage.setItem("ent-atlas-prefs",JSON.stringify(PREF))}catch(e){globalThis.logErr?.(e)}applyPrefs()}
applyPrefs();

/* ---------- study time (minutes per day) ---------- */
let lastAct=Date.now();["pointerdown","keydown","scroll","touchstart"].forEach(t=>window.addEventListener(t,()=>lastAct=Date.now(),{passive:true}));
setInterval(()=>{if(document.hidden||Date.now()-lastAct>120000)return;ST.mins=ST.mins||{};const d=today();ST.mins[d]=(ST.mins[d]||0)+1;
  const ks=Object.keys(ST.mins).sort();if(ks.length>60)ks.slice(0,ks.length-60).forEach(k=>delete ST.mins[k]);save({quiet:true})},60000);

/* ---------- shared bits ---------- */
function ring(pct,col,size=44,label){const c=2*Math.PI*15,d=(c*Math.max(0,Math.min(100,pct))/100).toFixed(1);
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 36 36" ${label?`role="img" aria-label="${pct}% complete"`:'aria-hidden="true"'}><circle cx="18" cy="18" r="15" fill="none" stroke="var(--soft)" stroke-width="4"/><circle cx="18" cy="18" r="15" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${d} ${c.toFixed(1)}" transform="rotate(-90 18 18)"/>${label?`<text x="18" y="21.5" text-anchor="middle" font-size="9" font-weight="600" fill="var(--ink)" font-family="Manrope,sans-serif">${pct}%</text>`:""}</svg>`}
function regionCard(r){const st=regionStats(r),col=GCOL[r.g]||"var(--accent)";
  return `<button class="rcard" data-go="region:${r.id}" style="--gc:${col}"><span class="rtop"><i class="gdot"></i>${ring(st.pct,col,38)}</span><strong>${esc(r.name)}</strong><small>${st.pct}% · ${st.read}/${st.secs} read · ${st.figs} figs</small></button>`}
let HG="all";
function regionsBlock(){} /* the version in use is defined further down */
document.addEventListener("click",e=>{const b=e.target.closest("[data-hg]");if(!b)return;HG=b.dataset.hg;const h=$("#regionsBlock");if(h)h.innerHTML=regionsBlock()});

/* ---------- HOME: Today ---------- */
function continueSec(){const r=ST.lastReg&&RMAP[ST.lastReg];let s=r&&r.sections.find(x=>!ST.read[x.id]);if(!s)s=SECTIONS.find(x=>!ST.read[x.id]);return s}
function todayCounts(){const due=CARDS.filter(c=>isDue(c)&&!isNew(c)).length,fresh=CARDS.filter(isNew).length;
  const dd=DRILLKEYS.filter(k=>drillDue(k)&&!drillNew(k)).length,mc=missCounts().total;
  return {due,fresh,dd,mc,mins:Math.max(due||dd||mc?1:0,Math.round(due*0.4+dd*1.5+Math.min(mc,20)*0.5))}}
function startToday(){const t=todayCounts();if(t.due)startDeck("all","due");else if(t.dd)startDrill("all");else if(t.mc)go("mistakes");else startDeck("all","new")}

document.addEventListener("click",e=>{if(e.target.closest("[data-today]")){e.preventDefault();startToday()}});



/* ---------- REGION: tabs ---------- */
let RTAB="notes",RTABREG=null,RFSRC="all";
vRegion=function(id,opt){const r=RMAP[id];if(!r)return vAtlas();
  if(RTABREG!==id){RTAB="notes";RFSRC="all";RTABREG=id}if(opt&&opt.sec)RTAB="notes";if(opt&&opt.tab)RTAB=opt.tab;
  if(ST.lastReg!==id){ST.lastReg=id;save()}
  const st=regionStats(r),col=GCOL[r.g]||"var(--accent)",i=REGIONS.indexOf(r),prev=REGIONS[i-1],next=REGIONS[i+1];
  const tabs=[["notes","Notes"],["figures","Figures"]].concat(typeof regionHasImaging==="function"&&regionHasImaging(id)?[["imaging","Imaging"]]:[]).concat([["practice","Practice"],["tables","Tables"]]);
  let body="";
  if(RTAB==="notes"){
    body=`<div class="rtools"><label class="vh" for="secsel">Jump to section</label><select id="secsel" class="select secsel">${r.sections.map((s,j)=>`<option value="${s.id}">${j+1} · ${esc(s.t)}${ST.read[s.id]?" ✓":""}</option>`).join("")}</select>
      <button class="aa" data-aa aria-label="Text size: ${PREF.fs==="s"?"small":PREF.fs==="l"?"large":"medium"}">Aa</button></div>
      <div class="rprog" aria-hidden="true"><i style="width:${st.secs?Math.round(100*st.read/st.secs):0}%"></i></div>
      <p class="lede rblurb">${esc(r.blurb)}</p>
      ${r.sections.map(secHTML).join("")}
      <nav class="pager">${prev?`<button class="pg" data-go="region:${prev.id}"><span class="mono">← Previous region</span><strong>${esc(prev.name)}</strong></button>`:"<span></span>"}${next?`<button class="pg nx" data-go="region:${next.id}"><span class="mono">Next region →</span><strong>${esc(next.name)}</strong></button>`:""}</nav>`}
  else if(RTAB==="figures"){const all=regionFigs(id),fs=all.filter(k=>RFSRC==="all"||FIG[k][1]===RFSRC),cnt=s=>all.filter(k=>s==="all"||FIG[k][1]===s).length;
    body=`<div class="gchips" role="group" aria-label="Source">${[["all","All"],["S","ENT Steps"],["D","Doss"],["G","Gray's"],["F","El-Fiky"]].filter(([v])=>cnt(v)).map(([v,l])=>`<button class="chip" data-rfsrc="${v}" aria-pressed="${RFSRC===v}">${l} · ${cnt(v)}</button>`).join("")}</div>
      <div class="figs gallery">${fs.map(k=>figCard(k,fs)).join("")}</div>`}
  else if(RTAB==="practice"){const cs=CARDS.filter(c=>c.r===id),due=cs.filter(c=>isDue(c)&&!isNew(c)).length,nw=cs.filter(isNew).length,acc=regionAcc(id),nq=QUIZ.filter(q=>q.r===id).length;
    const dk=DRILLKEYS.filter(k=>FIG[k][3]===id),ddue=dk.filter(k=>drillDue(k)&&!drillNew(k)).length,mc=missCounts(id);
    const ts=TRACE.filter(t=>t.regions.includes(id)),os=ORDERS.filter(o=>o.regions.includes(id)&&!o.id.startsWith("tr-"));
    const row=(attr,n,t,s,cls)=>`<button class="prow" ${attr}><span class="pn ${cls}">${n}</span><span class="pt"><strong>${t}</strong><small>${s}</small></span>${ic("chev",18)}</button>`;
    body=`<section class="card pstats"><span class="eyebrow">Your ${esc(r.name.split(" ")[0].toLowerCase())} progress</span>
      <div class="tri"><div><b>${st.read}/${st.secs}</b><span>sections read</span></div><div><b>${acc?acc.pct+"%":"—"}</b><span>quiz average</span></div><div><b>${st.mast}/${st.cards}</b><span>cards mastered</span></div></div>
      <button class="btn primary wide" data-deck="${id}" data-mode="smart">Study ${id==="larynx"?"the larynx":"this region"} now</button></section>
     <div class="h2row"><h2>Practise this region</h2></div>
     <div class="prows">${row(`data-deck="${id}" data-mode="smart"`,cs.length,"Flashcards",`${due} due · ${nw} new`,"c1")}
      ${dk.length?row(`data-drill="${id}"`,dk.length,"Label drills",`${dk.length} figures · ${ddue} due`,"c2"):""}
      ${typeof BENCH!=="undefined"&&BENCH.some(b=>b.r===id)?row(`data-bench="${id}"`,BENCH.filter(b=>b.r===id).length,"Bench stations","Timed practical spotters","c5"):""}
      ${row(`data-qregion="${id}"`,nq,"Quiz",`Single best answer${acc?` · average ${acc.pct}%`:""}`,"c3")}
      ${row(`data-mreg="${id}"`,mc.total,"My mistakes",mc.total?`${mc.q} MCQs · ${mc.c} cards · ${mc.df} drill figures`:"Nothing to redo yet","c4")}</div>
     ${ts.length||os.length?`<div class="h2row"><h2>Trace &amp; order</h2></div><div class="trchips">${ts.map(t=>`<button class="chip big" data-go="tracer:${t.id}" style="--k:${KIND[t.kind][1]}"><i class="dot"></i>${esc(t.name)}</button>`).join("")}${os.map(o=>`<button class="chip big" data-go="order:${o.id}"><i class="dot" style="--k:var(--vein)"></i>Order: ${esc(o.title)}</button>`).join("")}</div>`:""}
     ${HAS_PDF&&(!APDF||APDF.has(id))?`<div class="h2row"><h2>Take it with you</h2></div><div class="prows"><button class="prow" data-pdf="${id}"><span class="pn c0">${ic("pdf",20)}</span><span class="pt"><strong>PDF summary</strong><small>Notes, tables and figures for ${esc(r.name)}</small></span></button></div>`:""}`}
  else if(RTAB==="imaging"){body=imagingTabHTML(id)}
  else{const t=regionTablesHTML(id);body=t||`<p class="empty">No tables or mnemonics for this region yet.</p>`}
  V().innerHTML=`<div class="rhead" style="--gc:${col}"><button class="back" data-go="atlas" aria-label="Back to Atlas">${ic("back",20)}</button>
    <div class="rt"><span class="eyebrow">${esc(r.g||"")} · ${r.n} of ${REGIONS.length}</span><h1>${esc(r.name)}</h1></div>${ring(st.pct,col,46,true)}</div>
   <div class="rtabs" role="tablist" aria-label="Region view">${tabs.map(([v,l])=>`<button role="tab" aria-selected="${RTAB===v}" data-rtab="${v}">${l}</button>`).join("")}</div>
   <div class="rbody">${body}</div>`;
  if(RTAB==="notes")wireNotes(r,opt)};
function wireNotes(r,opt){const sel=$("#secsel");
  sel.onchange=()=>{const el=document.getElementById(sel.value);if(el)el.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})};
  const top=$(".top");if(top&&"ResizeObserver" in window){if(!window._tophRO){window._tophRO=new ResizeObserver(()=>document.documentElement.style.setProperty("--toph",top.offsetHeight+"px"));window._tophRO.observe(top)}}else document.documentElement.style.setProperty("--toph",(top?top.offsetHeight:0)+"px");
  if("IntersectionObserver" in window){const io=new IntersectionObserver(es=>{const vis=es.filter(x=>x.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top)[0];if(vis&&sel)sel.value=vis.target.id},{rootMargin:"-30% 0px -60% 0px"});
    document.querySelectorAll(".rbody .sec").forEach(s=>io.observe(s))}
  document.querySelectorAll(".rbody .sec").forEach(sec=>{const f=sec.querySelector(":scope>.figs");if(!f)return;const n=f.children.length;
    const w=document.createElement("div");w.className="secfig";f.classList.add("carousel");f.setAttribute("tabindex","0");f.setAttribute("aria-label","Figures, "+n);
    sec.querySelector(":scope>header").after(w);w.appendChild(f);if(n<2)return;
    const c=document.createElement("div");c.className="fnav";c.innerHTML=`<button class="fbtn" data-fstep="-1" aria-label="Previous figure">‹</button><span class="fcount mono">1 / ${n}</span><button class="fbtn" data-fstep="1" aria-label="Next figure">›</button>`;w.appendChild(c);
    const lab=c.querySelector(".fcount");f.addEventListener("scroll",()=>{const i=Math.round(f.scrollLeft/Math.max(1,f.clientWidth));lab.textContent=`${i+1} / ${n}`},{passive:true})});
  if(opt&&opt.sec)setTimeout(()=>{const el=document.getElementById(opt.sec);if(el)el.scrollIntoView({block:"start"})},40)}
document.addEventListener("click",e=>{
  const t=e.target.closest("[data-rtab]");if(t){RTAB=t.dataset.rtab;vRegion(cur.split(":")[1],{keep:1});const h=$(".rtabs");if(h&&h.getBoundingClientRect().top<0)h.scrollIntoView({block:"start"});return}
  const f=e.target.closest("[data-rfsrc]");if(f){RFSRC=f.dataset.rfsrc;vRegion(cur.split(":")[1],{keep:1});return}
  if(e.target.closest("[data-aa]")){PREF.fs=PREF.fs==="s"?"m":PREF.fs==="m"?"l":"s";savePrefs();const b=$("[data-aa]");if(b)b.setAttribute("aria-label","Text size: "+(PREF.fs==="s"?"small":PREF.fs==="l"?"large":"medium"));toast(PREF.fs==="s"?"Small text":PREF.fs==="l"?"Large text":"Medium text");return}
  const fs=e.target.closest("[data-fstep]");if(fs){const f=fs.closest(".secfig").querySelector(".carousel");f.scrollBy({left:f.clientWidth*+fs.dataset.fstep,behavior:"smooth"});return}
  const m=e.target.closest("[data-mreg]");if(m){MSR=m.dataset.mreg;go("mistakes")}});
document.addEventListener("change",e=>{if(!e.target.dataset.read)return;const r=RMAP[cur.split(":")[1]];const p=$(".rprog i");if(r&&p){const st=regionStats(r);p.style.width=Math.round(100*st.read/st.secs)+"%"}
  const o=$(`#secsel option[value="${e.target.dataset.read}"]`);if(o){const s=SECTIONS.find(x=>x.id===e.target.dataset.read);o.textContent=o.textContent.replace(/ ✓$/,"")+(e.target.checked?" ✓":"")}});

/* ---------- STUDY HUB ---------- */
function vStudy(){const t=todayCounts();
  const acc=REGIONS.map(r=>({r,a:regionAcc(r.id)})).filter(x=>x.a&&x.a.n>=3).sort((a,b)=>a.a.pct-b.a.pct);
  let rec=acc.length&&acc[0].a.pct<80?{r:acc[0].r,why:`Quiz average ${acc[0].a.pct}%`}:null;
  if(!rec){const started=REGIONS.filter(r=>r.sections.length).map(r=>({r,s:regionStats(r)})).sort((a,b)=>a.s.pct-b.s.pct);const x=started.find(x=>x.s.read>0&&x.s.pct<100)||started[0];rec={r:x.r,why:`${x.s.pct}% complete · ${x.s.secs-x.s.read} sections to read`}}
  const dkr=DRILLKEYS.filter(k=>FIG[k][3]===rec.r.id&&drillDue(k)&&!drillNew(k)).length;
  const days=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);const k=dayStr(d);return{l:d.toLocaleDateString(undefined,{weekday:"narrow"}),m:(ST.mins||{})[k]||0,today:i===6}});
  const mx=Math.max(30,...days.map(d=>d.m)),tot=days.reduce((a,d)=>a+d.m,0);
  const tile=(v,i,title,sub,n,cls)=>`<button class="stile ${cls}" data-go="${v}"><span class="sico">${n?`<b>${n}</b>`:ic(i)}</span><strong>${title}</strong><small>${sub}</small></button>`;
  V().innerHTML=`<div class="hero"><span class="eyebrow">Study${streak()?` · ${streak()}-day streak`:""}</span><h1>Practise</h1></div>
  <button class="recommend" data-go="region:${rec.r.id}" data-rectab="practice"><span class="eyebrow">Recommended next</span><strong>${esc(rec.r.name)}</strong><span>${esc(rec.why)}${dkr?` · ${dkr} drill figures due`:""}</span><span class="rgo">Practise ${esc(rec.r.name.split(/[ ,&]/)[0].toLowerCase())}</span></button>
  <div class="stiles">${tile("cards","study","Flashcards",`${t.due} due · ${CARDS.length} cards`,t.due,"c1")}${tile("drill","drill","Label drills",`${DRILLKEYS.length} figures · ${t.dd} due`,t.dd,"c2")}${tile("quiz","quiz","Quiz",`${QUIZ.length} clinical MCQs`,null,"c3")}
   ${tile("tracer","tracer","Tracer",`${TRACE.length} nerves and vessels`,null,"c4")}${tile("order","order","Build the order",`${ORDERS.length} sequences`,null,"c5")}${tile("mistakes","mistakes","Mistakes",t.mc?"Redo what you got wrong":"Nothing to redo yet",t.mc||null,"c1")}
   ${tile("spot","spot","Spot diagnosis",typeof CONDS!=="undefined"?`${CONDS.length} conditions · ${SERIES.reduce((a,s)=>a+s.slices.length,0)} scans`:"",null,"c2")}${tile("tracer","lesion","Lesion simulators","Facial, vagus, XII, XI, Horner's, V",null,"c3")}</div>
  <section class="card week"><div class="h2row"><h2>This week</h2><span class="eyebrow">${tot} min studied</span></div>
   <div class="bars">${days.map(d=>`<div class="bcol"><span class="bv">${d.m||""}</span><i style="height:${Math.max(3,Math.round(100*d.m/mx))}%" class="${d.today?"on":""}"></i><span class="mono">${d.l}</span></div>`).join("")}</div></section>`}
document.addEventListener("click",e=>{const b=e.target.closest("[data-rectab]");if(b){RTABREG=b.dataset.go.split(":")[1];RTAB=b.dataset.rectab}},true);

/* ---------- MORE ---------- */
function vMore(){} /* replaced by the current version further down */
/* A backup holds the study progress plus the reading settings, recent searches and search ratings */
const BK_EXTRA={prefs:"ent-atlas-prefs",recent:"xs_recent",feedback:"ent.searchfb"};
function backupData(){const x={};for(const k in BK_EXTRA){try{const v=localStorage.getItem(BK_EXTRA[k]);if(v!=null)x[k]=JSON.parse(v)}catch(e){globalThis.logErr?.(e)}}return Object.assign({},ST,{_extra:x})}
/* a restore counts as a fresh change to every item it alters (save() records them), so on other devices the
   restored progress wins over older edits, and items the backup lacks are removed there too */
function restoreBackup(d){const x=d._extra||{};d=Object.assign({},d);delete d._extra;const mod=Object.assign({},ST.mod);
  ST=stClean(d);for(const k in ST.mod)if(!mod[k]||ST.mod[k].t>mod[k].t)mod[k]=ST.mod[k];ST.mod=mod;save();
  const ok={prefs:isObj,recent:v=>Array.isArray(v)&&v.every(t=>typeof t==="string"),feedback:Array.isArray};
  for(const k in BK_EXTRA)if(x[k]!=null&&ok[k](x[k])){try{localStorage.setItem(BK_EXTRA[k],JSON.stringify(x[k]))}catch(e){globalThis.logErr?.(e)}}}
document.addEventListener("click",e=>{
  const f=e.target.closest("[data-fs]");if(f){PREF.fs=f.dataset.fs;savePrefs();document.querySelectorAll("[data-fs]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.fs===PREF.fs)));return}
  const o=e.target.closest("[data-offl]");if(o){PREF.offl=o.dataset.offl;savePrefs();document.querySelectorAll("[data-offl]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.offl===PREF.offl)));if(PREF.offl==="always"&&window.offlineFill)offlineFill();return}
  if(e.target.closest("[data-fillnow]")){if(window.offlineFill){offlineFill();toast("Saving for offline use in the background")}return}
  const t=e.target.closest("[data-theme-set]");if(t){PREF.theme=t.dataset.themeSet;savePrefs();document.querySelectorAll("[data-theme-set]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.themeSet===PREF.theme)));return}
  if(e.target.closest("#bk2-exp")){const name="ent-companion-progress-"+today()+".json",txt=JSON.stringify(backupData());
    if(window.Android&&Android.saveBackup){Android.saveBackup(name,txt);return}
    const u=URL.createObjectURL(new Blob([txt],{type:"application/json"})),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast("Backup saved")}});
document.addEventListener("change",async e=>{
  if(e.target.matches("[data-pbar]")){PREF.pbar=e.target.checked;savePrefs();return}
  if(e.target.id==="bk2-imp"&&e.target.files[0]){try{const d=JSON.parse(await e.target.files[0].text());if(!d||typeof d!=="object"||!d.cards)throw 0;
    if(!confirm("Replace the progress on this device with the backup"+(d.t?" from "+new Date(d.t).toLocaleDateString():"")+"?")){e.target.value="";return}
    restoreBackup(d);toast("Progress restored");setTimeout(()=>location.reload(),600)}catch(err){toast("That file isn't an ENT Companion backup")}e.target.value=""}});

/* drill figure: never taller than the screen */
function fitDrill(){const w=$(".dwrap"),im=w&&w.querySelector(".dstage img");if(!im)return;
  const f=()=>{if(!im.naturalWidth)return;const ar=im.naturalWidth/im.naturalHeight,top=$(".top"),avail=innerHeight-(top?top.offsetHeight:0)-(innerWidth<960?150:120);
    w.style.maxWidth=Math.max(260,Math.round(Math.max(220,avail)*ar)+18)+"px";w.style.marginInline="auto";if(w._pz){w._pz.clamp();w._pz.apply()}};
  if(im.complete)f();else im.addEventListener("load",f,{once:true})}
const _vDrill5=vDrill;vDrill=function(){_vDrill5.apply(this,arguments);fitDrill()};
window.addEventListener("resize",()=>{if(cur.startsWith("drill"))fitDrill()});

/* ================= v10: course maps, lesion simulators, structure → figure links ================= */
const BTYPE={m:["Motor","var(--b-m)"],s:["Sensory","var(--b-s)"],t:["Taste","var(--b-t)"],p:["Parasympathetic","var(--b-p)"],y:["Sympathetic","var(--b-y)"],c:["Communicating","var(--b-c)"],a:["Arterial branch","var(--artery)"],v:["Tributary","var(--vein)"],l:["Lymph duct","var(--b-l)"]};
const BOLT='<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>';

/* ---------- bottom sheet ---------- */
function sheet(html,label){closeSheet();const bg=document.createElement("div");bg.className="sheetbg";bg.id="sheet";
  bg.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(label||"Details")}"><button class="sheetx" data-sheetx aria-label="Close">×</button>${html}</div>`;
  document.body.appendChild(bg);document.body.style.overflow="hidden";const x=bg.querySelector("[data-sheetx]");if(x)x.focus({preventScroll:true})}
function closeSheet(){const s=$("#sheet");if(s){s.remove();if(!LB)document.body.style.overflow=""}}
document.addEventListener("click",e=>{if(e.target.id==="sheet"||e.target.closest("[data-sheetx]")){closeSheet()}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("#sheet")&&!LB)closeSheet()});

/* ---------- label index: every drill label, searchable by name ---------- */
const GENERIC=new Set(["artery","nerve","vein","muscle","branch","gland","bone","sinus","fascia","ligament","membrane","process","cartilage","fossa","canal","node","nodes","duct","space","wall","part","view","left","right","anterior","posterior","superior","inferior","medial","lateral","deep","superficial"]);
function normT(s){return String(s).toLowerCase().replace(/\[[^\]]*\]/g," ").replace(/[^a-z0-9 ]+/g," ")
  .split(/\s+/).filter(w=>w&&!["the","of","and","a","to","in"].includes(w)).map(w=>w.length>4&&/ies$/.test(w)?w.slice(0,-3)+"y":w.length>4&&/[^su]s$/.test(w)?w.slice(0,-1):w).join(" ")}
let LBLIX=null;const LBLC=new Map();
const idle=window.requestIdleCallback?f=>requestIdleCallback(f,{timeout:1500}):f=>setTimeout(()=>f({timeRemaining:()=>8}),60);
/* the index is built a few figures at a time while the app is idle; a lookup before it is done finishes it at once */
let LBLB=null;
function lblBuild(budget){if(LBLIX)return true;if(typeof OCCT==="undefined"){LBLIX=[];LBLIX.byW=new Map();return true}
  if(!LBLB)LBLB={keys:Object.keys(OCCT),i:0,L:[],byW:new Map()};const B=LBLB,end=budget?performance.now()+budget:Infinity;
  while(B.i<B.keys.length&&performance.now()<end){const k=B.keys[B.i++];if(!FIG[k]||!OCC[k]||OCC[k].length!==OCCT[k].length)continue;
    OCCT[k].forEach((t,i)=>{const n=normT(t);if(n.length<4)return;const j=B.L.push({k,i,t,n,p:" "+n+" ",w:n.split(" ").length})-1;
      new Set(n.split(" ")).forEach(w=>{let a=B.byW.get(w);if(!a)B.byW.set(w,a=[]);a.push(j)})})}
  if(B.i<B.keys.length)return false;LBLIX=B.L;LBLIX.byW=B.byW;LBLB=null;return true}
function lblIndex(){lblBuild(0);return LBLIX}
(function warm(){const go=d=>{if(!lblBuild(Math.max(4,Math.min(10,d.timeRemaining()))))idle(go)};idle(go)})();
/* the same structure under another name: a lookup for one also finds figures labelled with the other */
const LSYN=[["carotid sinus nerve","carotid sinus branch of glossopharyngeal nerve"],["nerve to tensor tympani","branch to tensor tympani"],["Arnold's nerve","auricular branch of vagus nerve"],
 ["Jacobson's nerve","tympanic nerve"],["Vidian nerve","nerve of pterygoid canal"],["Vidian artery","artery of pterygoid canal"],["sphenopalatine ganglion","pterygopalatine ganglion"],
 ["Gasserian ganglion","trigeminal ganglion"],["semilunar ganglion","trigeminal ganglion"],["Eustachian tube","pharyngotympanic tube"],["Eustachian tube","auditory tube"],
 ["nodose ganglion","inferior ganglion of vagus"],["intrinsic tongue muscles","intrinsic muscle"],["sternomastoid","sternocleidomastoid"],["Muller's muscle","superior tarsal muscle"],
 ["Kiesselbach's plexus","Little's area"],["greater superficial petrosal nerve","greater petrosal nerve"],["internal laryngeal nerve","internal branch of superior laryngeal nerve"],
 ["external laryngeal nerve","external branch of superior laryngeal nerve"],["descendens hypoglossi","superior root of ansa cervicalis"],["profunda linguae artery","deep lingual artery"],
 ["Scarpa's ganglion","vestibular ganglion"],["spinal accessory nerve","accessory nerve"],["anterior scalene","scalenus anterior"],["middle scalene","scalenus medius"],["posterior scalene","scalenus posterior"]];
let LSYNM=null;
function synOf(nt){if(!LSYNM){LSYNM=new Map();LSYN.forEach(([a,b])=>{const x=normT(a),y=normT(b);(LSYNM.get(x)||LSYNM.set(x,[]).get(x)).push(y);(LSYNM.get(y)||LSYNM.set(y,[]).get(y)).push(x)})}
  const out=[];LSYNM.forEach((v,k)=>{if((" "+nt+" ").includes(" "+k+" "))v.forEach(y=>out.push((" "+nt+" ").replace(" "+k+" "," "+y+" ").trim()))});return out}
function findLabels(term,reg,_alt){const nt=normT(term);if(!nt||nt.length<4)return[];
  if(!_alt){const alts=synOf(nt);if(alts.length){const key0=nt+"|"+(reg||"")+"|syn";if(LBLC.has(key0))return LBLC.get(key0);
    const all=new Map();[nt,...alts].forEach(x=>findLabels(x,reg,1).forEach(m=>{const o=all.get(m.k);if(!o||o.sc<m.sc)all.set(m.k,m)}));
    const r=[...all.values()].sort((a,b)=>b.sc-a.sc).slice(0,12);LBLC.set(key0,r);return r}}
  const words=nt.split(" ");
  if(words.length===1&&(GENERIC.has(nt)||nt.length<5))return[];
  const key=nt+"|"+(reg||"");if(LBLC.has(key))return LBLC.get(key);
  const best=new Map(),q=" "+nt+" ",IX=lblIndex(),cand=new Set();
  for(const w of new Set(words)){const a=IX.byW.get(w);if(a)for(const j of a)cand.add(j)}
  for(const j of cand){const L=IX[j];let sc=0;
    if(L.n===nt)sc=3;else if(L.p.includes(q))sc=2;else if(((L.w>=2&&L.n.length>=8)||(L.w===1&&L.n.length>=7&&!GENERIC.has(L.n)))&&q.includes(L.p))sc=1;
    if(!sc)continue;if(L.k[0]==="g")sc+=.4;if(reg&&FIG[L.k][3]===reg)sc+=.3;
    const o=best.get(L.k);if(!o||o.sc<sc)best.set(L.k,{k:L.k,i:L.i,t:L.t,sc})}
  const r=[...best.values()].sort((a,b)=>b.sc-a.sc).slice(0,12);LBLC.set(key,r);return r}
function openLabel(list,start){if(!list.length)return;LB={set:list.map(m=>m.k),i:Math.max(0,start||0),zoom:true,hl:{},hlt:{}};
  list.forEach(m=>{LB.hl[m.k]=OCC[m.k][m.i];LB.hlt[m.k]=m.t});closeSheet();drawLB()}
function pickLabel(term,reg){const ms=findLabels(term,reg);if(!ms.length){toast("No labelled figure for that yet");return}
  if(ms.length===1)return openLabel(ms,0);
  sheet(`<span class="eyebrow">Find in figures</span><h3>${esc(term)}</h3><p class="lede small">${ms.length} figures label it. Tap one to open it zoomed onto the label.</p>
   <div class="lblgrid">${ms.map((m,j)=>`<button class="lblpick" data-lblpick="${j}"><img src="${figThumb(m.k)}" alt="" loading="lazy"><span><b>${esc(m.t)}</b><small>${esc(FIG[m.k][0])} · ${figShort(m.k)}</small></span></button>`).join("")}</div>`,"Find in figures");
  $("#sheet")._ms=ms}
document.addEventListener("click",e=>{const p=e.target.closest("[data-lblpick]");if(p){const ms=$("#sheet")._ms;openLabel(ms,+p.dataset.lblpick);return}
  const l=e.target.closest("b.lnk,[data-lterm]");if(l){e.preventDefault();e.stopPropagation();pickLabel(l.dataset.lterm||l.textContent,l.dataset.lreg||"")}},true);
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches&&e.target.matches(".lnk")){e.preventDefault();pickLabel(e.target.dataset.lterm||e.target.textContent,e.target.dataset.lreg||"")}});
/* mark linkable bold terms inside a container */
function linkTerms(root,reg){if(!root)return;const bs=[...root.querySelectorAll(".sec li b,.sec .pearl b,.trbody p b,.mdet p b")];let i=0;
  const blocks=[...root.querySelectorAll(".sec li,.sec p,.sec .pearl,.trbody p,.mdet p,section.tbl td,section.tbl tbody th")].filter(x=>!x.querySelector("li,p")),secSeen=new Map();let j=0;
  /* runs after the page is on screen, in slices, so opening a page never waits for it */
  const step=d=>{if(!root.isConnected)return;const end=performance.now()+Math.max(4,Math.min(12,d.timeRemaining()));
    while(i<bs.length&&performance.now()<end)linkOne(bs[i++],reg);
    while(i>=bs.length&&j<blocks.length&&performance.now()<end){const el=blocks[j++],sec=el.closest(".sec,.trbody,.mdet,section.tbl")||root;
      /* bold terms already linked count as seen */
      if(!secSeen.has(sec))secSeen.set(sec,new Set([...sec.querySelectorAll(".lnk")].map(x=>(x.dataset.lterm||x.textContent).toLowerCase().replace(/(?:e?s)$/,""))));autoLink(el,reg,secSeen.get(sec))}
    if(i<bs.length||j<blocks.length)idle(step)};
  idle(step)}
/* plain mentions of head and neck structures link to the figures that label them (once per section) */
const STRUCTS=["Tonsillar branches of the glossopharyngeal", "Inferior ganglion of the glossopharyngeal", "Nerve to the posterior belly of digastric", "Lingual branch of the glossopharyngeal", "Levator labii superioris alaeque nasi", "Septal branch of the superior labial", "Anterior inferior cerebellar artery", "Posterior superior alveolar artery", "meningeal branch of the mandibular", "pharyngeal branch of the maxillary", "Posterior superior alveolar nerve", "transverse and oblique arytenoid", "Posterior superior nasal nerves", "inferior pharyngeal constrictor", "intrinsic muscles of the tongue", "superior pharyngeal constrictor", "Inferior ganglion of the vagus", "Pharyngeal branch of the vagus", "Superior ganglion of the vagus", "Artery of the pterygoid canal", "Auricular branch of the vagus", "Non-recurrent laryngeal nerve", "branch to the posterior belly", "middle pharyngeal constrictor", "nerve to tensor veli palatini", "Levator palpebrae superioris", "Nerve of the pterygoid canal", "Posterior belly of digastric", "greater superficial petrosal", "Anterior belly of digastric", "Ascending pharyngeal artery", "Superficial temporal artery", "Accessory meningeal artery", "Depressor labii inferioris", "Descending palatine artery", "Nerve to lateral pterygoid", "Posterior auricular artery", "Posterior ethmoidal artery", "Superior cervical ganglion", "Transverse cervical artery", "cervical sympathetic chain", "transverse cutaneous nerve", "Anterior ethmoidal artery", "Ascending palatine artery", "Inferior laryngeal artery", "Inferior vestibular nerve", "Nerve to medial pterygoid", "Posterior auricular nerve", "Posterior ethmoidal nerve", "Posterior tympanic artery", "Recurrent laryngeal nerve", "Superficial temporal vein", "Superior laryngeal artery", "Superior vestibular nerve", "Transverse cervical nerve", "artery of pterygoid canal", "Anterior ethmoidal nerve", "Anterior tympanic artery", "External laryngeal nerve", "Inferior alveolar artery", "Inferior ophthalmic vein", "Internal laryngeal nerve", "Internal thoracic artery", "Intrinsic tongue muscles", "Levator labii superioris", "Middle cervical ganglion", "Nerve to stylopharyngeus", "Posterior auricular vein", "Posterior cricoarytenoid", "Pterygopalatine ganglion", "Superior laryngeal nerve", "Superior ophthalmic vein", "Superior tympanic artery", "Zygomaticotemporal nerve", "cervicothoracic ganglion", "internal auditory artery", "nerve of pterygoid canal", "superior alveolar nerves", "Caroticotympanic artery", "Dorsal lingual arteries", "External carotid artery", "Greater occipital nerve", "Greater palatine artery", "Inferior alveolar nerve", "Inferior petrosal sinus", "Inferior sagittal sinus", "Inferior thyroid artery", "Internal carotid artery", "Internal carotid plexus", "Middle meningeal artery", "Nerve to tensor tympani", "Pterygoid venous plexus", "Superior petrosal sinus", "Superior sagittal sinus", "Superior thyroid artery", "Vestibulocochlear nerve", "cervical cardiac branch", "greater auricular nerve", "internal mammary artery", "sphenopalatine ganglion", "superior alveolar nerve", "Auriculotemporal nerve", "Central retinal artery", "Deep temporal arteries", "Glossopharyngeal nerve", "Greater palatine nerve", "Greater petrosal nerve", "Inferior labial artery", "Lateral cricoarytenoid", "Lesser occipital nerve", "Lesser palatine artery", "Submandibular ganglion", "Superior labial artery", "Superior tarsal muscle", "Supraclavicular nerves", "Zygomaticofacial nerve", "inferior thyroid veins", "internal carotid nerve", "lateral nasal branches", "lesser palatine nerves", "Anterior jugular vein", "Brachiocephalic trunk", "Common carotid artery", "Confluence of sinuses", "Corrugator supercilii", "Depressor anguli oris", "Dorsal scapular nerve", "External jugular vein", "Great auricular nerve", "Inferior thyroid vein", "Internal jugular vein", "Lesser palatine nerve", "Lesser petrosal nerve", "Levator veli palatini", "Sphenopalatine artery", "Superior thyroid vein", "Supratrochlear artery", "Third occipital nerve", "descendens cervicalis", "descendens hypoglossi", "dorsal lingual artery", "external nasal branch", "supraclavicular nerve", "Aryepiglottic muscle", "Brachiocephalic vein", "Deep temporal nerves", "External nasal nerve", "Inferior constrictor", "Infratrochlear nerve", "Kiesselbach's plexus", "Retromandibular vein", "Semispinalis capitis", "Sphenoparietal sinus", "Superior constrictor", "Suprascapular artery", "Supratrochlear nerve", "Tensor veli palatini", "Transverse arytenoid", "deep temporal artery", "Carotid bifurcation", "Carotid sinus nerve", "Costocervical trunk", "Cricothyroid artery", "Cricothyroid muscle", "Deep lingual artery", "Deep petrosal nerve", "Dorsal nasal artery", "Geniculate ganglion", "Infraorbital artery", "Jugular venous arch", "Labyrinthine artery", "Levator anguli oris", "Long ciliary nerves", "Long thoracic nerve", "Marginal mandibular", "Middle thyroid vein", "Nerve to stylohyoid", "Nerve to thyrohyoid", "Sternocleidomastoid", "Stylomastoid artery", "Supraorbital artery", "Thyrocervical trunk", "Trigeminal ganglion", "deep temporal nerve", "mandibular division", "ophthalmic division", "vestibular ganglion", "Common facial vein", "Gasserian ganglion", "Infraorbital nerve", "Middle constrictor", "Nasopalatine nerve", "Nerve to mylohyoid", "Nerve to stapedius", "Salpingopharyngeus", "Scalenus posterior", "Supraorbital nerve", "maxillary division", "semilunar ganglion", "thyroid ima artery", "Hypoglossal nerve", "Lateral pterygoid", "Masseteric artery", "Nasociliary nerve", "Oblique arytenoid", "Ophthalmic artery", "Orbicularis oculi", "Pharyngeal artery", "Pharyngeal plexus", "Scalenus anterior", "Scarpa's ganglion", "Stellate ganglion", "Subclavian artery", "Sublingual artery", "Sympathetic trunk", "Woodruff's plexus", "Zygomaticus major", "Zygomaticus minor", "auricular muscles", "innominate artery", "levator palpebrae", "occipitofrontalis", "petrosal ganglion", "posterior scalene", "sympathetic chain", "thyroepiglotticus", "thyrohyoid branch", "Cardiac branches", "Ciliary ganglion", "Digastric muscle", "Inferior oblique", "Jacobson's nerve", "Levator scapulae", "Mandibular nerve", "Masseteric nerve", "Maxillary artery", "Medial pterygoid", "Occipital artery", "Oculomotor nerve", "Ophthalmic nerve", "Orbicularis oris", "Palatopharyngeus", "Pharyngeal nerve", "Splenius capitis", "Submental artery", "Superior oblique", "Tonsillar artery", "Transverse sinus", "Trigeminal nerve", "Vertebral artery", "anterior scalene", "caroticotympanic", "digastric muscle", "jugular ganglion", "mastoid emissary", "profunda linguae", "pterygoid plexus", "scalene anterior", "scalenus anticus", "Accessory nerve", "Ansa cervicalis", "Brachial plexus", "Cavernous sinus", "Cervical plexus", "Cricopharyngeus", "Depressor septi", "Inferior rectus", "Lacrimal artery", "Maxillary nerve", "Muller's muscle", "Musculus uvulae", "Müller's muscle", "Nervus spinosus", "Olfactory nerve", "Scalenus medius", "Spiral ganglion", "Stylopharyngeus", "Subclavian vein", "Superior rectus", "Thyroepiglottic", "Thyropharyngeus", "Trochlear nerve", "Tympanic plexus", "Zygomatic nerve", "ansa hypoglossi", "aryepiglotticus", "mylohyoid nerve", "nerve of Hering", "nodose ganglion", "occipital belly", "Abducens nerve", "Angular artery", "Arnold's nerve", "Basilar artery", "Basilar plexus", "Chorda tympani", "Cochlear nerve", "Lacrimal nerve", "Lateral rectus", "Lingual artery", "Longus capitis", "Maxillary vein", "Straight sinus", "Tensor tympani", "Thyroarytenoid", "Tympanic nerve", "emissary veins", "interarytenoid", "levator palati", "middle scalene", "Buccal artery", "Carotid sinus", "Emissary vein", "Facial artery", "Frontal nerve", "Lingual nerve", "Little's area", "Medial rectus", "Muller muscle", "Otic ganglion", "Palatoglossus", "Phrenic nerve", "Sigmoid sinus", "Sternothyroid", "Thoracic duct", "Thyroidea ima", "Vidian artery", "frontal belly", "sternomastoid", "tensor palati", "uvular muscle", "Angular vein", "Buccal nerve", "Carotid body", "Facial nerve", "Genioglossus", "Jugular bulb", "Lingual vein", "Longus colli", "Mental nerve", "Styloglossus", "Vidian nerve", "cricothyroid", "long ciliary", "Auricularis", "Erb's point", "Facial vein", "Occipitalis", "Optic nerve", "Sternohyoid", "Vagus nerve", "Buccinator", "Geniohyoid", "Hyoglossus", "Stylohyoid", "Temporalis", "Thyrohyoid", "epicranius", "Frontalis", "Mylohyoid", "Stapedius", "Trapezius", "Masseter", "Mentalis", "Omohyoid", "Platysma", "Procerus", "Risorius", "Nasalis", "Vocalis"];
let SRX=null;const LINKOK=new Map();
function structRx(){if(SRX)return SRX;const v=STRUCTS.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&").replace(/ /g,"[\\s-]+").replace(/'s\b/g,"(?:'s)?"));
  SRX=new RegExp("(?<![A-Za-z])(?:"+v.join("|")+")(?:e?s)?(?![A-Za-z])","gi");return SRX}
function autoLink(el,reg,seen){const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest("b,a,button,.lnk,input,label,h1,h2,h3,summary")?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
  const nodes=[];while(tw.nextNode())nodes.push(tw.currentNode);const rx=structRx();
  for(const n of nodes){const t=n.nodeValue;rx.lastIndex=0;let m,last=0,frag=null;
    while((m=rx.exec(t))){const term=m[0].replace(/\s+/g," "),key=term.toLowerCase().replace(/(?:e?s)$/,"");if(seen.has(key))continue;
      let ok=LINKOK.get(key+"|"+reg);if(ok===undefined){ok=findLabels(term,reg).length>0;LINKOK.set(key+"|"+reg,ok)}if(!ok)continue;seen.add(key);
      frag=frag||document.createDocumentFragment();frag.append(t.slice(last,m.index));
      const sp=document.createElement("span");sp.className="lnk lnk2";sp.textContent=m[0];sp.tabIndex=0;sp.setAttribute("role","button");sp.dataset.lterm=term;if(reg)sp.dataset.lreg=reg;sp.title="Show in figures";
      frag.append(sp);last=m.index+m[0].length}
    if(frag){frag.append(t.slice(last));n.replaceWith(frag)}}}
function linkOne(b,reg){{if(b.classList.contains("lnk"))return;
  const t=b.textContent.replace(/[:.]$/,"").trim();if(t.length<5||t.length>60)return;
  const ck=t.toLowerCase()+"|"+reg;let ok=LINKOK.get(ck);if(ok===undefined){ok=findLabels(t,reg).length>0;LINKOK.set(ck,ok)}
  if(ok){b.classList.add("lnk");b.tabIndex=0;b.setAttribute("role","button");b.dataset.lterm=t;if(reg)b.dataset.lreg=reg;b.title="Show in figures"}}}
/* lightbox: highlight the label and zoom onto it */
const _drawLB6=drawLB;
drawLB=function(){_drawLB6();if(!LB||!LB.hl)return;const k=LB.set[LB.i],h=LB.hl[k];if(!h)return;
  const box=$("#pzbox"),stg=box&&box.querySelector(".pzstage"),im=stg&&stg.querySelector("img");if(!stg)return;
  stg.insertAdjacentHTML("beforeend",h.map(b=>`<span class="hlbox" style="left:${b[0]*100}%;top:${b[1]*100}%;width:${b[2]*100}%;height:${b[3]*100}%"></span>`).join(""));
  const cap=$("#lb .lbcap b");if(cap)cap.insertAdjacentHTML("afterend",`<span class="hlcap">Highlighted: <b>${esc(LB.hlt[k]||"")}</b></span>`);
  const focus=()=>{if(!PZLB||!stg.offsetWidth)return;const x0=Math.min(...h.map(b=>b[0])),y0=Math.min(...h.map(b=>b[1])),x1=Math.max(...h.map(b=>b[0]+b[2])),y1=Math.max(...h.map(b=>b[1]+b[3]));
    const W=box.clientWidth,H=box.clientHeight,sw=stg.offsetWidth,sh=stg.offsetHeight,cx=(x0+x1)/2*sw,cy=(y0+y1)/2*sh;
    const s=Math.max(1.6,Math.min(3.2,W*.45/Math.max(1,(x1-x0)*sw)));PZLB.s=s;PZLB.x=W/2-cx*s;PZLB.y=H/2-cy*s;PZLB.clamp();PZLB.apply()};
  const f0=LB.fit;LB.fit=()=>{f0&&f0();focus()};if(im&&im.complete)focus()};

/* ---------- course map ---------- */
function cutState(site,t,si,b){if(!site)return false;if(site.cut==="none")return false;
  if(site.only)return !!b&&site.only.includes(b[0]);
  if(b&&site.types&&!site.types.includes(b[2]))return false;
  if(!b&&site.types)return false;
  return si>site.at}
function mapHTML(t,site,simId){const m=CMAPS[t.id]||{zones:[],br:{}},col=KIND[t.kind][1];
  const used=[...new Set(Object.values(m.br).flat().map(b=>b[2]))];
  const sim=simId&&SIMS[simId];let out="";
  const lesBtn=(s,j)=>`<li class="mles ${site===s?"on":""}"><button data-les="${simId}:${j}" aria-pressed="${site===s}"><span class="bolt">${BOLT}</span>${esc(s.n)}</button></li>`;
  if(sim)sim.sites.forEach((s,j)=>{if(s.at===-1)out+=lesBtn(s,j)});
  t.steps.forEach((s,i)=>{const z=m.zones.find(z=>z[1]===i);if(z)out+=`<li class="mzone"><span>${esc(z[0])}</span></li>`;
    const brs=m.br[i]||[],cut=cutState(site,t,i,null),last=i===t.steps.length-1;
    out+=`<li class="mstn ${cut?"cut":""} ${last?"last":""} ${i===0&&!(sim&&sim.sites.some(x=>x.at===-1))?"first":""}" id="mst-${i}">
      <button class="mdot" data-mstn="${i}" aria-expanded="false" aria-controls="mdet-${i}"><span class="eyebrow">${esc(s.w)}</span><strong>${esc(s.n)}</strong></button>
      <div class="mdet" id="mdet-${i}" hidden><p>${md(s.d)}</p>${s.f.filter(k=>FIG[k]).length?`<div class="trfigs">${s.f.filter(k=>FIG[k]).map(k=>`<button class="trfig" data-fig="${k}" data-set="${s.f.filter(k=>FIG[k]).join(",")}"><img src="${figThumb(k)}" alt="${esc(FIG[k][0])}" loading="lazy"><small>${esc(FIG[k][0])}</small></button>`).join("")}</div>`:""}
        <button class="linkbtn" data-trstep="${i}">Step by step from here</button></div>
      ${brs.length?`<ul class="mbr">${brs.map((b,j)=>`<li class="${cutState(site,t,i,b)?"cut":""}"><button data-mbr="${t.id}:${i}:${j}" style="--b:${BTYPE[b[2]][1]}"><span class="bn">${esc(b[0])}</span><small>${esc(b[1])}</small></button></li>`).join("")}</ul>`:""}</li>`;
    if(sim)sim.sites.forEach((x,j)=>{if(x.at===i)out+=lesBtn(x,j)})});
  return `${used.length?`<div class="mlegend" aria-label="Key">${used.map(u=>`<span><i style="background:${BTYPE[u][1]}"></i>${BTYPE[u][0]}</span>`).join("")}<span><i class="ln" style="background:${col}"></i>Main course</span></div>`:""}
   <ol class="metro ${sim?"lesmode":""}" style="--k:${col}">${out}</ol>`}
document.addEventListener("click",e=>{
  const s=e.target.closest("[data-mstn]");if(s){const d=$("#mdet-"+s.dataset.mstn);if(d){d.hidden=!d.hidden;s.setAttribute("aria-expanded",String(!d.hidden));if(!d.hidden)linkTerms(d,(TMAP[cur.split(":")[1]]||{}).regions?.[0])}return}
  const b=e.target.closest("[data-mbr]");if(b){const [id,i,j]=b.dataset.mbr.split(":"),br=CMAPS[id].br[i][+j],ms=findLabels(br[0]);
    sheet(`<span class="eyebrow" style="color:${BTYPE[br[2]][1]}">${BTYPE[br[2]][0]} · ${esc(TMAP[id].name)}</span><h3>${esc(br[0])}</h3><p>${esc(br[1])}</p>
      <p class="mono">Leaves at: ${esc(TMAP[id].steps[i].n)} (${esc(TMAP[id].steps[i].w)})</p>
      ${ms.length?`<div class="h2row"><h2>In the figures</h2><span class="eyebrow">${ms.length}</span></div><div class="lblgrid">${ms.map((m,k)=>`<button class="lblpick" data-lblpick="${k}"><img src="${figThumb(m.k)}" alt="" loading="lazy"><span><b>${esc(m.t)}</b><small>${esc(FIG[m.k][0])}</small></span></button>`).join("")}</div>`:`<p class="lede small">No figure labels this branch by name; the step's figures show its region.</p>`}`,br[0]);
    $("#sheet")._ms=ms;return}});

/* ---------- tracer course page: Map · Steps · Lesions ---------- */
let TRTAB="map",TRTABID=null,SIMSITE=null,SIMDET="";
const _vTracer6=vTracer;
vTracer=function(id){
  if(!id||!TMAP[id]){_vTracer6(id);
    const sims=Object.values(SIMS);V().querySelector(".hero").insertAdjacentHTML("afterend",`<div class="h2row"><h2>Lesion simulators</h2><span class="eyebrow">${sims.length}</span></div>
      <div class="simlist">${sims.map(s=>`<button class="simcard" data-sim="${s.id}"><span class="bolt">${BOLT}</span><strong>${esc(s.title)}</strong><small>${esc(s.intro)}</small></button>`).join("")}</div>`);return}
  if(TRSTEP!=null){_vTracer6(id);linkTerms(V(),TMAP[id].regions[0]);return}
  if(TRTABID!==id){TRTAB="map";SIMSITE=null;TRTABID=id}
  const t=TMAP[id],sim=Object.values(SIMS).find(s=>s.course===id);
  _vTracer6(id);const steps=V().querySelector("ol.trtime");const stepsHTML=steps?steps.outerHTML:"";
  const hero=V().querySelector(".hero").outerHTML,acts=V().querySelector(".actions").outerHTML;
  const tabs=[["map","Course map"],["steps","Steps"]];if(sim)tabs.push(["les","Lesions"]);if(TRTAB==="les"&&!sim)TRTAB="map";
  let body="";
  if(TRTAB==="map")body=`<p class="lede small">Tap a station for its detail and figures, or a branch for what it supplies.</p>${mapHTML(t)}`;
  else if(TRTAB==="steps")body=stepsHTML;
  else{const site=SIMSITE!=null?sim.sites[SIMSITE]:null;
    const fxs=sim.fx.map(([k,l])=>{const st=!site?"ok":site.off.includes(k)?"off":site.part.includes(k)?"part":"ok";return {k,l,st}});
    const fxHTML=`<ul class="fxlist">${fxs.map(f=>`<li class="${f.st}"><span class="fxi" aria-hidden="true">${f.st==="off"?"✕":f.st==="part"?"~":"✓"}</span>${esc(f.l)}<span class="vh">: ${f.st==="off"?"lost":f.st==="part"?"partly affected":"preserved"}</span></li>`).join("")}</ul>`;
    const detail=site?`<span class="eyebrow">Lesion</span><h3>${esc(site.n)}</h3>${fxHTML}<h4>What you see</h4><p>${md(site.signs)}</p><h4>Causes</h4><p>${md(site.causes)}</p><h4>Tests</h4><p>${md(site.tests)}</p>${sim.note?`<p class="pearl"><span>Note</span>${md(sim.note)}</p>`:""}`
      :`<span class="eyebrow">Choose a site</span><h3>Tap a ${BOLT} on the course</h3><p class="lede small">Each marker is a level where the nerve can be damaged. The functions it still serves appear here.</p>${fxHTML}`;
    SIMDET=detail;
    body=`<p class="lede">${esc(sim.intro)}</p>
     <div class="simgrid"><div class="simmap">${mapHTML(t,site,sim.id)}</div><aside class="simout" aria-live="polite">${detail}</aside></div>
     <div class="simbar" aria-live="polite">${site?`<div class="sbtop"><strong>${BOLT} ${esc(site.n)}</strong><button class="btn primary" data-simdet>Details</button></div>
       <div class="sbfx">${fxs.map(f=>`<span class="${f.st}">${f.st==="off"?"✕":f.st==="part"?"~":"✓"} ${esc(f.l)}</span>`).join("")}</div>`
       :`<div class="sbtop"><span>Tap a ${BOLT} on the course to place a lesion</span></div>`}</div>`}
  V().innerHTML=`<div class="trpage">${hero}${acts}<div class="rtabs trtabs" role="tablist" aria-label="Course view">${tabs.map(([v,l])=>`<button role="tab" aria-selected="${TRTAB===v}" data-trtab="${v}">${l}</button>`).join("")}</div><div class="trbody6">${body}</div>
   <div class="actions"><button class="linkbtn" data-go="tracer">All nerves and vessels</button></div></div>`;
  linkTerms(V(),t.regions[0])};
EXTRA.tracer=vTracer;
document.addEventListener("click",e=>{
  const t=e.target.closest("[data-trtab]");if(t){TRTAB=t.dataset.trtab;vTracer(cur.split(":")[1]);return}
  const l=e.target.closest("[data-les]");if(l){const [,j]=l.dataset.les.split(":");SIMSITE=SIMSITE===+j?null:+j;const y=window.scrollY;vTracer(cur.split(":")[1]);window.scrollTo(0,y);
    return}
  if(e.target.closest("[data-simdet]")){sheet(`<div class="simsheet">${SIMDET}</div>`,"Lesion details");return}
  const s=e.target.closest("[data-sim]");if(s){const sim=SIMS[s.dataset.sim];TRTABID=sim.course;TRTAB="les";SIMSITE=null;go("tracer:"+sim.course)}});

/* link terms in the region notes too */
const _vRegion6=vRegion;
vRegion=function(id,opt){_vRegion6.apply(this,arguments);linkTerms(V(),id)};

/* ================= v11 IMAGING: region tab, slice viewer, conditions, hub, spot quiz ================= */
SRC.B="Dunnebier, Imaging for Otolaryngologists";SRC.E="ESR Modern Radiology, Head and Neck Imaging";SRC.K="Koch et al., Diagnostic Imaging: Head and Neck, 3rd ed.";SRC.K4="Koch et al., Diagnostic Imaging: Head and Neck, 4th ed.";SRC.CK="Chapman and Koontz, Imaging Anatomy: Head and Neck";SRC.DH="Dhingra, Diseases of Ear, Nose and Throat";
if(typeof SRCS!=="undefined"){SRCS.B="Dunnebier";SRCS.E="ESR";SRCS.K="Koch";SRCS.K4="Koch, 4th ed.";SRCS.CK="Chapman and Koontz";SRCS.DH="Dhingra"}
if(typeof GURL==="undefined")window.GURL={};
const IMDATAX={},PACKLOAD={},BLANKIMG="data:image/gif;base64,R0lGODlhAQABAAAAACw=";
function loadPack(n){if(PACKLOAD[n])return;PACKLOAD[n]=fetch("im/pack"+n+".json").then(r=>r.json()).then(j=>{Object.assign(IMDATAX,j);Object.keys(j).forEach(k=>{GURL[k]=j[k]});
  document.querySelectorAll('img[src^="'+BLANKIMG+'#"]').forEach(im=>{const k=im.getAttribute("src").split("#")[1];if(IMDATAX[k])im.src=IMDATAX[k]});
  if(LB){clearTimeout(window._prt);window._prt=setTimeout(drawLB,60)}}).catch(()=>{delete PACKLOAD[n]})}
new MutationObserver(()=>{document.querySelectorAll('img[src^="'+BLANKIMG+'#"]').forEach(im=>{const k=im.getAttribute("src").split("#")[1];if(IMDATAX[k])im.src=IMDATAX[k]})}).observe(document.documentElement,{childList:true,subtree:true});
const imSrc=k=>(typeof FIGDATA!=="undefined"&&FIGDATA[k])||IMDATAX[k]||(typeof IMPACK!=="undefined"&&IMPACK[k]!=null?(loadPack(IMPACK[k]),BLANKIMG+"#"+k):(GURL[k]||"im/"+k+".webp"));
if(typeof IMPACK==="undefined")Object.keys(IMG).forEach(k=>{if(!GURL[k]&&!(typeof FIGDATA!=="undefined"&&FIGDATA[k]))GURL[k]="im/"+k+".webp"});
const CMAP2={};CONDS.forEach(c=>CMAP2[c.id]=c);const SMAP={};SERIES.forEach(s=>SMAP[s.id]=s);
const inReg=(o,r)=>o.r===r||(o.also||[]).includes(r);
const regConds=r=>CONDS.filter(c=>inReg(c,r)).sort((a,b)=>(a.r===r?0:1)-(b.r===r?0:1)||a.t.localeCompare(b.t));
const regSeries=r=>SERIES.filter(s=>inReg(s,r)).sort((a,b)=>(a.r===r?0:1)-(b.r===r?0:1)||(a.src==="B"?0:1)-(b.src==="B"?0:1));
function regionHasImaging(r){return regConds(r).length+regSeries(r).length>0}
const MODCLS=m=>/^MRI/.test(m)?"mri":m==="CT"||m==="CBCT"?"ct":/Ultra/.test(m)?"us":/X-ray|Barium|Sialo|Angio/.test(m)?"xr":/PET/.test(m)?"pet":"dg";
const modChip=m=>m?`<span class="mod ${MODCLS(m)}">${esc(m)}</span>`:"";
/* other names a reader may type */
const CONDSYN={"tonsillar-abscess":"quinsy peritonsillar abscess trismus","vestibular-schwannoma":"acoustic neuroma sudden deafness one-sided hearing loss tinnitus dizziness vertigo unsteady","schwannoma-of-the-cerebellopontine-angle":"acoustic neuroma","schwannoma-of-the-internal-auditory-canal":"acoustic neuroma","foreign-bodies":"button battery coin fish bone swallowed food bolus","sinonasal-variants":"","malignant-external-otitis-or-necrotizing-externa":"necrotising otitis externa malignant","glomus-tympanicum-paraganglioma":"glomus tumour pulsatile tinnitus","glomus-jugulare-tumor-paraganglioma":"glomus tumour","carotid-body-paraganglioma":"chemodectoma","wegener-granulomatosis":"gpa wegener vasculitis","dural-sinus-thrombosis":"sigmoid sinus thrombosis lateral sinus","zenker-diverticulum-1":"zenker pharyngeal pouch killian jamieson diverticulum dysphagia difficulty swallowing","cystic-hygroma-lymphangioma":"cystic hygroma lymphatic malformation","ranula-of-the-sublingual-gland":"plunging ranula","sialolith-of-the-submandibular-gland":"salivary stone calculus","hypertrophy-of-the-thyroid-gland-thyroid-goiter":"goitre goiter multinodular","orbital-decompression-in-graves-disease":"thyroid eye disease graves ophthalmopathy","noninvasive-fungal-sinusitis":"allergic fungal sinusitis afs","invasive-fungal-sinusitis":"mucormycosis mucor","blow-out-fracture":"orbital floor fracture","anterior-skull-fractures":"tripod zmc noe malar cheekbone","paralysis-of-the-recurrent-laryngeal-nerve":"vocal cord palsy paralysis","croup-epiglottitis":"stridor steeple thumb sign lateral neck x-ray film child noisy breathing","superior-canal-dehiscence":"tullio sscd dizziness vertigo","otosclerosis-radiologic-signs-around-the-oval-ni":"otospongiosis fenestral","sinusitis-and-its-orbital-and-intracranial-compl":"pott puffy tumour chandler","branchial-cleft-cyst":"branchial fistula sinus","piriform-sinus-tract":"pyriform fourth third branchial thyroiditis","medial-carotid":"retropharyngeal carotid medialised aberrant kissing","olfactory neuroblastoma":"esthesioneuroblastoma epistaxis","angiofibroma-juvenile":"jna epistaxis nosebleed","meningoencephalocele":"encephalocele csf leak","dural-prolapse-and-cerebrospinal-fluid-leakage":"tegmen defect encephalocele csf leak","luxation-of-the-ossicular-chain":"ossicular dislocation discontinuity","adenoid-hypertrophy":"adenoids","pleomorphic-adenoma-of-the-parotid-gland":"benign mixed tumour","thyroglossal-duct-cyst":"midline neck lump","otomastoiditis-and-its-complications":"acute mastoiditis bezold abscess coalescent","sialadenitis":"parotitis","fracture-of-the-nasal-bone-and-retention-cysts":"broken nose lateral nasal x-ray xray film nasal bone x-ray nose lateral x-ray","sjogren":"sj sjogren sicca dry mouth","longus-colli-tendinitis":"prevertebral tendinitis","lemierre":"jugular vein thrombosis","epi-dermoid-cyst":"epidermoid","frontal-sinus-fracture":"csf leak pneumocephalus","esophageal-passage-disorders":"dysphagia food sticks achalasia stricture web","cervical-oesophageal-carcinoma":"dysphagia oesophageal cancer","labyrinthine-fistula-due-to-cholesteatoma":"dizziness vertigo","labyrinthitis-and-subclinical-meningitis":"sudden deafness dizziness vertigo","cochlear-nerve-deficiency":"deaf baby deafness","cholesteatoma-of-the-middle-ear":"smelly ear discharge retraction pocket hearing loss csom","glottic-tumor":"laryngeal cancer larynx hoarse","supraglottic-tumor":"laryngeal cancer larynx","supraglottic-and-pharyngeal-tumors":"pyriform cancer dysphagia","thyroid-nodule":"ti-rads tirads u grading colloid","thyroid-cancer":"ti-rads tirads","laryngeal-trauma":"penetrating neck injury hanging","skull-base-fractures":"head injury bleeding ear facial palsy battle sign","bell-palsy":"facial palsy paralysis","ramsay-hunt":"facial palsy vesicles","schwannoma-of-the-facial-nerve":"facial palsy","subperiosteal-orbital-abscess":"proptosis swollen eye chandler","orbital-cellulitis":"proptosis swollen eye chandler","cavernous-sinus-thrombosis":"proptosis chandler","orbital-lymphoma":"proptosis","orbital-pseudotumour":"proptosis","orbital-cavernous-malformation":"proptosis","masticator-abscess":"trismus","abscess-of-the-neck":"trismus ludwig","retropharyngeal-abscess":"lateral neck x-ray film","maxillary-sinusitis":"sinus x-ray caldwell waters","frontal-sinusitis":"sinus x-ray caldwell","nasal-polyps":"fess sinus surgery","jugular-bulb-variants":"pulsatile tinnitus","aberrant-carotid":"pulsatile tinnitus","dural-av-fistula":"pulsatile tinnitus","aspiration":"cough on food stroke videofluoroscopy"};
const condHay=c=>c._h||(c._h=[c.t,c.ddx||"",c.hx||"",c.cat||"",CONDSYN[c.id]||"",(c.kf?c.kf.see.concat(c.kf.dd):[]).join(" ")].join(" ").toLowerCase());
const qWords=q=>q.toLowerCase().replace(/\bx ?rays?\b/g,"x-ray").replace(/sjogren/g,"sj").split(/\s+/).filter(w=>w&&!/^(of|the|a|an|and|in|on|for|with)$/.test(w));
const condHit=(c,q)=>{const w=qWords(q);return w.length>0&&w.every(x=>condHay(c).includes(x))};
/* the same search box also finds lessons and normal scans */
const LESSYN={im_start:"orientation right left plane level",im_ct:"hounsfield window contrast metformin dose",im_mri:"t1 t2 flair stir gadolinium diffusion dwi",im_neck:"normal neck anatomy levels hyoid cricoid thyroid slices",im_us:"ultrasound node ti-rads tirads",im_film:"x-ray sinus button swallowed inhaled nose nasal lateral neck film stridor foreign body battery opg barium dysphagia",im_nuc:"pet fdg sestamibi iodine",im_test:"which scan urgent",im_desc:"report describe",im_tb:"ear ossicles facial nerve",im_tbd:"cholesteatoma smelly ear otosclerosis fracture atresia tinnitus",im_iac:"acoustic hearing loss sudden deafness vertigo dizziness facial palsy",im_skb:"foramen perineural petrous apex clivus",im_sin:"fess keros close checklist ethmoid artery",im_sind:"sinusitis polyps fungal lund-mackay",im_orb:"proptosis cellulitis blowout chandler",im_spaces:"abscess parapharyngeal trismus",im_lx:"larynx laryngeal cancer hoarse vocal cord",im_oral:"tongue mouth tonsil",im_nodes:"levels metastasis neck lump",im_glands:"parotid thyroid ti-rads tirads",im_ca:"staging t stage tnm",im_post:"radiotherapy recurrence ni-rads neck dissection",im_trauma:"head injury le fort nasal penetrating",im_paeds:"child baby congenital"};
const hayHit=(h,q)=>{const w=qWords(q);h=h.toLowerCase();return w.length>0&&w.every(x=>h.includes(x))};
function alsoFound(q){const L=ILES.filter(x=>hayHit(x[3]+" "+x[4]+" "+(LESSYN[x[0]]||""),q)).slice(0,4),N=SERIES.filter(s=>hayHit(s.t+" normal",q)).slice(0,3);if(!L.length&&!N.length)return "";
  return `<h3 class="eyebrow">Lessons and normal scans</h3><div class="mrows">${L.map(x=>`<button class="mrow" data-go="cl:t-${x[0]}"><span class="mn">${x[1]}</span><span class="mt">${esc(x[3])}<small>Lesson</small></span></button>`).join("")}${N.map(s=>`<button class="mrow crow" data-go="series:${s.id}"><img src="${imSrc(s.slices[0].k)}" alt="" loading="lazy"><span class="mt">${esc(s.t)}<small>Normal scans</small></span></button>`).join("")}</div>`}
const condSort=q=>(a,b)=>(b.t.toLowerCase().includes(q)-a.t.toLowerCase().includes(q))||(b.core||0)-(a.core||0)||a.t.localeCompare(b.t);
const scanInfo=k=>(IMG[k]&&(IMG[k][6]||IMG[k][2]))||"";
const condMods=c=>[...new Set(c.imgs.map(k=>IMG[k][2]).filter(Boolean))];
const srcTag=c=>[...new Set(c.src.map(s=>s==="B"?"Dunnebier":s==="E"?"ESR":s==="DH"?"Dhingra":"Koch"))].join(" + ");
const CATORD=["Infection & inflammation","Tumours","Bone disease","Congenital","Trauma","Variants","Swallowing & voice","After surgery"];
const plain=s=>String(s).replace(/\s+/g," ").trim();

/* temporary FIG entries so the existing pinch-zoom lightbox can show scans */
let SCANTMP=[];
function openScan(keys,i){SCANTMP.forEach(k=>delete FIG[k]);SCANTMP=[];keys.forEach(k=>{if(!FIG[k]){FIG[k]=[IMG[k][3]||IMG[k][5],IMG[k][4],IMG[k][5],""];SCANTMP.push(k)}});
  LB={set:keys,i:Math.max(0,i||0),zoom:true};drawLB()}
const _drawLB7=drawLB;
drawLB=function(){_drawLB7();if(!LB){SCANTMP.forEach(k=>delete FIG[k]);SCANTMP=[];return}
  const k=LB.set[LB.i];if(!IMG[k])return;const sm=$("#lb .lbcap small");if(sm)sm.textContent=`${SRC[IMG[k][4]]}, ${IMG[k][5]}${IMG[k][2]?" · "+IMG[k][2]:""} · pinch or double-tap to zoom`;
  const b=$("#lb .lbcap b");if(b)b.textContent=IMG[k][3]||IMG[k][5]};
document.addEventListener("click",e=>{const b=e.target.closest("[data-scan]");if(!b)return;e.preventDefault();openScan(b.dataset.set.split(","),+b.dataset.i||0)});

/* ---------- region tab ---------- */
let RIMG="anat",RIMGCAT="all",RIMGQ="";
function seriesCard(s){const n=s.slices.length,th=s.slices.filter((_,i)=>n<=5||i%Math.ceil(n/5)===0).slice(0,5);
  return `<button class="sercard" data-go="series:${s.id}"><span class="sertop"><strong>${esc(s.t)}</strong><span class="mono">${n} ${n===1?"image":s.src==="B"?"slices":"images"}</span></span>
   <span class="strip">${th.map(x=>`<img src="${imSrc(x.k)}" alt="" loading="lazy">`).join("")}</span>
   <small>${s.dir?esc(s.dir[0].toUpperCase()+s.dir.slice(1))+" · ":""}${"names on every scan · "+esc(SRCS[s.src]||"")}</small></button>`}
function condCard(c){const k=c.imgs[0],mods=condMods(c).slice(0,2);
  return `<button class="ccard" data-go="cond:${c.id}">${k?`<img src="${imSrc(k)}" alt="" loading="lazy">`:`<span class="noimg"></span>`}<span class="cc"><strong>${esc(c.t)}</strong><span class="mods">${c.core?`<span class="mod core">Core</span>`:""}${mods.map(modChip).join("")}</span></span></button>`}
function condListHTML(list,cat,q){const cats=CATORD.filter(x=>list.some(c=>c.cat===x));
  const f=list.filter(c=>(cat==="all"||c.cat===cat)&&(!q||condHit(c,q))).sort(q?condSort(q.toLowerCase()):(a,b)=>(b.core||0)-(a.core||0));
  const groups=cat==="all"?cats.map(x=>[x,f.filter(c=>c.cat===x)]).filter(g=>g[1].length):[[cat,f]];
  return `<div class="gchips imgcats" role="group" aria-label="Category"><button class="chip" data-icat="all" aria-pressed="${cat==="all"}">All · ${list.length}</button>${cats.map(x=>`<button class="chip" data-icat="${esc(x)}" aria-pressed="${cat===x}">${esc(x)} · ${list.filter(c=>c.cat===x).length}</button>`).join("")}</div>
   ${groups.map(([g,cs])=>`${cat==="all"?`<h3 class="eyebrow cgroup">${esc(g)}</h3>`:""}<div class="cgrid">${cs.map(condCard).join("")}</div>`).join("")||`<p class="empty">No conditions match.</p>`}`}
function imagingTabHTML(r){const ss=regSeries(r),cs=regConds(r),hs=HOWTO.filter(h=>h.r.includes(r)||h.r.includes("*"));
  if(RIMG==="anat"&&!ss.length)RIMG="path";
  const seg=`<div class="seg3 imgseg" role="group" aria-label="Imaging view">${[["anat","Normal scans"],["path","Conditions"],["read","How to read"]].map(([v,l])=>`<button data-rimg="${v}" aria-pressed="${RIMG===v}">${l}</button>`).join("")}</div>`;
  let body="";
  if(RIMG==="anat")body=ss.length?`<div class="serlist">${ss.map(seriesCard).join("")}</div>`:`<p class="empty">No normal series for this region; see Conditions.</p>`;
  else if(RIMG==="path")body=cs.length?`<label class="vh" for="iq">Filter conditions</label><input type="search" id="iq" class="iq" placeholder="Filter ${cs.length} conditions" value="${esc(RIMGQ)}"><div id="clist">${condListHTML(cs,RIMGCAT,RIMGQ)}</div>`:`<p class="empty">No imaging conditions filed under this region yet.</p>`;
  else body=`<div class="prows">${hs.map(h=>`<button class="prow" data-go="howto:${h.id}"><span class="pn c2">${ic("imaging",20)}</span><span class="pt"><strong>${esc(h.t)}</strong><small>${h.tech?"When to use each test":"Systematic checklist"}</small></span>${ic("chev",18)}</button>`).join("")}<button class="prow" data-go="howto:mri"><span class="pn c5">${ic("imaging",20)}</span><span class="pt"><strong>MRI signal: what is bright, what is dark</strong><small>T1, T2 and gadolinium for common lesions</small></span>${ic("chev",18)}</button></div>`;
  const quiz=cs.length?`<button class="prow spotrow" data-spot="${r}"><span class="pn c1">${ic("spot",20)}</span><span class="pt"><strong>Test me on ${esc(RMAP[r].name)} scans</strong><small>Spot the diagnosis · name the numbered structure</small></span>${ic("chev",18)}</button>`:"";
  return `${seg}<div class="imgbody">${body}</div>${quiz?`<div class="prows" style="margin-top:14px">${quiz}</div>`:""}`}
document.addEventListener("click",e=>{
  const s=e.target.closest("[data-rimg]");if(s){RIMG=s.dataset.rimg;vRegion(cur.split(":")[1],{keep:1});return}
  const c=e.target.closest("[data-icat]");if(c){RIMGCAT=c.dataset.icat;const r=cur.startsWith("region:")?cur.split(":")[1]:null;const list=r?regConds(r):CONDS;const h=$("#clist");if(h)h.innerHTML=condListHTML(list,RIMGCAT,RIMGQ);return}
  const sp=e.target.closest("[data-spot]");if(sp){startSpot(sp.dataset.spot||"all",sp.dataset.mode||"mix");go("spot")}});
document.addEventListener("input",e=>{if(e.target.id!=="iq")return;RIMGQ=e.target.value;const r=cur.startsWith("region:")?cur.split(":")[1]:null;const h=$("#clist");if(h)h.innerHTML=condListHTML(r?regConds(r):CONDS,RIMGCAT,RIMGQ)});

/* back from a scan page goes where the user came from: an imaging area, a condition, or an anatomy region's imaging tab */
const ORIGIN={};
document.addEventListener("click",e=>{const g=e.target.closest("[data-go]");if(!g||g.classList.contains("back"))return;const t=g.dataset.go;
  if(/^(series|cond|iarea|howto):/.test(t)&&t!==cur)ORIGIN[t]=cur},true);
function backBtn(route,r){const a=areaOfReg(r),to=ORIGIN[route]||(a?"iarea:"+a:"imaging");
  return `<button class="back" data-go="${to}"${to.startsWith("region:")?' data-rtab-go="imaging"':""} aria-label="Back">${ic("back",20)}</button>`}
/* ---------- slice viewer ---------- */
let SV={id:null,i:0,hide:false,shown:{}};
function vSeries(id){const s=SMAP[id];if(!s)return go("imaging");if(SV.id!==id)SV={id,i:0,hide:false,shown:{}};
  const x=s.slices[SV.i],n=s.slices.length,leg=x.leg||[];
  V().innerHTML=`<div class="rhead">${backBtn("series:"+id,s.r)}
   <div class="rt"><span class="eyebrow">${esc(RMAP[s.r]?RMAP[s.r].name:"Imaging")} · normal anatomy</span><h1 class="h1s">${esc(s.t)}</h1></div></div>
   <div class="svgrid"><div class="svmain">
    <div class="svimg"><button class="svpic" data-scan data-set="${s.slices.map(z=>z.k).join(",")}" data-i="${SV.i}" aria-label="Open full screen"><img src="${imSrc(x.k)}" alt="${esc(x.t)}"></button>
     </div><p class="svtag">${s.src==="B"?"Slice":"Image"} ${SV.i+1} of ${n}</p>
    ${n>1?`<div class="svnav"><button class="svarrow" data-sv="-1" aria-label="Previous" ${SV.i?"":"disabled"}>${/^cranial/.test(s.dir||"")?"↑":/^caudal/.test(s.dir||"")?"↓":"‹"}</button>
     <div class="svticks">${s.slices.map((z,j)=>`<button data-svj="${j}" aria-label="${s.src==="B"?"Slice":"Image"} ${j+1}" class="${j===SV.i?"on":j<SV.i?"past":""}"></button>`).join("")}</div>
     <button class="svarrow" data-sv="1" aria-label="Next" ${SV.i<n-1?"":"disabled"}>${/^cranial/.test(s.dir||"")?"↓":/^caudal/.test(s.dir||"")?"↑":"›"}</button></div>`:""}
    ${s.dir?`<p class="mono svdir">${s.dir==="cranial to caudal"?"From the top down":s.dir==="caudal to cranial"?"From the bottom up":esc(s.dir)}${s.src==="B"?" · use the arrows or swipe":""}</p>`:""}
   </div><aside class="svside">
    ${leg.length?`<div class="h2row svh"><h2>Numbered structures</h2><button class="chip big" data-svhide aria-pressed="${SV.hide}">${SV.hide?"Show names":"Hide names to quiz"}</button></div>
     <ol class="legend">${leg.map(([num,t],j)=>{const vis=!SV.hide||SV.shown[j];return `<li><button data-svshow="${j}" class="${SV.hide&&SV.shown[j]?"rev":""}"><span class="lnum">${num}</span><span class="${vis?"":"hid"}">${vis?esc(t):"Tap to reveal"}</span></button></li>`}).join("")}</ol>`
     :`<div class="card svcap"><span class="eyebrow">${esc(x.fig)}</span><p>${esc(x.cap||x.t)}</p></div>`}
    ${x.note?`<p class="pearl"><span>Note</span>${esc(x.note)}</p>`:""}
    <p class="mono svsrc">${esc(SRC[IMG[x.k][4]]||SRC[s.src])}, ${esc(x.fig)}</p>
    ${relatedForSeries(s)}
   </aside></div>`}
/* the diseases met most often come first */
const COMMON=["cholesteatoma-of-the-middle-ear","otomastoiditis-and-its-complications","otosclerosis-radiologic-signs-around-the-oval-ni","malignant-external-otitis-or-necrotizing-externa","congenital-cholesteatoma","skull-base-fractures","superior-canal-dehiscence","jugular-bulb-variants","vestibular-schwannoma","meningioma-of-the-cerebellopontine-angle","bell-palsy","labyrinthitis-ossificans","maxillary-sinusitis","nasal-polyps","unilateral-nasal-polyps","fungal-ball","noninvasive-fungal-sinusitis","odontogenic-sinusitis","inverted-papilloma","mucocele","angiofibroma-juvenile","sinonasal-tumours","orbital-cellulitis","subperiosteal-orbital-abscess","blow-out-fracture","abscess-of-the-neck","tonsillar-abscess","parapharyngeal-abscess","retropharyngeal-abscess","carotid-body-paraganglioma","nodal-metastasis","reactive-node","lymphadenitis-colli","tb-nodes","lymphoma-non-hodgkin","tonsillar-carcinoma","squamous-cell-carcinoma-oral-cavity-oropharynx-a","ranula-of-the-sublingual-gland","jaw-cysts","glottic-tumor","supraglottic-tumor","paralysis-of-the-recurrent-laryngeal-nerve","laryngocele","thyroid-nodule","hypertrophy-of-the-thyroid-gland-thyroid-goiter","thyroid-cancer","sialolith-of-the-submandibular-gland","pleomorphic-adenoma-of-the-parotid-gland","warthin","branchial-cleft-cyst","thyroglossal-duct-cyst","croup-epiglottitis","foreign-bodies","zenker-diverticulum-1","aspiration","glomus-jugulare-tumor-paraganglioma","meningoencephalocele","petrositis","infection-of-the-skull-base-and-gradenigo-syndro"];
const comRank=c=>{const i=COMMON.indexOf(c.id);return i<0?(c.core?500:900):i};
const byCommon=(a,b)=>comRank(a)-comRank(b)||a.t.localeCompare(b.t);
/* the lessons that use a normal series, and the common diseases to look at next */
const serLes=s=>lessons().filter(t=>(LESSER[t.id]||[]).includes(s.id)&&t.part!=="hold");
function relatedForSeries(s){const ls=serLes(s),own=ls.filter(t=>t.part!=="pat"),L=(own.length?own:ls),regs=[s.r].concat(s.also||[]);let cs=CONDS.filter(c=>c.core&&L.some(t=>c.les===t.id)&&(L.length<2||regs.includes(c.r)));if(cs.length<3)cs=regConds(s.r).filter(c=>c.core);cs=cs.sort(byCommon).slice(0,6);
  const back=L.slice(0,2).map(t=>`<button class="chip big anat" data-go="cl:t-${t.id}">Lesson ${t.les} · ${esc(t.t)}</button>`).join("");
  return (back?`<div class="card relc"><span class="eyebrow">Where it is taught</span><div class="trchips">${back}</div></div>`:"")+(cs.length?`<div class="card relc"><span class="eyebrow">Now see the disease</span><div class="trchips">${cs.map(c=>`<button class="chip big" data-go="cond:${c.id}">${esc(c.t)}</button>`).join("")}</div></div>`:"")}
function svGo(j){const s=SMAP[SV.id];SV.i=Math.max(0,Math.min(s.slices.length-1,j));SV.shown={};vSeries(SV.id)}
document.addEventListener("click",e=>{
  const a=e.target.closest("[data-sv]");if(a){svGo(SV.i+ +a.dataset.sv);return}
  const t=e.target.closest("[data-svj]");if(t){svGo(+t.dataset.svj);return}
  if(e.target.closest("[data-svhide]")){SV.hide=!SV.hide;SV.shown={};vSeries(SV.id);return}
  const r=e.target.closest("[data-svshow]");if(r&&SV.hide){SV.shown[r.dataset.svshow]=1;vSeries(SV.id);return}
  const bk=e.target.closest("[data-rtab-go]");if(bk){RTAB=bk.dataset.rtabGo;RTABREG=bk.dataset.go.split(":")[1];RIMG=cur.startsWith("cond:")?"path":"anat"}},true);
document.addEventListener("keydown",e=>{if(!cur.startsWith("series:")||LB||/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||""))return;
  if(e.key==="ArrowDown"||e.key==="ArrowRight"){svGo(SV.i+1);e.preventDefault()}else if(e.key==="ArrowUp"||e.key==="ArrowLeft"){svGo(SV.i-1);e.preventDefault()}});
{let sx=null,sy=0;document.addEventListener("touchstart",e=>{const p=e.target.closest(".svimg");if(!p){sx=null;return}sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
 document.addEventListener("touchend",e=>{if(sx==null||!cur.startsWith("series:"))return;const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;sx=null;
  if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4)svGo(SV.i+(dx<0?1:-1));else if(Math.abs(dy)>50&&Math.abs(dy)>Math.abs(dx)*1.4&&false)svGo(SV.i+(dy<0?1:-1))},{passive:true})}

/* ---------- condition page ---------- */
function splitDdx(d){if(!d)return[];const parts=d.replace(/\.$/,"").split(/;\s*|,\s*(?![^()]*\))/).map(s=>s.trim()).filter(Boolean);return parts.length>1&&parts.every(p=>p.length<70)?parts:null}
function anatomyLinks(c){const out=[];const secs=(RMAP[c.r]?RMAP[c.r].sections:[]).concat(...(c.also||[]).filter(r=>RMAP[r]).map(r=>RMAP[r].sections));
  const words=(c.t+" "+(c.ddx||"")).toLowerCase().match(/[a-z]{5,}/g)||[];const stop=new Set(["their","which","there","these","other","with","without","after","about","tumor","tumors","tumour","pathology","disease","lesion","lesions","benign","malignant","patient","patients","right","left","usually"]);
  const ws=[...new Set(words.filter(w=>!stop.has(w)))].map(w=>w.replace(/(is|es|s)$/,""));
  secs.forEach(s=>{if(/^(In theatre|On imaging)$/.test(s.t))return;const txt=(s.t+" "+s.p.join(" ")).toLowerCase();let sc=0;ws.forEach(w=>{if(w.length>3&&txt.includes(w))sc+=s.t.toLowerCase().includes(w)?3:1});if(sc>=2)out.push([sc,s])});
  return out.sort((a,b)=>b[0]-a[0]).slice(0,4).map(x=>x[1])}
function condLes(c){const L=c.les&&ILES.find(x=>x[0]===c.les);if(!L)return "";const done=(ST.clr||{})[L[0]];
  return `<button class="prow lesbtn${done?" done":""}" data-go="cl:t-${L[0]}"><span class="pn c2">${done?ic("check",18):L[1]}</span><span class="pt"><small>${c.core?"Learn the region first":"Master the region before the rare cases"}</small><strong>Lesson ${L[1]} · ${esc(L[3])}</strong></span>${ic("chev",18)}</button>`}
/* differential: the Koch key-facts list first (it carries the telling sign), then any other names from the notes */
function ddxHTML(c,dd){const nm=x=>x.toLowerCase().replace(/\([^)]*\)/g,"").replace(/[^a-z0-9 ]+/g," ").replace(/\s+/g," ").trim();
  if(!c.kf)return dd?`<div class="ddx">${dd.map(x=>`<span>${esc(x)}</span>`).join("")}</div>`:`<p>${esc(c.ddx)}</p>`;
  const k=c.kf.dd.map(nm),more=(dd||[]).filter(x=>{const n=nm(x);return n&&!k.some(y=>y.includes(n)||n.includes(y))});
  return `<div class="ddx">${c.kf.dd.map(x=>`<span>${esc(x)}</span>`).join("")}</div>${more.length?`<h3>Also consider</h3><div class="ddx">${more.map(x=>`<span>${esc(x)}</span>`).join("")}</div>`:!dd&&c.ddx?`<h3>Also consider</h3><p>${esc(c.ddx)}</p>`:""}`}
function vCond(id){const c=CMAP2[id];if(!c)return go("imaging");
  const keys=c.imgs,R=RMAP[c.r];const dd=splitDdx(c.ddx);const links=anatomyLinks(c);
  const capOf=k=>IMG[k][3]||"";
  V().innerHTML=`<div class="rhead">${backBtn("cond:"+id,c.r)}
   <div class="rt"><span class="eyebrow">${esc(R?R.name:"Imaging")} · ${esc(c.cat)} · ${c.core?"Core":"Advanced"}</span><h1 class="h1s">${esc(c.t)}</h1></div>${starBtn("cond:"+c.id,"Save condition")}</div>
   <div class="cgridpage"><div class="cmainc">
   ${keys.length?`<div class="ccar" tabindex="0" aria-label="${keys.length} images">${keys.map((k,i)=>`<figure class="cslide"><button class="cpic" data-scan data-set="${keys.join(",")}" data-i="${i}" aria-label="Open image ${i+1} full screen"><img src="${imSrc(k)}" alt="${esc(capOf(k).slice(0,120))}" loading="${i<2?"eager":"lazy"}"></button>
      <figcaption><span class="cfig">${esc(IMG[k][5])} ${modChip(IMG[k][2])} <span class="mono">${i+1} / ${keys.length}</span></span>${esc(capOf(k))}</figcaption></figure>`).join("")}</div>
     ${keys.length>1?`<div class="cthumbs">${keys.map((k,i)=>`<button data-cjump="${i}" aria-label="Image ${i+1}"><img src="${imSrc(k)}" alt="" loading="lazy"></button>`).join("")}</div>`:""}`:""}
   </div><div class="cside">
   ${c.kf?`<section class="card csec kfcard"><h2>Key facts</h2>${c.hx?`<h3>Typical patient</h3><p>${esc(c.hx)}</p>`:""}<h3>What you see</h3><ul>${c.kf.see.map(p=>`<li>${esc(p)}</li>`).join("")}</ul><h3>Put in the report</h3><ul class="chk">${c.kf.chk.map(p=>`<li>${esc(p)}</li>`).join("")}</ul></section>`:""}
   ${condLes(c)}
   ${c.pts&&c.pts.length?`<section class="card csec"><h2>Good to know</h2><ul>${c.pts.map(p=>`<li>${esc(p)}</li>`).join("")}</ul></section>`:""}
   ${c.ddx||c.kf?`<section class="card csec"><h2>Differential diagnosis</h2>${ddxHTML(c,dd)}</section>`:""}
   ${c.paras&&c.paras.length?`<details class="card csec" ${!c.pts.length?"open":""}><summary><h2>Background</h2></summary>${c.paras.map(p=>`<p>${esc(p)}</p>`).join("")}</details>`:""}
   ${c.esr&&c.esr.paras.length?`<details class="card csec" ${!c.pts.length&&!c.paras.length?"open":""}><summary><h2>From the ESR atlas</h2></summary>${c.esr.paras.map(p=>`<p>${esc(p)}</p>`).join("")}</details>`:""}
   ${typeof CONDART!=="undefined"&&(CONDART[c.id]||[]).length?`<section class="csec plain"><span class="eyebrow">In the clinical articles</span><div class="trchips">${CONDART[c.id].map(x=>`<button class="chip big anat" data-go="cl:t-${x[0]}">${esc(x[1])}</button>`).join("")}</div></section>`:""}
   <section class="csec plain"><span class="eyebrow">Anatomy behind it</span><div class="trchips">
     ${links.map(s=>`<button class="chip big anat" data-go="region:${s.r}" data-sec="${s.id}">${esc(s.t)}</button>`).join("")}
     ${R?`<button class="chip big" data-go="region:${c.r}">${esc(R.name)} notes</button>`:""}</div></section>
   <button class="btn primary wide" data-spot="${c.r}">Test me on ${esc(R?R.name:"these")} scans</button>
   <p class="mono csrc">Source: ${c.src.map(s=>esc(SRC[s])).join("; ")}${c.figs&&c.figs.length?" · "+c.figs.map(f=>esc(f.fig)).join(", "):""}${c.kf&&c.kf.pg?` · Key facts after Koch, 3rd ed., p. ${c.kf.pg}`:c.kf&&c.kf.pg4?` · Key facts after Koch, 4th ed., p. ${c.kf.pg4}`:""}</p>
   </div></div>`;
  const car=$(".ccar");if(car){const th=document.querySelectorAll(".cthumbs button");const upd=()=>{const i=Math.round(car.scrollLeft/Math.max(1,car.clientWidth));th.forEach((b,j)=>b.classList.toggle("on",j===i))};car.addEventListener("scroll",upd,{passive:true});upd()}}
document.addEventListener("click",e=>{const j=e.target.closest("[data-cjump]");if(j){const car=$(".ccar");car.scrollTo({left:car.clientWidth*+j.dataset.cjump,behavior:"smooth"})}});

/* ---------- how to read ---------- */
const MRISIG=[["Water, CSF","Dark","Very bright","Dark"],["Fat","Bright","Bright","Bright"],["Watery mucus","Dark","Bright","Dark"],["Protein-rich mucus","Bright","Bright","Bright"],["Concentrated (inspissated) mucus","Dark","Dark","Dark"],["Tumour","Intermediate (as muscle)","Intermediate (most)","Enhances"],["Air and cortical bone","No signal","No signal","No signal"]];
const MRIPATH=[["Abscess","Dark","Bright","Rim (capsule)"],["Cholesteatoma","Dark to intermediate","Intermediate to bright","No central enhancement; restricts diffusion"],["Cholesterol granuloma","Bright","Bright (dark rim)","Sometimes capsule"],["Epidermoid cyst","Dark to intermediate","Bright, like CSF","None"],["Arachnoid cyst","Dark","Bright, like CSF","None"],["Schwannoma","Dark to intermediate","Intermediate to bright","Strong"],["Meningioma","Intermediate","Intermediate (to bright)","Strong"],["Paraganglioma","Dark to intermediate","Heterogeneous, flow voids","Strong ('salt and pepper')"],["Juvenile angiofibroma","Intermediate","Bright, flow voids","Strong"],["Pleomorphic adenoma","Dark","Bright (dark capsule)","Moderate"],["Warthin tumour","Dark","Bright","Non-cystic parts"],["Lipoma","Bright, like fat","Bright, like fat (suppresses on fat-sat)","None"],["Mucocele","Dark (watery) or bright (proteinaceous)","Bright (watery) or dark (concentrated)","Rim"],["Fungal sinusitis","Dark","Dark (concretions)","Voids"],["Sinusitis / retention cyst","Dark","Very bright","Mucosal rim"],["Petrositis","Dark to intermediate","Bright","Heterogeneous"],["Labyrinthitis","Dark to slightly bright","Slightly bright","Enhances"],["Thrombosis (subacute)","Bright","Bright","No central enhancement"]];
function vHowto(id){
  if(id==="mri"){V().innerHTML=`<div class="rhead"><button class="back" data-go="imaging" aria-label="Back">${ic("back",20)}</button><div class="rt"><span class="eyebrow">How to read</span><h1 class="h1s">MRI signal: bright or dark?</h1></div></div>
    <p class="lede">On T1, fat and protein are bright; on T2, water is bright. Gadolinium shows vascular tissue and inflammation. Simplified from Dunnebier, Tables 1.2 and 1.3.</p>
    ${tblHTML("Tissue signal by sequence",["Tissue","T1","T2","T1 + gadolinium"],MRISIG)}${tblHTML("Common head and neck lesions",["Lesion","T1","T2","T1 + gadolinium"],MRIPATH)}`;return}
  const h=HOWTO.find(x=>x.id===id);if(!h)return go("imaging");
  V().innerHTML=`<div class="rhead"><button class="back" data-go="imaging" aria-label="Back">${ic("back",20)}</button><div class="rt"><span class="eyebrow">How to read</span><h1 class="h1s">${esc(h.t)}</h1></div></div>
   ${h.groups?h.groups.map(([g,items])=>`<section class="card csec"><h2>${esc(g)}</h2>${items.length>1?`<ul class="chk">${items.slice(items[0].length>220?1:0).map(i=>`<li>${esc(i)}</li>`).join("")}</ul>`:""}${items.length&&items[0].length>220?`<p class="lede small">${esc(items[0])}</p>`:items.length===1?`<p>${esc(items[0])}</p>`:""}</section>`).join(""):""}
   ${h.tech?h.tech.map(t=>`<section class="card csec"><h2>${esc(t.t)}</h2>${t.paras.map(p=>`<p>${esc(p)}</p>`).join("")}${t.keys.length?`<div class="tthumbs">${t.keys.map((k,i)=>`<button data-scan data-set="${t.keys.join(",")}" data-i="${i}"><img src="${imSrc(k)}" alt="${esc(IMG[k][3].slice(0,80))}" loading="lazy"></button>`).join("")}</div>`:""}</section>`).join("")+(h.keys&&h.keys.length?`<section class="card csec"><h2>CT settings and MRI sequences compared</h2><div class="tthumbs">${h.keys.map((k,i)=>`<button data-scan data-set="${h.keys.join(",")}" data-i="${i}"><img src="${imSrc(k)}" alt="" loading="lazy"></button>`).join("")}</div></section>`:""):""}
   <p class="mono csrc">${h.tech?"ESR Modern Radiology, Head and Neck Imaging; Dunnebier, chapter 1":"Dunnebier, Imaging for Otolaryngologists"}</p>`}
function tblHTML(title,head,rows){return `<section class="tbl"><header><h3>${esc(title)}</h3></header><div class="tscroll"><table><thead><tr>${head.map(x=>`<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((x,i)=>i?`<td>${esc(x)}</td>`:`<th scope="row">${esc(x)}</th>`).join("")}</tr>`).join("")}</tbody></table></div></section>`}

/* ---------- imaging course (lessons are clinical-engine articles in group "imgl") ---------- */
const IPARTS={hold:["Hold the scan","Which way round, CT, MRI, and how to describe what you see"],ear:["Ear","Normal temporal bone, its diseases, the inner ear"],nose:["Nose, sinuses and orbit","Sinus anatomy before surgery, sinus disease, the orbit"],neck:["Neck","The normal neck, ultrasound, spaces, nodes, mouth, larynx and glands"],pat:["Across regions","Skull base, PET-CT, cancer, the treated neck, films, trauma, children"]};
/*ILES*/const ILES=[["im_test",0,"tool","Which test?","Find your question in one table and read the best first test beside it."],["im_start",1,"hold","Which way round is the picture?","Right and left, the three planes, one ear or the other, and how to know which level you are on. About five minutes."],["im_ct",2,"hold","CT for the ENT surgeon","Hounsfield units, windows, bone and soft-tissue reconstructions, contrast, cone-beam CT, dose and artefacts."],["im_mri",3,"hold","MRI made simple","T1, T2, fat suppression, gadolinium, diffusion and the heavily T2-weighted sequences, with what is bright and dark on each."],["im_desc",4,"hold","Describing a lesion and reading a report","A vocabulary and an order for every scan: site and space, size, margins, density or signal, enhancement, spread and nodes."],["im_tb",5,"ear","The normal temporal bone on CT","A slice-by-slice tour of the normal ear in axial and coronal planes, a checklist for every scan, and the normal variants not to call disease."],["im_tbd",6,"ear","Temporal bone CT: the common diseases","Fluid or cholesteatoma, the five cholesteatoma questions, otosclerosis, dehiscence, infection, pulsatile tinnitus, fractures and the congenital ear."],["im_iac",7,"ear","The inner ear, IAC and CPA on MRI","The scan for asymmetric hearing loss: the four nerves, the fluid of the labyrinth, a reading checklist, and the lesions behind nearly every positive study."],["im_sin",8,"nose","Sinus CT before surgery","Drainage pathways, the variants that change surgery, and the CLOSE checklist."],["im_sind",9,"nose","Sinus CT: reading the disease","One side or both? Polyps and inflammation, fungus, a tooth or a tumour, and the emergencies."],["im_orb",10,"nose","The orbit","The compartments of the orbit, the imaging of sinusitis complications and cavernous sinus thrombosis, blowout fractures, thyroid eye disease and the masses an ENT surgeon meets."],["im_neck",11,"neck","The normal neck, top to bottom","Twelve slices from the nose to the chest. Name the level, the airway and the vessels on each one."],["im_us",12,"neck","Ultrasound of the neck","The words, the normal neck, and how to read a node, a thyroid nodule, a salivary lump and a parathyroid adenoma."],["im_spaces",13,"neck","The neck by spaces","The fascial spaces of the suprahyoid and infrahyoid neck, what each contains, the parapharyngeal displacement rule, and how infection spreads."],["im_nodes",14,"neck","Lymph nodes","The imaging levels from their landmarks, the features of a malignant node, reading the nodes back to the primary, the cystic node, and the reactive, suppurative, tuberculous and lymphomatous mimics."],["im_oral",15,"neck","The oral cavity and oropharynx","The four areas of the oral cavity, what to report for tongue, floor of mouth and gum cancers, the HPV cystic node, dental infection and the mylohyoid, ranula and the denervated tongue."],["im_lx",16,"neck","The larynx and hypopharynx","Finding the level of each slice, the normal wall thickness, the pre-epiglottic and paraglottic spaces, cartilage invasion, staging by site, and vocal cord paralysis, laryngocele and trauma."],["im_glands",17,"neck","Thyroid and salivary glands","Ultrasound grading of thyroid nodules, when to add CT, parathyroid localisation, the facial nerve plane in the parotid, benign and malignant salivary tumours, and gland versus node."],["im_skb",18,"pat","The skull base and its foramina","The three floors, the foramina that matter, the pterygopalatine fossa and perineural spread, and the lesions of the petrous apex, clivus and jugular foramen."],["im_nuc",19,"pat","PET-CT and nuclear scans","What FDG shows, the normal uptake that fools beginners, and how to read thyroid and parathyroid scans."],["im_ca",20,"pat","Reading a head and neck cancer scan","One routine for every staging scan: choosing the modality, the primary and its T4 structures, perineural spread, nodes and extranodal extension, the chest and second primaries, and the unknown primary."],["im_post",21,"pat","The treated neck","Baseline timing, the appearance of neck dissections and flaps, expected changes after radiotherapy, the signs of recurrence, NI-RADS, and osteoradionecrosis and other complications."],["im_film",22,"pat","Plain films and swallow studies","The neck film in a child with stridor, swallowed and inhaled foreign bodies, the panoramic dental film, barium swallow and videofluoroscopy."],["im_trauma",23,"pat","Trauma","Facial buttresses and fracture patterns (Le Fort, zygomaticomaxillary, nasoorbitoethmoid, frontal sinus, mandible), temporal bone fractures, laryngeal trauma and penetrating neck injury."],["im_paeds",24,"pat","The child's head and neck","Choosing tests for children, neck lumps by position, vascular anomalies, the newborn nose, midline nasal masses, and imaging the deaf child."]];/*/ILES*/
/* quiet folding groups: remember which are open for the session */
window.FOLDS=window.FOLDS||{};
window.fold=function(key,title,meta,inner,opts){opts=opts||{};const open=FOLDS[key]!==undefined?FOLDS[key]:!!opts.open;
  return `<details class="mfold" data-fold="${key}"${open?" open":""}><summary><span class="mft">${opts.dot?`<i class="gdot" style="--gc:${opts.dot}"></i>`:""}${title}</span><small>${meta||""}</small><svg class="mfc" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><div class="mfb">${inner}</div></details>`};
document.addEventListener("toggle",e=>{const d=e.target;if(d&&d.classList&&d.classList.contains("mfold"))FOLDS[d.dataset.fold]=d.open},true);
/* the lessons in order; "tool" pages (choosing the test) are not counted as lessons */
function lessons(){return ILES.filter(x=>x[2]!=="tool").map(([id,les,part,t,one])=>({id,les,part,t,one}))}
/* ---------- imaging hub ---------- */
let HUBQ="",HUBMOD="all";
/* the three areas of the imaging course; each has one page with its lessons, normal scans, conditions and PDFs */
const IAREAS={a_ear:{t:"Ear and skull base",part:"ear",regs:["temporal","extear","midear","et","inner","facial","trigeminal","itf"],pdf:[["ear","Ear"],["face","Face, jaw and skull base"]],one:"Temporal bone CT, inner ear and IAC MRI, skull base",also:["im_skb"]},
 a_nose:{t:"Nose, sinuses and orbit",part:"nose",regs:["nose","sinus","orbit"],pdf:[["nose","Nose, sinuses and orbit"]],one:"Sinus CT before surgery, the orbit"},
 a_neck:{t:"Neck and throat",part:"neck",regs:["oral","salivary","pharynx","larynx","neck","vessels","thyroid"],pdf:[["mouth","Mouth, throat and salivary glands"],["neck","Larynx and neck"]],one:"Neck spaces, larynx, mouth, nodes and glands"}};
const areaOfReg=r=>Object.keys(IAREAS).find(a=>IAREAS[a].regs.includes(r));
const areaLes=a=>lessons().filter(t=>t.part===IAREAS[a].part||(IAREAS[a].also||[]).includes(t.id));
const areaConds=a=>CONDS.filter(c=>IAREAS[a].regs.includes(c.r));
const SERMORE=s=>["esr-vascular-variants","temporal-bone-stenvers","skull-base-other-views","sinuses-plain-radiographs","sinonasal-variants","inner-ear-iac-axial-t1"].includes(s.id);
const areaSeries=a=>SERIES.filter(s=>!s.hide&&IAREAS[a].regs.includes(s.r)).sort((x,y)=>(SERMORE(x)?1:0)-(SERMORE(y)?1:0)||IAREAS[a].regs.indexOf(x.r)-IAREAS[a].regs.indexOf(y.r));
const serRow=s=>`<button class="iasr" data-go="series:${s.id}"><span class="iath">${s.slices.slice(0,2).map(x=>`<img src="${imSrc(x.k)}" alt="" loading="lazy">`).join("")}</span><span class="mt">${esc(s.t)}<small>${s.slices.length} ${s.slices.length>1?"scans":"scan"}</small></span></button>`;
const lesRow=t=>{const rd=(ST.clr||{})[t.id];return `<button class="mrow${rd?" done":""}" data-go="cl:t-${t.id}"><span class="mn">${rd?ic("check",15):t.les}</span><span class="mt">${esc(t.t)}</span></button>`};
/* a short path for someone with a radiology meeting soon */
const IPATH=[["Day 1","How to hold a scan",["im_start","im_desc"],["neck-axial-ct"],[]],
 ["Day 2","CT and the ear",["im_ct","im_tb"],["temporal-bone-axial-ct"],["cholesteatoma-of-the-middle-ear","otomastoiditis-and-its-complications"]],
 ["Day 3","The sinuses",["im_sin"],["sinuses-coronal-ct"],["maxillary-sinusitis","unilateral-nasal-polyps","subperiosteal-orbital-abscess"]],
 ["Day 4","MRI",["im_mri"],["iac-nerves-t2"],["vestibular-schwannoma","pleomorphic-adenoma-of-the-parotid-gland"]],
 ["Day 5","The neck",["im_neck","im_spaces"],["neck-spaces-normal"],["abscess-of-the-neck","parapharyngeal-abscess","branchial-cleft-cyst"]],
 ["Day 6","Nodes, larynx and films",["im_nodes"],["larynx-levels-ct"],["glottic-tumor","nodal-metastasis","blow-out-fracture","croup-epiglottitis"]]];
function vIpath(){const rd=ST.clr||{},L=lessons();
  V().innerHTML=`<div class="rhead"><button class="back" data-go="imaging" aria-label="Back">${ic("back",20)}</button><div class="rt"><span class="eyebrow">Imaging · short path</span><h1 class="h1s">Meeting next week</h1></div></div>
  <p class="lede">Six evenings: one or two lessons, one normal series, three conditions. Enough to follow the discussion and describe a scan in order.</p>
  ${IPATH.map(([d,t,ls,ss,cs])=>`<h2 class="msec">${d} · ${esc(t)}</h2><div class="mrows">${ls.map(i=>L.find(x=>x.id===i)).filter(Boolean).map(lesRow).join("")}${ss.map(i=>SMAP[i]).filter(Boolean).map(s=>`<button class="mrow crow" data-go="series:${s.id}"><img src="${imSrc(s.slices[0].k)}" alt="" loading="lazy"><span class="mt">${esc(s.t)}<small>Normal · hide the names and test yourself</small></span></button>`).join("")}${cs.map(i=>CMAP2[i]).filter(Boolean).map(c=>condRow(c)).join("")}</div>`).join("")}
  <h2 class="msec">The day before</h2><div class="mrows"><button class="mrow" data-go="unk"><span class="mn">${ic("test",16)}</span><span class="mt">Three unknown cases<small>Write the report first, then compare</small></span></button><button class="mrow" data-spot="all" data-mode="mix"><span class="mn">${ic("quiz",16)}</span><span class="mt">Ten mixed questions<small>Diagnoses and structures</small></span></button></div>`}
/* what comes next: the lesson, then its normal scans, then its questions, then the next lesson */
const lesQuiz=id=>globalThis.LESQ?LESQ.has(id):true;
function nextStep(){const L=lessons(),rd=ST.clr||{},nx=L.find(t=>!rd[t.id]),last=L.filter(t=>rd[t.id]).sort((a,b)=>(+rd[b.id]||0)-(+rd[a.id]||0)||b.les-a.les)[0];
  if(last&&+rd[last.id]>17e11&&Date.now()-rd[last.id]<14*864e5){const s=(LESSER[last.id]||[]).map(i=>SMAP[i]).find(Boolean);
    if(s&&!(LESSER[last.id]||[]).some(i=>(ST.serd||{})[i]))return {k:"norm",les:last,s,nx};
    if(lesQuiz(last.id)&&!(ST.lq||{})[last.id])return {k:"quiz",les:last,nx}}
  return nx?{k:"les",les:nx,nx}:null}
function heroHTML(){const L=lessons(),rd=ST.clr||{},n=L.filter(t=>rd[t.id]).length,N=nextStep();if(!N)return `<p class="mnote">All ${L.length} lessons read. Keep going with the practice below.</p>`;
  const bar=`<span class="mhbar"><i style="width:${100*n/L.length}%"></i></span>`,skip=N.k!=="les"&&N.nx?`<button class="linkbtn mhskip" data-go="cl:t-${N.nx.id}">Or go on to lesson ${N.nx.les}: ${esc(N.nx.t)}</button>`:"";
  if(N.k==="norm")return `<button class="mhero" data-go="series:${N.s.id}"><span class="eyebrow">Next · after lesson ${N.les.les}</span><strong>Look at the normal scan</strong><span class="mhs">${esc(N.s.t)}. Tap the names, then hide them and test yourself.</span>${bar}</button>${skip}`;
  if(N.k==="quiz")return `<button class="mhero" data-spot="${N.les.id}" data-mode="mix"><span class="eyebrow">Next · after lesson ${N.les.les}</span><strong>Ten image questions</strong><span class="mhs">Only on what this lesson taught.</span>${bar}</button>${skip}`;
  return `<button class="mhero" data-go="cl:t-${N.les.id}"><span class="eyebrow">${n?"Continue":"Start here"} · Lesson ${N.les.les} of ${L.length}</span><strong>${esc(N.les.t)}</strong><span class="mhs">${esc(N.les.one)}</span>${bar}</button>`}
/* practice asks only about lessons already read, unless "Everything" is chosen */
const readLes=()=>{const rd=ST.clr||{};return lessons().filter(t=>rd[t.id]).map(t=>t.id)};
const prScope=()=>readLes().length?ST.prs==="all"?"all":"read":"all";
const PRAC=a=>{const w=a==="read"?"From the lessons you have read":a==="all"?"From every region":"From this area only";return `
   <button class="mrow" data-spot="${a}" data-mode="dx"><span class="mn">${ic("quiz",16)}</span><span class="mt">Spot diagnosis<small>${w}. Four choices each</small></span></button>
   <button class="mrow" data-spot="${a}" data-mode="anat"><span class="mn">${ic("drill",16)}</span><span class="mt">Name the structure<small>A ring marks it on a normal scan</small></span></button>
   <button class="mrow" data-normq="${a}"><span class="mn">${ic("quiz",16)}</span><span class="mt">Normal or not?<small>Decide, then find what is wrong</small></span></button>
   <button class="mrow" data-go="unk${a==="all"?"":":"+a}"><span class="mn">${ic("test",16)}</span><span class="mt">Unknown cases<small>Write your own report, then compare</small></span></button>`};
function pracHTML(){const n=readLes().length,a=prScope();return `<h2 class="msec">Practise</h2>
  ${n?`<div class="seg2" role="group" aria-label="What to practise"><button data-prs="read" aria-pressed="${a==="read"}">What I have read</button><button data-prs="all" aria-pressed="${a==="all"}">Everything</button></div>`:""}
  <div class="mrows">${PRAC(a)}</div>`}
document.addEventListener("click",e=>{const b=e.target.closest("[data-prs]");if(!b)return;ST.prs=b.dataset.prs;save();$("#iprac").innerHTML=pracHTML()});
function vImaging(){const L=lessons(),rd=ST.clr||{},n=L.filter(t=>rd[t.id]).length,nx=L.find(t=>!rd[t.id]);
  const mods=["CT","MRI","X-ray","Barium swallow","Ultrasound","PET-CT"],AR={ear:"a_ear",nose:"a_nose",neck:"a_neck"};
  V().innerHTML=`<div class="mhead"><span class="eyebrow">Imaging</span><h1>Read the scan</h1></div>
  ${heroHTML()}
  <h2 class="msec">The course <small>${n} of ${L.length} lessons read</small></h2>
  <div class="istages">${Object.keys(IPARTS).map((k,i)=>{const ls=L.filter(t=>t.part===k),d=ls.filter(t=>rd[t.id]).length;
    return fold("ist-"+k,`<b class="istn">${i+1}</b> ${esc(IPARTS[k][0])}`,d===ls.length?"read":`${d}/${ls.length}`,`<div class="mrows">${ls.map(lesRow).join("")}${AR[k]?`<button class="mrow" data-go="iarea:${AR[k]}"><span class="mn">${ic("imaging",16)}</span><span class="mt">Normal scans and conditions<small>${areaSeries(AR[k]).reduce((x,s)=>x+s.slices.length,0)} normal scans · ${areaConds(AR[k]).filter(c=>c.core).length} core conditions</small></span></button>`:""}</div>`,{open:nx?nx.part===k:false})}).join("")}</div>
  <h2 class="msec">In a hurry</h2>
  <div class="mrows"><button class="mrow" data-go="cl:t-im_film"><span class="mn">${ic("imaging",16)}</span><span class="mt">On call tonight<small>Films, foreign bodies and swallows</small></span></button>
   <button class="mrow" data-go="ipath"><span class="mn">${ic("test",16)}</span><span class="mt">Meeting next week?<small>The short path: six evenings</small></span></button></div>
  <h2 class="msec">Tools</h2>
  <div class="mrows"><button class="mrow" data-go="cl:t-im_test"><span class="mn">${ic("tables",16)}</span><span class="mt">Which test?<small>The question on the left, the scan on the right</small></span></button>
   <button class="mrow" data-go="howto:mri"><span class="mn">${ic("tables",16)}</span><span class="mt">MRI signals<small>What is bright, what is dark</small></span></button></div>
  <div id="iprac">${pracHTML()}</div>
  <h2 class="msec">By area <small>Normal scans and conditions</small></h2>
  <div class="iachips">${Object.entries(IAREAS).map(([a,A])=>`<button class="chip big" data-go="iarea:${a}">${esc(A.t)}</button>`).join("")}</div>
  <h2 class="msec">Conditions <small>${CONDS.filter(c=>c.core).length} core · ${CONDS.length} in all</small></h2>
  <label class="vh" for="hq">Search conditions</label><input type="search" id="hq" class="iq" placeholder="Search all conditions" value="${esc(HUBQ)}">
  <div class="gchips" role="group" aria-label="Modality">${["all"].concat(mods).map(m=>`<button class="chip" data-hubmod="${m}" aria-pressed="${HUBMOD===m}">${m==="all"?"All":m}</button>`).join("")}</div>
  <div id="hublist">${hubList()}</div>
  <p class="mono csrc">Sources: Koch et al., Diagnostic Imaging: Head and Neck, 3rd and 4th ed.; Chapman and Koontz, Imaging Anatomy: Head and Neck; Dunnebier, Beek and Pameijer, Imaging for Otolaryngologists (Thieme, 2011); ESR Modern Radiology eBook, Head and Neck Imaging (2025), CC BY-NC-ND 4.0. For personal study.</p>`}
let AQ="";
function vArea(a){const A=IAREAS[a];if(!A)return go("imaging");const L=areaLes(a),ss=areaSeries(a);
  const rd=ST.clr||{};
  V().innerHTML=`<div class="rhead"><button class="back" data-go="imaging" aria-label="Back">${ic("back",20)}</button>
   <div class="rt"><span class="eyebrow">Imaging · by area</span><h1 class="h1s">${esc(A.t)}</h1></div></div>
  <nav class="iajump" aria-label="On this page"><button type="button" data-jump="ia-les">Lessons</button><button type="button" data-jump="ia-norm">Normal scans</button><button type="button" data-jump="ia-cond">Conditions</button><button type="button" data-jump="ia-prac">Practise</button></nav>
  <h2 class="msec" id="ia-les">Lessons <small>${L.filter(t=>rd[t.id]).length}/${L.length} read</small></h2>
  <div class="mrows">${L.map(lesRow).join("")}</div>
  <h2 class="msec" id="ia-norm">Normal scans <small>Learn these before the disease</small></h2>
  <div class="iaser">${ss.filter(s=>!SERMORE(s)).map(serRow).join("")}</div>${ss.some(SERMORE)?fold("iaser-"+a,"More normal scans",`${ss.filter(SERMORE).length}`,`<div class="iaser">${ss.filter(SERMORE).map(serRow).join("")}</div>`):""}
  <h2 class="msec" id="ia-cond">Core conditions <small>${areaConds(a).filter(c=>c.core).length}</small></h2>
  <label class="vh" for="aq">Search conditions in this area</label><input type="search" id="aq" class="iq" placeholder="Search in ${esc(A.t.toLowerCase())}" value="${esc(AQ)}" data-area="${a}">
  <div id="alist">${areaList(a)}</div>
  <h2 class="msec" id="ia-prac">Practise</h2>
  <div class="mrows">${PRAC(a)}
  </div>
  <div id="arare">${rareList(a)}</div>
  <h2 class="msec">Offline PDF</h2>
  <div class="mrows">${A.pdf.map(([k,t])=>`<button class="mrow" data-pdf="imc_${k}" data-pdfname="The ENT Companion - Imaging conditions - ${t}"><span class="mn">${ic("pdf",14)}</span><span class="mt">Imaging conditions: ${esc(t)}<small>Each lesson has its own PDF inside it</small></span></button>`).join("")}</div>`}
const condRow=(c,sub)=>`<button class="mrow crow" data-go="cond:${c.id}">${c.imgs[0]?`<img src="${imSrc(c.imgs[0])}" alt="" loading="lazy">`:""}<span class="mt">${esc(c.t)}<small>${esc(sub||c.cat)}</small></span></button>`;
function areaList(a){const q=AQ.toLowerCase(),A=IAREAS[a];const all=areaConds(a);
  if(q){const l=all.filter(c=>condHit(c,q)).sort(condSort(q));return l.length?`<div class="mrows">${l.map(c=>condRow(c)).join("")}</div>`+alsoFound(q):alsoFound(q)||`<p class="empty">Nothing found. Try the name of the disease, or a simpler word.</p>`}
  return A.regs.filter(r=>RMAP[r]).map(r=>{const cs=all.filter(c=>c.r===r&&c.core).sort((x,y)=>x.t.localeCompare(y.t));if(!cs.length)return "";
    return fold("iar-"+r,esc(RMAP[r].name),`${cs.length}`,`<div class="mrows">${cs.map(c=>condRow(c)).join("")}</div>`)}).join("")}
function rareList(a){const cs=areaConds(a).filter(c=>!c.core).sort((x,y)=>x.t.localeCompare(y.t));return cs.length?`<h2 class="msec">Library</h2>`+fold("iarare-"+a,"Less common conditions",`${cs.length}`,`<div class="mrows">${cs.map(c=>condRow(c,(RMAP[c.r]||{}).name)).join("")}</div>`):""}
document.addEventListener("input",e=>{if(e.target.id==="aq"){AQ=e.target.value;$("#alist").innerHTML=areaList(e.target.dataset.area)}});
function hubList(){const q=HUBQ.toLowerCase();const l=CONDS.filter(c=>(!q||condHit(c,q))&&(HUBMOD==="all"||condMods(c).some(m=>m.startsWith(HUBMOD)))).sort(q?condSort(q):(a,b)=>a.t.localeCompare(b.t));
  if(!l.length)return q&&alsoFound(q)||`<p class="empty">Nothing found. Try the name of the disease, or a simpler word.</p>`;const co=l.filter(c=>c.core),ad=l.filter(c=>!c.core);
  const rows=cs=>`<div class="mrows">${cs.map(c=>`<button class="mrow" data-go="cond:${c.id}"><span class="mt">${esc(c.t)}<small>${esc((RMAP[c.r]||{}).name||"")}</small></span></button>`).join("")}</div>`;
  if(q||HUBMOD!=="all")return rows(l)+(q?alsoFound(q):"");
  return Object.entries(IAREAS).map(([a,A])=>{const cs=co.filter(c=>A.regs.includes(c.r));return fold("hub-"+a,esc(A.t),`${cs.length} core`,rows(cs))}).join("")+fold("hub-less","Less common",`${ad.length}`,rows(ad))}
document.addEventListener("input",e=>{if(e.target.id==="hq"){HUBQ=e.target.value;$("#hublist").innerHTML=hubList()}});
document.addEventListener("click",e=>{const m=e.target.closest("[data-hubmod]");if(m){HUBMOD=m.dataset.hubmod;document.querySelectorAll("[data-hubmod]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.hubmod===HUBMOD)));$("#hublist").innerHTML=hubList()}});

/* ---------- spot quiz ---------- */
let SPOT=null;
function shuffle7(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
/* look-alikes that must never be offered as a wrong answer for one another */
const SPOTFAM=[["cholesteatoma-of-the-middle-ear","congenital-cholesteatoma","labyrinthine-fistula-due-to-cholesteatoma","cholesteatoma-with-intracranial-involvement","modified-radical-cavity-persistent-infections","inclusion-cholesteatoma-and-atresia-of-the-exter"],
 ["vestibular-schwannoma","schwannoma-of-the-internal-auditory-canal","schwannoma-of-the-cerebellopontine-angle","cystic-degeneration-in-cpa-schwannoma","effects-of-radiotherapy-on-cpa-schwannoma","internal-auditory-canal-enlargements","neurofibromatosis-ii-nf-ii","cochlear-schwannoma"],
 ["otosclerosis-radiologic-signs-around-the-oval-ni","otosclerosis-retrofenestral","stapedectomy-control-of-piston-position","osteogenesis-imperfecta"],
 ["malformations-of-the-inner-ear","malformations-of-the-inner-ear-and-ossicular-cha","vestibular-aqueduct-enlargements","gusher","internal-auditory-canal-enlargements","cochlear-nerve-deficiency"],
 ["wegener-granulomatosis","wegener-granulomatosis-orbital-involvement"],["osteoma","osteoma-gardner-syndrome-and-complications"],["fibrous-dysplasia-1","fibrous-dysplasia-monostotic"],["mucocele","mucocele-of-the-frontal-recess"],
 ["maxillary-sinusitis","frontal-sinusitis","odontogenic-sinusitis","sinusitis-and-its-orbital-and-intracranial-compl","cystic-fibrosis","nasal-polyps","intracranial-abscess-from-a-sinonasal-focus"],["noninvasive-fungal-sinusitis","nasal-polyps","fungal-ball","invasive-fungal-sinusitis","cystic-fibrosis"],["unilateral-nasal-polyps","nasal-polyps"],
 ["orbital-cellulitis","subperiosteal-orbital-abscess","sinusitis-and-its-orbital-and-intracranial-compl","cavernous-sinus-thrombosis"],
 ["otomastoiditis-and-its-complications","dural-sinus-thrombosis","intracranial-abscess-from-an-otologic-focus","modified-radical-cavity-persistent-infections"],
 ["abscess-of-the-neck","parapharyngeal-abscess","tonsillar-abscess","lymphadenitis-colli","retropharyngeal-abscess","masticator-abscess","lemierre","piriform-sinus-tract"],["lymphadenitis-colli","tb-nodes","reactive-node","nodal-metastasis","lymphadenopathy-hiv","lymphoma-non-hodgkin"],
 ["malignancies-of-the-parotid-gland","adenoid-cystic-carcinoma","acinic-cell-carcinoma"],["pleomorphic-adenoma-of-the-parotid-gland","pleomorphic-adenoma-of-the-submandibular-gland"],
 ["supraglottic-and-pharyngeal-tumors","supraglottic-tumor","glottic-tumor","multiple-synchronous-malignancies"],["tonsillar-carcinoma","oropharyngeal-tumor-base-of-tongue","squamous-cell-carcinoma-oral-cavity-oropharynx-a","multiple-synchronous-malignancies","nodal-metastasis"],
 ["lipoma-near-the-parotid-gland","lipoma-of-the-neck"],["skull-base-fractures","luxation-of-the-ossicular-chain"],["infection-of-the-skull-base-and-gradenigo-syndro","petrositis","malignant-external-otitis-or-necrotizing-externa"],
 ["labyrinthitis-and-subclinical-meningitis","labyrinthitis-ossificans","otosyphilis-and-intracranial-complications"],["glomus-tympanicum-paraganglioma","glomus-jugulare-tumor-paraganglioma"],["carotid-body-paraganglioma","vagal-paraganglioma"],
 ["meningioma-of-the-cerebellopontine-angle","meningioma-with-skull-base-destruction"],["bell-palsy","ramsay-hunt"],["anterior-skull-fractures","le-fort","blow-out-fracture","mandible-fracture","fracture-of-the-nasal-bone-and-retention-cysts","frontal-sinus-fracture"],["frontal-sinus-fracture","skull-base-fractures","dural-defect-after-sinonasal-surgery"],["sjogren","sialadenitis","lymphadenopathy-hiv"],["cervical-oesophageal-carcinoma","supraglottic-and-pharyngeal-tumors","esophageal-passage-disorders"],
 ["pseudotumors-in-the-apex-of-the-petrous-bone","middle-ear-cholesterol-granuloma"],["dural-prolapse-and-cerebrospinal-fluid-leakage","meningoencephalocele","dural-defect-after-sinonasal-surgery"],["jaw-cysts","ameloblastoma"],
 ["after-neck-dissection","after-radiotherapy","after-laryngectomy"],["hypertrophy-of-the-thyroid-gland-thyroid-goiter","thyroid-nodule","thyroid-cancer","hashimoto"],["mronj","osteoradionecrosis"],["sinonasal-tumours","olfactory neuroblastoma","inverted-papilloma","malignancy-of-the-pterygopalatine-and-infratempo"],
 ["epi-dermoid-cyst","arachnoid-cysts"],["infantile-haemangioma","subglottic-haemangioma"],["chordoma","skull-base-chondrosarcoma"],["floor-of-mouth-dermoid","ranula-of-the-sublingual-gland"],["orbital-lymphoma","orbital-pseudotumour"]];
const spotKin=(a,b)=>SPOTFAM.some(f=>f.includes(a)&&f.includes(b));
const spotImgs=c=>c.imgs.filter(k=>IMG[k]&&k!=="dk4_304_6"&&!/Diagram|Photograph/.test(IMG[k][2]));   /* dk4_304_6 is a normal film, shown beside croup */
/* lesson id -> its normal series; its conditions are the ones filed under the lesson (c.les) */
const LESSER={im_start:["neck-axial-ct","temporal-bone-axial-ct","sinuses-coronal-ct"],im_ct:["temporal-bone-axial-ct","sinuses-coronal-ct","neck-axial-ct"],im_mri:["sinus-mri-normal","neck-spaces-normal","iac-nerves-t2"],im_test:[],im_desc:["neck-axial-ct"],
 im_tb:["temporal-bone-axial-ct","temporal-bone-coronal-ct","middle-ear-facial-nerve-ct","temporal-bone-stenvers"],im_tbd:["middle-ear-facial-nerve-ct","temporal-bone-coronal-ct"],im_iac:["iac-nerves-t2","inner-ear-iac-axial-t2","inner-ear-iac-axial-t1","inner-ear-iac-axial-t1c"],
 im_sin:["sinus-drainage-ct","sinuses-coronal-ct","sinuses-axial-ct","sinuses-sagittal-ct","sinonasal-variants"],im_sind:["sinuses-coronal-ct","sinus-mri-normal"],im_orb:["orbit-normal","sinuses-coronal-ct"],
 im_neck:["neck-axial-ct","neck-coronal-ct","esr-pharynx"],im_us:["neck-ultrasound-normal"],im_spaces:["neck-spaces-normal","neck-axial-ct","neck-coronal-ct"],im_nodes:["neck-nodes-normal"],im_oral:["mouth-jaws-tmj","esr-pharynx"],im_lx:["larynx-levels-ct","neck-axial-ct"],im_glands:["parotid-normal","esr-thyroid"],
 im_skb:["skull-base-axial-ct","skull-base-coronal-ct","skull-base-other-views"],im_nuc:["pet-normal"],im_ca:["larynx-levels-ct","neck-nodes-normal"],im_post:["neck-axial-ct","pet-normal"],im_film:["airway-films-normal","swallowing-contrast-radiography","sinuses-plain-radiographs"],im_trauma:["mouth-jaws-tmj","sinuses-coronal-ct"],im_paeds:["airway-films-normal","iac-nerves-t2"]};
/* conditions that a second lesson also uses */
const LESALSO={im_ca:["tonsillar-carcinoma","oropharyngeal-tumor-base-of-tongue","squamous-cell-carcinoma-oral-cavity-oropharynx-a","glottic-tumor","supraglottic-tumor","supraglottic-and-pharyngeal-tumors","sinonasal-tumours","nodal-metastasis"],im_trauma:["blow-out-fracture"],im_paeds:["malformations-of-the-inner-ear","vestibular-aqueduct-enlargements","cochlear-nerve-deficiency","adenoid-hypertrophy"],im_nodes:["branchial-cleft-cyst"]};
/* basics lessons have no conditions of their own: which conditions to ask about, and which kind of scan */
const LESCOND={im_start:[[],/^$/],im_ct:[[],/^$/],im_mri:[[],/^$/],im_test:[[],/^$/],im_desc:[[],/^$/],im_neck:[[],/^$/],im_us:[["reactive-node","tb-nodes","warthin","parathyroid-adenoma","thyroid-nodule","thyroid-cancer","fibromatosis-colli","lemierre","infantile-haemangioma","lingual-thyroid","lymphadenitis-colli"],/Ultrasound/],
 im_film:[["fracture-of-the-nasal-bone-and-retention-cysts","croup-epiglottitis","subglottic-haemangioma","retropharyngeal-abscess","foreign-bodies","adenoid-hypertrophy","aspiration","zenker-diverticulum-1","jaw-cysts","esophageal-passage-disorders"],/X-ray|Barium/],im_nuc:[["parathyroid-adenoma","thyroid-nodule","thyroid-cancer","warthin","nodal-metastasis"],/PET|Nuclear/]};
const isLes=r=>typeof r==="string"&&r.startsWith("im_");
const lesCond=(c,id)=>LESCOND[id]?(LESCOND[id][0]?LESCOND[id][0].includes(c.id):!!c.core)&&c.imgs.some(k=>LESCOND[id][1].test(IMG[k][2])):c.les===id||(LESALSO[id]||[]).includes(c.id);
const scanKind=k=>{const m=IMG[k][2]||"";return /Barium/.test(m)?"B":/X-ray/.test(m)?"X":/Ultra/.test(m)?"U":/PET|Nuclear/.test(m)?"P":"C"};
const unmarked=l=>{const a=l.filter(cleanScan);return a.length?a:l};
const cleanScan=k=>{const a=ANNO[k];return !!a&&!!(a.c||a.s==="h"&&!/^dk\d/.test(k)||a.s==="h"&&/^dk4_(814|858)/.test(k))};
const lesImgs=(c,r)=>{const l=spotImgs(c);if(isLes(r)&&LESCOND[r])return l.filter(k=>LESCOND[r][1].test(IMG[k][2]));const f=l.slice(0,4);return f.some(cleanScan)||!l.some(cleanScan)?f:l};
/* the wrong answers must be possible on the scan shown: same part of the body first, then whatever the condition is really confused with */
const spotGroup=r=>/^(extear|midear|inner|facial|temporal|trigeminal)$/.test(r)?"ear":/^(nose|sinus|orbit|itf)$/.test(r)?"nose":"neck";
const ddOf=(c,o)=>{const d=(c.kf?c.kf.dd:[]).join(" ").toLowerCase();return (o.t.toLowerCase().replace(/\([^)]*\)/g,"").match(/[a-zö]{6,}/g)||[]).some(w=>!/^(tumour|carcin|benign|malign|glands?|parotid|throat|behind|normal|cancer|changes|expected|middle|external|fracture)/.test(w)&&d.includes(w))};
function startSpot(r,mode){const qs=[];const RL=r==="read"?readLes():[],inR=o=>r==="all"||(r==="read"?RL.some(l=>o.slices?(LESSER[l]||[]).includes(o.id):lesCond(o,l)):isLes(r)?(o.slices?(LESSER[r]||[]).includes(o.id):lesCond(o,r)):IAREAS[r]?IAREAS[r].regs.some(x=>inReg(o,x)):inReg(o,r));const cs=CONDS.filter(c=>spotImgs(c).length&&inR(c)&&(mode==="rare"?!c.core:c.core));
  const NOANAT=/^(bk4_15|es(7|8|9|1[0-9]|2[0-9])$)/;   /* sagittal brain slices, and scans with the names printed on them */
  const sl=[];SERIES.forEach(s=>{if(!inR(s)||s.hide||/^(skull-base-other-views|esr-vascular-variants)$/.test(s.id))return;const all=[...new Set(s.slices.flatMap(x=>(x.leg||[]).map(l=>l[1])))];s.slices.forEach(x=>{if(!NOANAT.test(x.k)&&x.leg&&x.leg.length>=2&&all.length>=4)sl.push([s,x,all])})});
  const nDx=mode==="anat"?0:mode==="dx"||mode==="rare"?10:sl.length?Math.min(7,cs.length):Math.min(10,cs.length),nAn=mode==="dx"||mode==="rare"?0:10-nDx;
  const pickC=n=>{const co=shuffle7(cs.filter(c=>c.core)),ad=shuffle7(cs.filter(c=>!c.core)),nc=Math.min(co.length,Math.round(n*.8));return shuffle7(co.slice(0,nc).concat(ad.slice(0,n-nc)).concat(co.slice(nc)).slice(0,n))};
  pickC(nDx).forEach(c=>{const im=unmarked(lesImgs(c,r)),k=im[Math.floor(Math.random()*im.length)];
    const kd=scanKind(k),ok=o=>o.id!==c.id&&o.t!==c.t&&!spotKin(o.id,c.id)&&spotImgs(o).some(z=>scanKind(z)===kd);
    const gr=spotGroup(c.r),near=o=>o.r===c.r||(c.also||[]).includes(o.r)||(o.also||[]).includes(c.r),same=o=>spotGroup(o.r)===gr,oth=o=>o.id!==c.id&&o.t!==c.t&&!spotKin(o.id,c.id);
    const tiers=[o=>ok(o)&&same(o)&&ddOf(c,o),o=>ok(o)&&o.r===c.r&&o.cat===c.cat,o=>ok(o)&&near(o)&&same(o),o=>ok(o)&&same(o),o=>oth(o)&&near(o)&&same(o),o=>oth(o)&&same(o)];
    const pm=z=>(IMG[z][6]||IMG[z][2]).replace(/,.*$/,""),like=o=>spotImgs(o).some(z=>pm(z)===pm(k))?0:1;   /* the wrong answers that have a scan of the same kind in the same plane come first */
    const pk=[],put=(l,m)=>shuffle7(l).sort((x,y)=>like(x)-like(y)).forEach(o=>{if(pk.length<m&&!pk.some(p=>p.t===o.t))pk.push(o)});
    tiers.forEach((t,i)=>{const l=CONDS.filter(o=>t(o)&&(mode==="rare"||o.core||kd!=="C"&&i<4));put(l,i<2?2:3)});
    qs.push({type:"dx",c:c.id,k,opts:shuffle7([c.t].concat(pk.map(o=>o.t))),ans:c.t})});
  shuffle7(sl).slice(0,nAn).forEach(([s,x,all])=>{const j=Math.floor(Math.random()*x.leg.length),[num,t]=x.leg[j];
    const an=typeof ANNO!=="undefined"&&ANNO[x.k],me=an&&an.f.find(f=>f[1]===t),lim=IMG[x.k][0]*.16,close=n=>{const o=me&&an.f.find(f=>f[1]===n);return !!o&&o[2].some(p=>Math.hypot(p[0]-me[2][0][0],p[1]-me[2][0][1])<lim)};
    const here=x.leg.map(l=>l[1]),near=shuffle7(here.filter((n,i)=>i!==j&&!close(n))),at=s.slices.indexOf(x),by=shuffle7([...new Set(s.slices.filter((z,i)=>i!==at&&Math.abs(i-at)<=2&&spotPlane(z.k)===spotPlane(x.k)).flatMap(z=>(z.leg||[]).map(l=>l[1])))]).filter(y=>y!==t&&!here.includes(y)&&!spotSame(y,t)),far=by.concat(shuffle7(all.filter(y=>y!==t&&!here.includes(y)&&!by.includes(y)&&!spotSame(y,t))));
    const others=[...new Set(near.concat(far))].filter(y=>y!==t&&!spotSame(y,t)).slice(0,3);if(others.length<3)return;qs.push({type:"anat",s:s.id,k:x.k,num,opts:shuffle7([t].concat(others)),ans:t,fig:x.fig})});
  SPOT={r,mode,qs:shuffle7(qs),i:0,right:0,a:null};if(!SPOT.qs.length)toast("No scans for that yet")}
const spotPlane=k=>((IMG[k][6]||"").split(" ")[0]);
/* two names for one structure ("Internal carotid artery" and "Internal carotid arteries") never face each other */
const spotCore=s=>s.toLowerCase().replace(/\([^)]*\)/g,"").replace(/\b(right|left|the|of|and|a|part|region|area|muscle|normal|large)\b/g," ").replace(/ies\b/g,"y").replace(/es\b|s\b/g,"").replace(/[^a-z ]+/g," ").replace(/\s+/g," ").trim();
function spotSame(a,b){const x=spotCore(a),y=spotCore(b);return !x||!y||x===y||x.includes(y)||y.includes(x)}
const legIndex=(k,num,t)=>{const a=typeof ANNO!=="undefined"&&ANNO[k];if(!a)return -1;let i=a.f.findIndex(f=>f[1]===t);if(i<0&&a.s!=="k")i=a.f.findIndex(f=>String(f[0])===String(num));return i};
function vSpot(){if(!SPOT||!SPOT.qs.length){startSpot("all","mix")}
  const S=SPOT,q=S.qs[S.i];
  if(!q){const pct=Math.round(100*S.right/S.qs.length);V().innerHTML=`<div class="hero"><span class="eyebrow">${S.qs.every(x=>x.type==="mc")?"Image questions":"Spot diagnosis"} · done</span><h1>${S.right} of ${S.qs.length}</h1><p class="lede">${pct>=80?"Excellent reading.":pct>=50?"Good. Review the ones you missed below.":S.qs.every(x=>x.type==="mc")?"Read the lesson once more, then try again.":"Keep at it: open the condition pages for the misses."}</p></div>
    <div class="prows">${S.qs.map((x,i)=>`<button class="prow" ${x.type==="dx"?`data-go="cond:${x.c}"`:x.type==="mc"?`data-go="cl:t-${x.les}"`:`data-go="series:${x.s}"`}><span class="pn ${x.ok?"c3":"c1"}">${x.ok?"✓":"✕"}</span><span class="pt"><strong>${esc(x.ans)}</strong><small>${x.type==="dx"?"Diagnosis":x.type==="mc"?esc(x.q):"Normal scan · "+esc(SMAP[x.s].t)}</small></span>${ic("chev",18)}</button>`).join("")}</div>
    <div class="actions"><button class="btn primary" data-spot="${S.r}" data-mode="${S.mode}">Ten more</button>${S.mode!=="anat"&&!isLes(S.r)&&(S.mode==="rare"||CONDS.some(c=>!c.core&&spotImgs(c).length&&(S.r==="all"||(IAREAS[S.r]?IAREAS[S.r].regs.some(x=>inReg(c,x)):inReg(c,S.r)))))?`<button class="btn" data-spot="${S.r}" data-mode="${S.mode==="rare"?"dx":"rare"}">${S.mode==="rare"?"Common conditions":"Harder: less common conditions"}</button>`:""}${isLes(S.r)?`<button class="btn" data-go="cl:t-${S.r}">Back to the lesson</button>`:`<button class="btn" data-go="imaging">Imaging</button>`}</div>`;return}
  const c=q.type==="dx"?CMAP2[q.c]:null;
  V().innerHTML=`<div class="spothead"><span class="eyebrow">${q.type==="dx"?"Spot diagnosis":"Name the structure"} · ${S.i+1} of ${S.qs.length}${S.r!=="all"&&RMAP[S.r]?" · "+esc(RMAP[S.r].name):IAREAS[S.r]?" · "+esc(IAREAS[S.r].t):isLes(S.r)?" · "+esc((ILES.find(x=>x[0]===S.r)||[])[3]||""):""}</span><button class="linkbtn" data-go="imaging">End</button></div>
   <div class="qbar"><i style="width:${100*S.i/S.qs.length}%"></i></div>
   <div class="spotgrid2"><div class="spotimg"><button data-scan data-set="${q.k}" aria-label="Open full screen"><img src="${imSrc(q.k)}" alt="Scan for question ${S.i+1}"></button></div>
   <p class="cinfo">${esc(scanInfo(q.k))}${q.type==="dx"&&S.a==null&&!cleanScan(q.k)?" · the book's own marks are printed on this one":""}</p>
   <div><p class="spotq">${q.type==="dx"?"Which diagnosis fits this image best?":legIndex(q.k,q.num,q.ans)>=0?"What is inside the ring?":`What is structure <b>number ${q.num}</b>?`}</p>
   <div class="opts">${q.opts.map((o,i)=>{let cls="";if(S.a!=null){if(o===q.ans)cls="ok";else if(i===S.a)cls="bad"}return `<button class="opt ${cls}" data-sopt="${i}" ${S.a!=null?"disabled":""}>${esc(o)}</button>`}).join("")}</div>
   ${S.a!=null?`<div class="card csec explain"><strong class="${q.ok?"okt":"badt"}">${q.ok?"Correct.":"Not quite: "+esc(q.ans)+"."}</strong>
     ${q.type==="dx"?`${c&&c.kf?`<p><b>Why ${esc(q.ans)}:</b> ${c.kf.see.slice(0,2).map(esc).join(". ")}.</p>`:""}${!q.ok?(()=>{const w=CONDS.find(z=>z.t===q.opts[S.a]);return w&&w.kf?`<p><b>${esc(w.t)} would show:</b> ${esc(w.kf.see[0])}.</p>`:""})():""}<p class="lede small">${esc(IMG[q.k][3]||"")}</p><div class="trchips"><button class="chip big anat" data-go="cond:${q.c}">Open ${esc(q.ans)}</button></div>`
       :`<p class="lede small">${esc(SMAP[q.s].t)} · ${esc(q.fig)}</p><div class="trchips"><button class="chip big norm" data-go="series:${q.s}">Open the series</button></div>`}</div>
     <button class="btn primary wide" data-snext>${S.i+1<S.qs.length?"Next scan":"See results"}</button>`:""}
   </div></div>`;
  const X=globalThis.SVX,box=V().querySelector(".spotimg");if(X&&ANNO[q.k]&&box){const old=box.querySelector("button");const h=document.createElement("div");h.className="svbox spotsv";old.replaceWith(h);const vw=X.scan(q.k,h,"sq");
    if(q.type==="anat"){vw.clean(true);const j=legIndex(q.k,q.num,q.ans);if(j>=0){vw.sel(vw.a.f[j][2].slice(0,1),"",.62);vw.svg.querySelectorAll(".svring").forEach(c=>c.classList.add("still"))}}else if(S.a==null)vw.clean(true)}}
document.addEventListener("click",e=>{
  const o=e.target.closest("[data-sopt]");if(o&&SPOT&&SPOT.a==null){const q=SPOT.qs[SPOT.i];SPOT.a=+o.dataset.sopt;q.ok=q.opts[SPOT.a]===q.ans;if(q.ok)SPOT.right++;
    ST.spot=ST.spot||{n:0,r:0,by:{}};ST.spot.n++;if(q.ok)ST.spot.r++;const rr=q.type==="dx"?CMAP2[q.c].r:q.type==="anat"?SMAP[q.s].r:null;if(rr){const b=ST.spot.by[rr]=ST.spot.by[rr]||[0,0];b[1]++;if(q.ok)b[0]++}save();vSpot();return}
  if(e.target.closest("[data-snext]")&&SPOT){SPOT.i++;SPOT.a=null;vSpot();window.scrollTo(0,0)}});

/* ---------- routes ---------- */
EXTRA.imaging=vImaging;EXTRA.ipath=vIpath;EXTRA.iarea=vArea;EXTRA.series=vSeries;EXTRA.cond=vCond;EXTRA.howto=vHowto;EXTRA.spot=vSpot;
/* region back buttons land on the Imaging tab */
document.addEventListener("click",e=>{const b=e.target.closest("[data-rtab-go]");if(b&&b.dataset.go&&b.dataset.go.startsWith("region:")){RTABREG=b.dataset.go.split(":")[1];RTAB="imaging"}},true);

/* ---------- notes: one compact "On imaging" line per section ---------- */
const SECIMG={};
(function(){const stop=new Set(["their","which","there","these","other","without","after","about","tumor","tumors","tumour","pathology","disease","lesion","benign","malignant","external","internal","middle","nasal"]);
  CONDS.forEach(c=>{const R=RMAP[c.r];if(!R)return;const ws=[...new Set((c.t.toLowerCase().match(/[a-z]{5,}/g)||[]).filter(w=>!stop.has(w)))].map(w=>w.replace(/(es|s)$/,""));
    let best=null;R.sections.forEach(s=>{if(/^(In theatre|On imaging)$/.test(s.t))return;const tt=s.t.toLowerCase(),tx=s.p.join(" ").toLowerCase();let sc=0;ws.forEach(w=>{if(tt.includes(w))sc+=3;else if(tx.includes(w))sc+=1});if(sc>=2&&(!best||sc>best[0]))best=[sc,s]});
    const s=best?best[1]:R.sections.find(x=>x.t==="On imaging");if(s)(SECIMG[s.id]=SECIMG[s.id]||[]).push(c.id)})})();
function imgStrip(s){const ids=SECIMG[s.id]||[],ser=s.t==="On imaging"?regSeries(s.r).filter(x=>x.r===s.r):[];if(!ids.length&&!ser.length)return"";
  const th=ids.slice(0,3).map(id=>CMAP2[id].imgs[0]).concat(ser.slice(0,3-Math.min(3,ids.length)).map(x=>x.slices[0].k)).filter(Boolean).slice(0,3);
  return `<button class="imgline" data-imgline="${s.id}">${th.map(k=>`<img src="${imSrc(k)}" alt="" loading="lazy">`).join("")}<span class="ilt"><span class="eyebrow">On imaging</span><strong>${[ser.length?`${ser.length} normal series`:"",ids.length?`${ids.length} condition${ids.length>1?"s":""}`:""].filter(Boolean).join(" · ")}</strong></span>${ic("chev",18)}</button>`}
document.addEventListener("click",e=>{const b=e.target.closest("[data-imgline]");if(!b)return;const s=SECTIONS.find(x=>x.id===b.dataset.imgline);const ids=SECIMG[s.id]||[],ser=s.t==="On imaging"?regSeries(s.r).filter(x=>x.r===s.r):[];
  if(ids.length===1&&!ser.length){go("cond:"+ids[0]);return}
  sheet(`<span class="eyebrow">On imaging · ${esc(s.t)}</span><h3>${esc(RMAP[s.r].name)}</h3>${ser.length?`<div class="serlist">${ser.map(seriesCard).join("")}</div>`:""}${ids.length?`<div class="cgrid" style="margin-top:10px">${ids.map(id=>condCard(CMAP2[id])).join("")}</div>`:""}`,"On imaging")});
document.addEventListener("click",e=>{if(e.target.closest("#sheet [data-go]"))closeSheet()},true);
const _vRegion7=vRegion;
vRegion=function(id,opt){_vRegion7.apply(this,arguments);if(RTAB!=="notes")return;
  document.querySelectorAll(".rbody .sec").forEach(el=>{const s=SECTIONS.find(x=>x.id===el.id);if(!s)return;const h=imgStrip(s);if(!h)return;const f=el.querySelector(".secfoot");if(f)f.insertAdjacentHTML("beforebegin",h);else el.insertAdjacentHTML("beforeend",h)})};

/* ---------- search: add imaging conditions ---------- */



/* ---------- face map quiz (trigeminal and C2-C3 skin territories) ---------- */
const FZ=[
 ["supraorbital","Supraorbital nerve","V1",[[45,95],[70,62],[110,45],[125,44],[125,126],[105,124],[80,126],[60,128]]],
 ["supratrochlear","Supratrochlear nerve","V1",[[125,44],[150,40],[150,126],[125,126]]],
 ["lacrimal","Lacrimal nerve","V1",[[78,128],[104,126],[108,148],[80,148]]],
 ["infratrochlear","Infratrochlear nerve","V1",[[128,128],[150,128],[150,166],[130,164]]],
 ["extnasal","External nasal nerve","V1",[[134,172],[150,170],[150,212],[128,210]]],
 ["infraorbital","Infra-orbital nerve","V2",[[84,154],[112,152],[126,166],[128,212],[150,216],[150,240],[120,242],[94,232],[82,200]]],
 ["zygfacial","Zygomaticofacial nerve","V2",[[60,150],[82,152],[80,198],[62,194]]],
 ["zygtemporal","Zygomaticotemporal nerve","V2",[[42,100],[60,96],[60,148],[44,150]]],
 ["auriculotemporal","Auriculotemporal nerve","V3",[[34,152],[58,150],[60,194],[54,214],[36,212]]],
 ["buccal","Buccal nerve","V3",[[62,196],[80,200],[94,234],[100,280],[78,290],[60,262]]],
 ["mental","Mental nerve","V3",[[100,252],[150,252],[150,332],[124,328],[104,302]]],
 ["greatauricular","Great auricular nerve","C2, C3",[[54,216],[60,262],[78,292],[96,320],[80,326],[56,292],[44,240]]]];
let FM=null;
function startFace(){FM={q:shuffle7(FZ.map(z=>z[0])),i:0,right:0,a:null}}
function facePaths(){const pt=(p,m)=>p.map(([x,y])=>`${m?300-x:x},${y}`).join(" ");
  return FZ.map(([id])=>{const z=FZ.find(f=>f[0]===id);let cls="";if(FM.a!=null){const q=FM.q[FM.i];if(id===q)cls="fzok";else if(id===FM.a)cls="fzbad"}
    return [0,1].map(m=>`<polygon class="fz ${cls}" points="${pt(z[3],m)}" data-fz="${id}" tabindex="0" role="button" aria-label="${m?"Left":"Right"} side zone"></polygon>`).join("")}).join("")}
function vFace(){if(!FM)startFace();const id=FM.q[FM.i];
  if(!id){V().innerHTML=`<div class="hero"><span class="eyebrow">Face map · done</span><h1>${FM.right} of ${FM.q.length}</h1><p class="lede">V1 above the eye, V2 from lower lid to upper lip, V3 from lower lip down and in front of the ear; the angle of the jaw is C2–C3.</p></div><div class="actions"><button class="btn primary" data-facego>Again</button><button class="btn" data-go="region:trigeminal">Trigeminal notes</button></div>`;return}
  const z=FZ.find(f=>f[0]===id);
  V().innerHTML=`<div class="spothead"><span class="eyebrow">Face map · ${FM.i+1} of ${FM.q.length}</span><button class="linkbtn" data-go="region:trigeminal">End</button></div><div class="qbar"><i style="width:${100*FM.i/FM.q.length}%"></i></div>
   <p class="spotq">Tap the skin supplied by the <b>${esc(z[1])}</b>.</p>
   <div class="facewrap"><svg viewBox="0 0 300 380" class="face" aria-label="Face map: tap a zone">
     <ellipse cx="150" cy="200" rx="117" ry="160" class="fskin"/>
     <path d="M32 170 q-14 30 0 62 l8 2 q6-30 0-62z M268 170 q14 30 0 62 l-8 2 q-6-30 0-62z" class="fear"/>
     ${facePaths()}
     <path d="M84 140 q24-16 46 0 q-24 12-46 0z M170 140 q24-16 46 0 q-24 12-46 0z" class="ffeat"/><path d="M150 150 v58 q-12 6-20 2 M150 208 q12 6 20 2" class="ffeat"/><path d="M118 262 q32 16 64 0" class="ffeat"/>
   </svg></div>
   ${FM.a!=null?`<div class="card csec explain"><strong class="${FM.a===id?"okt":"badt"}">${FM.a===id?"Correct.":"Not quite."}</strong><p>${esc(z[1])} (${esc(z[2])}) is shown in green.</p></div><button class="btn primary wide" data-facenext>${FM.i+1<FM.q.length?"Next":"See results"}</button>`:""}`}
document.addEventListener("click",e=>{
  const p=e.target.closest("[data-fz]");if(p&&FM&&FM.a==null&&cur==="facemap"){FM.a=p.dataset.fz;if(FM.a===FM.q[FM.i])FM.right++;vFace();return}
  if(e.target.closest("[data-facenext]")){FM.i++;FM.a=null;vFace();return}
  if(e.target.closest("[data-facego]")){startFace();vFace()}});
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.dataset&&e.target.dataset.fz){e.preventDefault();e.target.dispatchEvent(new MouseEvent("click",{bubbles:true}))}});
EXTRA.facemap=()=>{startFace();vFace()};
TABOF.facemap="study";
/* practice tab extras for the trigeminal region */
const _vRegion7b=vRegion;
vRegion=function(id,opt){_vRegion7b.apply(this,arguments);if(RTAB!=="practice")return;const pr=document.querySelector(".rbody .prows");if(!pr)return;
  if(id==="trigeminal")pr.insertAdjacentHTML("beforeend",`<button class="prow" data-go="facemap"><span class="pn c2">${ic("spot",20)}</span><span class="pt"><strong>Face map quiz</strong><small>Tap the skin each branch supplies</small></span>${ic("chev",18)}</button><button class="prow" data-go="tracer:trig" data-lesgo="trig"><span class="pn c1">${ic("lesion",20)}</span><span class="pt"><strong>Trigeminal lesion simulator</strong><small>Brainstem, CPA, ganglion, cavernous sinus, foramina</small></span>${ic("chev",18)}</button>`);
  if(regionHasImaging(id))pr.insertAdjacentHTML("beforeend",`<button class="prow" data-spot="${id}"><span class="pn c2">${ic("spot",20)}</span><span class="pt"><strong>Spot diagnosis and scan anatomy</strong><small>${regConds(id).length} conditions · ${regSeries(id).reduce((a,s)=>a+s.slices.length,0)} normal images</small></span>${ic("chev",18)}</button>`)};
document.addEventListener("click",e=>{const b=e.target.closest("[data-lesgo]");if(b){TRTABID="trig";TRTAB="les";SIMSITE=null}},true);

/* ---------------- v12: page transitions + smart back ---------------- */
(function(){
const ROOTS=["home","atlas","study","imaging","more"];
const RM=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
let NAVSTACK=[],NAVDIR=null,BACKING=false,lastExitTry=0;
const ARTICLE_FORWARD=[];
const routeOf=v=>(v||"home");
/* ---- v13 page transitions: the old page is snapshotted and moves with the new one ---- */
const IOS="cubic-bezier(.32,.72,0,1)",OUT="cubic-bezier(.22,1,.36,1)";
let SWIPING=false;
let MBOX=null;function mainBox(){if(MBOX)return MBOX;const m=document.querySelector("main"),r=m?m.getBoundingClientRect():{left:0,width:innerWidth};return MBOX={left:r.left,width:r.width}}
addEventListener("resize",()=>{MBOX=null});
let SNAPDOC=null;
const LIVE=new Set();
function anim(el,k,o){const a=el.animate(k,o);LIVE.add(a);a.addEventListener("cancel",()=>LIVE.delete(a));return a}   /* finished ones stay until the next settle: some hold their end state */
function cancelOn(el){LIVE.forEach(a=>{if(a.effect&&a.effect.target===el){try{a.cancel()}catch(e){globalThis.logErr?.(e)}}})}
/* the whole content column moves, not just the page inside it: it starts right under the top bar and spans the
   full width, so no strip of the old page shows above it and edge-to-edge rows do not stick out of its side */
const stage=()=>document.querySelector("main")||$("#view");
/* the old page's copy and its dimming start under the top bar, so nothing of it shows above the bar */
const barBottom=()=>{const t=document.querySelector(".top");return t?Math.max(0,Math.round(t.getBoundingClientRect().bottom)):0};
function takeSnap(){const v=$("#view");if(!v||!v.firstChild)return null;MBOX=null;const r=v.getBoundingClientRect(),m=mainBox();
  const w=document.createElement("div");w.className="pgsnap";w.setAttribute("aria-hidden","true");
  const tb=barBottom();w.style.cssText=`position:fixed;top:${tb}px;bottom:0;left:${m.left}px;width:${m.width}px;overflow:hidden;pointer-events:none;z-index:3;background:var(--bg)`;
  /* copy the page inside an inert document so copied images don't start loading; only images the page has
     already loaded keep their source (they come from memory), the rest become same-size placeholders */
  const inner=(SNAPDOC||(SNAPDOC=document.implementation.createHTMLDocument(""))).importNode(v,true);inner.removeAttribute("id");inner.className="";inner.querySelectorAll("[id]").forEach(x=>x.removeAttribute("id"));
  const oimg=v.getElementsByTagName("img");[...inner.getElementsByTagName("img")].forEach((i,k)=>{const o=oimg[k];
    if(o&&o.complete&&o.naturalWidth){i.removeAttribute("loading");return}
    if(o&&o.offsetParent){i.style.width=o.offsetWidth+"px";i.style.height=o.offsetHeight+"px"}
    i.removeAttribute("srcset");i.removeAttribute("src")});
  inner.style.cssText=`position:absolute;left:${r.left-m.left}px;top:${r.top-tb}px;width:${r.width}px;margin:0`;
  const dim=document.createElement("div");dim.style.cssText="position:absolute;inset:0;background:var(--dim,rgba(10,12,16,.16));opacity:0";
  w.append(inner,dim);w._inner=inner;w._dim=dim;return w}
function liftView(on){const v=stage();if(!v)return;document.documentElement.style.overflowX=on?"clip":"";const ap=document.querySelector(".app");if(ap)ap.classList.toggle("sliding",!!on);
  if(on){v.style.position="relative";v.style.zIndex="4";v.style.background="var(--bg)";v.style.minHeight="100vh";v.style.boxShadow="-14px 0 34px rgba(10,12,16,.12)"}
  else{v.style.position=v.style.zIndex=v.style.background=v.style.minHeight=v.style.boxShadow=v.style.transform=""}}
function keepSnaps(){let n=0;for(let i=NAVSTACK.length-1;i>=0;i--){if(NAVSTACK[i].snap){n++;if(n>3)NAVSTACK[i].snap=null}}}
function settleAll(){const v=stage();
  /* cancel only the transition animations this code started: asking the page for all animations forces a full restyle */
  LIVE.forEach(a=>{try{a.cancel()}catch(e){globalThis.logErr?.(e)}});LIVE.clear();
  document.querySelectorAll("body>.pgsnap,body>.pgdim").forEach(e=>{e.remove();if(e._inner){e._inner.style.transform="";e._dim.style.opacity="0";e.style.zIndex="3";e.style.boxShadow="";e.style.transform=""}});
  if(v)liftView(false);document.documentElement.style.overflowX=""}
window.settleAll=settleAll;
function animView(dir,snap){const v=stage();settleAll();if(!v||RM){snap&&snap.remove();return}
  /* tabs "fade through": the old page fades out first, then the new one fades in, so the two never show at once;
     the copy sits under the top bar so the bar never blinks */
  if(dir==="tab"||!snap){if(snap){snap.style.zIndex="4";document.body.appendChild(snap);anim(snap,[{opacity:1},{opacity:0}],{duration:120,easing:"ease-out",fill:"forwards"}).onfinish=()=>snap.remove()}
    anim(v,[{opacity:0,transform:"translateY(8px)"},{opacity:1,transform:"none"}],{duration:260,delay:snap?110:0,easing:OUT,fill:"backwards"});return}
  const d=480;document.body.appendChild(snap);
  if(dir==="fwd"){liftView(true);
    const a=anim(v,[{transform:"translateX(100%)"},{transform:"translateX(0)"}],{duration:d,easing:IOS});
    anim(snap._inner,[{transform:"translateX(0)"},{transform:"translateX(-30%)"}],{duration:d,easing:IOS,fill:"forwards"});
    anim(snap._dim,[{opacity:0},{opacity:1}],{duration:d,easing:IOS,fill:"forwards"});
    a.onfinish=()=>{liftView(false);snap.remove();cancelOn(snap);cancelOn(snap._inner);cancelOn(snap._dim)}}
  else{snap.style.zIndex="4";snap.style.boxShadow="-14px 0 34px rgba(10,12,16,.12)";
    const m=mainBox(),dim=document.createElement("div");dim.className="pgdim";dim.style.cssText=`position:fixed;top:${barBottom()}px;bottom:0;left:${m.left}px;width:${m.width}px;background:var(--dim,rgba(10,12,16,.16));z-index:3;pointer-events:none`;
    document.body.insertBefore(dim,snap);document.documentElement.style.overflowX="clip";
    anim(v,[{transform:"translateX(-30%)"},{transform:"translateX(0)"}],{duration:d,easing:IOS});
    anim(dim,[{opacity:1},{opacity:0}],{duration:d,easing:IOS,fill:"forwards"});
    anim(snap,[{transform:"translateX(0)"},{transform:"translateX(100%)"}],{duration:d,easing:IOS,fill:"forwards"}).onfinish=()=>{snap.remove();dim.remove();document.documentElement.style.overflowX=""}}}
window.animView=animView;
const _go8=go;
go=function(v,opt){const from=cur,base=v.split(":")[0],fromBase=(from||"").split(":")[0];
  if(opt&&opt.keep&&!opt.back)return _go8(v,opt);
  let dir,pushed=false,entry=null;
  if(opt&&opt.back)dir="back";
  else if(ROOTS.includes(base)&&ROOTS.includes(fromBase)&&base!==fromBase){dir="tab";NAVSTACK=base==="home"?[]:[{v:"home",y:0}]}
  else if(ROOTS.includes(base)&&v!==from&&!(opt&&opt.sec)){dir="tab";NAVSTACK=base==="home"?[]:[{v:"home",y:0}]}
  else{dir="fwd";
    if(v!==from){entry={v:from,y:window.scrollY};NAVSTACK.push(entry);pushed=true}
    else if(((base==="quiz"&&QZ)||(base==="drill"&&DR))&&!(NAVSTACK.length&&NAVSTACK[NAVSTACK.length-1].menu===base)){entry={v:from,y:0,menu:base};NAVSTACK.push(entry);pushed=true}
    if(NAVSTACK.length>60)NAVSTACK.splice(0,NAVSTACK.length-60)}
  const will=!RM&&!SWIPING&&(v!==from||pushed);
  if(will)settleAll();
  const snap=will?takeSnap():null;
  if(entry&&snap&&!entry.menu){entry.snap=snap;keepSnaps()}
  const r=_go8(v,opt);
  if(SWIPING){const f=SWIPING;SWIPING=false;if(typeof f==="function")f();return r}
  if(will)animView(dir,snap);return r};
/* fade overlays out instead of vanishing */
const _drawLB8=drawLB;
drawLB=function(){const el=$("#lb");if(!LB&&el&&!RM){el.id="lb-closing";el.classList.add("lb-out");setTimeout(()=>el.remove(),170);
    document.body.style.overflow=$("#sheet")?"hidden":"";PZLB=null;return}return _drawLB8.apply(this,arguments)};
const _closeSheet8=closeSheet;
closeSheet=function(){const s=$("#sheet");if(s&&!RM){s.id="sheet-closing";s.classList.add("sh-out");setTimeout(()=>s.remove(),170);if(!LB)document.body.style.overflow="";return}return _closeSheet8.apply(this,arguments)};

/* the one place that decides what Back does; returns true if it handled it */
function smartBack(){
  if(LB){LB=null;drawLB();return true}
  if($("#sheet")){closeSheet();return true}
  const m=[...document.querySelectorAll("[aria-modal='true']")].find(x=>!x.closest("#lb-closing,#sheet-closing"));if(m){const bg=m.closest(".sheetbg,.lb,.modal")||m;bg.remove();document.body.style.overflow="";return true}
  const side=$("#side");if(side&&side.classList.contains("open")){side.classList.remove("open");return true}
  if(window.fmBack&&window.fmBack())return true;
  while(NAVSTACK.length){const e=NAVSTACK.pop();
    if(e.menu&&((e.menu==="quiz"&&!QZ)||(e.menu==="drill"&&!DR)||cur.split(":")[0]!==e.menu))continue;
    if(e.menu){if(e.menu==="quiz")QZ=null;if(e.menu==="drill")DR=null;go(e.v,{back:1});return true}
    if(e.v===cur)continue;
    if(cur.startsWith("cl:t-")&&e.v.startsWith("cl:t-"))ARTICLE_FORWARD.push({from:e.v,to:cur,y:scrollY});
    go(e.v,{back:1});const y=e.y||0;requestAnimationFrame(()=>window.scrollTo(0,y));setTimeout(()=>window.scrollTo(0,y),120);return true}
  if(cur!=="home"){go("home",{back:1});return true}
  return false}
window.smartBack=smartBack;

/* Android hardware/gesture back (the native app asks the page first) */
window.androidBack=function(){if(smartBack())return 1;const t=Date.now();
  if(t-lastExitTry<2200)return 0;lastExitTry=t;if(typeof toast==="function")toast("Press back again to exit");return 1};

/* Browser / installed-web-app back: one real history entry per step (page, image, panel),
   created during the tap that opened it so browsers never skip it */
const HSYNC=!window.Android;let HD=0,SILENT=0,INPOP=false;
window.articleHistory={
  back(){if(HSYNC&&HD>0)history.back();else smartBack()},
  canForward(){return ARTICLE_FORWARD[ARTICLE_FORWARD.length-1]?.from===cur},
  forward(){
    if(!this.canForward())return;
    const entry=ARTICLE_FORWARD.pop();
    go(entry.to,{articleForward:1});
    requestAnimationFrame(()=>window.scrollTo(0,entry.y));
  }
};
const _rs=history.replaceState.bind(history),_ps=history.pushState.bind(history);
try{history.replaceState=function(st,t,u){return _rs(st||{entd:HD},t,u)};_rs({entd:0},"",location.href)}catch(e){globalThis.logErr?.(e)}
function pushH(){if(!HSYNC||INPOP)return;try{HD++;_ps({entd:HD},"",location.href)}catch(e){globalThis.logErr?.(e)}}
window.pushH=pushH;
function popSilently(){if(!HSYNC||INPOP||HD<=0)return;SILENT++;HD--;try{history.back()}catch(e){SILENT--}}
window.popSilently=popSilently;   /* the table reader (a later block) needs it too */
window.addEventListener("popstate",e=>{const d=(e.state&&e.state.entd)||0;
  if(SILENT>0){SILENT--;HD=d;return}
  if(d>=HD){HD=d;return}               /* forward button: nothing to undo */
  let n=HD-d;HD=d;INPOP=true;let did=false;
  try{while(n-->0){if(smartBack())did=true;else break}}finally{INPOP=false}
  if(!did){try{history.go(-(HD+1))}catch(err){globalThis.logErr?.(err)}return}          /* nothing left inside the app: leave */
  if(HD===0&&(NAVSTACK.length||cur!=="home")){try{HD=1;_ps({entd:1},"",location.href)}catch(err){globalThis.logErr?.(err)}}});
/* every forward step adds an entry */
const _go8b=go;
go=function(v,opt){const before=NAVSTACK.length,from=cur;const r=_go8b(v,opt);
  const fwd=!(opt&&(opt.back||opt.keep))&&(cur!==from||NAVSTACK.length>before);
  if(fwd&&cur!==from&&!opt?.articleForward)ARTICLE_FORWARD.length=0;
  if(fwd&&!(cur==="home"&&!NAVSTACK.length))pushH();
  return r};
const _drawLB8b=drawLB;
drawLB=function(){const had=!!$("#lb");if(LB&&!had)pushH();else if(!LB&&had)popSilently();return _drawLB8b.apply(this,arguments)};
let SHREPL=false;
const _sheet8=sheet;
sheet=function(){const had=!!$("#sheet");SHREPL=had;try{return _sheet8.apply(this,arguments)}finally{SHREPL=false;if(!had)pushH()}};
const _closeSheet8b=closeSheet;
closeSheet=function(){if($("#sheet")&&!SHREPL)popSilently();return _closeSheet8b.apply(this,arguments)};

/* on-screen back arrows retrace the real path when there is one */
document.addEventListener("click",e=>{const b=e.target.closest("#view button.back");if(!b||!NAVSTACK.length)return;
  const top=NAVSTACK[NAVSTACK.length-1];if(top.v==="home"&&NAVSTACK.length===1&&b.dataset.go&&b.dataset.go!=="home")return;
  e.preventDefault();e.stopImmediatePropagation();
  if(HSYNC&&HD>0)history.back();else smartBack()},true);

/* ---- swipe right anywhere to go back (touch): the previous page is revealed under your finger ---- */
(function(){let g=null;
  const NO=".arlb,.tfull,.pzbox,.dwrap,.carousel,.ccar,.figrow,.tscroll,.rtabs,.seg,.seg3,.studyseg,.olist,.oitem,.svpic,.face,input,textarea,select,.trbar,.svticks,.lb,.sheet,.simbar,.cthumbs,.strip,.gchips,.figs.carousel,[data-noswipe]";
  const scrollsX=el=>{for(let n=el;n&&n!==document.body;n=n.parentElement){if(n.scrollWidth>n.clientWidth+2&&n.scrollLeft>0)return true}return false};
  addEventListener("touchstart",e=>{g=null;if(e.touches.length!==1||RM||LB||$("#sheet")||document.querySelector('.arlb,.tfull,.lb,#pzbox,[aria-modal="true"]'))return;const t=e.touches[0];
    const top=NAVSTACK[NAVSTACK.length-1];if(!top||!top.snap||top.v===cur||top.menu)return;
    if(t.clientX<18||e.target.closest(NO)||scrollsX(e.target))return;
    g={x0:t.clientX,y0:t.clientY,on:false,top,h:[]}},{passive:true});
  addEventListener("touchmove",e=>{if(!g)return;const t=e.touches[0],dx=t.clientX-g.x0,dy=t.clientY-g.y0;
    if(!g.on){if(Math.abs(dx)<9&&Math.abs(dy)<9)return;if(!(dx>0&&Math.abs(dx)>Math.abs(dy)*1.3)){g=null;return}
      g.on=true;settleAll();const s=g.top.snap;s._inner.style.transform="translateX(-30%)";s._dim.style.opacity="1";
      s._inner.style.top=(parseFloat(s._inner.style.top)||0)+"px";document.body.appendChild(s);liftView(true)}
    e.preventDefault();const w=mainBox().width,x=Math.max(0,dx),f=Math.min(1,x/w);g.x=x;g.h.push([e.timeStamp,x]);if(g.h.length>6)g.h.shift();
    stage().style.transform=`translateX(${x}px)`;g.top.snap._inner.style.transform=`translateX(${-30*(1-f)}%)`;g.top.snap._dim.style.opacity=(1-f).toFixed(3)},{passive:false});
  const end=()=>{if(!g)return;const G=g;g=null;if(!G.on)return;const v=stage(),s=G.top.snap,w=mainBox().width,f=G.x/w;
    const h=G.h,vel=h.length>1?(h[h.length-1][1]-h[0][1])/Math.max(1,h[h.length-1][0]-h[0][0]):0;const d=Math.max(180,380*(1-f));
    if(f>0.35||vel>0.45){v.style.transform="";
      anim(v,[{transform:`translateX(${G.x}px)`},{transform:`translateX(${w}px)`}],{duration:d,easing:OUT,fill:"forwards"});
      s._inner.style.transform="";anim(s._inner,[{transform:`translateX(${-30*(1-f)}%)`},{transform:"translateX(0)"}],{duration:d,easing:OUT,fill:"forwards"});
      s._dim.style.opacity="0";anim(s._dim,[{opacity:1-f},{opacity:0}],{duration:d,easing:OUT});
      setTimeout(()=>{let fired=false;
        const done=()=>{if(fired)return;fired=true;cancelOn(v);liftView(false);
          setTimeout(()=>{s.remove();cancelOn(s._inner);s._inner.style.transform="";s._dim.style.opacity="0"},160)};
        SWIPING=done;if(HSYNC&&HD>0)history.back();else smartBack();
        setTimeout(()=>{if(!fired){SWIPING=false;done()}},900)},d)}
    else{anim(v,[{transform:`translateX(${G.x}px)`},{transform:"translateX(0)"}],{duration:300,easing:OUT}).onfinish=()=>{liftView(false)};v.style.transform="";
      anim(s._inner,[{transform:`translateX(${-30*(1-f)}%)`},{transform:"translateX(-30%)"}],{duration:300,easing:OUT}).onfinish=()=>{s.remove();s._inner.style.transform="";s._dim.style.opacity="0"}}};
  addEventListener("touchend",end);addEventListener("touchcancel",end);
})();

/* region sub-tabs and segmented panels: soft fade of the new content */
document.addEventListener("click",e=>{const t=e.target.closest("[data-rtab],[data-rimg]");if(!t||RM)return;
  setTimeout(()=>{const b=document.querySelector("#view .rbody");if(b){b.classList.remove("pg-soft");void b.offsetWidth;b.classList.add("pg-soft")}},0)});
})();

/* ---------------- v13: premium chrome (mark, dock, sliding underlines, figure zoom-in) ---------------- */
(function(){
const RM=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
const IOS="cubic-bezier(.32,.72,0,1)",OUT="cubic-bezier(.22,1,.36,1)";
const LIN=CSS.supports&&CSS.supports("animation-timing-function","linear(0, 1)");
function spring(k,c){const w=Math.sqrt(k),z=c/(2*Math.sqrt(k)),wd=w*Math.sqrt(1-z*z);const x=t=>1-Math.exp(-z*w*t)*(Math.cos(wd*t)+(z*w/wd)*Math.sin(wd*t));
  let e=.2;while(e<3&&!(Math.abs(1-x(e))<.001&&Math.abs(1-x(e+.05))<.001))e+=.02;const p=[];for(let i=0;i<=40;i++)p.push(+x(e*i/40).toFixed(4));p[40]=1;
  return {easing:LIN?"linear("+p.join(",")+")":OUT,dur:Math.round(e*1000)}}
const SPR=spring(320,24);

/* brand mark */


/* floating dock: a lozenge slides to the current tab */
const tabs=$("#tabs");
if(tabs){const pill=document.createElement("span");pill.className="dockpill";pill.setAttribute("aria-hidden","true");tabs.prepend(pill);
  let px=null,pw=null,POS=new Map();
  /* tab positions only change when the dock resizes, so measure them then, never right after a page render */
  const measure=()=>{POS=new Map();tabs.querySelectorAll(".tab").forEach(t=>POS.set(t,[t.offsetLeft+2,t.offsetWidth-4]))}; /* a little inside its tab, so the seven tabs keep clear edges */
  const place=anim=>{const b=tabs.querySelector('.tab[aria-current="true"]');if(!b||b.classList.contains("tabq")){pill.style.opacity="0";return}pill.style.opacity="1";
    measure(); /* the round Search button has its own look; the lozenge marks the other tabs, measured each time so it always fits */const [x,w]=POS.get(b);if(px===x&&pw===w)return;if(anim&&px!==null&&!RM&&(px!==x||pw!==w))pill.animate([{transform:`translateX(${px}px)`,width:pw+"px"},{transform:`translateX(${x}px)`,width:w+"px"}],{duration:SPR.dur,easing:SPR.easing});
    pill.style.transform=`translateX(${x}px)`;pill.style.width=w+"px";px=x;pw=w};
  new MutationObserver(()=>place(true)).observe(tabs,{subtree:true,attributes:true,attributeFilter:["aria-current"]});
  new ResizeObserver(()=>{measure();place(false)}).observe(tabs);requestAnimationFrame(()=>{measure();place(false)})}

/* sliding underline for region tabs and three-way switches */
const PREV={};
function knobs(){document.querySelectorAll("#view .rtabs, #view .seg3, #view .imgseg").forEach((bar,i)=>{
  const sel=bar.querySelector('[aria-selected="true"],[aria-pressed="true"]');let k=bar.querySelector(":scope>.tknob");
  if(!sel){if(k)k.remove();return}
  if(!k){k=document.createElement("span");k.className="tknob";k.setAttribute("aria-hidden","true");bar.appendChild(k)}
  const key=(cur||"").split(":")[1]+"|"+(bar.className.split(" ")[0])+"|"+i;
  const x=sel.offsetLeft,w=sel.offsetWidth,p=PREV[key];
  k.style.transform=`translateX(${x}px)`;k.style.width=w+"px";
  if(p&&!RM&&(p.x!==x||p.w!==w))k.animate([{transform:`translateX(${p.x}px)`,width:p.w+"px"},{transform:`translateX(${x}px)`,width:w+"px"}],{duration:SPR.dur,easing:SPR.easing});
  PREV[key]={x,w}})}
/* also follow a change of the pressed or selected button (text size, theme): those only change an attribute */
/* only when a tab row or switch itself changed: measuring the page after every change forced full layouts
   (e.g. all 76 tables laid out open, just before they were folded) */
const BARS=".rtabs,.seg3,.imgseg";
const barTouched=r=>r.type==="attributes"?!!(r.target.closest&&r.target.closest(BARS)):[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(n.matches(BARS)||!!(n.querySelector&&n.querySelector(BARS))||!!(n.isConnected&&n.closest&&n.closest(BARS))));
let kq=0;new MutationObserver(recs=>{if(kq||!recs.some(barTouched))return;kq=requestAnimationFrame(()=>{kq=0;knobs()})}).observe($("#view"),{childList:true,subtree:true,attributes:true,attributeFilter:["aria-pressed","aria-selected"]});
addEventListener("resize",()=>knobs());window.knobs=knobs;

/* figures grow out of the page into the viewer, and shrink back on close */
let SRC=null;
document.addEventListener("click",e=>{const el=e.target.closest("[data-fig],.fig,.thumb,.cslide,.cpic,.svpic,.mfig,.trfig,.lblpick,button,a");if(!el)return;
  const im=el.tagName==="IMG"?el:el.querySelector("img");if(im)SRC={img:im,t:performance.now()}},true);
const fitRect=(r,nw,nh)=>{if(!nw||!nh)return r;const s=Math.min(r.width/nw,r.height/nh),w=nw*s,h=nh*s;return {left:r.left+(r.width-w)/2,top:r.top+(r.height-h)/2,width:w,height:h}};
function fly(src,from,to,d,after){const f=document.createElement("img");f.src=src;f.alt="";
  f.style.cssText=`position:fixed;left:0;top:0;width:${to.width}px;height:${to.height}px;transform-origin:0 0;z-index:9999;pointer-events:none;object-fit:contain;border-radius:4px`;
  document.body.appendChild(f);const T=r=>`translate(${r.left}px,${r.top}px) scale(${r.width/to.width},${r.height/to.height})`;
  f.animate([{transform:T(from)},{transform:T(to)}],{duration:d,easing:IOS,fill:"forwards"}).onfinish=()=>{after&&after();f.remove()}}
let OPEN=null;
const _dlb9=drawLB;
drawLB=function(){const had=$("#lb");
  if(!LB&&had&&OPEN&&!RM){const li=had.querySelector(".pzstage img");const s=OPEN.img;
    if(li&&s&&s.isConnected&&OPEN.key===OPEN.last){const sr=s.getBoundingClientRect();
      if(sr.width>0&&sr.bottom>0&&sr.top<innerHeight){const from=li.getBoundingClientRect();const to=fitRect(sr,s.naturalWidth,s.naturalHeight);
        s.style.visibility="hidden";fly(li.src,from,to,420,()=>{s.style.visibility=""});li.style.visibility="hidden"}}
    OPEN=null}
  const r=_dlb9.apply(this,arguments);
  if(LB){const key=LB.set[LB.i];
    if(!had&&SRC&&performance.now()-SRC.t<900&&!RM){const s=SRC.img,li=$("#lb .pzstage img");OPEN={img:s,key,last:key};
      if(li&&s&&s.isConnected){const go=()=>{const to=li.getBoundingClientRect();if(to.width<4)return;const sr=s.getBoundingClientRect();if(sr.width<4)return;
          const from=fitRect(sr,s.naturalWidth,s.naturalHeight);li.style.opacity="0";fly(s.currentSrc||s.src,from,to,460,()=>{li.style.opacity=""})};
        if(li.complete&&li.naturalWidth)requestAnimationFrame(go);else li.addEventListener("load",()=>requestAnimationFrame(go),{once:true})}}
    else if(OPEN)OPEN.last=key}
  SRC=null;return r};
})();

/* ---------------- v13.1: page layouts from the approved sample (Today, Atlas, Study, More) ---------------- */
(function(){
const chev=`<svg class="chv" width="8" height="13" viewBox="0 0 8 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 1.5l5 5-5 5"/></svg>`;
const arrow=`<svg width="14" height="10" viewBox="0 0 14 10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 5h12M9 1l4 4-4 4"/></svg>`;
const ring=i=>`<span class="lico">${ic(i,18)}</span>`;
const fk=(...ks)=>ks.find(k=>typeof FIG!=="undefined"&&FIG[k]);
const searchBtn=ph=>`<button class="sfield" data-go="search"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg><span>${ph}</span></button>`;
const row=(attrs,icon,title,meta,right)=>`<button class="lrow" ${attrs}>${icon?ring(icon):""}<span class="lt"><span>${title}</span>${meta?`<small>${meta}</small>`:""}</span>${right||""}${chev}</button>`;

/* ---- Today ---- */
vHome=function(){const t=todayCounts(),s=continueSec(),r=s&&RMAP[s.r],st=r&&regionStats(r);
  const fig=s&&((s.f||[]).find(k=>FIG[k])||regionFigs(s.r)[0]);
  const date=new Date().toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long"}),sk=streak();
  const idx=s&&r?r.sections.indexOf(s)+1:0;
  /* Your plan: up to four steps chosen from your own progress */
  const plan=[],reg=(s&&s.r)||ST.lastReg||REGIONS[0].id,rn=RMAP[reg]?RMAP[reg].name:"";
  const dk=r=>DRILLKEYS.filter(k=>FIG[k]&&FIG[k][3]===r).length;
  if(t.due||t.dd||t.mc)plan.push(row('data-today',"study","Today's review",[t.due&&`${t.due} card${t.due>1?"s":""}`,t.dd&&`${t.dd} drill figure${t.dd>1?"s":""}`,t.mc&&`${t.mc} mistake${t.mc>1?"s":""}`].filter(Boolean).join(" · "),`<span class="lval">≈ ${t.mins} min</span>`));
  else{const nr=CARDS.filter(c=>c.r===reg&&isNew(c)).length;
    plan.push(nr?row(`data-deck="${reg}" data-mode="new"`,"study","New flashcards",`${nr} unseen · ${esc(rn)}`,""):row('data-today',"study","Learn new cards",`${t.fresh} cards waiting`,""))}
  const weak=REGIONS.map(r=>({r,a:regionAcc(r.id)})).filter(x=>x.a&&x.a.n>=3&&x.a.pct<75).sort((a,b)=>a.a.pct-b.a.pct)[0];
  if(weak)plan.push(row(`data-qregion="${weak.r.id}"`,"quiz","Strengthen a weak area",`${esc(weak.r.name)} · quiz average ${weak.a.pct}%`,""));
  else{const nq=QUIZ.filter(q=>q.r===reg).length;plan.push(row(`data-qregion="${nq>=3?reg:"all"}"`,"quiz","Quick quiz",nq>=3?`${Math.min(QLEN,nq)} questions · ${esc(rn)}`:`${QLEN} questions from every region`,""))}
  if(dk(reg))plan.push(row(`data-drill="${reg}"`,"drill","Label drill",`${dk(reg)} figures · ${esc(rn)}`,""));
  if(typeof regionHasImaging==="function"&&typeof CONDS!=="undefined"){const ir=regionHasImaging(reg)?reg:"all";
    plan.push(row(`data-spot="${ir}" data-mode="dx"`,"spot","Spot diagnosis",ir==="all"?"10 scans from every region":`10 scans · ${esc(rn)}`,""))}
  const tile=(go,img,dark,title,sub)=>`<button class="xtile ${dark?"dark":"light"}" data-go="${go}">${img?`<img src="${img}" alt="" loading="lazy" draggable="false">`:""}<span><b>${title}</b><small>${sub}</small></span></button>`;
  const scanK=typeof IMG!=="undefined"&&(IMG.bk2_5?"bk2_5":Object.keys(IMG)[0]);
  const atlasK=fk("s41_0","s44_5")||regionFigs("midear")[0];
  const trK=fk("g128_0","g033_full")||regionFigs("vessels")[0];
  const tbK=fk("s51_18","s42_1")||regionFigs("larynx")[0];
  V().innerHTML=`<div class="hero hhome"><span class="eyebrow">${esc(date)}${sk?` · ${sk}-day streak`:""}</span><h1>Today</h1></div>
  <div class="tbody">
  ${searchBtn("Structures, conditions, nerves")}
  ${s?`<button class="ccard2" data-go="region:${s.r}" data-sec="${s.id}">${fig?`<span class="art"><img src="${figThumb(fig)}" alt="" draggable="false"></span>`:""}
     <span class="cm"><span class="kicker">Continue reading</span><span class="ttl">${esc(r.name)}</span><span class="csub">Section ${idx} of ${r.sections.length} · ${esc(s.t)}</span>
     <span class="cprog"><span class="pbar"><i style="width:${st.pct}%"></i></span><span class="go">Resume ${arrow}</span></span></span></button>`:""}
  <section><h2 class="lh">Your plan</h2><div class="llist">${plan.concat(row('data-go="practical"',"bone","Bench exam",`${BENCH.length} timed practical stations`,"")).join("")}</div></section>
  <section><h2 class="lh">Explore</h2><div class="xtiles">
    ${tile("imaging",scanK?imSrc(scanK):"",true,"Imaging",typeof CONDS!=="undefined"?`${CONDS.length} conditions`:"Scans")}
    ${tile("atlas",atlasK?figThumb(atlasK):"",false,"Atlas",`${REGIONS.length} regions`)}
    ${tile("tracer",trK?figThumb(trK):"",false,"Nerve &amp; vessel tracer",`${TRACE.length} courses`)}
    ${tile("tables",tbK?figThumb(tbK):"",false,"Tables &amp; mnemonics",`${TABLES.length} tables`)}
  </div></section></div>`};

/* ---- Atlas: grouped lists ---- */
regionsBlock=function(){return GROUPS.map(([g,ids])=>{const rs=ids.filter(id=>RMAP[id]);let rd=0,tot=0;
  const inner=`<div class="mrows">${rs.map(id=>{const r=RMAP[id],st=regionStats(r);rd+=st.read;tot+=st.secs;
    return `<button class="mrow" data-go="region:${id}"><span class="mt">${esc(r.name)}<small>${st.secs} sections · ${st.figs} figures</small></span>${st.pct?`<span class="mv">${st.pct}%</span>`:""}</button>`}).join("")}</div>`;
  return fold("rg-"+g,esc(g),rd?`${Math.round(100*rd/tot)}% read`:`${rs.length} regions`,inner,{dot:GCOL[g]})}).join("")};
vAtlas=function(){V().innerHTML=`<div class="mhead"><span class="eyebrow">Head &amp; neck</span><h1>Anatomy</h1></div>
  <div class="tbody">${searchBtn("Search regions, structures, figures")}
  <div class="mtools"><button data-go="tracer">${ic("tracer",17)}Tracer</button><button data-go="tables">${ic("tables",17)}Tables</button><button data-go="figures">${ic("figures",17)}Figures</button></div>
  <div id="regionsBlock">${regionsBlock()}</div></div>`};

/* ---- Study: hairline tool grid ---- */
const _vStudy10=vStudy;
vStudy=function(){_vStudy10.apply(this,arguments);const v=V(),tiles=v.querySelector(".stiles");if(!tiles)return;
  const cells=[...tiles.querySelectorAll(".stile")].map(b=>{const go=b.dataset.go,sico=b.querySelector(".sico"),n=sico&&sico.querySelector("b");
    const icon=sico&&sico.querySelector("svg");const title=b.querySelector("strong").innerHTML,sub=b.querySelector("small").innerHTML;
    return `<button class="tcell" data-go="${go}"${b.dataset.rectab?` data-rectab="${b.dataset.rectab}"`:""}><span class="lico">${n?`<b>${n.textContent}</b>`:(icon?icon.outerHTML:"")}</span><b>${title}</b><small>${sub}</small></button>`});
  tiles.outerHTML=`<div class="tgrid">${cells.join("")}</div>`;
  const h=v.querySelector(".hero h1");if(h)h.textContent="Study";
  const wrap=document.createElement("div");wrap.className="tbody";[...v.children].filter(c=>!c.classList.contains("hero")).forEach(c=>wrap.appendChild(c));v.appendChild(wrap)};
EXTRA.study=vStudy;

/* ---- More: grouped hairline lists ---- */


EXTRA.more=vMore;
})();

/* ---------------- v13.2: MCQs, condition viewer, notes in the sample's form ---------------- */
(function(){
const L="ABCDEFG";
const CHK=`<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="qdraw" d="M5 12.5l4.5 4.5L19 7.5" pathLength="1"/></svg>`;
const CRS=`<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
let LASTQ=-1;
const _vQuiz13=vQuiz;
vQuiz=function(){
  if(!QZ){LASTQ=-1;_vQuiz13.apply(this,arguments);const v=V(),h=v.querySelector(".hero h1");if(h)h.textContent="MCQs";
    v.querySelectorAll(".res").forEach(r=>r.classList.add("lrow","qres"));return}
  if(QZ.i>=QZ.qs.length){const n=QZ.qs.length;_vQuiz13.apply(this,arguments);const s=QZ.ans.filter((a,i)=>a===QZ.qs[i].c).length,pct=s/n,C=2*Math.PI*52;
    const hero=V().querySelector(".hero");if(hero){hero.classList.add("qresult");
      hero.innerHTML=`<span class="eyebrow">${QZ.r==="all"?"All regions":esc(RMAP[QZ.r]?RMAP[QZ.r].name:"")}</span>
      <svg class="qring" width="160" height="160" viewBox="0 0 120 120" role="img" aria-label="${s} of ${n} correct"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--soft)" stroke-width="9"/><circle class="qarc" cx="60" cy="60" r="52" fill="none" stroke="var(--accent)" stroke-width="9" stroke-linecap="round" transform="rotate(-90 60 60)" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-pct)}" style="--c:${C}"/><text x="60" y="60" text-anchor="middle" class="qnum">${s}</text><text x="60" y="80" text-anchor="middle" class="qof">of ${n}</text></svg>
      <h1>${pct>=.8?"Excellent work":pct>=.5?"Good progress":"Worth another pass"}</h1><p class="lede">${Math.round(100*pct)}% correct. Missed questions go to your mistakes list.</p>`}
    LASTQ=-1;return}
  const q=QZ.qs[QZ.i],a=QZ.ans[QZ.i],n=QZ.qs.length,right=QZ.ans.filter((x,i)=>x!=null&&x===QZ.qs[i].c).length,fresh=LASTQ!==QZ.i;LASTQ=QZ.i;
  V().innerHTML=`<div class="qhead"><button class="back" data-qmenu aria-label="End quiz">${CRS}</button><div class="qbar2"><i style="width:${100*(QZ.i+(a!=null?1:0))/n}%"></i></div><span class="qcount">${QZ.i+1} / ${n}</span></div>
  <div class="qstage${fresh?" enter":""}"><span class="eyebrow">${esc(RMAP[q.r]?RMAP[q.r].name:"")}${right?` · <span class="qscore">${right} correct</span>`:""}</span>
   <p class="qtext">${q.d?`<span class="qdiff d-${q.d}">${q.d==="H"?"Hard":"Medium"}</span>`:""}${esc(q.q)}</p>
   <div class="qopts" role="group" aria-label="Answers">${q.order.map((k,j)=>{const st=a==null?"":k===q.c?"ok":k===a?"bad":"mute";
     return `<button class="qopt ${st}" data-opt="${k}" ${a!=null?"disabled":""}><span class="ql">${st==="ok"?CHK:st==="bad"?CRS:L[j]}</span><span class="qo">${esc(q.o[k])}</span></button>`}).join("")}</div>
   ${a!=null?`<div class="qexp"><span class="verdict ${a===q.c?"good":"poor"}">${a===q.c?"Correct":"Not quite"}</span><p>${esc(q.x)}</p></div>`:""}
  </div>
  <div class="qfoot2">${a!=null?`<button class="btn primary wide" data-qnext>${QZ.i+1<n?"Continue":"See results"}</button>`:`<button class="btn wide" disabled>Choose an answer</button>`}</div>`;
  if(a!=null)requestAnimationFrame(()=>{const ex=document.querySelector(".qexp");if(ex)ex.scrollIntoView({block:"nearest",behavior:"smooth"})})};

/* condition page: dark viewer, slide dots, then tabs */
let CFIT=null;window.addEventListener("resize",()=>CFIT&&CFIT());
const _vCond13=vCond;
vCond=function(id){_vCond13.apply(this,arguments);const c=CMAP2[id];if(!c)return;const v=V();
  const car=v.querySelector(".ccar"),keys=c.imgs;
  if(car){car.classList.add("cview");car.querySelectorAll("figcaption").forEach(f=>f.remove());
    const th=v.querySelector(".cthumbs");const dots=document.createElement("div");dots.className="cdots";
    dots.innerHTML=keys.length>1?keys.map((k,i)=>`<button data-cjump="${i}" aria-label="Image ${i+1}" class="${i?"":"on"}"><i></i></button>`).join("")+`<span class="cnum">1 / ${keys.length}</span>`:"";
    if(th)th.replaceWith(dots);else car.after(dots)}
  /* the viewer is as tall as the scan on show, not as the tallest one */
  const fit=i=>{const s=car&&car.children[i],k=keys[i];if(!s||!k)return;const cap=Math.min(innerHeight*.58,560),h=Math.min(cap,car.clientWidth*IMG[k][1]/IMG[k][0]);if(h>40)car.style.height=h+"px"};
  if(car){[...car.querySelectorAll(".cpic img")].forEach((m,i)=>{m.width=IMG[keys[i]][0];m.height=IMG[keys[i]][1]});fit(0);CFIT=()=>{if(car.isConnected)fit(Math.round(car.scrollLeft/Math.max(1,car.clientWidth)))}}
  const side=v.querySelector(".cside");if(!side)return;
  const tabs=[];const cap=k=>IMG[k]&&IMG[k][3]||"";
  if(keys.length)tabs.push(["Caption",`<p class="cfind">${esc(cap(keys[0]))}</p>`]);
  const secs=[...side.querySelectorAll(".csec:not(.plain)")];
  secs.forEach(s=>{const h=s.querySelector("h2");const t=h?h.textContent:"";h&&h.closest("summary")?h.closest("summary").remove():h&&h.remove();
    let label=t==="Differential diagnosis"?"Differential":t==="From the ESR atlas"?"ESR atlas":t;
    if(t==="Good to know"){const items=[...s.querySelectorAll("li")].map(li=>li.textContent);tabs.push([label,`<ol class="clook">${items.map((x,i)=>`<li><span>${i+1}</span><div>${esc(x)}</div></li>`).join("")}</ol>`])}
    else tabs.push([label,s.innerHTML]);s.remove()});
  if(!tabs.length)return;
  {const k=tabs.findIndex(x=>x[0]==="Key facts");if(k>0)tabs.unshift(tabs.splice(k,1)[0])}
  const chips=`<div class="cchips">${(typeof condMods==="function"?condMods(c).filter(m=>m!=="Diagram").slice(0,3):[]).map(modChip).join("")}</div>`;
  if(car&&keys.length){const ln=document.createElement("p");ln.className="cinfo";ln.textContent=scanInfo(keys[0]);car.after(ln)}
  const box=document.createElement("div");box.className="ctabbox";
  box.innerHTML=`${chips}<div class="seg3 ctabs" role="group" aria-label="Condition details">${tabs.map(([l],i)=>`<button aria-pressed="${i===0}" data-ctab="${i}">${esc(l)}</button>`).join("")}</div>
   <div class="cpanes">${tabs.map(([l,h],i)=>`<div class="cpane" ${i?"hidden":""}>${h}</div>`).join("")}</div>`;
  side.prepend(box);
  if(car){let ci=0;car.addEventListener("scroll",()=>{const i=Math.round(car.scrollLeft/Math.max(1,car.clientWidth));if(i===ci)return;ci=i;
    fit(i);v.querySelectorAll(".cdots button").forEach((b,j)=>b.classList.toggle("on",j===i));const cn=v.querySelector(".cnum");if(cn)cn.textContent=`${i+1} / ${keys.length}`;const ln=v.querySelector(".cinfo");if(ln&&keys[i])ln.textContent=scanInfo(keys[i]);
    const f=v.querySelector(".cfind");if(f&&keys[i]){f.animate([{opacity:1},{opacity:0}],{duration:110}).onfinish=()=>{f.textContent=cap(keys[i]);f.animate([{opacity:0,transform:"translateY(4px)"},{opacity:1,transform:"none"}],{duration:260,easing:"cubic-bezier(.22,1,.36,1)"})}}},{passive:true})}};
EXTRA.cond=vCond;
document.addEventListener("click",e=>{const b=e.target.closest("[data-ctab]");if(!b)return;const box=b.closest(".ctabbox"),i=+b.dataset.ctab,panes=box.querySelectorAll(".cpane"),btns=box.querySelectorAll("[data-ctab]");
  const old=[...panes].findIndex(p=>!p.hidden);if(old===i)return;const wrap=box.querySelector(".cpanes"),h0=wrap.offsetHeight;
  btns.forEach((x,j)=>x.setAttribute("aria-pressed",String(j===i)));panes.forEach((p,j)=>p.hidden=j!==i);const h1=wrap.offsetHeight;
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches){wrap.animate([{height:h0+"px"},{height:h1+"px"}],{duration:380,easing:"cubic-bezier(.32,.72,0,1)"});
    panes[i].animate([{opacity:0,transform:`translateX(${i>old?24:-24}px)`},{opacity:1,transform:"none"}],{duration:380,easing:"cubic-bezier(.22,1,.36,1)"})}
  if(window.knobs)window.knobs()});
})();

/* ---------------- v13.3: region header and notes as the sample's numbered, collapsible sections ---------------- */
(function(){
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const OPEN={};   /* section id -> open, kept for this session */
const IOSE="cubic-bezier(.32,.72,0,1)",OUTE="cubic-bezier(.22,1,.36,1)";
function setOpen(sec,on,anim){const b=sec.querySelector(":scope>.secb"),h=sec.querySelector(":scope>header");if(!b)return;
  OPEN[sec.id]=on;sec.classList.toggle("open",on);h.setAttribute("aria-expanded",String(on));
  if(!anim||RM){b.hidden=!on;return}
  if(on){b.hidden=false;const H=b.scrollHeight;b.animate([{height:"0px",opacity:0},{height:H+"px",opacity:1}],{duration:520,easing:IOSE});
    [...b.children].slice(0,6).forEach((el,i)=>el.animate([{opacity:0,transform:"translateY(8px)"},{opacity:1,transform:"none"}],{duration:460,delay:70+i*45,easing:OUTE,fill:"backwards"}))}
  else{const H=b.scrollHeight;b.animate([{height:H+"px",opacity:1},{height:"0px",opacity:0}],{duration:380,easing:IOSE}).onfinish=()=>{if(!sec.classList.contains("open"))b.hidden=true}}}
window.openSection=id=>{const s=document.getElementById(id);if(s&&s.classList.contains("acc2")&&!s.classList.contains("open"))setOpen(s,true,false)};
const _vRegion13=vRegion;
vRegion=function(id,opt){_vRegion13.apply(this,arguments);const v=V(),r=RMAP[id];if(!r)return;
  /* header: blurb under the title, progress folded into the eyebrow */
  const rh=v.querySelector(".rhead"),rt=rh&&rh.querySelector(".rt"),ring=rh&&rh.querySelector("svg.ring");
  if(rt){const st=regionStats(r),eb=rt.querySelector(".eyebrow");if(eb)eb.textContent=`${r.g||""} · ${r.sections.length} sections · ${st.pct}%`;
    if(ring)ring.remove();const bl=v.querySelector(".rblurb");if(bl){bl.classList.add("rsub");rt.appendChild(bl)}
    else if(r.blurb&&!rt.querySelector(".rsub")){const p=document.createElement("p");p.className="lede rsub";p.textContent=r.blurb;rt.appendChild(p)}}
  if(RTAB!=="notes")return;
  const secs=[...v.querySelectorAll(".rbody>.sec")];if(!secs.length)return;
  const target=opt&&opt.sec;
  const firstUnread=(secs.find(s=>!ST.read[s.id])||secs[0]).id;
  const anyOpen=secs.some(s=>OPEN[s.id]);
  secs.forEach(sec=>{const h=sec.querySelector(":scope>header");if(!h)return;sec.classList.add("acc2");
    const b=document.createElement("div");b.className="secb";[...sec.children].filter(c=>c!==h).forEach(c=>b.appendChild(c));sec.appendChild(b);
    h.setAttribute("role","button");h.setAttribute("tabindex","0");
    if(!h.querySelector(".pm2")){const pm=document.createElement("span");pm.className="pm2";pm.setAttribute("aria-hidden","true");h.appendChild(pm)}
    const on=sec.id===target||(OPEN[sec.id]===true)||(!anyOpen&&!target&&sec.id===firstUnread);
    setOpen(sec,on,false)});
  /* tools row: open/close all beside text size; the section list itself is the contents */
  const tools=v.querySelector(".rtools");if(tools&&!tools.querySelector("[data-allsec]")){const bt=document.createElement("button");bt.className="linkbtn allsec";bt.setAttribute("data-allsec","");
    const sync=()=>{bt.textContent=secs.every(s=>s.classList.contains("open"))?"Close all sections":"Open all sections"};sync();tools.prepend(bt);
    bt.onclick=()=>{const all=secs.every(s=>s.classList.contains("open"));secs.forEach(s=>setOpen(s,!all,false));sync()}}};
document.addEventListener("click",e=>{const h=e.target.closest(".acc2>header");if(!h||e.target.closest("button,a,input,.star,b.lnk"))return;
  const sec=h.parentElement;setOpen(sec,!sec.classList.contains("open"),true);const bt=document.querySelector("[data-allsec]");
  if(bt){const all=[...document.querySelectorAll(".rbody>.acc2")].every(s=>s.classList.contains("open"));bt.textContent=all?"Close all sections":"Open all sections"}});
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches&&e.target.matches(".acc2>header")){e.preventDefault();e.target.click()}});
})();

/* ---------------- v13.4: long pages fold themselves — "show all" for long lists, collapsible blocks for long tables and checklists ---------------- */
(function(){
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const IOSE="cubic-bezier(.32,.72,0,1)",OUTE="cubic-bezier(.22,1,.36,1)";
const DOWN=`<svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 1.5l5 5 5-5"/></svg>`;
const OPENB={};   /* remembered open state of collapsible blocks, per session */

function growTo(box,h0,done){if(RM){done&&done();return}const h1=box.offsetHeight;if(h0===h1){done&&done();return}
  box.style.overflow="hidden";box.animate([{height:h0+"px"},{height:h1+"px"}],{duration:Math.min(620,300+Math.abs(h1-h0)*.25),easing:IOSE}).onfinish=()=>{box.style.overflow="";done&&done()}}

/* show the first n items; the rest behind a "Show all" control (or in steps for very long lists) */
function fold(box,items,n,noun,step,target){
  if(!box||box.dataset.fold||items.length<=n+2)return;box.dataset.fold="1";
  let shown=n;const total=items.length;
  if(target){const ti=items.findIndex(x=>x.id===target||x.querySelector&&x.querySelector("#"+CSS.escape(target)));if(ti>=n)shown=total}
  const btn=document.createElement("button");btn.className="morebtn";btn.type="button";
  const paint=()=>{items.forEach((x,i)=>{if(i<shown)x.removeAttribute("data-fo");else x.setAttribute("data-fo","")});
    const left=total-shown;btn.classList.toggle("open",left<=0);btn.setAttribute("aria-expanded",String(left<=0));
    btn.innerHTML=left>0?`<span>${step&&left>step?`Show ${step} more`:`Show all ${total} ${noun}`}</span><small>${left} more</small>${DOWN}`:`<span>Show fewer</span>${DOWN}`};
  paint();box.after(btn);
  btn.onclick=()=>{const h0=box.offsetHeight,was=shown;
    if(shown>=total){shown=n;paint();const r=box.getBoundingClientRect();growTo(box,h0);if(r.top<0)box.scrollIntoView({block:"start",behavior:RM?"auto":"smooth"});return}
    shown=step?Math.min(total,shown+step):total;paint();
    growTo(box,h0);if(!RM)items.slice(was,Math.min(shown,was+12)).forEach((x,i)=>x.animate([{opacity:0,transform:"translateY(10px)"},{opacity:1,transform:"none"}],{duration:420,delay:60+i*35,easing:OUTE,fill:"backwards"}))}}

/* collapsible blocks: a header row that opens and closes its body */
function collapsible(blocks,headOf,opts){
  blocks.forEach((b,i)=>{if(b.dataset.coll)return;b.dataset.coll="1";const h=headOf(b);if(!h)return;
    const key=(opts.key||"")+"|"+(b.id||i);
    const body=document.createElement("div");body.className="cbody";[...b.children].filter(c=>c!==h).forEach(c=>body.appendChild(c));b.appendChild(body);
    b.classList.add("coll");h.classList.add("chead");h.setAttribute("role","button");h.setAttribute("tabindex","0");
    if(!h.querySelector(".pm2")){const pm=document.createElement("span");pm.className="pm2";pm.setAttribute("aria-hidden","true");h.appendChild(pm)}
    if(opts.meta){const m=opts.meta(b);if(m&&!h.querySelector(".cmeta")){const s=document.createElement("small");s.className="cmeta";s.textContent=m;h.insertBefore(s,h.querySelector(".star,.pm2"))}}
    /* a closed table that holds picture icons shows one icon on its header */
    const ai=[...body.querySelectorAll("td .arpi,th .arpi")];if(ai.length&&!h.querySelector(".arpi")){const c=ai[0].cloneNode(true);c.dataset.arpi=ai.map(x=>x.dataset.arpi).join(",");c.setAttribute("aria-label","Show the pictures of this table");h.insertBefore(c,h.querySelector(".cmeta,.star,.pm2"))}
    const on=OPENB[key]!=null?OPENB[key]:(opts.target&&b.id===opts.target)||(opts.openFirst&&i===0);
    set(b,on,false);b._key=key})}
function set(b,on,anim){const body=b.querySelector(":scope>.cbody"),h=b.querySelector(":scope>.chead");if(!body)return;
  b.classList.toggle("open",on);h&&h.setAttribute("aria-expanded",String(on));if(b._key)OPENB[b._key]=on;
  if(!anim||RM){body.hidden=!on;return}
  if(on){body.hidden=false;const H=body.scrollHeight;body.animate([{height:"0px",opacity:0},{height:H+"px",opacity:1}],{duration:480,easing:IOSE})}
  else{const H=body.scrollHeight;body.animate([{height:H+"px",opacity:1},{height:"0px",opacity:0}],{duration:340,easing:IOSE}).onfinish=()=>{if(!b.classList.contains("open"))body.hidden=true}}}
document.addEventListener("click",e=>{const h=e.target.closest(".coll>.chead");if(!h||e.target.closest("button:not(.chead),a,input,.star"))return;const b=h.parentElement;set(b,!b.classList.contains("open"),true)});
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches&&e.target.matches(".coll>.chead")){e.preventDefault();e.target.click()}});
window.openBlock=id=>{const b=document.getElementById(id);if(b&&b.classList.contains("coll")&&!b.classList.contains("open"))set(b,true,false)};

/* group runs of loose result rows so they can fold together */
function groupRuns(scope,sel){const runs=[];let run=null;[...scope.children].forEach(c=>{if(c.matches(sel)){if(!run){run=document.createElement("div");run.className="resrun";c.before(run);runs.push(run)}run.appendChild(c)}else run=null});return runs}

let TGT=null;  /* section to open after a jump, e.g. a table from search */
const _go11=go;go=function(v,opt){TGT=opt&&opt.sec||null;return _go11.apply(this,arguments)};

function apply(){const v=$("#view");if(!v)return;const base=(cur||"").split(":")[0];
  /* tables: every table a collapsible block, the jump list is no longer needed */
  const tbls=[...v.querySelectorAll("section.tbl")];
  if(tbls.length>1){collapsible(tbls,b=>b.querySelector(":scope>header"),{key:cur,openFirst:tbls.length<=2,target:TGT,meta:b=>{const n=b.querySelectorAll("tbody tr").length;return n?`${n} rows`:""}});
    const j=v.querySelector("nav.jump");if(j)j.remove();
    if(tbls.length>12&&!v.querySelector(".tblrun"))groupRuns(tbls[0].parentElement,"section.tbl").forEach(r=>{r.classList.add("tblrun");fold(r,[...r.children],10,"tables",0,TGT)})}
  if(TGT&&document.getElementById(TGT))window.openBlock(TGT);
  /* how-to checklists: one open at a time to start with */
  if(base==="howto"){const cs=[...v.querySelectorAll("section.card.csec")];if(cs.length>2)collapsible(cs,b=>{let h=b.querySelector(":scope>h2");if(h&&!h.closest(".chhead")){const w=document.createElement("div");w.className="chhd";h.before(w);w.appendChild(h);return w}return b.querySelector(":scope>.chhd")},{key:cur,openFirst:true})}
  /* long lists and grids */
  v.querySelectorAll(".mnems").forEach(b=>fold(b,[...b.children],6,"mnemonics"));
  v.querySelectorAll(".decks").forEach(b=>fold(b,[...b.querySelectorAll(":scope>.deckrow")],6,base==="order"?"sequences":"regions"));
  v.querySelectorAll(".trlist").forEach(b=>fold(b,[...b.querySelectorAll(":scope>.trcard")],4,"courses"));
  v.querySelectorAll(".gallery").forEach(b=>fold(b,[...b.querySelectorAll(":scope>.fig")],12,"figures",24));
  v.querySelectorAll(".rbody .figs:not(.carousel)").forEach(b=>fold(b,[...b.querySelectorAll(":scope>.fig")],8,"figures",16));
  v.querySelectorAll(".rbody .cgrid, #hublist .cgrid").forEach(b=>fold(b,[...b.querySelectorAll(":scope>.ccard")],6,"conditions",12));
  v.querySelectorAll(".serlist").forEach(b=>fold(b,[...b.querySelectorAll(":scope>.sercard")],4,"series"));
  if(base==="mistakes")groupRuns(v,"details.mist").forEach(r=>fold(r,[...r.children],5,"items"));
  const res=v.querySelector("#results");if(res){res.querySelectorAll(".cgrid").forEach(b=>fold(b,[...b.querySelectorAll(":scope>.ccard")],4,"conditions",12));groupRuns(res,".res").forEach(r=>fold(r,[...r.children],5,"results"));res.querySelectorAll(".figs").forEach(b=>fold(b,[...b.querySelectorAll(":scope>.fig")],6,"figures"))}
  if(base==="saved")groupRuns(v,".res").forEach(r=>fold(r,[...r.children],6,"items"));
}
/* figure links being added in the background change nothing that needs folding */
const linkOnly=recs=>recs.every(r=>r.type==="childList"&&[...r.addedNodes].every(n=>n.nodeType===3||(n.nodeType===1&&n.classList.contains("lnk")))&&[...r.removedNodes].every(n=>n.nodeType===3));
let q=0;new MutationObserver(recs=>{if(q||linkOnly(recs))return;q=requestAnimationFrame(()=>{q=0;apply()})}).observe($("#view"),{childList:true,subtree:true});
window.foldNow=apply;
})();

/* v14.1: label drills for the scanned figures were rebuilt, so old "missed label" indices for those figures no longer match */
(function(){const _MS=MS;MS=function(){const m=_MS();if((ST.occv||0)<2){for(const k in m.d)if(!/^g\d/.test(k))delete m.d[k];ST.occv=2;try{save()}catch(e){globalThis.logErr?.(e)}}
  /* v16.2: label covers on these figures were rebuilt, so their saved missed-label positions no longer match */
  if((ST.occv||0)<3){const RB=["e002","e003","e004","e005","e006","e007","e008","e009","e010","e011","e012","e013","e014","e015","e016","e017","e018","e019","e020","e021","e022","e023","e024","e025","e026","e027","e028","e029","e030","e031","e032","e033","e034","e035","e036","e037","e038","e039","e040","e041","e042","e043","e044","e045","e046","e047","e048","e049","e050","e051","e052","e053","e054","e055","e056","e057","e058","e059","e060","e061","e062","e063","e064","e065","e066","e067","e068","e069","e070","e071","e072","e073","e074","e075","e076","e077","g506_3"];RB.forEach(k=>{delete m.d[k]});ST.occv=3;try{save()}catch(e){globalThis.logErr?.(e)}}return m};try{MS()}catch(e){globalThis.logErr?.(e)}})();

/* ---------------- v14.2: expand a table to a full-screen reader ---------------- */
(function(){
const EXP='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>';
const X='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const RMQ=matchMedia("(prefers-reduced-motion: reduce)");
const EASE="cubic-bezier(.2,.8,.2,1)";

/* clinical article tables (a .clh3 title followed by .cltw) get the same section.tbl frame, so they expand too */
function wrapClinical(root){(root||document).querySelectorAll(".cltw,.artw").forEach(w=>{if(w.closest("section.tbl")||!w.querySelector("table"))return;
  const cap=w.querySelector("caption"),h=w.previousElementSibling,isH=h&&h.classList.contains("clh3");
  const sec=document.createElement("section");sec.className="tbl cltbl"+(cap?" arcap":"");const hd=document.createElement("header"),h3=document.createElement("h3");
  h3.className="clh3";h3.textContent=cap?cap.textContent.trim():isH?h.textContent:"Table";hd.appendChild(h3);
  if(!cap&&isH)h.replaceWith(sec);else w.before(sec);sec.append(hd,w)})}
/* add an Expand button to every table header */
function arm(root){wrapClinical(root);(root||document).querySelectorAll("section.tbl").forEach(s=>{
  if(s.dataset.tx)return;const h=s.querySelector(":scope>header");if(!h||!s.querySelector("table"))return;s.dataset.tx="1";
  const b=document.createElement("button");b.className="texp";b.type="button";b.setAttribute("aria-label","Expand table");b.title="Expand table";b.innerHTML=EXP;
  const before=h.querySelector(".cmeta,.star,.pm2");h.insertBefore(b,before||null)})}
const mo=new MutationObserver(()=>arm());
function start(){const v=document.getElementById("view")||document.body;arm(v);mo.observe(v,{childList:true,subtree:true})}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();

let OPEN=null;
function open(sec){
  if(OPEN)return;const tbl=sec.querySelector("table");if(!tbl)return;
  const title=(sec.querySelector("header h3")||{}).textContent||"Table";
  const note=sec.querySelector(".tnote");
  const bg=document.createElement("div");bg.className="modal tfull";bg.setAttribute("role","dialog");bg.setAttribute("aria-modal","true");bg.setAttribute("aria-label",title);
  bg.innerHTML=`<div class="tfpanel"><header class="tfhead"><div class="tftitle"><span class="eyebrow">Table</span><h2>${esc(title)}</h2></div>
    <div class="tfctl" role="group" aria-label="Table size"><button type="button" data-tfm="width" aria-pressed="true">Fit width</button><button type="button" data-tfm="all" aria-pressed="false">Whole table</button><button type="button" data-tfm="real" aria-pressed="false">100%</button></div>
    <button type="button" class="tfclose" aria-label="Close">${X}</button></header>
    <div class="tfbody"><div class="tfsize"><div class="tfinner"></div></div>${note?`<p class="tfnote">${esc(note.textContent)}</p>`:""}</div></div>`;
  const t2=tbl.cloneNode(true);t2.removeAttribute("id");bg.querySelector(".tfinner").appendChild(t2);
  document.body.appendChild(bg);document.body.style.overflow="hidden";OPEN={bg,mode:"width",ret:sec.querySelector(".texp")};
  try{pushH()}catch(e){globalThis.logErr?.(e)}
  layout();
  if(!RMQ.matches){bg.animate([{opacity:0},{opacity:1}],{duration:260,easing:"ease-out"});
    bg.querySelector(".tfpanel").animate([{opacity:0,transform:"translateY(18px) scale(.97)"},{opacity:1,transform:"none"}],{duration:420,easing:EASE})}
  const pn=bg.querySelector(".tfpanel");pn.tabIndex=-1;pn.focus({preventScroll:true});
  /* removed by the back button (smartBack) */
  const watch=new MutationObserver(()=>{if(!bg.isConnected){watch.disconnect();if(OPEN&&OPEN.bg===bg){const r=OPEN.ret;OPEN=null;document.body.style.overflow="";r&&r.focus({preventScroll:true})}}});
  watch.observe(document.body,{childList:true})}

function close(){if(!OPEN)return;const {bg,ret}=OPEN;OPEN=null;try{popSilently()}catch(e){globalThis.logErr?.(e)}
  const done=()=>{bg.remove();document.body.style.overflow="";ret&&ret.focus({preventScroll:true})};
  if(RMQ.matches)return done();
  bg.querySelector(".tfpanel").animate([{opacity:1,transform:"none"},{opacity:0,transform:"translateY(12px) scale(.98)"}],{duration:220,easing:"ease-in",fill:"forwards"});
  bg.animate([{opacity:1},{opacity:0}],{duration:240,easing:"ease-in",fill:"forwards"}).onfinish=done}

/* size the table: natural reading width, then scale to the chosen fit */
function layout(){if(!OPEN)return;const {bg,mode}=OPEN;const body=bg.querySelector(".tfbody"),size=bg.querySelector(".tfsize"),inner=bg.querySelector(".tfinner"),t=inner.querySelector("table");
  inner.style.transform="";inner.style.width="";size.style.width="";size.style.height="";
  const cs=getComputedStyle(body),availW=body.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-1,availH=body.clientHeight-(bg.querySelector(".tfnote")?.offsetHeight||0)-12;
  t.style.width="max-content";const natural=t.offsetWidth;
  const cols=(t.rows[0]||{cells:[]}).cells.length||1;
  const readW=Math.max(availW,Math.min(natural,Math.max(560,cols*210)));
  t.style.width=readW+"px";inner.style.width=Math.max(readW,t.offsetWidth)+"px";
  const w=inner.offsetWidth,h=inner.offsetHeight;let s=1;
  if(mode==="width")s=Math.min(1,availW/w);
  else if(mode==="all")s=Math.min(1,availW/w,availH/h);
  inner.style.transform=s<1?`scale(${s})`:"";size.style.width=(w*s)+"px";size.style.height=(h*s)+"px";
  size.classList.toggle("center",mode==="all");bg.classList.toggle("scaled",s<1);
  bg.querySelectorAll("[data-tfm]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.tfm===mode)))}

document.addEventListener("click",e=>{
  const x=e.target.closest(".texp");if(x){e.preventDefault();e.stopPropagation();open(x.closest("section.tbl"));return}
  if(!OPEN)return;
  if(e.target.closest(".tfclose")){close();return}
  const m=e.target.closest("[data-tfm]");if(m){OPEN.mode=m.dataset.tfm;layout();
    if(!RMQ.matches)OPEN.bg.querySelector(".tfinner").animate([{opacity:.4},{opacity:1}],{duration:260,easing:"ease-out"});return}
  if(e.target===OPEN.bg)close()},true);
document.addEventListener("keydown",e=>{if(!OPEN)return;if(e.key==="Escape"){e.preventDefault();e.stopPropagation();close()}
  if(e.key==="Tab"){const f=[...OPEN.bg.querySelectorAll("button")];const i=f.indexOf(document.activeElement);
    if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}}},true);
addEventListener("resize",()=>{if(OPEN)requestAnimationFrame(layout)});
window.openTableReader=open;
})();


/* ---------------- BOOT ---------------- */
(function(){const h=(location.hash||"").slice(1);window._h0=h;
go(h==="spot"?"imaging":["home","atlas","study","more","imaging","facemap","figures","cards","drill","tables","quiz","search","saved","tracer","order","mistakes"].includes(h)?h:/^(tracer|order|series|cond|howto)-/.test(h)?h.replace("-",":"):RMAP[h]?"region:"+h:"home")})();

const BONES=BONES0;

/* ===== v16 BENCH EXAM AND MORE TESTS ===== */
Object.assign(TABOF,{practical:"study",lab:"study",sources:"more"});
const LAB={r:"all",n:10,secs:60,mins:15,s:null};
const LABMODES=[["mock","Mock exam","Timed MCQs, answers hidden until the end"],["tf","True or false","Judge a proposed answer"],["type","Type the answer","Recall without options, then mark yourself"],["match","Match-up","Pair items from the app's tables"]];
const labIn=(r,x)=>r==="all"||(r==="bones"?BONES.includes(x):x===r);
const labName=r=>r==="all"?"All regions":r==="bones"?"All bones":RMAP[r].name;
const labPlain=s=>String(s==null?"":s).replace(/\*\*/g,"");
const labRow=(a,t,m)=>`<button class="lrow" ${a}><span class="lt"><span>${t}</span>${m?`<small>${m}</small>`:""}</span>${ic("chev",18)}</button>`;
const CRS=`<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
const labHead=(i,n,end)=>`<div class="qhead"><button class="back" data-labend="${end}" aria-label="End">${CRS}</button><div class="qbar2"><i style="width:${100*i/n}%"></i></div><span class="qcount">${i+1} / ${n}</span></div>`;
function labResult(eb,s,n,sub){const pct=n?s/n:0,C=2*Math.PI*52;return `<div class="hero qresult"><span class="eyebrow">${esc(eb)}</span><svg class="qring" width="160" height="160" viewBox="0 0 120 120" role="img" aria-label="${s} of ${n}"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--soft)" stroke-width="9"/><circle class="qarc" cx="60" cy="60" r="52" fill="none" stroke="var(--accent)" stroke-width="9" stroke-linecap="round" transform="rotate(-90 60 60)" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-pct)}" style="--c:${C}"/><text x="60" y="60" text-anchor="middle" class="qnum">${s}</text><text x="60" y="80" text-anchor="middle" class="qof">of ${n}</text></svg><h1>${pct>=.8?"Excellent work":pct>=.5?"Good progress":"Worth another pass"}</h1><p class="lede">${sub}</p></div>`}
const labSel=()=>`<select class="select" id="labreg" aria-label="Topic"><option value="all">All regions</option><option value="bones">All bones</option>${REGIONS.map(r=>`<option value="${r.id}">${esc(r.name)}</option>`).join("")}</select>`;
function labTableRows(r){const out=[];TABLES.forEach(t=>{if(!t.regions.some(x=>labIn(r,x)))return;const w=(t.head||[]).length;for(let j=1;j<w;j++){const seen=new Set(),seenR=new Set(),rows=[];(t.rows||[]).forEach(row=>{if(!Array.isArray(row))return;const a=labPlain(row[0]).trim(),b=labPlain(row[j]).trim();if(!a||!b||a.length>60||b.length>90||seen.has(a)||seenR.has(b)||b==="Not applicable")return;seen.add(a);seenR.add(b);rows.push([a,b])});if(rows.length>=4)out.push({title:t.title,a:t.head[0],b:t.head[j],rows})}});return out}
function benchPool(r){return BENCH.filter(b=>labIn(r,b.r))}
function benchWeak(){const h=(ST.lab&&ST.lab.st)||{};return BENCH.filter(b=>h[b.id]&&h[b.id].s<h[b.id].n)}
function stopLab(){if(LAB.tick){clearInterval(LAB.tick);LAB.tick=null}}
function startTick(fn){stopLab();LAB.tick=setInterval(()=>{if(!document.getElementById("labtime")){stopLab();return}fn()},1000)}
const fmtT=s=>Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
function saveLabQuiz(r,by,s,n){ST.quiz.push({r,s,n,t:Date.now(),by});ST.quiz=ST.quiz.slice(-300);studied();save()}

function vPractical(){stopLab();const h=(ST.lab&&ST.lab.st)||{},done=BENCH.filter(b=>h[b.id]).length,weak=benchWeak().length;
 V().innerHTML=`${studySwitch("practical")}<div class="hero"><span class="eyebrow">Practical anatomy</span><h1>Bench exam</h1><p class="lede">One pinned structure at a time, against the clock.</p></div>
 <section class="card"><div class="labset"><label>Topic <select class="select" id="benchreg"><option value="bones">All bones</option>${BONES.map(id=>`<option value="${id}">${esc(RMAP[id].name)}</option>`).join("")}</select></label>
 <label>Stations <select class="select" id="benchn">${[5,10,20,BENCH.length].map(n=>`<option value="${n}" ${n===LAB.n?"selected":""}>${n===BENCH.length?"All":n}</option>`).join("")}</select></label>
 <label>Seconds each <select class="select" id="benchs">${[30,60,90,120].map(n=>`<option value="${n}" ${n===LAB.secs?"selected":""}>${n}</option>`).join("")}</select></label></div>
 <button class="btn primary wide" data-labstart="stations">Start stations</button></section>
 <section><h2 class="lh">Revise<small>${done}/${BENCH.length} tried</small></h2><div class="llist">${weak?labRow("data-labweak",`Redo weak stations`,`${weak} with missed points`):""}${labRow("data-bonedrill","Label drill on the bones",`${DRILLKEYS.filter(k=>BONES.includes(FIG[k][3])).length} figures`)}${BONES.map(id=>{const r=RMAP[id],st=regionStats(r);return labRow(`data-go="region:${id}"`,esc(r.name),`${st.read}/${st.secs} read · ${BENCH.filter(b=>b.r===id).length} stations`)}).join("")}</div></section>`}

function vLab(mode){stopLab();const s=LAB.s&&LAB.s.mode===mode?LAB.s:null;if(mode==="stations")return s?drawStation():go("practical");if(!mode||!LABMODES.some(m=>m[0]===mode))return vLabHub();
 if(!s)return vLabSetup(mode);({mock:drawMock,tf:drawTF,type:drawType,match:drawMatch})[mode]()}
function vLabHub(){V().innerHTML=`${studySwitch("lab")}<div class="hero"><span class="eyebrow">Study</span><h1>More tests</h1><p class="lede">Other ways to test everything in the app. Results feed your weakest-area tracker and mistakes.</p></div><div class="llist">${LABMODES.map(([m,t,s])=>labRow(`data-go="lab:${m}"`,t,s)).join("")}</div>`}
function vLabSetup(mode){const m=LABMODES.find(x=>x[0]===mode);const count=mode==="match"?[3,5,8]:mode==="mock"?[10,20,40,60]:[10,20,30];if(!count.includes(LAB.n))LAB.n=count[0];
 V().innerHTML=`<div class="hero"><span class="eyebrow">More tests</span><h1>${m[1]}</h1><p class="lede">${m[2]}.</p></div><section class="card"><div class="labset"><label>Topic ${labSel()}</label><label>${mode==="match"?"Rounds":"Questions"} <select class="select" id="labn">${count.map(n=>`<option value="${n}" ${n===LAB.n?"selected":""}>${n}</option>`).join("")}</select></label>${mode==="mock"?`<label>Minutes <select class="select" id="labm">${[5,10,15,30,45,60].map(n=>`<option value="${n}" ${n===LAB.mins?"selected":""}>${n}</option>`).join("")}</select></label>`:""}</div><button class="btn primary wide" data-labstart="${mode}">Start</button></section>`;
 $("#labreg").value=LAB.r}

function startLab(mode,pool){const rs=$("#labreg")||$("#benchreg");if(rs)LAB.r=rs.value;const ns=$("#labn")||$("#benchn");if(ns)LAB.n=+ns.value;const ss=$("#benchs");if(ss)LAB.secs=+ss.value;const ms=$("#labm");if(ms)LAB.mins=+ms.value;const r=LAB.r,n=LAB.n;let s=null;
 if(mode==="stations"){const q=shuffle(pool||benchPool(r)).slice(0,pool?999:n);s={q,i:0,left:LAB.secs,show:false,ticks:{},score:0,max:0,res:[]}}
 if(mode==="mock"){const q=shuffle(QUIZ.filter(x=>labIn(r,x.r))).slice(0,n).map(x=>({...x,order:shuffle(x.o.map((_,i)=>i))}));s={q,i:0,ans:[],left:LAB.mins*60}}
 if(mode==="tf"){const q=shuffle(QUIZ.filter(x=>labIn(r,x.r))).slice(0,n).map(x=>{const t=Math.random()<.5;let k=x.c;if(!t){const w=x.o.map((_,i)=>i).filter(i=>i!==x.c);k=w[Math.floor(Math.random()*w.length)]}return{...x,prop:k,truth:t}});s={q,i:0,a:null,score:0,by:{}}}
 if(mode==="type"){const q=shuffle(CARDS.filter(x=>labIn(r,x.r))).slice(0,n);s={q,i:0,txt:"",shown:false,score:0}}
 if(mode==="match"){const t=shuffle(labTableRows(r)).slice(0,n);if(!t.length)return toast("No tables to match in this topic");s={q:t,i:0,sel:null,done:new Set(),miss:0,tot:0};loadMatch(s)}
 if(!s.q||!s.q.length)return toast("Nothing to test in this topic yet");s.mode=mode;s.r=r;LAB.s=s;go("lab:"+mode)}

function pinFig(b,open){if(!b.fig)return "";const i=b.label?(OCCT[b.fig]||[]).indexOf(b.label):-1,ms=b.label?(OCC[b.fig]||[]):[];
 const masks=ms.map((g,j)=>g.map(m=>{const pin=j===i;return (open&&!pin)?"":`<span class="labmask ${pin?"pin":""} ${open?"open":""}" style="left:${m[0]*100}%;top:${m[1]*100}%;width:${m[2]*100}%;height:${m[3]*100}%"></span>`}).join("")).join("");
 return `<div class="labfig"><img src="${figSrc(b.fig)}" alt="Figure with the labels covered">${masks}</div>${open?`<p class="sync">${esc(FIG[b.fig][0])}. ${esc(figCite(b.fig))}. <button class="linkbtn" data-fig="${b.fig}">Open full figure</button></p>`:""}`}
function drawStation(){const s=LAB.s,b=s.q[s.i];
 if(!b){V().innerHTML=`${labResult("Stations · "+labName(s.r),s.score,s.max,"Marking points you gave.")}${s.res.filter(x=>x.s<x.n).map(x=>`<div class="labrev"><p class="qtext">${esc(x.b.ask)}</p><p>${x.b.pts.map(esc).join("<br>")}</p><button class="linkbtn" data-go="region:${x.b.r}">Open the notes</button></div>`).join("")}<div class="qfoot2"><button class="btn primary wide" data-go="practical">Back to bench exam</button></div>`;return}
 V().innerHTML=`${labHead(s.i,s.q.length,"practical")}<div class="qstage"><div class="labmeta"><span class="eyebrow">${esc(RMAP[b.r].name)}</span>${s.show?"":`<span class="labtime" id="labtime">${fmtT(s.left)}</span>`}</div><p class="qtext">${esc(b.ask)}</p>${pinFig(b,s.show)}${s.show?`<div class="labpoints">${b.pts.map((p,i)=>`<label class="labpoint"><input type="checkbox" data-labtick="${i}" ${s.ticks[i]?"checked":""}><span>${esc(p)}</span></label>`).join("")}</div>`:""}</div><div class="qfoot2">${s.show?`<button class="btn primary wide" data-labnext>Next station</button>`:`<button class="btn primary wide" data-labshow>Reveal the answer</button>`}</div>`;
 if(!s.show)startTick(()=>{s.left--;const t=$("#labtime");if(!t)return;t.textContent=fmtT(Math.max(0,s.left));t.classList.toggle("low",s.left<=10);if(s.left<=0){s.show=true;toast("Time's up");drawStation()}})}
function finishMock(){const s=LAB.s;stopLab();if(s.saved)return;s.saved=1;const by={},m=MS();let c=0;s.q.forEach((q,i)=>{by[q.r]=by[q.r]||[0,0];by[q.r][1]++;if(s.ans[i]===q.c){c++;by[q.r][0]++;delete m.q[q.id]}else m.q[q.id]={t:Date.now(),n:((m.q[q.id]||{}).n||0)+1}});s.c=c;s.by=by;saveLabQuiz(s.r,by,c,s.q.length)}
function drawMock(){const s=LAB.s;if(s.saved){const wrong=s.q.map((q,i)=>[q,s.ans[i]]).filter(([q,a])=>a!==q.c);
  V().innerHTML=`${labResult("Mock exam · "+labName(s.r),s.c,s.q.length,`${Math.round(100*s.c/s.q.length)}% correct. Missed questions go to your mistakes list.`)}${wrong.map(([q,a])=>`<div class="labrev"><span class="eyebrow">${esc(RMAP[q.r].name)}</span><p class="qtext">${q.d?`<span class="qdiff d-${q.d}">${q.d==="H"?"Hard":"Medium"}</span>`:""}${esc(q.q)}</p><p>Your answer: ${a==null?"not answered":esc(q.o[a])}<br><b>Correct: ${esc(q.o[q.c])}</b></p><p>${esc(q.x)}</p></div>`).join("")}<div class="qfoot2"><button class="btn primary wide" data-go="lab:mock" data-labreset>New mock exam</button></div>`;return}
 const q=s.q[s.i],ans=s.ans.filter(x=>x!=null).length;V().innerHTML=`${labHead(s.i,s.q.length,"lab")}<div class="qstage"><div class="labmeta"><span class="eyebrow">${esc(RMAP[q.r].name)}</span><span class="labtime" id="labtime">${fmtT(s.left)}</span></div><p class="qtext">${q.d?`<span class="qdiff d-${q.d}">${q.d==="H"?"Hard":"Medium"}</span>`:""}${esc(q.q)}</p><div class="qopts">${q.order.map((k,j)=>`<button class="qopt ${s.ans[s.i]===k?"chosen":""}" data-labmock="${k}"><span class="ql">${"ABCDEF"[j]}</span><span class="qo">${esc(q.o[k])}</span></button>`).join("")}</div><div class="labnav">${s.q.map((_,i)=>`<button data-labgoto="${i}" class="${i===s.i?"on":""} ${s.ans[i]!=null?"done":""}">${i+1}</button>`).join("")}</div></div><div class="qfoot2">${s.i+1<s.q.length?`<button class="btn primary wide" data-labgoto="${s.i+1}">Next</button>`:""}<button class="btn wide" data-labfinish>Finish (${ans}/${s.q.length} answered)</button></div>`;
 startTick(()=>{s.left--;const t=$("#labtime");if(!t)return;t.textContent=fmtT(Math.max(0,s.left));t.classList.toggle("low",s.left<=60);if(s.left<=0){toast("Time's up");finishMock();drawMock()}})}
function drawTF(){const s=LAB.s,q=s.q[s.i];if(!q){if(!s.saved){s.saved=1;saveLabQuiz(s.r,s.by,s.score,s.q.length)}V().innerHTML=`${labResult("True or false · "+labName(s.r),s.score,s.q.length,`${Math.round(100*s.score/s.q.length)}% correct.`)}<div class="qfoot2"><button class="btn primary wide" data-go="lab:tf" data-labreset>Go again</button></div>`;return}
 V().innerHTML=`${labHead(s.i,s.q.length,"lab")}<div class="qstage"><span class="eyebrow">${esc(RMAP[q.r].name)}${s.score?` · <span class="qscore">${s.score} correct</span>`:""}</span><p class="qtext">${q.d?`<span class="qdiff d-${q.d}">${q.d==="H"?"Hard":"Medium"}</span>`:""}${esc(q.q)}</p><div class="labprop">${esc(q.o[q.prop])}</div>${s.a==null?`<div class="labtf"><button class="btn primary" data-labtf="1">Correct</button><button class="btn" data-labtf="0">Incorrect</button></div>`:`<div class="qexp"><span class="verdict ${s.a===q.truth?"good":"poor"}">${s.a===q.truth?"Correct":"Not quite"}</span><p>The answer is <b>${esc(q.o[q.c])}</b>. ${esc(q.x)}</p></div>`}</div>${s.a==null?"":`<div class="qfoot2"><button class="btn primary wide" data-labtfn>${s.i+1<s.q.length?"Continue":"See results"}</button></div>`}`}
const LABSTOP=new Set("the and with from that this into which what near about their through most usually also then each only for are its not".split(" "));
function keyHits(ans,typed){const toks=[...new Set(normT(ans).split(" ").filter(w=>w.length>2&&!LABSTOP.has(w)))],t=new Set(normT(typed).split(" "));return{tot:toks.length,hit:toks.filter(w=>t.has(w)).length}}
function drawType(){const s=LAB.s,c=s.q[s.i];if(!c){V().innerHTML=`${labResult("Type the answer · "+labName(s.r),s.score,s.q.length,"Marked by you. Missed cards go to your mistakes list.")}<div class="qfoot2"><button class="btn primary wide" data-go="lab:type" data-labreset>Go again</button></div>`;return}
 const k=s.shown?keyHits(c.a,s.txt):null;V().innerHTML=`${labHead(s.i,s.q.length,"lab")}<div class="qstage"><span class="eyebrow">${esc(RMAP[c.r].name)}</span><p class="qtext">${esc(c.q)}</p>${s.shown?`<p>${s.txt?esc(s.txt):"No answer typed"}</p><div class="qexp"><span class="verdict good">Card answer</span><p>${esc(c.a)}</p>${k.tot?`<p class="sync">${k.hit} of ${k.tot} key words matched. Mark it yourself.</p>`:""}</div><div class="rate2"><button class="again" data-labself="0">Missed it</button><button class="easy" data-labself="1">Got it</button></div>`:`<textarea class="labans" id="labans" aria-label="Your answer" placeholder="Type your answer">${esc(s.txt)}</textarea>`}</div>${s.shown?"":`<div class="qfoot2"><button class="btn primary wide" data-labreveal>Check</button></div>`}`}
function loadMatch(s){const t=s.q[s.i];if(!t)return;const rows=shuffle(t.rows).slice(0,5);s.rows=rows;s.left=shuffle(rows.map((_,i)=>i));s.right=shuffle(rows.map((_,i)=>i));s.done=new Set();s.sel=null;s.err=null}
function drawMatch(){const s=LAB.s,t=s.q[s.i];if(!t){V().innerHTML=`${labResult("Match-up · "+labName(s.r),s.tot,s.tot+s.miss,`${s.tot} pairs with ${s.miss} wrong tap${s.miss===1?"":"s"}.`)}<div class="qfoot2"><button class="btn primary wide" data-go="lab:match" data-labreset>Go again</button></div>`;return}
 V().innerHTML=`${labHead(s.i,s.q.length,"lab")}<div class="qstage"><span class="eyebrow">${esc(t.a)} and ${esc(t.b)}</span><p class="qtext">${esc(t.title)}</p><div class="labmatch"><div>${s.left.map(i=>`<button class="labm ${s.done.has(i)?"ok":""} ${s.sel===i?"sel":""}" data-labl="${i}" ${s.done.has(i)?"disabled":""}>${esc(s.rows[i][0])}</button>`).join("")}</div><div>${s.right.map(i=>`<button class="labm ${s.done.has(i)?"ok":""} ${s.err===i?"no":""}" data-labr="${i}" ${s.done.has(i)?"disabled":""}>${esc(s.rows[i][1])}</button>`).join("")}</div></div></div>${s.done.size===s.rows.length?`<div class="qfoot2"><button class="btn primary wide" data-labmn>${s.i+1<s.q.length?"Next round":"See results"}</button></div>`:""}`}
function vSources(){const cnt=s=>ALLFIGS.filter(k=>FIG[k][1]===s).length;V().innerHTML=`<div class="hero"><span class="eyebrow">More</span><h1>Sources</h1><p class="lede">The books and handouts behind the figures. Tap one to browse its figures. Imaging has its own sources, shown on each scan.</p></div><div class="llist">${Object.keys(SRC).filter(s=>cnt(s)).map(s=>labRow(`data-srcgo="${s}"`,esc(SRC[s]),`${cnt(s)} figures`)).join("")}</div>`}

document.addEventListener("click",e=>{if(e.target.closest("[data-labreset]")){stopLab();LAB.s=null}},true);
document.addEventListener("click",e=>{const T=x=>e.target.closest(x),s=LAB.s;let b;
 if(b=T("[data-srcgo]")){FIGSRC=b.dataset.srcgo;FIGF="all";go("figures");return}
 if(b=T("[data-bench]")){e.preventDefault();LAB.r=b.dataset.bench;LAB.n=BENCH.length;startLab("stations",benchPool(LAB.r));return}
 if(b=T("[data-labstart]")){e.preventDefault();startLab(b.dataset.labstart);return}
 if(T("[data-labweak]")){LAB.r="bones";startLab("stations",benchWeak());return}
 if(T("[data-bonedrill]")){const ks=shuffle(DRILLKEYS.filter(k=>BONES.includes(FIG[k][3]))).slice(0,6);if(!ks.length)return;DR={r:"all",q:ks,i:0};loadFig();go("drill");return}
 if(b=T("[data-labend]")){stopLab();LAB.s=null;go(b.dataset.labend);return}
 if(!s)return;
 if(T("[data-labshow]")){s.show=true;stopLab();drawStation();return}
 if(b=T("[data-labtick]")){s.ticks[+b.dataset.labtick]=b.checked;return}
 if(T("[data-labnext]")){const c=s.q[s.i],got=c.pts.filter((_,i)=>s.ticks[i]).length;s.score+=got;s.max+=c.pts.length;s.res.push({b:c,s:got,n:c.pts.length});ST.lab=ST.lab||{st:{}};ST.lab.st=ST.lab.st||{};ST.lab.st[c.id]={s:got,n:c.pts.length,t:Date.now()};studied();save();s.i++;s.show=false;s.ticks={};s.left=LAB.secs;drawStation();window.scrollTo(0,0);return}
 if(b=T("[data-labmock]")){s.ans[s.i]=+b.dataset.labmock;drawMock();return}
 if(b=T("[data-labgoto]")){s.i=+b.dataset.labgoto;drawMock();window.scrollTo(0,0);return}
 if(T("[data-labfinish]")){const un=s.q.length-s.ans.filter(x=>x!=null).length;if(un&&!confirm(un+" unanswered. Finish anyway?"))return;finishMock();drawMock();window.scrollTo(0,0);return}
 if(b=T("[data-labtf]")){const q=s.q[s.i];s.a=b.dataset.labtf==="1";const ok=s.a===q.truth;s.by[q.r]=s.by[q.r]||[0,0];s.by[q.r][1]++;const m=MS();if(ok){s.score++;s.by[q.r][0]++}else m.q[q.id]={t:Date.now(),n:((m.q[q.id]||{}).n||0)+1};save();drawTF();return}
 if(T("[data-labtfn]")){s.i++;s.a=null;drawTF();window.scrollTo(0,0);return}
 if(T("[data-labreveal]")){s.txt=$("#labans").value;s.shown=true;drawType();return}
 if(b=T("[data-labself]")){const c=s.q[s.i],m=MS();if(b.dataset.labself==="1"){s.score++;delete m.c[c.id]}else m.c[c.id]={t:Date.now(),n:((m.c[c.id]||{}).n||0)+1};studied();save();s.i++;s.txt="";s.shown=false;drawType();window.scrollTo(0,0);return}
 if(b=T("[data-labl]")){s.sel=+b.dataset.labl;s.err=null;drawMatch();return}
 if(b=T("[data-labr]")){if(s.sel==null)return toast("Pick from the left column first");const i=+b.dataset.labr;if(i===s.sel){s.done.add(i);s.tot++;s.sel=null;s.err=null}else{s.miss++;s.err=i}drawMatch();return}
 if(T("[data-labmn]")){s.i++;loadMatch(s);drawMatch();window.scrollTo(0,0);return}
});
Object.assign(EXTRA,{practical:vPractical,lab:vLab,sources:vSources});
const _vStudy15=vStudy;vStudy=function(){_vStudy15.apply(this,arguments);const q=V().querySelector('.tgrid .tcell[data-go="quiz"]');if(q)q.insertAdjacentHTML("afterend",`<button class="tcell" data-go="practical"><span class="lico">${ic("bone")}</span><b>Bench exam</b><small>${BENCH.length} timed stations</small></button><button class="tcell" data-go="lab"><span class="lico">${ic("test")}</span><b>More tests</b><small>Mock exam, true or false, typing, match-up</small></button>`)};
EXTRA.study=vStudy;
