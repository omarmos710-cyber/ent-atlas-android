/* v17.7 waiting states */
(function(){const H=document.documentElement;
  {const tp=document.querySelector(".top");if(tp){const set=()=>H.style.setProperty("--toph",tp.offsetHeight+"px");set();if(window.ResizeObserver)new ResizeObserver(set).observe(tp)}}
  /* thumbnails are always visible; if one cannot be loaded, fall back to the full-size figure */
  document.addEventListener("error",e=>{const t=e.target;if(!t||t.tagName!=="IMG"||t.dataset.fb)return;const src=t.getAttribute("src")||"";
    if(src.indexOf("fig2/t/")>=0){t.dataset.fb="1";t.src=src.replace("fig2/t/","fig2/")}},true);
  /* busy bar: armed on touch, so it is already running on the compositor if the tap's work blocks the page;
     it only becomes visible after 0.15 s (the pill after 0.5 s), so quick taps never show it */
  let off=0,armed=false;
  const on=()=>{H.classList.add("busy");armed=true;clearTimeout(off);off=setTimeout(done,5000)};
  const done=()=>{armed=false;clearTimeout(off);H.classList.remove("busy")};
  const afterPaint=()=>requestAnimationFrame(()=>requestAnimationFrame(done));
  addEventListener("pointerdown",e=>{if(e.button>0)return;const t=e.target.closest&&e.target.closest("button,a,[data-go],[data-fig],[role=button]");if(t&&!t.disabled)on()},true);
  addEventListener("pointerup",()=>{if(armed){clearTimeout(off);off=setTimeout(done,400)}},true);
  addEventListener("pointercancel",done,true);addEventListener("scroll",()=>{if(armed)done()},{passive:true,capture:true});
  addEventListener("click",()=>{if(armed)afterPaint()});
  window.busyOn=on;window.busyDone=done;
  /* viewer: spinner until the full-size figure is decoded */
  const watch=()=>{const im=document.querySelector("#lb .lbimg img,#lb .pzbox img");if(!im||im.dataset.w)return;im.dataset.w="1";
    const box=im.closest(".lbimg,.pzbox");if(im.complete&&im.naturalWidth)return;box.classList.add("ldg");
    const fin=()=>box.classList.remove("ldg");(im.decode?im.decode().then(fin,fin):im.addEventListener("load",fin,{once:true}));im.addEventListener("error",fin,{once:true})};
  const lbObs=new MutationObserver(watch);
  new MutationObserver(()=>{const lb=document.getElementById("lb");if(lb&&!lb._w){lb._w=1;lbObs.observe(lb,{childList:true,subtree:true});watch()}}).observe(document.body,{childList:true});
  /* launch screen: fade out once the first page has painted */
  const boot=document.getElementById("boot");
  /* wait until every start-up script (later ones replace Home) has run, so the old layout never flashes */
  const fade=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{boot.classList.add("out");setTimeout(()=>boot.remove(),400)}));
  if(boot){if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",fade,{once:true});else fade()}
})();
