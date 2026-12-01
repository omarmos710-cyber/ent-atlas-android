/* v18 Theatre: everything is loaded only when the sub-app is opened */
(function(){let ready=null;const load=(u,css)=>new Promise((ok,no)=>{const el=document.createElement(css?"link":"script");if(css){el.rel="stylesheet";el.href=u}else el.src=u;el.onload=ok;el.onerror=no;document.head.appendChild(el)});
SRC.M="Myers & Snyderman, Operative Otolaryngology, 3rd ed.";SRCS.M="Myers";
EXTRA.th=function(arg){document.body.classList.add("thm");const v=document.getElementById("view");if(!window.THEATRE)v.innerHTML='<div class="thspin" style="display:grid;place-items:center;min-height:70vh">Opening theatre…</div>';
 ready=ready||Promise.all([load("theatre/theatre.css",1),load("theatre/index.js").then(()=>load("theatre/art/index.js").catch(()=>0)).then(()=>load("theatre/theatre.js"))]);
 ready.then(()=>window.THEATRE.render(arg)).catch(()=>{ready=null;v.innerHTML='<div style="padding:40px 20px">Theatre could not load. Check your connection and try again.</div>'})};
TABOF.th="th:home";
const g0=go;go=function(v,opt){const r=g0(v,opt);if(v.split(":")[0]!=="th"&&document.body.classList.contains("thm")){document.body.classList.remove("thm");Object.keys(FIG).forEach(k=>{if(k.startsWith("m/"))delete FIG[k]})}return r};
const thEntry=function(){const x=[...document.querySelectorAll("#view h2,#view .lh")].find(h=>/explore/i.test(h.textContent));if(x&&!document.getElementById("thentry"))(x.closest("section")||x).insertAdjacentHTML("beforebegin",'<button id="thentry" data-go="th:home" style="display:block;width:100%;margin:18px 0;padding:18px;border:0;border-radius:18px;background:linear-gradient(150deg,#1D3B35,#0F1F1C);color:#EAF2EF;text-align:left;font:inherit"><span style="font:700 10.5px var(--f-body);letter-spacing:.14em;text-transform:uppercase;color:#D8B26A">Operative atlas</span><span style="display:block;font:500 23px/1.2 var(--f-display);margin:6px 0 3px">Enter the Theatre</span><span style="font-size:14px;color:#9FB5AE">209 operations, 1,300 operative figures, step-by-step rehearsal</span></button>')};
const vh=vHome;vHome=function(){vh.apply(this,arguments);thEntry()};
if(typeof cur!=="undefined"&&cur==="home")thEntry();   /* Home was drawn before this script ran */
if(/^th-/.test(window._h0||""))go(window._h0.replace("-",":"));
})();
