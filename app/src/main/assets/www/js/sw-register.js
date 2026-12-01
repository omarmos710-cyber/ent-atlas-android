if(!window.Android&&"serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost")){
  navigator.serviceWorker.addEventListener("message",ev=>{if(ev.data==="cached"&&typeof toast==="function")toast("Saved for offline use")});
  /* figures, scans and PDFs (about 500 MB) are saved in the background a little after the app opens: on Wi-Fi only
     by default (More > Offline), never on mobile data or Data Saver unless the user chooses "Always" or "Save now" */
  const onWifi=()=>{const c=navigator.connection;return !!(c&&!c.saveData&&(c.type==="wifi"||c.type==="ethernet"))};
  window.offlineFill=()=>{const c=navigator.serviceWorker.controller;if(c)c.postMessage("fill")};
  /* iPhone and computers can't tell Wi-Fi from mobile data, so there the app asks once instead */
  /* first ask the worker how much is left: no question when everything is already saved */
  let askPending=false;const askOnce=()=>{if(PREF.offlAsked||askPending)return;const c=navigator.serviceWorker.controller;if(!c)return;askPending=true;c.postMessage("status")};
  const showAsk=()=>{if(PREF.offlAsked||document.querySelector(".offbar"))return;const b=document.createElement("div");b.className="upbar offbar";b.setAttribute("role","group");
    b.innerHTML='<button class="offgo">Save all figures and PDFs for offline use (about 500 MB)?</button><button class="offno" aria-label="Not now">✕</button>';
    b.querySelector(".offgo").onclick=()=>{PREF.offlAsked=1;PREF.offl="always";savePrefs();offlineFill();b.remove();toast("Saving for offline use in the background")};
    b.querySelector(".offno").onclick=()=>{PREF.offlAsked=1;PREF.offl="manual";savePrefs();b.remove();toast("You can save them later in More → Offline")};
    document.body.appendChild(b)};
  const fill=()=>setTimeout(()=>{const c=navigator.connection,known=!!(c&&c.type&&c.type!=="unknown");
    if(PREF.offl==="always"||(PREF.offl==="wifi"&&onWifi()))offlineFill();
    else if(PREF.offl==="wifi"&&!known&&!(c&&c.saveData))askOnce()},4000);
  /* ask the browser to keep the offline copy instead of clearing it when space runs low or the site goes unused */
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persisted().then(p=>{if(!p)navigator.storage.persist()})}catch(e){globalThis.logErr?.(e)}
  if(navigator.connection&&navigator.connection.addEventListener)navigator.connection.addEventListener("change",fill);
  navigator.serviceWorker.addEventListener("message",ev=>{const d=ev.data;if(d&&typeof d.missing==="number"){window.OFFLINE_LEFT=d;
    if(askPending){askPending=false;if(d.missing>0)showAsk()}
    const el=document.getElementById("offl-left");if(el)el.textContent=d.missing?d.missing+" of "+d.total+" figures, scans and PDFs not saved yet":"Everything is saved for offline use"}});
  window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").then(reg=>{fill();
    /* look for a new version on open, whenever the app comes back to the foreground, and every 20 minutes */
    const chk=()=>reg.update().catch(()=>{});document.addEventListener("visibilitychange",()=>{if(!document.hidden)chk()});setInterval(chk,12e5);
  }).catch(()=>{}));
  /* when a new version takes over: reload straight away if the app has only just opened or is in the background,
     otherwise offer a one-tap reload so nothing the user is reading disappears */
  {const had=!!navigator.serviceWorker.controller,t0=Date.now();let done=false;
   navigator.serviceWorker.addEventListener("controllerchange",()=>{fill();if(!had||done)return;done=true;
     if(Date.now()-t0<15000||document.hidden){location.reload();return}
     const b=document.createElement("button");b.className="upbar";b.textContent="A new version is ready · Tap to update";b.onclick=()=>location.reload();document.body.appendChild(b);
     /* if not tapped, update the moment the app goes to the background, so old and new parts never run together for long */
     document.addEventListener("visibilitychange",()=>{if(document.hidden)location.reload()})})}
}
