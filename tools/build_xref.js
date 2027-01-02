#!/usr/bin/env node
/* Re-links every operation stage to the labels of the anatomy atlas (theatre/xref.js).
   Run after the stages of any operation change: node tools/build_xref.js   (after build_articles.py)
   The words it can link, and the label each word opens, are the ones already in xref.js, so the vocabulary is never lost. */
const fs = require("fs"), path = require("path"), W = path.join(__dirname, "../app/src/main/assets/www/theatre/");
global.window = {};
require(W + "xref.js"); require(W + "art/index.js"); require(W + "auth.js");
const X = window.THEATRE_XREF, IDX = window.THART_IDX, VF = path.join(__dirname, "data/xref_vocab.json");
let V;
if (fs.existsSync(VF)) V = JSON.parse(fs.readFileSync(VF));
else { V = {}; for (const n in X) for (const s of X[n].s) for (const [k, i, t] of s.a) { const o = V[t] = V[t] || {}; const key = k + "|" + i; o[key] = o[key] || []; if (!o[key].includes(+n)) o[key].push(+n) } }
const esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const terms = Object.keys(V).filter(t => t.length > 3 && !/^(posterior wall|anterior border|deep fascia|lateral wall|medial wall|superior border|inferior border)$/.test(t)).sort((a, b) => b.length - a.length).map(t => [t, new RegExp("\\b" + esc(t) + "\\b", "i")]);
const pick = (t, n) => Object.entries(V[t]).sort((a, b) => (b[1].includes(n) - a[1].includes(n)) || (Math.min(...a[1].map(x => Math.abs(x - n))) - Math.min(...b[1].map(x => Math.abs(x - n)))))[0][0].split("|");
let links = 0;
for (const n in X) {
  let st = null;
  if (IDX[n]) { window.THART = {}; delete require.cache[require.resolve(W + "art/" + n + ".js")]; require(W + "art/" + n + ".js"); st = (window.THART[n] || window.THART_LAST || {}).st }
  if (!st) continue;
  let prev = [];
  X[n].s = st.map(x => {
    let text = [x.t, x.d, x.see, x.risk].join(" "), a = [];
    for (const [t, re] of terms) { if (a.length >= 3) break; if (prev.includes(t) || !re.test(text)) continue; const [k, i] = pick(t, +n); if (a.some(y => y[0] === k && y[1] === +i)) continue; a.push([k, +i, t]); text = text.replace(new RegExp(esc(t), "gi"), " ") }
    prev = a.map(y => y[2]); links += a.length; return { a, b: [] }
  });
}
if (!fs.existsSync(VF)) fs.writeFileSync(VF, JSON.stringify(V));
fs.writeFileSync(W + "xref.js", "window.THEATRE_XREF=" + JSON.stringify(X) + ";\n");
console.log("atlas links under operation stages:", links);
