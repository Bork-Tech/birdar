/* BirdAR: names the birds around you on Meta Ray-Ban Display glasses, with the readings behind each match.
   Screens, left to right: check - live - life list; pinch in the list opens a bird. */
import { ear, start, stop, setLevel, LEVELS } from "./engine/engine.js";
import { $, esc, now, read, write, ago, day, khz, pic, say, progress, drawScope, facts } from "./engine/parts.js";

const SAVE = "birdar-list", AGAIN_S = 600;           // hearing a bird after this long counts as another time
const LIFE = read(SAVE, {});                         // { sci: { name, n, first, last, best, hz, over, by, rar, pic } }
let screen = "live", at = 0, note = "", noteEnd = 0;
let order = null;                                    // the list's order while it is open, so it doesn't move under the wearer
const sorted = () => Object.keys(LIFE).sort((a, b) => LIFE[b].last - LIFE[a].last);
const list = () => (order || sorted()).map(sci => [sci, LIFE[sci]]);
const flash = t => { note = t; noteEnd = Date.now() + 5000; };

ear.onbird = (w, first) => {
  const t = now(), m = LIFE[w.sci];
  if (!m) { LIFE[w.sci] = { name: w.name, n: 1, first: t, last: t, best: 0 }; flash("Added to life list"); }
  else { if (t - m.last > AGAIN_S) m.n++; m.last = t; }
  const b = LIFE[w.sci];
  b.rar = w.rar; b.by = w.by;
  if (w.best >= b.best && w.hz) Object.assign(b, { best: w.best, hz: Math.round(w.hz), over: Math.round(w.over), pic: w.pic });
  if (!b.hz) { b.hz = Math.round(w.hz); b.over = Math.round(w.over); }
  if (!write(SAVE, LIFE)) { delete b.pic; if (!write(SAVE, LIFE)) flash("Storage is full"); }
  if (first && navigator.vibrate) navigator.vibrate(60);
};
ear.onchange = () => draw();

/* ---------------- screens ---------------- */
const scope = `<canvas id="scope" width="512" height="226"></canvas>`;
const row = (sci, name, sub, pc, small, cls = "") => `<div class="row ${cls}"><div class="p">${pic(sci, name, 70)}</div><div><b class="clip1">${esc(name)}</b><small class="clip1">${esc(sub)}</small></div><div class="pc">${pc}<small>${esc(small)}</small></div></div>`;
function live() {
  if (ear.state === "ask") return say(Birds.svg("Owl", 150), "Allow the microphone", "BirdAR listens for birds. The sound stays on your glasses.");
  if (ear.state === "load") return scope + progress();
  const all = [...ear.heard.values()].reverse();
  if (ear.state === "off" && ear.trouble) return say(Birds.svg("Owl", 150), ...ear.trouble);
  if (ear.state === "off" && !all.length) return say(Birds.svg("Robin", 170), "BirdAR", "Pinch to hear which birds are around you.");
  const g = ear.guess, rows = all.slice(0, g ? 2 : 3).map(w => row(w.sci, w.name, w.hz ? `${khz(w.hz)}, ${Math.round(w.over)} dB over noise` : Birds.RARITY[w.rar] || "Heard here", Math.round(w.conf * 100) + "%", ago(w.last), now() - w.last < 6 ? "sing" : "")).join("");
  return `${ear.scope ? scope : ""}<div class="read"><span>Pitch <b id="pitch">–</b></span><span>Over noise <b id="over">–</b></span><span>Birds <b>${all.length}</b></span></div>
    <div class="rows">${rows || `<div class="row maybe">Listening. ${ear.local.length ? `${ear.local.length} birds are likely here this week.` : "Birds show up here when they sing."}</div>`}${g ? `<div class="row maybe clip1">Maybe ${esc(g.name)}, ${Math.round(g.conf * 100)}%</div>` : ""}</div>`;
}
const PER = 6;
function life() {
  const all = list();
  if (!all.length) return say(Birds.svg("Owl", 150), "Life list is empty", "Birds you hear are kept here.");
  const p = Math.floor(at / PER) * PER;
  return `<div class="head"><h1>Life list</h1><span>${all.length} species</span></div><div class="list">${all.slice(p, p + PER).map(([sci, m], i) => row(sci, m.name, `Heard ${m.n} time${m.n > 1 ? "s" : ""}`, Math.round(m.best * 100) + "%", ago(m.last), p + i === at ? "pick" : "")).join("")}</div>`;
}
function bird() {
  const [sci, m] = list()[at], l = ear.local.find(b => b.sci === sci), line = (a, b) => `<div>${a}<span>${esc(b)}</span></div>`;
  return `<div class="big"><div class="p">${pic(sci, m.name, 150)}</div>${m.pic ? `<img class="call" src="${m.pic}" alt="The call you heard">` : ""}</div><h1 class="clip1" style="margin-top:14px">${esc(m.name)}</h1><p class="sci clip1">${esc(sci)}</p>
    <div class="facts">${line("Best match", Math.round(m.best * 100) + "%")}${line("Loudest at", m.hz ? `${khz(m.hz)}, ${m.over} dB over noise` : "Unknown")}${line("Likely here this week", l ? Math.round(l.geo * 100) + "%" : ear.local.length ? "Unexpected" : "Unknown")}${line("First heard", day(m.first))}</div>${m.by ? `<p class="credit clip1">Photo: ${esc(m.by)}</p>` : ""}`;
}
const check = () => `<div class="head"><h1>Sound check</h1></div>${ear.scope && ear.state !== "off" ? scope : ""}<div class="facts">${facts()}</div>`;

