// TEMPRA Widget per Scriptable
// Legge l'ultimo file "TEMPRA Dati ....json" salvato in iCloud Drive › Scriptable
// Tocca il widget per aprire TEMPRA

const URL_APP = "https://garamonds.github.io/Tempra/";
const ORDER = ["lower", "upper", "mob", "hyrox"];
const NAME = { lower: "Lower", upper: "Upper", mob: "Mobilità", hyrox: "HYROX", sim: "Sim gara", run: "Attività" };
const ACT = { corsa: "Corsa", cammino: "Camminata", bici: "Bici", nuoto: "Nuoto", altro: "Altro" };
const DIST = { run500: 500, h500: 500, h500max: 500, rep300: 300, sim_run: 1000 };
const C = { bg: new Color("#0a0b0d"), ink: new Color("#e8eaed"), mu: new Color("#8a919b"), dim: new Color("#6b727c"), ac: new Color("#ff5a1f"), ok: new Color("#2fbf71"), ln: new Color("#23272d") };

const pad = n => String(n).padStart(2, "0");
const dk = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const monday = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const MESI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
const GG = ["lun", "mar", "mer", "gio", "ven", "sab", "dom"];
const fmtD = s => { const d = new Date(s + "T12:00:00"); return GG[(d.getDay() + 6) % 7] + " " + d.getDate() + " " + MESI[d.getMonth()]; };

// ---- lettura dati ----
let data = null;
try {
  const fm = FileManager.iCloud();
  const dir = fm.documentsDirectory();
  const files = fm.listContents(dir).filter(f => /^TEMPRA.*\.json$/i.test(f)).map(f => fm.joinPath(dir, f));
  files.sort((a, b) => fm.modificationDate(b) - fm.modificationDate(a));
  if (files.length) { await fm.downloadFileFromiCloud(files[0]); data = JSON.parse(fm.readString(files[0])); }
} catch (e) { data = null; }

const sessions = (data && data.sessions) || [];
const blockStart = (data && data.settings && data.settings.blockStart) || "2026-12-28";
const now = new Date();
const m = dk(monday(now)), e = dk(addD(monday(now), 7));
const week = sessions.filter(s => s.date >= m && s.date < e);
const done = {};
week.forEach(s => { const w = s.wid === "run" ? s.replaces : s.wid === "sim" ? "hyrox" : s.wid; if (w) done[w] = true; });
const nDone = ORDER.filter(w => done[w]).length;
const next = ORDER.find(w => !done[w]);
const sKm = s => (s.wid === "run" && s.act && s.act !== "corsa" ? 0 : (s.dist || 0)) + Object.values(s.sets || {}).filter(x => x.done && DIST[x.ex]).reduce((a, x) => a + (x.m != null ? x.m : DIST[x.ex]), 0) / 1000;
const km = week.reduce((a, s) => a + sKm(s), 0);
const last = sessions.slice().sort((a, b) => (b.end || 0) - (a.end || 0))[0];
const bw = Math.floor((monday(now) - monday(new Date(blockStart + "T12:00:00"))) / 6048e5) + 1;
const blockTxt = bw < 1 ? "Blocco da " + fmtD(blockStart) : bw > 6 ? "Blocco chiuso" : "S" + bw + " / 6" + (bw === 6 ? " · scarico" : "");

// ---- widget ----
const fam = config.widgetFamily || "medium";
const w = new ListWidget();
w.backgroundColor = C.bg;
w.url = URL_APP;
w.setPadding(14, 16, 14, 16);
w.refreshAfterDate = new Date(Date.now() + 30 * 60000);

const font = (s, b) => b ? Font.boldSystemFont(s) : Font.mediumSystemFont(s);
const mono = (s) => Font.boldMonospacedSystemFont(s);
const txt = (st, t, f, c) => { const x = st.addText(t); x.font = f; x.textColor = c; x.lineLimit = 1; return x; };

const top = w.addStack(); top.centerAlignContent();
const t1 = top.addText("TEMPRA"); t1.font = Font.heavySystemFont(13); t1.textColor = C.ink;
top.addSpacer(6);
const sl = top.addText("/"); sl.font = Font.heavySystemFont(13); sl.textColor = C.ac;
top.addSpacer();
txt(top, blockTxt.toUpperCase(), font(10), C.mu);
w.addSpacer(8);

// barra 4 sedute
const bar = w.addStack(); bar.spacing = 4;
ORDER.forEach(k => {
  const b = bar.addStack(); b.size = new Size(fam === "small" ? 30 : 70, 5); b.backgroundColor = done[k] ? C.ok : C.ln; b.cornerRadius = 1;
});
w.addSpacer(10);

if (fam === "small") {
  txt(w, nDone + "/4", mono(30), C.ink);
  txt(w, "SEDUTE SETTIMANA", font(9), C.dim);
  w.addSpacer();
  txt(w, next ? "PROSSIMA" : "SETTIMANA", font(9), C.dim);
  txt(w, next ? NAME[next].toUpperCase() : "COMPLETA", font(15, true), next ? C.ac : C.ok);
} else {
  const row = w.addStack(); row.bottomAlignContent();
  const c1 = row.addStack(); c1.layoutVertically();
  txt(c1, nDone + "/4", mono(30), C.ink); txt(c1, "SEDUTE", font(9), C.dim);
  row.addSpacer();
  const c2 = row.addStack(); c2.layoutVertically();
  txt(c2, km.toFixed(1).replace(".", ","), mono(30), C.ink); txt(c2, "KM SETTIMANA", font(9), C.dim);
  row.addSpacer();
  const c3 = row.addStack(); c3.layoutVertically();
  txt(c3, next ? NAME[next].toUpperCase() : "FATTO", font(18, true), next ? C.ac : C.ok); txt(c3, next ? "PROSSIMA" : "SETTIMANA COMPLETA", font(9), C.dim);
  w.addSpacer();
  if (last) {
    const nm = last.wid === "run" ? (ACT[last.act || "corsa"] || "Attività") : (NAME[last.wid] || last.wid);
    const min = last.end && last.start ? Math.round((last.end - last.start) / 60000) + "'" : "";
    txt(w, ("Ultima · " + nm + " · " + fmtD(last.date) + (min ? " · " + min : "")).toUpperCase(), font(10), C.mu);
  } else {
    txt(w, data ? "NESSUNA SEDUTA ANCORA" : "ESPORTA I DATI IN SCRIPTABLE PER AGGIORNARE", font(10), C.mu);
  }
}

if (config.runsInWidget) Script.setWidget(w); else await w.presentMedium();
Script.complete();
