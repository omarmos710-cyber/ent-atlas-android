#!/usr/bin/env node
/* Builds www/hub/curr.js: the JCST Otolaryngology syllabus (August 2021, appendix 2), line by line,
   with the parts of the app that teach each line.
   Sources: content/curriculum/syllabus.json (the syllabus text, read from the curriculum PDF)
            content/curriculum/links.txt   (for each topic "T<n>", one row per syllabus line: "<i> <links> [~|-|=]")
   A link is c:<article>[@Section], o:<operation number>, b:<basics chapter> or r:<anatomy region>[@Section].
   Also x:<imaging condition> and n:<normal series> (ids of CONDS and SERIES in js/data.js).
   Marks: ~ covered only in part, - not in the app yet, = a practical skill learnt on the job.
   Run: node tools/build_curriculum.js  (fails on any link that does not resolve) */
const fs=require("fs"),path=require("path"),vm=require("vm");
const R=path.join(__dirname,".."),W=path.join(R,"app/src/main/assets/www");
const SY=JSON.parse(fs.readFileSync(path.join(R,"content/curriculum/syllabus.json"),"utf8"));
const ctx={window:{},console};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(W,"js/data.js"),"utf8")+";window.__R=REGIONS;window.__C=CONDS;window.__S=SERIES;",ctx);
vm.runInContext(fs.readFileSync(path.join(W,"search/full.js"),"utf8"),ctx);
const X=ctx.window.XFULL,REG=new Map(ctx.window.__R.map(r=>[r.id,r])),CND=new Map(ctx.window.__C.map(c=>[c.id,c])),SER=new Map(ctx.window.__S.map(c=>[c.id,c]));
/* articles, operations and basics chapters with their main sections, from the search index */
const ART=new Map();
for(const [ty,go,,where] of X){if(ty==="ev")continue;const a=go.split("~")[0];const [name,...rest]=where.split(" · ");const main=rest.join(" · ");
 if(!ART.has(a))ART.set(a,{name,secs:[]});const A=ART.get(a);if(main&&!A.secs.some(s=>s[0]===main))A.secs.push([main,go.split("~")[1]])}
const hub=fs.readFileSync(path.join(W,"hub/hub.js"),"utf8");
const grab=n=>{const i=hub.indexOf("const "+n+"=");let j=hub.indexOf("=",i)+1,d=0,k=j;for(;k<hub.length;k++){const c=hub[k];if(c=="["||c=="{")d++;else if(c=="]"||c=="}"){d--;if(!d)break}}return eval("("+hub.slice(j,k+1)+")")};
const SYL=grab("SYL"),OPN=grab("OPN");
const APPT=SYL.flatMap(c=>c[1].map(t=>t[0]));
if(APPT.length!==SY.length){console.error(`curriculum map has ${APPT.length} topics, syllabus ${SY.length}`);process.exit(1)}
const errs=[];
function link(ref,where){const sc=ref.match(/^([xn]):(.+)$/);
 if(sc){const o=(sc[1]==="x"?CND:SER).get(sc[2]);if(!o){errs.push(where+": no scan page "+ref);return null}return {k:sc[1]==="x"?"Scans":"Normal scans",t:o.t,go:(sc[1]==="x"?"cond:":"series:")+sc[2]}}
 const m=ref.match(/^([cobr]):([A-Za-z0-9_-]+)(?:@(.+))?$/);if(!m){errs.push(where+": bad link "+ref);return null}
 const [,k,id,sec]=m;
 if(k==="r"){const r=REG.get(id);if(!r){errs.push(where+": no anatomy region "+id);return null}
  if(!sec)return {k:"Anatomy",t:r.name,go:"region:"+id};
  const s=r.sections.find(s=>s.t.toLowerCase().startsWith(sec.toLowerCase()));if(!s){errs.push(where+": no section '"+sec+"' in region "+id);return null}
  return {k:"Anatomy",t:r.name+" › "+s.t,go:"region:"+id,sec:s.id}}
 const a=k==="c"?"cl:t-"+id:k==="o"?"th:op-"+id:"th:b-"+id;const A=ART.get(a);
 if(!A){errs.push(where+": no "+a);return null}
 const kind=k==="o"?"Operation":k==="b"?"Surgical basics":/^dr_/.test(id)?"Drug":/^im_/.test(id)?"Imaging":/^ap_/.test(id)?"Approach":"Clinical";
 const name=k==="o"&&OPN[id]?OPN[id]:A.name;
 if(!sec)return {k:kind,t:name,go:a};
 const s=A.secs.find(s=>s[0].toLowerCase().startsWith(sec.toLowerCase()));if(!s){errs.push(where+": no section '"+sec+"' in "+a);return null}
 return {k:kind,t:name+" › "+s[0],go:a+"~"+s[1]}}
/* read links.txt */
const LK={};let cur=null;
for(const raw of fs.readFileSync(path.join(R,"content/curriculum/links.txt"),"utf8").split("\n")){const l=raw.trim();if(!l||l.startsWith("#"))continue;
 if(/^T\d+$/.test(l)){cur=+l.slice(1);LK[cur]={};continue}
 const m=l.match(/^(\d+)\s+(.*)$/);if(!m||cur===null){errs.push("links.txt: cannot read '"+l+"'");continue}
 let body=m[2].trim(),mark="";const mk=body.match(/\s*([~=-])$/);if(mk||/^[=-]$/.test(body)){mark=mk?mk[1]:body;body=mk?body.slice(0,-mk[0].length).trim():""}
 LK[cur][+m[1]]={mark,refs:body?body.split(";").map(x=>x.trim()).filter(Boolean):[]}}
const out=SY.map((t,ti)=>{const L=LK[ti]||{};let n=0;
 const part=k=>t[k].map(it=>{if(it.h)return {h:it.h};const i=n++;const e=L[i];const where=`T${ti} line ${i}`;
  if(!e){errs.push(where+": no links row");return {x:it.x}}
  const o={x:it.x};if(it.lv)o.lv=it.lv;if(e.mark)o.m=e.mark;const ls=e.refs.map(r=>link(r,where)).filter(Boolean);if(ls.length)o.l=ls;
  if(!ls.length&&!e.mark)errs.push(where+": no links and no mark");return o});
 const o={t:APPT[ti],pdf:t.t,p:t.page,cols:t.cols,obj:t.objective,k:part("knowledge"),c:part("clinical"),s:part("technical")};
 const extra=Object.keys(L).map(Number).filter(i=>i>=n);if(extra.length)errs.push(`T${ti}: rows past the last line: ${extra.join(",")}`);
 return o});
if(errs.length){console.error(errs.join("\n"));process.exit(1)}
const js="/* Generated by tools/build_curriculum.js from content/curriculum: do not edit. */\nwindow.CURR="+JSON.stringify(out)+";\n";
fs.writeFileSync(path.join(W,"hub/curr.js"),js);
const all=out.flatMap(t=>[...t.k,...t.c,...t.s]).filter(x=>x.x);
const c=m=>all.filter(x=>(x.m||"")===m).length;
console.log(`curr.js: ${out.length} topics, ${all.length} lines; linked ${c("")}, partly ${c("~")}, missing ${c("-")}, practical ${c("=")}; ${(js.length/1024).toFixed(0)} KB`);