const HINTS = {
  live: () => ["◀ Check", ear.state === "off" ? "Pinch: listen" : "Pinch: stop", "Life list ▶"],
  life: () => ["◀ Live", list().length ? "Pinch: open" : "", list().length ? `▲▼ ${at + 1} of ${list().length}` : ""],
  bird: () => ["◀ Back", "▲▼ Next"],
  check: () => ["", "Live ▶"],
};
let drawn = "";
function draw() {
  if (Date.now() > noteEnd) note = "";
  if (screen === "live") order = null;
  at = Math.max(0, Math.min(at, list().length - 1));
  if (screen === "bird" && !list().length) screen = "life";
  $("clock").textContent = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  $("state").className = ear.state === "off" ? "" : "on";
  $("state").textContent = note || (ear.state === "off" || ear.state === "ask" ? (screen === "live" ? `▲▼ ${LEVELS[ear.level].name}` : "") : screen === "live" ? `● Mic on  ▲▼ ${LEVELS[ear.level].name}` : "● Mic on");
  const html = { live, life, bird, check }[screen]();
  if (html !== drawn) { $("view").innerHTML = html; drawn = html; paint(); }
  $("hints").innerHTML = HINTS[screen]().map(h => `<span>${h}</span>`).join("");
}
function paint() {
  drawScope("#4fe3f0", true);
  if (!$("pitch") || !ear.scope) return;
  const t = ear.scope.count * ear.scope.secondsPerColumn, { hz, over } = ear.scope.strongest(t - .4, t);
  $("pitch").textContent = ear.state === "on" && over > 6 ? khz(hz) : "–"; $("over").textContent = ear.state === "on" && over > 6 ? Math.round(over) + " dB" : "–";
}

/* ---------------- moving between screens ----------------
   On the glasses a middle pinch is Back: it steps the browser's history and never arrives as a key. So the live
   screen is the first history entry, the screens beside it share the second, and a bird is the third. With no
   entry left, Back leaves the app. */
const depth = s => (s === "live" ? 0 : s === "bird" ? 2 : 1);
function go(to) {
  const d = depth(to) - depth(screen);
  if (d < 0) return history.go(d);                   // the screen changes when popstate arrives
  screen = to;
  history[d ? "pushState" : "replaceState"]({ screen, at }, "");
}
addEventListener("popstate", e => { screen = e.state?.screen || "live"; draw(); });
history.replaceState(null, "");

/* ---------------- wristband: swipes are arrow keys, index pinch is Enter. Escape is only for a desktop keyboard. ---------------- */
function key(k) {
  const step = k === "ArrowDown" ? 1 : k === "ArrowUp" ? -1 : 0;
  if (screen === "live") {
    if (k === "Enter") ear.state === "off" ? start() : stop();
    else if (k === "ArrowRight") at = 0, order = sorted(), go("life");
    else if (k === "ArrowLeft") go("check");
    else if (step) setLevel(ear.level - step);       // up: more eager
    else return false;                               // Back on the live screen exits the app
  } else if (screen === "check") {
    if (k !== "ArrowRight" && k !== "Escape") return false;
    go("live");
  } else if (step) at += step;
  else if (screen === "life" && k === "Enter" && list().length) go("bird");
  else if (k === "Escape" || k === "ArrowLeft") go(screen === "bird" ? "life" : "live");
  else return false;
  draw();
  return true;
}
addEventListener("keydown", e => { if (key(e.key)) e.preventDefault(); });
setInterval(() => { if (!document.hidden) draw(); }, 1000);
setInterval(() => { if (!document.hidden && ear.state !== "off") paint(); }, 50);
draw();
