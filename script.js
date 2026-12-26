// andre's room
// Everything in the room is drawn here with a tiny isometric engine.
// Units: 1 = one floor tile. x runs down-right along the right wall, y runs
// down-left along the left wall, z is up. Edit the SCENE section to move things.

const NS = "http://www.w3.org/2000/svg";
const N = 10;          // the room is N x N tiles
const WALL = 5;        // wall height
const OX = 290, OY = 160, HX = 24, HY = 12, ZH = 24;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ================= engine =================
const P = (x, y, z = 0) => [OX + (x - y) * HX, OY + (x + y) * HY - z * ZH];
const pts = (a) => a.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
const mat = (a, b, c, d, [e, f]) => `matrix(${a} ${b} ${c} ${d} ${e.toFixed(2)} ${f.toFixed(2)})`;

function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const t = amt < 0 ? 0 : 255, a = Math.abs(amt);
  const mix = (c) => Math.round(c + (t - c) * a);
  return `rgb(${mix(n >> 16)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
}

// a solid block. Shows its top, its +x face (darker) and its +y face (lit).
function box(g, x, y, z, w, d, h, color, line = true) {
  const s = el("g", {}, g);
  const st = line ? { stroke: shade(color, -0.38), "stroke-width": 0.5, "stroke-linejoin": "round" } : {};
  el("polygon", { points: pts([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)]), fill: shade(color, -0.05), ...st }, s);
  el("polygon", { points: pts([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)]), fill: shade(color, -0.27), ...st }, s);
  el("polygon", { points: pts([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)]), fill: shade(color, 0.14), ...st }, s);
  return s;
}

// Aero gloss: a white shine over the top half of a box's two side faces
function gloss(g, x, y, z, w, d, h, a = 0.35) {
  const m = z + h * 0.55, t = z + h;
  el("polygon", { points: pts([P(x, y + d, m), P(x + w, y + d, m), P(x + w, y + d, t), P(x, y + d, t)]), fill: "#fff", opacity: a, "pointer-events": "none" }, g);
  el("polygon", { points: pts([P(x + w, y, m), P(x + w, y + d, m), P(x + w, y + d, t), P(x + w, y, t)]), fill: "#fff", opacity: a * 0.7, "pointer-events": "none" }, g);
}
function gbox(g, x, y, z, w, d, h, color, a) { const b = box(g, x, y, z, w, d, h, color); gloss(b, x, y, z, w, d, h, a); return b; }

// flat drawing surfaces. Inside them, draw with plain rects in tile units:
// u goes to the viewer's right, v goes down.
const planeX = (g, X, y0, z0) => el("g", { transform: mat(HX, -HY, 0, ZH, P(X, y0, z0)) }, g); // faces +x (left wall)
const planeY = (g, Y, x0, z0) => el("g", { transform: mat(HX, HY, 0, ZH, P(x0, Y, z0)) }, g);  // faces +y (right wall)
const planeZ = (g, z, x0, y0) => el("g", { transform: mat(HX, HY, -HX, HY, P(x0, y0, z)) }, g); // floor / tabletops

const R = (g, x, y, w, h, fill, extra = {}) => el("rect", { x, y, width: w, height: h, fill, ...extra }, g);
function T(g, x, y, size, text, fill, extra = {}) {
  const t = el("text", { x, y, "font-size": size, fill, "font-family": "Segoe UI, Frutiger, Tahoma, sans-serif", "font-weight": 700, ...extra }, g);
  t.textContent = text;
  return t;
}

// pixel art from strings. '.' is transparent.
function sprite(g, rows, pal, x0, y0, px) {
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch !== ".") R(g, x0 + i * px, y0 + j * px, px + 0.01, px + 0.01, pal[ch]);
  }));
}
// an upright sprite standing at a point in the room (always faces you)
function standee(g, x, y, z, rows, pal, px = 1.5) {
  const [ax, ay] = P(x, y, z);
  const s = el("g", { transform: `translate(${ax.toFixed(2)} ${ay.toFixed(2)})` }, g);
  sprite(s, rows, pal, -(rows[0].length * px) / 2, -rows.length * px, px);
  return s;
}

function hot(parent, id, label) {
  return el("g", { class: "hot", tabindex: 0, role: "button", "aria-label": label, "data-open": id, "data-label": label }, parent);
}

function rng(seed) { if (!(seed > 0)) seed = Math.abs(seed) || 1; return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }

function animate(node, attrs) { if (!reduced) el("animateTransform", { attributeName: "transform", repeatCount: "indefinite", ...attrs }, node); }

// ================= sprites =================
const GLOVE = [
  "..kkkkkkk...",
  "..kwwwwwk...",
  "..kwwwwwk...",
  ".kdrrrddrk..",
  "krrkrrrdrk..",
  "krkrrrrddrk.",
  "kkrrrrrrdrk.",
  "krrrrrrrdrk.",
  "krrrrrrrrrk.",
  ".krhrrrrrrk.",
  ".krhhrrrrk..",
  "..krrrrrk...",
  "...kkkkk....",
];
const GLOVE_PAL = { k: "#2a0d10", w: "#f4efe6", r: "#d8323a", d: "#9c1c26", h: "#ff8a8a" };

const TROPHY = [
  "k.kkkkkkk.k",
  "kykylllyoky",
  "ky.kllyyok.",
  ".k.kyyyyok.",
  "....kyyok..",
  ".....kok...",
  ".....kyk...",
  "....kyyok..",
  "...kbbbbbk.",
  "...kbwwbbk.",
  "...kkkkkkk.",
];
const TROPHY_PAL = { k: "#3a2400", y: "#ffc928", l: "#fff3a6", o: "#c98a00", b: "#6b3d1f", w: "#e8d9b0" };

const CACTUS = [
  "..p..",
  ".kgk.",
  "kkgkk",
  "kgggk",
  ".kgk.",
  "ooooo",
  ".ooo.",
];
const CACTUS_PAL = { p: "#ff6fae", k: "#1f5e2a", g: "#4fae4a", o: "#c4622d" };

const MUG = [
  "kkkkk.",
  "kwwwkkk",
  "kwrwk.k",
  "kwwwkkk",
  "kkkkk..",
];
const MUG_PAL = { k: "#222", w: "#f6f6f6", r: "#e0403a" };

const SHUTTLE = [
  "w.w.w",
  "wwwww",
  ".www.",
  ".www.",
  ".ccc.",
  ".ccc.",
];
const SHUTTLE_PAL = { w: "#ffffff", c: "#e2b072" };

const IRON = [
  "....k",
  "...k.",
  "..r..",
  ".rr..",
  "rr...",
];
const IRON_PAL = { k: "#bbb", r: "#e35c2a" };

// ================= SCENE =================
const svg = document.getElementById("room");
const defs = el("defs", {}, svg);
const sky = el("linearGradient", { id: "sky", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
[["0", "#0a2f7a"], ["0.5", "#2f8fe0"], ["0.85", "#9fe6ff"], ["1", "#e8fbff"]].forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, sky));
const beam = el("linearGradient", { id: "beam", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
el("stop", { offset: 0, "stop-color": "#e6fbff", "stop-opacity": 0.3 }, beam);
el("stop", { offset: 1, "stop-color": "#e6fbff", "stop-opacity": 0.03 }, beam);
const aur = el("linearGradient", { id: "aurora", x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
[["0", "#5dffb0", 0], ["0.3", "#5dffb0", 0.8], ["0.7", "#6fd8ff", 0.7], ["1", "#b98cff", 0]].forEach(([o, c, a]) => el("stop", { offset: o, "stop-color": c, "stop-opacity": a }, aur));
const shine = el("linearGradient", { id: "shine", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
el("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0.7 }, shine);
el("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 }, shine);
el("clipPath", { id: "winclip" }, defs).appendChild(el("rect", { x: 0.12, y: 0.12, width: 2.16, height: 1.86 }));
el("clipPath", { id: "crtclip" }, defs).appendChild(el("rect", { x: 0.1, y: 0.1, width: 0.72, height: 0.58, rx: 0.06 }));

// the outdoors fades out toward the edges of the picture
{
  // ground is solid at the bottom and melts into the sky toward the horizon
  const fg = el("linearGradient", { id: "fadeG", gradientUnits: "userSpaceOnUse", x1: 0, y1: 30, x2: 0, y2: 270 }, defs);
  el("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0 }, fg);
  el("stop", { offset: 0.55, "stop-color": "#fff", "stop-opacity": 0.6 }, fg);
  el("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 1 }, fg);
  const mk = el("mask", { id: "fade", maskUnits: "userSpaceOnUse", x: -2000, y: -2000, width: 5000, height: 5000 }, defs);
  R(mk, -2000, -2000, 5000, 5000, "url(#fadeG)");
  const ff = el("linearGradient", { id: "fadeFarG", gradientUnits: "userSpaceOnUse", x1: 0, y1: -60, x2: 0, y2: 160 }, defs);
  el("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0 }, ff);
  el("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0.85 }, ff);
  const mf = el("mask", { id: "fadeFar", maskUnits: "userSpaceOnUse", x: -2000, y: -2000, width: 5000, height: 5000 }, defs);
  R(mf, -2000, -2000, 5000, 5000, "url(#fadeFarG)");
  const ft = el("linearGradient", { id: "fadeTownG", gradientUnits: "userSpaceOnUse", x1: 0, y1: -60, x2: 0, y2: 190 }, defs);
  el("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0 }, ft);
  el("stop", { offset: 0.5, "stop-color": "#fff", "stop-opacity": 0.75 }, ft);
  el("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 1 }, ft);
  const mt = el("mask", { id: "fadeTown", maskUnits: "userSpaceOnUse", x: -2000, y: -2000, width: 5000, height: 5000 }, defs);
  R(mt, -2000, -2000, 5000, 5000, "url(#fadeTownG)");
  const hz = el("radialGradient", { id: "horizon" }, defs);
  el("stop", { offset: 0, "stop-color": "#bff4ff", "stop-opacity": 0.45 }, hz);
  el("stop", { offset: 1, "stop-color": "#bff4ff", "stop-opacity": 0 }, hz);
  const ice = el("linearGradient", { id: "pondIce", x1: 0, y1: 0, x2: 1, y2: 1 }, defs);
  [["0", "#e9fbff"], ["0.5", "#9fe0f7"], ["1", "#5cc0ea"]].forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, ice));
  const lamp = el("radialGradient", { id: "lampGlow" }, defs);
  el("stop", { offset: 0, "stop-color": "#fffbe0", "stop-opacity": 0.9 }, lamp);
  el("stop", { offset: 1, "stop-color": "#bff6ff", "stop-opacity": 0 }, lamp);
}
el("ellipse", { cx: OX, cy: 120, rx: 900, ry: 120, fill: "url(#horizon)" }, svg); // glow along the horizon
const outFar = el("g", { mask: "url(#fadeFar)" }, svg);  // tall distant things (turbines)
const outBack = el("g", { mask: "url(#fade)" }, svg);   // filled in by the OUTSIDE section
const outTown = el("g", { mask: "url(#fadeTown)" }, svg); // the town behind the room, a bit less faded
const scene = el("g", {}, svg);

// ---- floor ----
box(scene, -0.4, -0.4, -0.45, N + 0.4, N + 0.4, 0.45, "#a9d9ee");   // the slab runs under the walls too, so their ends sit on it
const floor = planeZ(scene, 0, 0, 0);
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
  R(floor, i, j, 1, 1, (i + j) % 2 ? "#e4f6fd" : "#d2eef9");
  R(floor, i, j, 1, 1, "none", { stroke: "rgba(255,255,255,0.9)", "stroke-width": 0.03 });
}
// polished-ice reflections
el("polygon", { points: "1,0 3.2,0 0,3.2 0,1", fill: "#fff", opacity: 0.35 }, floor);
el("polygon", { points: "4.2,0 4.9,0 0,4.9 0,4.2", fill: "#fff", opacity: 0.25 }, floor);
el("polygon", { points: "8,2 10,2 4,10 2,10", fill: "#fff", opacity: 0.18 }, floor);

// ---- walls ----
const WALLC = "#9fd8ef";
box(scene, -0.4, -0.4, 0, 0.4, 0.4, WALL, WALLC);
box(scene, 0, -0.4, 0, N, 0.4, WALL, WALLC);   // right wall
box(scene, -0.4, 0, 0, 0.4, N, WALL, WALLC);   // left wall
function wallpaper(g) {
  R(g, 0, 0, N, WALL * 0.45, "url(#shine)", { opacity: 0.5 });
  el("path", { d: `M0 3.2 C2.5 1.6 5 4.2 ${N} 2.2 L${N} 2.9 C5 4.8 2.5 2.4 0 3.9 Z`, fill: "#fff", opacity: 0.32 }, g);
  el("path", { d: `M0 2.6 C3 1.2 6 3.4 ${N} 1.4`, stroke: "#fff", "stroke-width": 0.05, fill: "none", opacity: 0.7 }, g);
  el("path", { d: `M0 4.0 C3 3.0 6 4.6 ${N} 3.3`, stroke: "#e9fbff", "stroke-width": 0.03, fill: "none", opacity: 0.6 }, g);
  [[1.1, 1.0, 0.18], [2.0, 0.6, 0.09], [6.3, 0.9, 0.14], [8.6, 3.6, 0.2], [4.6, 3.8, 0.1], [9.3, 1.1, 0.08]].forEach(([cx, cy, r]) => {
    el("circle", { cx, cy, r, fill: "rgba(255,255,255,0.18)", stroke: "rgba(255,255,255,0.7)", "stroke-width": 0.02 }, g);
    el("circle", { cx: cx - r * 0.35, cy: cy - r * 0.35, r: r * 0.25, fill: "#fff", opacity: 0.7 }, g);
  });
  R(g, 0, 0, N, 0.12, "rgba(255,255,255,0.5)");
  R(g, 0, WALL - 0.32, N, 0.32, "#f6fcff");
  R(g, 0, WALL - 0.32, N, 0.14, "#ffffff");
  R(g, 0, WALL - 0.32, N, 0.03, "#9cc9de");
}
wallpaper(planeY(scene, 0, 0, WALL));
wallpaper(planeX(scene, 0, N, WALL));

// ---- window (right wall) ----
{
  const g = planeY(scene, 0, 1.3, 4.0);
  R(g, 0, 0, 2.4, 2.1, "#f4fbff");
  const view = el("g", { "clip-path": "url(#winclip)" }, g);
  R(view, 0, 0, 2.4, 2.1, "url(#sky)");
  // aurora
  const au = el("path", { d: "M-0.2 0.7 C0.5 0.2 1.2 0.9 2.6 0.35 L2.6 0.6 C1.2 1.15 0.5 0.45 -0.2 0.95 Z", fill: "url(#aurora)", opacity: 0.85 }, view);
  if (!reduced) el("animate", { attributeName: "opacity", values: "0.85;0.45;0.85", dur: "7s", repeatCount: "indefinite" }, au);
  el("circle", { cx: 1.9, cy: 0.35, r: 0.12, fill: "#f4fbff" }, view);
  el("circle", { cx: 1.9, cy: 0.35, r: 0.22, fill: "#fff", opacity: 0.2 }, view);
  // glacier mountains
  el("polygon", { points: "0,2.1 0,1.35 0.45,0.95 0.8,1.25 1.25,0.8 1.75,1.3 2.05,1.05 2.4,1.3 2.4,2.1", fill: "#cfeefc" }, view);
  el("polygon", { points: "0.45,0.95 0.62,1.12 0.45,1.6 0.3,1.2", fill: "#8fc9ea" }, view);
  el("polygon", { points: "1.25,0.8 1.45,1.0 1.3,1.7 1.1,1.0", fill: "#8fc9ea" }, view);
  el("polygon", { points: "2.05,1.05 2.2,1.2 2.0,1.7 1.9,1.2", fill: "#8fc9ea" }, view);
  // storm haze settling over the mountains
  const wh = el("linearGradient", { id: "winHaze", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el("stop", { offset: 0, "stop-color": "#e6f4ff", "stop-opacity": 0 }, wh);
  el("stop", { offset: 1, "stop-color": "#e6f4ff", "stop-opacity": 0.75 }, wh);
  R(view, 0, 0.75, 2.4, 0.85, "url(#winHaze)");
  // what's really out there: the bakery across the lane. Its aqua roof fills the bottom of the view.
  // chimney first, so the roof's snow sits in front of its base
  R(view, 0.72, 1.2, 0.22, 0.3, "#6f95b4"); R(view, 0.72, 1.2, 0.08, 0.3, "#9dbdd6");
  R(view, 0.68, 1.15, 0.3, 0.08, "#ffffff", { rx: 0.03 });
  const smoke = el("g", { opacity: 0.8 }, view);
  [[0.82, 1.04, 0.06], [0.9, 0.9, 0.08], [0.84, 0.72, 0.1]].forEach(([cx, cy, r]) => el("circle", { cx, cy, r, fill: "#f4fbff", opacity: 0.7 }, smoke));
  if (!reduced) el("animateTransform", { attributeName: "transform", type: "translate", values: "0 0.1; 0.06 -0.12", dur: "4s", repeatCount: "indefinite" }, smoke);
  // roof: glossy aqua with tile rows and staggered seams, gable edge on the right
  const ridge = 1.42, slope = 1.1, edgeU = (v) => 2.02 + (v - ridge) * slope;
  el("polygon", { points: `-0.1,${ridge} 2.02,${ridge} ${edgeU(2.2)},2.2 -0.1,2.2`, fill: "#3fb3e6" }, view);
  el("polygon", { points: `-0.1,${ridge} 2.02,${ridge} ${edgeU(1.62)},1.62 -0.1,1.62`, fill: "#6fd0f5" }, view);
  [1.62, 1.8, 1.98].forEach((v, i) => {
    el("line", { x1: -0.1, y1: v, x2: edgeU(v), y2: v, stroke: "#1f7fb4", "stroke-width": 0.025, opacity: 0.55 }, view);
    for (let u = -0.1 + (i % 2) * 0.13; u < edgeU(v + 0.18) - 0.05; u += 0.26)
      el("line", { x1: u, y1: v, x2: u, y2: v + 0.18, stroke: "#1f7fb4", "stroke-width": 0.018, opacity: 0.4 }, view);
  });
  R(view, -0.1, 1.64, 2.3, 0.03, "#ffffff", { opacity: 0.35 });                                   // gloss line
  // snow along the ridge, with a little thickness
  let cap = `M-0.1 ${ridge - 0.05} L2.06 ${ridge - 0.05}`, lip = "";
  const wv = (u) => ridge + 0.12 + 0.03 * Math.sin(u * 6.1) + 0.015 * Math.sin(u * 13.7);
  const us = Array.from({ length: 41 }, (_, i) => -0.1 + 2.16 * i / 40);
  us.slice().reverse().forEach((u) => (cap += ` L${u.toFixed(3)} ${wv(u).toFixed(3)}`));
  us.forEach((u) => (lip += `${u.toFixed(3)},${(wv(u) + 0.035).toFixed(3)} `));
  us.slice().reverse().forEach((u) => (lip += `${u.toFixed(3)},${wv(u).toFixed(3)} `));
  el("polygon", { points: lip, fill: "#a9cfe6" }, view);
  el("path", { d: cap + " Z", fill: "#f4fbff" }, view);
  // white gable trim down the right edge
  el("polygon", { points: `2.02,${ridge - 0.05} 2.12,${ridge - 0.05} ${edgeU(2.2) + 0.1},2.2 ${edgeU(2.2)},2.2`, fill: "#ffffff" }, view);
  // string lights draped along the eave
  const lights = el("g", { filter: "url(#tGlow)" }, view);
  el("path", { d: "M-0.1 1.86 Q0.25 1.93 0.6 1.86 Q0.95 1.93 1.3 1.86 Q1.65 1.93 2.0 1.86", fill: "none", stroke: "#2a5f80", "stroke-width": 0.012 }, view);
  [0.05, 0.25, 0.45, 0.75, 0.95, 1.15, 1.45, 1.65, 1.85].forEach((u, i) =>
    el("circle", { cx: u, cy: 1.885, r: 0.042, fill: ["#ffe7a8", "#9ff0ff", "#ffb3d1"][i % 3] }, lights));
  // snow
  const snow = el("g", {}, view);
  const sr = rng(3);
  for (let k = 0; k < 26; k++) el("circle", { cx: sr() * 2.4, cy: sr() * 2.1 - 2.1, r: 0.018 + sr() * 0.02, fill: "#fff" }, snow);
  for (let k = 0; k < 26; k++) el("circle", { cx: sr() * 2.4, cy: sr() * 2.1, r: 0.018 + sr() * 0.02, fill: "#fff" }, snow);
  animate(snow, { type: "translate", from: "0 0", to: "0.3 2.1", dur: "9s" });
  // clouds drift
  const clouds = el("g", {}, view);
  [[0.1, 0.35, 0.6], [1.2, 0.6, 0.45], [2.3, 0.25, 0.5]].forEach(([x, y, w]) => {
    el("ellipse", { cx: x + w / 2, cy: y + 0.06, rx: w / 2, ry: 0.07, fill: "#fff", opacity: 0.8 }, clouds);
  });
  animate(clouds, { type: "translate", from: "-2.6 0", to: "2.4 0", dur: "40s" });
  // frame
  R(g, 0.12, 0.12, 2.16, 0.9, "url(#shine)", { opacity: 0.35 });
  R(g, 0, 1.0, 2.4, 0.08, "#f4fbff"); R(g, 1.16, 0, 0.08, 2.1, "#f4fbff");
  R(g, 0, 0, 2.4, 2.1, "none", { stroke: "#a9d3e8", "stroke-width": 0.05 });
  box(scene, 1.2, 0, 1.78, 2.6, 0.28, 0.1, "#f4fbff");
  standee(scene, 1.6, 0.14, 1.88, CACTUS, CACTUS_PAL, 1.6);
}

// ---- corkboard of links (right wall) ----
{
  const h = hot(scene, "links", "corkboard: my links");
  const g = planeY(h, 0, 4.15, 4.15);
  R(g, 0.06, 0.08, 2.6, 1.6, "rgba(20,80,120,0.25)", { rx: 0.1 });
  R(g, 0, 0, 2.6, 1.6, "#eaf8ff", { rx: 0.1, stroke: "#ffffff", "stroke-width": 0.06 });
  R(g, 0.1, 0.1, 2.4, 1.4, "#c8ecfb", { rx: 0.06 });
  R(g, 0.1, 0.1, 2.4, 0.6, "url(#shine)", { rx: 0.06, opacity: 0.8 });
  const note = (x, y, rot, color, text, pin) => {
    const n = el("g", { transform: `translate(${x} ${y}) rotate(${rot})` }, g);
    R(n, 0.04, 0.05, 0.62, 0.42, "rgba(0,0,0,0.25)");
    R(n, 0, 0, 0.62, 0.42, color);
    T(n, 0.06, 0.27, 0.13, text, "#222");
    el("circle", { cx: 0.31, cy: 0.05, r: 0.05, fill: pin }, n);
  };
  note(0.22, 0.25, -4, "#fff7a8", "github", "#e33");
  note(1.0, 0.2, 3, "#ffd0e4", "linkedin", "#33e");
  note(1.75, 0.32, -2, "#c8f2ff", "email", "#2a2");
  note(0.55, 0.85, 5, "#ffffff", "résumé", "#e93");
  note(1.45, 0.9, -6, "#d7ffc4", "say hi!", "#e33");
}

// ---- guestbook door (right wall) ----
{
  const h = hot(scene, "guestbook", "door: sign the guestbook");
  const g = planeY(h, 0, 7.5, 3.5);
  R(g, 0, 0, 1.7, 3.5, "#ffffff");
  R(g, 0.12, 0.12, 1.46, 3.38, "#e3f2fa", { stroke: "#a9cfe3", "stroke-width": 0.03 });
  R(g, 0.3, 0.35, 1.1, 1.3, "#9fd9f2", { stroke: "#fff", "stroke-width": 0.04 });
  R(g, 0.3, 0.35, 1.1, 0.55, "url(#shine)");
  R(g, 0.3, 1.95, 1.1, 1.3, "#d4e9f4", { stroke: "#bcd9e8", "stroke-width": 0.03 });
  el("circle", { cx: 1.32, cy: 1.8, r: 0.08, fill: "#cfd8de", stroke: "#7d8c96", "stroke-width": 0.02 }, g);
  // hanging sign
  el("path", { d: "M0.85 0.55 L0.45 0.95 M0.85 0.55 L1.25 0.95", stroke: "#333", "stroke-width": 0.03, fill: "none" }, g);
  el("circle", { cx: 0.85, cy: 0.55, r: 0.04, fill: "#ccc" }, g);
  R(g, 0.25, 0.95, 1.2, 0.55, "#ffffff", { rx: 0.08, stroke: "#3aa0e0", "stroke-width": 0.04 });
  T(g, 0.31, 1.17, 0.15, "GUESTBOOK", "#1677c9");
  T(g, 0.38, 1.38, 0.12, "sign me!", "#333");
  const mat2 = planeZ(scene, 0.01, 7.6, 0.15);
  R(mat2, 0, 0, 1.5, 0.9, "#3fb6e8", { rx: 0.12 });
  T(mat2, 0.2, 0.56, 0.24, "HELLO", "#eafaff");
}

// ---- "hello my name is" poster (left wall, above the robot) ----
{
  const h = hot(scene, "about", "poster: about me");
  const g = planeX(h, 0, 2.25, 4.45);
  R(g, 0.05, 0.06, 1.6, 1.25, "rgba(0,0,0,0.25)");
  R(g, 0, 0, 1.6, 1.25, "#ffffff");
  R(g, 0, 0, 1.6, 0.42, "#1f8ce0"); R(g, 0, 0, 1.6, 0.2, "#fff", { opacity: 0.3 });
  T(g, 0.28, 0.25, 0.2, "HELLO", "#fff");
  T(g, 0.35, 0.37, 0.09, "my name is", "#fff");
  T(g, 0.2, 0.88, 0.32, "andre", "#0d4d8c");
  R(g, 0.1, 1.02, 1.4, 0.03, "#ccc");
  R(g, -0.08, -0.06, 0.3, 0.12, "rgba(255,245,200,0.8)", { transform: "rotate(-20)" });
  R(g, 1.35, -0.02, 0.3, 0.12, "rgba(255,245,200,0.8)", { transform: "rotate(18 1.5 0)" });
}

// ---- boxing gloves (left wall) ----
{
  const h = hot(scene, "gloves", "Keyboard Warrior: boxing glove controllers");
  const g = planeX(h, 0, 4.0, 4.0);
  el("circle", { cx: 0.75, cy: 0.1, r: 0.06, fill: "#888" }, g);
  el("path", { d: "M0.75 0.1 L0.35 0.75 M0.75 0.1 L1.1 0.9", stroke: "#eee", "stroke-width": 0.04, fill: "none" }, g);
  sprite(g, GLOVE, GLOVE_PAL, 0.0, 0.65, 0.09);
  sprite(g, GLOVE, GLOVE_PAL, 0.72, 0.8, 0.09);
  // the wires that make them controllers
  el("path", { d: "M0.5 1.85 C0.5 2.4 1.2 2.2 1.2 2.9 M1.15 2.0 C1.2 2.4 1.5 2.5 1.3 2.9", stroke: "#2b2b2b", "stroke-width": 0.035, fill: "none" }, g);
  R(g, 1.1, 2.85, 0.35, 0.2, "#2a6a3a"); R(g, 1.15, 2.9, 0.08, 0.05, "#ffd34d");
}

// ---- trophy shelf (left wall) ----
{
  const h = hot(scene, "trophies", "trophy shelf");
  box(h, 0, 4.4, 2.45, 0.6, 1.9, 0.08, "#c6f0ff");
  [[4.55], [6.1]].forEach(([y]) => box(h, 0, y, 2.15, 0.08, 0.08, 0.3, "#b8c7d1"));
  standee(h, 0.3, 4.9, 2.55, TROPHY, TROPHY_PAL, 1.7);
  standee(h, 0.3, 5.75, 2.55, TROPHY, TROPHY_PAL, 1.4);
}

// ---- hit counter (left wall) ----
const visits = (() => {
  const n = Number(localStorage.getItem("visits") || 1336) + 1;
  localStorage.setItem("visits", n);
  return String(n).padStart(6, "0");
})();
{
  const g = planeX(scene, 0, 8.7, 4.35);
  R(g, 0, 0, 1.75, 0.62, "#eef7fc", { rx: 0.08, stroke: "#9cc3d8", "stroke-width": 0.03 });
  R(g, 0.08, 0.2, 1.59, 0.34, "#06304a", { rx: 0.04 });
  T(g, 0.12, 0.15, 0.1, "VISITORS", "#3d6a85");
  T(g, 0.14, 0.47, 0.27, visits, "#7ff6ff"); R(g, 0.08, 0.2, 1.59, 0.14, "#fff", { opacity: 0.12 });
}

// ---- rug: a play-mat with a road for Posty ----
{
  const g = planeZ(scene, 0.01, 2.7, 2.7);
  R(g, 0.06, 0.08, 4.8, 4.8, "rgba(0,0,0,0.2)", { rx: 0.3 });
  R(g, 0, 0, 4.8, 4.8, "#79d35a", { rx: 0.3 });
  R(g, 0.1, 0.1, 4.6, 4.6, "none", { rx: 0.25, stroke: "#ffffff", "stroke-width": 0.06, "stroke-dasharray": "0.15 0.1" });
  R(g, 0.55, 0.55, 3.7, 3.7, "#6c7f8f", { rx: 0.2 });
  R(g, 1.45, 1.45, 1.9, 1.9, "#79d35a", { rx: 0.12 });
  R(g, 1.0, 1.0, 2.8, 2.8, "none", { stroke: "#ffd34d", "stroke-width": 0.05, "stroke-dasharray": "0.2 0.18" });
  R(g, 1.9, 1.9, 1.0, 0.8, "#3fc3f0", { rx: 0.35 });
  R(g, 2.05, 2.05, 0.3, 0.1, "#a8e2ff");
  // little houses posty delivers to
  [[0.12, 1.6, "#ff8a5c"], [4.25, 2.6, "#ffd34d"], [2.6, 4.27, "#ff6fae"]].forEach(([x, y, c]) => {
    R(g, x, y, 0.42, 0.42, c); R(g, x + 0.1, y + 0.1, 0.22, 0.22, "#fff");
  });
}

// ---- moonlight through the window: each pane casts its own shaft, so the frame's cross shows on the floor ----
const BEAM = { dx: 0.5, dy: 0.85 };          // how far the light travels in x and y per unit it falls
const beamFloor = (x, z) => P(x + z * BEAM.dx, z * BEAM.dy, 0);
const PANES = [[0.12, 1.16, 0.12, 1.0], [1.24, 2.28, 0.12, 1.0], [0.12, 1.16, 1.08, 1.98], [1.24, 2.28, 1.08, 1.98]]
  .map(([u0, u1, v0, v1]) => ({ x0: 1.3 + u0, x1: 1.3 + u1, zt: 4.0 - v0, zb: 4.0 - v1 }));
function hull(ps) {
  ps = ps.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of ps) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of ps.slice().reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
{
  // the light patches on the floor, soft-edged
  const lit = el("g", { filter: "url(#softT)", opacity: 0.6 }, scene);
  const sg = el("linearGradient", { id: "shaftG", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el("stop", { offset: 0, "stop-color": "#f4fdff", "stop-opacity": 0.42 }, sg);
  el("stop", { offset: 0.6, "stop-color": "#e0f8ff", "stop-opacity": 0.2 }, sg);
  el("stop", { offset: 1, "stop-color": "#d4f4ff", "stop-opacity": 0.1 }, sg);
  PANES.forEach(({ x0, x1, zt, zb }) =>
    el("polygon", { points: pts([beamFloor(x0, zb), beamFloor(x1, zb), beamFloor(x1, zt), beamFloor(x0, zt)]), fill: "#bfeeff" }, lit));
}

// ---- badminton robot (back corner) ----
{
  const h = hot(scene, "robot", "humanoid robot: WATonomous");
  el("ellipse", { cx: P(0.95, 1.0)[0], cy: P(0.95, 1.0)[1], rx: 20, ry: 9, fill: "rgba(0,0,0,0.22)" }, h);
  box(h, 0.35, 0.82, 0.95, 0.16, 0.18, 0.7, "#c9ced6");      // left arm
  box(h, 0.6, 0.85, 0, 0.22, 0.24, 0.95, "#d4d8de");         // legs
  box(h, 1.0, 0.85, 0, 0.22, 0.24, 0.95, "#d4d8de");
  const torso = box(h, 0.52, 0.75, 0.95, 0.76, 0.44, 0.78, "#eef1f5");
  const chest = planeY(torso, 1.19, 0.52, 1.6);
  R(chest, 0.18, 0.12, 0.4, 0.2, "#2b2f3a"); R(chest, 0.24, 0.17, 0.08, 0.08, "#ff8a00"); R(chest, 0.4, 0.17, 0.12, 0.04, "#38ff5a");
  box(h, 0.84, 0.88, 1.73, 0.12, 0.12, 0.08, "#888");        // neck
  const head = gbox(h, 0.68, 0.78, 1.8, 0.45, 0.36, 0.38, "#2b3a4a", 0.25);
  const face = planeY(head, 1.14, 0.68, 2.12);
  R(face, 0.06, 0.08, 0.33, 0.1, "#38e1ff");
  box(h, 1.28, 0.88, 1.15, 0.15, 0.16, 0.62, "#c9ced6");     // racket arm, raised
  const [rx, ry] = P(1.36, 0.96, 1.85);
  const racket = el("g", { transform: `translate(${rx} ${ry}) rotate(28)` }, h);
  R(racket, -1, -26, 2, 26, "#333");
  el("ellipse", { cx: 0, cy: -34, rx: 7, ry: 10, fill: "rgba(255,255,255,0.15)", stroke: "#e33b3b", "stroke-width": 2 }, racket);
  for (let k = -5; k <= 5; k += 2.5) {
    el("line", { x1: k, y1: -43, x2: k, y2: -25, stroke: "rgba(255,255,255,0.5)", "stroke-width": 0.5 }, racket);
    el("line", { x1: -6, y1: -34 + k * 1.4, x2: 6, y2: -34 + k * 1.4, stroke: "rgba(255,255,255,0.5)", "stroke-width": 0.5 }, racket);
  }
  const sh = standee(h, 2.3, 1.6, 3.1, SHUTTLE, SHUTTLE_PAL, 1.6);
  const bob = el("g", {}, h); bob.appendChild(sh);
  animate(bob, { type: "translate", values: "0 0; 0 -5; 0 0", dur: "1.6s" });
}

// ---- workbench (right wall, under the corkboard) ----
{
  const h = hot(scene, "bench", "workbench: what i'm building now");
  box(h, 4.1, 0.2, 0, 0.12, 0.12, 1.3, "#a9bac6");
  box(h, 6.85, 0.2, 0, 0.12, 0.12, 1.3, "#a9bac6");
  box(h, 4.1, 0.25, 0.35, 2.85, 1.05, 0.08, "#dbe8f0");
  gbox(h, 4.25, 0.35, 0.43, 0.7, 0.6, 0.35, "#2fa3e0");          // bin on the shelf
  box(h, 4.1, 1.2, 0, 0.12, 0.12, 1.3, "#a9bac6");
  box(h, 6.85, 1.2, 0, 0.12, 0.12, 1.3, "#a9bac6");
  box(h, 4.0, 0.15, 1.3, 3.1, 1.25, 0.12, "#f2f8fb");
  gbox(h, 4.25, 0.3, 1.42, 0.8, 0.45, 0.32, "#e8433b");          // toolbox
  box(h, 4.5, 0.42, 1.74, 0.3, 0.2, 0.06, "#333");
  const crate = box(h, 5.25, 0.25, 1.42, 0.78, 0.62, 0.55, "#c9a26a");
  const lab = planeY(crate, 0.87, 5.25, 1.9);
  T(lab, 0.06, 0.2, 0.13, "POSTY", "#5a3a10"); T(lab, 0.06, 0.36, 0.1, "PARTS", "#5a3a10");
  box(h, 6.2, 0.35, 1.42, 0.55, 0.42, 0.18, "#3a3f4a");         // soldering station
  const disp = planeY(h, 0.77, 6.2, 1.57);
  R(disp, 0.08, 0.03, 0.22, 0.08, "#ff5a2a");
  standee(h, 6.75, 0.95, 1.42, IRON, IRON_PAL, 2);
  // spare wheel lying flat
  const [wx, wy] = P(5.9, 1.05, 1.42);
  el("ellipse", { cx: wx, cy: wy - 2, rx: 9, ry: 4.5, fill: "#222", stroke: "#000", "stroke-width": 0.6 }, h);
  el("ellipse", { cx: wx, cy: wy - 2.5, rx: 3.5, ry: 1.8, fill: "#999" }, h);
}

// ---- desk, computer, chair (left wall) ----
{
  const h = hot(scene, "games", "computer: my roblox games");
  box(h, 0, 8.35, 0, 1.4, 1.0, 1.3, "#e6f1f7");                 // drawers
  const dr = planeX(h, 1.4, 9.35, 1.3);
  [0.15, 0.55, 0.95].forEach((v) => { R(dr, 0.1, v, 0.8, 0.3, "#f4fafd", { stroke: "#a9bac6", "stroke-width": 0.02 }); R(dr, 0.4, v + 0.12, 0.2, 0.05, "#8aa0ad"); });
  box(h, 1.25, 6.7, 0, 0.12, 0.12, 1.3, "#a9bac6");
  box(h, 0, 6.6, 1.3, 1.55, 2.85, 0.12, "#f7fbfd");             // desktop
  el("g", { opacity: 0.85 }, h).appendChild(box(null, 0.1, 7.15, 1.42, 0.9, 1.0, 0.9, "#35b6d6"));            // crt back
  const crt = gbox(h, 0.55, 7.05, 1.42, 0.65, 1.2, 0.98, "#52cde6", 0.4);
  const scr = planeX(crt, 1.2, 8.13, 2.3);
  R(scr, 0, 0, 0.92, 0.78, "#e8f8fc", { rx: 0.08 });
  const v = el("g", { "clip-path": "url(#crtclip)" }, scr);
  R(v, 0, 0, 1, 1, "#7fd0ff");
  R(v, 0, 0.5, 1, 0.3, "#4caf4f"); R(v, 0, 0.5, 1, 0.04, "#7fe07a");
  [[0.12, 0.42], [0.22, 0.42], [0.6, 0.34], [0.7, 0.34], [0.7, 0.42]].forEach(([x, y]) => { R(v, x, y, 0.1, 0.08, "#c47a3b"); R(v, x, y, 0.1, 0.02, "#e09a5a"); });
  const avatar = el("g", {}, v);
  R(avatar, 0.4, 0.27, 0.08, 0.08, "#ffd34d"); R(avatar, 0.39, 0.35, 0.1, 0.09, "#3366ff"); R(avatar, 0.39, 0.44, 0.04, 0.06, "#2c8c3a"); R(avatar, 0.45, 0.44, 0.04, 0.06, "#2c8c3a");
  animate(avatar, { type: "translate", values: "0 0; 0 -0.08; 0 0; 0 0", dur: "1.2s" });
  const coin = el("circle", { cx: 0.66, cy: 0.24, r: 0.03, fill: "#ffe14d" }, v);
  if (!reduced) el("animate", { attributeName: "r", values: "0.03;0.012;0.03", dur: "0.8s", repeatCount: "indefinite" }, coin);
  for (let k = 0.1; k < 0.7; k += 0.04) R(v, 0, k, 1, 0.015, "rgba(0,0,0,0.12)");
  R(v, 0.12, 0.12, 0.3, 0.06, "rgba(255,255,255,0.25)");
  R(scr, 0.38, 0.72, 0.16, 0.03, "#56ff6a");
  box(h, 1.22, 7.25, 1.42, 0.28, 0.85, 0.05, "#eef5f9");        // keyboard
  box(h, 1.25, 8.35, 1.42, 0.12, 0.08, 0.04, "#eef5f9");        // mouse
  standee(h, 0.5, 8.75, 1.42, MUG, MUG_PAL, 1.5);
  // floppies
  box(h, 0.25, 8.55, 1.42, 0.35, 0.35, 0.03, "#2b2bb0");
  box(h, 0.3, 8.6, 1.45, 0.35, 0.35, 0.03, "#e0403a");
  // chair
  box(scene, 1.95, 7.45, 0, 0.6, 0.6, 0.05, "#b8c7d1");
  box(scene, 2.2, 7.7, 0.05, 0.1, 0.1, 0.65, "#d6e2ea");
  gbox(scene, 1.85, 7.35, 0.7, 0.8, 0.8, 0.14, "#2fa3e0");
  gbox(scene, 2.55, 7.35, 0.84, 0.13, 0.8, 0.95, "#2fa3e0");
}

// ---- sunbeam through the air (drawn over the furniture) ----
{
  const shafts = el("g", { "pointer-events": "none" }, scene);
  PANES.forEach(({ x0, x1, zt, zb }) => {
    const win = [P(x0, 0, zt), P(x1, 0, zt), P(x1, 0, zb), P(x0, 0, zb)];
    const flo = [beamFloor(x0, zt), beamFloor(x1, zt), beamFloor(x1, zb), beamFloor(x0, zb)];
    el("polygon", { points: pts(hull(win.concat(flo))), fill: "url(#shaftG)" }, shafts);
  });
  // a few motes drifting in the light
  const r = rng(77);
  for (let i = 0; i < 14; i++) {
    const t = r(), pn = PANES[i % 4], x = pn.x0 + r() * (pn.x1 - pn.x0), z = pn.zb + r() * (pn.zt - pn.zb);
    const fz = z * (1 - t), [mx, my] = P(x + (z - fz) * BEAM.dx, (z - fz) * BEAM.dy, fz);
    const m = el("circle", { cx: mx, cy: my, r: 0.6 + r() * 0.6, fill: "#fff", opacity: 0.35 + r() * 0.35 }, shafts);
    if (!reduced) el("animateTransform", { attributeName: "transform", type: "translate", values: `0 0; ${2 - r() * 4} ${-3 - r() * 3}; 0 0`, dur: 6 + r() * 6 + "s", repeatCount: "indefinite" }, m);
  }
}

// ================= Posty =================
const postyHot = hot(scene, "posty", "Posty: click me!");
const ROUTE = [[3.3, 3.3], [6.4, 3.3], [6.4, 6.4], [3.3, 6.4]];
const DIRS = ["+x", "+y", "-x", "-y"];
// Posty, the real one: a plywood deck, two big wheels up front with the electronics
// taped down between them, a cardboard tray of drinks on the back, and a little
// camera bar between the wheels (given a face, because it deserves one)
function drawPosty(x, y, dir, bump, into) {
  const g = into || postyHot;
  if (!into) g.replaceChildren();
  const cx = x + 0.4, cy = y + 0.4, s = dir[0] === "+" ? 1 : -1, ax = dir[1] === "x";
  const L = 1.25, W = 0.9, Z = 0.15 + bump, T = 0.05, D = Z + T;
  // local (along, across) rect -> world [x, y, w, d]; along points the way it drives
  const wr = (a, c, la, lc) => {
    const al = s > 0 ? a : -a - la;
    return ax ? [cx + al, cy + c, la, lc] : [cx + c, cy + al, lc, la];
  };
  const depth = (a, c, la, lc) => { const [X, Y, w, d] = wr(a, c, la, lc); return X + w / 2 + Y + d / 2; };
  const bx = (a, c, la, lc, z, h, col, gl) => { const [X, Y, w, d] = wr(a, c, la, lc); return gl ? gbox(g, X, Y, z, w, d, h, col, gl) : box(g, X, Y, z, w, d, h, col); };
  let top;
  const tr = (a, c, la, lc, fill, extra) => { const [X, Y, w, d] = wr(a, c, la, lc); return R(top, X, Y, w, d, fill, extra); };
  const tp = (list) => list.map(([a, c]) => { const al = s * a; return ax ? [cx + al, cy + c] : [cx + c, cy + al]; }).map(([X, Y]) => `${X.toFixed(3)},${Y.toFixed(3)}`).join(" ");

  const [sx, sy] = P(cx, cy);
  el("ellipse", { cx: sx, cy: sy, rx: 32, ry: 14, fill: "rgba(10,60,100,0.25)" }, g);

  // big wheels at the front corners, in the plane of the side
  const axle = L / 2 - 0.2, WR = 0.2;
  const wheel = (side) => {
    const off = side * (W / 2 + 0.06), along = s * axle;
    [[-0.08 * side, "#121317"], [0, null]].forEach(([dz, flat]) => {
      const o = off + dz;
      const pl = ax ? planeY(g, cy + o, 0, WR) : planeX(g, cx + o, 0, WR);
      const u = ax ? cx + along : -(cy + along);
      el("circle", { cx: u, cy: 0, r: WR, fill: flat || "#24262c", stroke: "#0c0d10", "stroke-width": 0.02 }, pl);
      if (!flat) {
        el("circle", { cx: u, cy: 0, r: WR * 0.42, fill: "#5d636c" }, pl);
        el("circle", { cx: u, cy: 0, r: WR * 0.18, fill: "#d3dae0" }, pl);
        el("path", { d: `M${u - WR * 0.75} ${-WR * 0.2} A${WR * 0.8} ${WR * 0.8} 0 0 1 ${u - WR * 0.2} ${-WR * 0.75}`, stroke: "#6a707a", "stroke-width": 0.03, fill: "none", "stroke-linecap": "round" }, pl);
      }
    });
  };
  wheel(-1);                                                            // far wheel
  [-1, 1].forEach((k) => bx(-L / 2 + 0.07, k * (W / 2 - 0.12) - 0.04, 0.09, 0.09, 0, Z, "#2a2c32")); // casters
  bx(-L / 2, -W / 2, L, W, Z, T, "#d6a86e");                            // plywood deck
  top = planeZ(g, D, 0, 0);
  for (let k = -0.36; k <= 0.36; k += 0.09) tr(-L / 2 + 0.03, k, L - 0.06, 0.008, "#b8864e", { opacity: 0.5 });
  // motor mounts by the wheels
  [-1, 1].forEach((k) => tr(axle - 0.04, k > 0 ? W / 2 - 0.1 : -W / 2 + 0.02, 0.08, 0.08, "#c3c9cf", { stroke: "#8c939a", "stroke-width": 0.01 }));
  // green tape slapped across the front, between the wheels
  [[axle - 0.02, -0.4, 0.1, 0.8], [axle - 0.17, -0.32, 0.09, 0.66], [axle - 0.3, -0.22, 0.08, 0.3], [axle - 0.25, -0.15, 0.32, 0.08], [axle - 0.28, 0.12, 0.3, 0.08], [axle - 0.12, 0.25, 0.08, 0.18]]
    .forEach(([a, c, la, lc]) => tr(a, c, la, lc, "#3fd06a", { opacity: 0.9 }));
  // boards + wires
  tr(axle - 0.2, -0.1, 0.12, 0.14, "#2f6e4f"); tr(axle - 0.18, 0.06, 0.1, 0.1, "#f4f6f8", { stroke: "#c9d0d6", "stroke-width": 0.01 });
  [["#22242a", [[axle - 0.02, -0.38], [axle - 0.12, -0.2], [axle - 0.14, 0.0], [axle - 0.04, 0.38]]],
   ["#e04848", [[axle - 0.2, -0.05], [axle - 0.08, 0.08], [axle - 0.16, 0.2]]],
   ["#f2a23c", [[axle - 0.25, 0.05], [axle - 0.1, -0.12], [axle - 0.02, -0.1]]],
   ["#22242a", [[axle - 0.28, -0.05], [axle - 0.36, -0.12], [axle - 0.42, -0.08]]]]
    .forEach(([c, ps]) => el("polyline", { points: tp(ps), fill: "none", stroke: c, "stroke-width": 0.02, "stroke-linecap": "round", "stroke-linejoin": "round" }, top));

  // the parts that stand up, drawn back to front for whichever way it's driving
  const parts = [];
  // power bank, lying in the middle
  parts.push([depth(axle - 0.5, -0.3, 0.12, 0.26), () => {
    bx(axle - 0.5, -0.3, 0.12, 0.26, D, 0.05, "#2b2d33", 0.15);
    const [X, Y, w, d] = wr(axle - 0.5, -0.3, 0.12, 0.26); R(planeZ(g, D + 0.05, 0, 0), X + w * 0.2, Y + d * 0.2, w * 0.6, d * 0.15, "#2f8cff");
  }]);
  // cardboard drink tray, centred on the back half
  const ta = -L / 2 + 0.05, tl = 0.5, tc = -0.34, tw = 0.68, th = 0.14, tk = 0.025, kraft = "#d2a771";
  const walls = [[ta, tc, tk, tw], [ta + tl - tk, tc, tk, tw], [ta, tc, tl, tk], [ta, tc + tw - tk, tl, tk]];
  const tray = () => {
    tr(ta, tc, tl, tw, "#b98d58");
    walls.sort((p, q) => depth(...p) - depth(...q));
    walls.slice(0, 2).forEach((w) => bx(...w, D, th, kraft));
    // a divider, and three cans lying on their sides
    bx(ta + tk, -0.06, tl - 2 * tk, tk, D, th * 0.6, kraft);
    const cans = [[ta + 0.08, "#d9dde2"], [ta + 0.2, "#e6e65a"], [ta + 0.32, "#f39ac7"]];
    if (depth(ta + 0.32, 0, 0.1, 0.1) < depth(ta + 0.08, 0, 0.1, 0.1)) cans.reverse();
    cans.forEach(([a, c]) => {
      bx(a, -0.2, 0.1, 0.28, D, 0.09, c, 0.4);
      bx(a + 0.015, -0.22, 0.07, 0.02, D + 0.01, 0.07, "#b9c0c7");
    });
    walls.slice(2).forEach((w) => {
      const wall = bx(...w, D, th, kraft);
      // white REAL TEA ENERGY labels on the outward faces you can see
      const [X, Y, ww, dd] = wr(...w);
      const lab = (pl, len) => {
        for (let k = 0; k < 3; k++) {
          R(pl, 0.02 + k * len / 3, 0.035, len / 3 - 0.03, 0.08, "#f6f7f5");
          R(pl, 0.05 + k * len / 3, 0.065, len / 3 - 0.1, 0.02, "#2b2d33");
        }
      };
      if (dd === tk && Math.abs(Y + dd - (cy + (ax ? tc + tw : 0)) - 0) < 9) {
        if (ax && Y > cy) lab(planeY(wall, Y + dd, X, D + th), ww);
      }
      if (ww === tk && !ax && X > cx) lab(planeX(wall, X + ww, Y + dd, D + th), dd);
    });
  };
  parts.push([depth(ta, tc, tl, tw), tray]);
  // camera bar between the wheels, with the face
  const ca = axle - 0.03, cc = -0.17, cl = 0.13, cw = 0.34, chh = 0.17;
  parts.push([depth(ca, cc, cl, cw), () => {
    bx(ca, cc, cl, cw, D, chh, "#30333b", 0.28);
    if (s > 0) {
      const [X, Y] = wr(ca, cc, cl, cw);
      const f = ax ? planeX(g, X + cl, Y + cw, D + chh) : planeY(g, Y + cl, X, D + chh);
      R(f, 0.03, 0.025, 0.28, 0.11, "#0f1a24", { rx: 0.03 });
      R(f, 0.07, 0.045, 0.06, 0.065, "#5fe6ff", { rx: 0.02 }); R(f, 0.21, 0.045, 0.06, 0.065, "#5fe6ff", { rx: 0.02 });
      R(f, 0.08, 0.05, 0.02, 0.02, "#fff"); R(f, 0.22, 0.05, 0.02, 0.02, "#fff");
      R(f, 0.14, 0.115, 0.07, 0.02, "#5fe6ff", { rx: 0.01 });
    }
    // antenna, kept from the old Posty
    const [ex, ey] = wr(ca + cl / 2 - 0.025, cc + cw / 2 - 0.025, 0.05, 0.05);
    box(g, ex, ey, D + chh, 0.04, 0.04, 0.2, "#555");
    box(g, ex - 0.04, ey - 0.04, D + chh + 0.2, 0.12, 0.12, 0.09, "#ff3366");
  }]);
  parts.sort((p, q) => p[0] - q[0]).forEach(([, f]) => f());
  wheel(1);                                                             // near wheel
}
const SPEED = 0.8, SEG = 3.1;
if (reduced) drawPosty(4.7, 6.4, "+x", 0);
else {
  // Posty is drawn once facing each way, then slid along each side of the loop by the GPU compositor:
  // no redrawing while it drives. Each drawing shows only during its own side of the loop.
  const LOOP = (4 * SEG / SPEED) * 1000, BOB = (Math.PI / 9 / SPEED) * 1000;
  ROUTE.forEach(([ax, ay], i) => {
    const [bx, by] = ROUTE[(i + 1) % 4], dx = ((bx - ax) - (by - ay)) * HX, dy = ((bx - ax) + (by - ay)) * HY;
    const slide = el("g", {}, postyHot), bob = el("g", {}, slide);
    drawPosty(ax, ay, DIRS[i], 0, bob);
    const a = i / 4, z = (i + 1) / 4;
    const show = i === 0 ? [{ offset: 0, opacity: 1 }, { offset: z, opacity: 0 }, { offset: 1, opacity: 0 }]
      : [{ offset: 0, opacity: 0 }, { offset: a, opacity: 1 }, { offset: z, opacity: z < 1 ? 0 : 1 }, ...(z < 1 ? [{ offset: 1, opacity: 0 }] : [])];
    slide.animate(show.map((k) => ({ ...k, easing: "step-end" })), { duration: LOOP, iterations: Infinity });
    slide.animate([{ offset: 0, transform: "translate(0px, 0px)" }, { offset: a, transform: "translate(0px, 0px)" },
      { offset: z, transform: `translate(${dx}px, ${dy}px)` }, { offset: 1, transform: `translate(${dx}px, ${dy}px)` }], { duration: LOOP, iterations: Infinity });
    // the little bounce from the bumpy mat
    bob.animate([{ transform: "translate(0px, 0px)", easing: "ease-out" }, { transform: `translate(0px, ${-0.03 * ZH}px)`, easing: "ease-in" }, { transform: "translate(0px, 0px)" }],
      { duration: BOB, iterations: Infinity });
  });
}

// ---- side table with C-Space, the RFID exercise station (front corner) ----
{
  const h = hot(scene, "cspace", "C-Space: RFID exercise station");
  const X = 8.25, Y = 8.25, S = 1.4, TH = 0.75;                  // table footprint and height
  el("ellipse", { cx: P(X + S / 2, Y + S / 2)[0], cy: P(X + S / 2, Y + S / 2)[1] + 2, rx: 30, ry: 14, fill: "rgba(0,0,0,0.14)" }, h);
  [[0, 0], [S - 0.12, 0], [0, S - 0.12], [S - 0.12, S - 0.12]].forEach(([dx, dy]) => box(h, X + dx, Y + dy, 0, 0.12, 0.12, TH, "#a9bac6"));
  gbox(h, X - 0.05, Y - 0.05, TH, S + 0.1, S + 0.1, 0.1, "#f2f8fb", 0.3);
  const Z = TH + 0.1;
  // the station: a grey 3D-printed wedge, tall at the back (screen end) and sloping down to the buttons,
  // under a black faceplate
  const sx = X + 0.2, sy = Y + 0.18, sw = 1.0, sd = 0.82, hb = 0.46, hf = 0.17, SC = "#b9c0c8";
  const st = { stroke: shade(SC, -0.38), "stroke-width": 0.5, "stroke-linejoin": "round" };
  el("polygon", { points: pts([P(sx, sy + sd, Z), P(sx + sw, sy + sd, Z), P(sx + sw, sy + sd, Z + hf), P(sx, sy + sd, Z + hf)]), fill: shade(SC, -0.05), ...st }, h);
  el("polygon", { points: pts([P(sx + sw, sy, Z), P(sx + sw, sy + sd, Z), P(sx + sw, sy + sd, Z + hf), P(sx + sw, sy, Z + hb)]), fill: shade(SC, -0.27), ...st }, h);
  const slope = (hb - hf) / sd, zAt = (v) => Z + hb - slope * v;  // height of the faceplate v tiles toward you
  const top = el("g", { transform: mat(HX, HY, -HX, HY + slope * ZH, P(sx, sy, Z + hb)) }, h); // u along x, v down the slope
  R(top, 0, 0, sw, sd, "#23262b", { stroke: "#111", "stroke-width": 0.02 });
  R(top, 0.3, 0.08, 0.42, 0.12, "#1f6bff", { rx: 0.02 });          // the blue LCD
  R(top, 0.33, 0.11, 0.3, 0.025, "#bfe0ff"); R(top, 0.33, 0.155, 0.18, 0.025, "#bfe0ff");
  R(top, 0.08, 0.1, 0.13, 0.08, "#0a0d12"); R(top, 0.81, 0.1, 0.13, 0.08, "#0a0d12");   // the little OLEDs
  R(top, 0.1, 0.13, 0.08, 0.015, "#8fd8ff"); R(top, 0.83, 0.13, 0.08, 0.015, "#8fd8ff");
  el("circle", { cx: 0.085, cy: 0.6, r: 0.058, fill: "#f4f4f4" }, top);   // BACK
  el("circle", { cx: 0.5, cy: 0.6, r: 0.058, fill: "#f4f4f4" }, top);   // OK
  R(top, 0.6, 0.44, 0.33, 0.28, "none", { rx: 0.04, stroke: "#e8e8e8", "stroke-width": 0.02 }); // TAP pad
  [0.06, 0.1, 0.14].forEach((r) => el("path", { d: `M${0.68 + r * 0.7} ${0.58 - r} A${r} ${r} 0 0 1 ${0.68 + r * 0.7} ${0.58 + r}`, stroke: "#e8e8e8", "stroke-width": 0.018, fill: "none" }, top));
  // the REPS dial stands up square to the sloped faceplate: copies of its face stacked along the slope's normal
  {
    const L = Math.hypot(1, slope), n = (t) => [-(slope * t / L) * HX, (slope * t / L) * HY - (t / L) * ZH];
    const O = P(sx, sy, Z + hb), DH = 0.12, K = 7;
    const face = (t) => el("g", { transform: mat(HX, HY, -HX, HY + slope * ZH, [O[0] + n(t)[0], O[1] + n(t)[1]]) }, h);
    for (let k = 0; k <= K; k++) el("circle", { cx: 0.29, cy: 0.6, r: 0.11, fill: k ? "#8f959d" : "#7d838b" }, face(DH * k / K));
    const cap = face(DH);
    el("circle", { cx: 0.29, cy: 0.6, r: 0.11, fill: "#c3c8ce", stroke: "#7d838b", "stroke-width": 0.015 }, cap);
    el("line", { x1: 0.29, y1: 0.6, x2: 0.37, y2: 0.53, stroke: "#4a4f56", "stroke-width": 0.025 }, cap);
  }
  // a blue RFID fob left on the table
  const fob = planeZ(h, Z + 0.01, X + 0.3, Y + 1.12);
  R(fob, 0, 0, 0.24, 0.16, "#2f5fd0", { rx: 0.07 }); el("circle", { cx: 0.05, cy: 0.08, r: 0.025, fill: "#f2f8fb" }, fob);
}

// ================= sounds (only ever on click) =================
let audio;
function beep(notes, type = "square", vol = 0.06) {
  audio = audio || new AudioContext();
  const o = audio.createOscillator(), gn = audio.createGain();
  o.type = type; gn.gain.value = vol;
  notes.forEach(([f, at]) => o.frequency.setValueAtTime(f, audio.currentTime + at));
  o.connect(gn).connect(audio.destination);
  o.start(); o.stop(audio.currentTime + notes[notes.length - 1][1] + 0.1);
}

// ================= the messenger windows =================
// Each project opens as a chat window. Edit the words here.
// the guestbook lives on Atabook (free, no login for visitors). Paste your guestbook's link here;
// until there is one, the door offers email instead.
const GUESTBOOK = "https://andre5123.atabook.org/";
const WINDOWS = {
  about: {
    title: "andre - Conversation", icon: "👋", status: "online · first-year CompE @ Waterloo",
    log: [
      ["you", "who lives here?"],
      ["me", "me! i'm Andre, first-year Computer Engineering at the University of Waterloo."],
      ["me", "i build things that move: delivery robots, perception for a humanoid robot, boxing gloves that are game controllers. and some that don't, like a face recognition model i trained from scratch."],
      ["me", "i've also been making Roblox games since 2023. 415k plays so far."],
      ["me", "lately i've been into 3D vision and robot perception, from SLAM to gaussian splatting."],
      ["me", "and i'm looking for a Summer 2027 co-op 👀"],
    ],
    actions: [["résumé", "resume.pdf"], ["github", "https://github.com/Andre5123"]],
  },
  posty: {
    title: "Posty - Conversation", icon: "📦", status: "1st of 75 teams · Terminal X26",
    log: [
      ["you", "what's the little guy driving around on the rug?"],
      ["me", "that's Posty! a self-navigating, voice-commanded delivery rover. you tell it where to go and it drives there."],
      ["me", "my team built it in just 6 hours at Terminal X26 at TMU. we placed 1st of 75 teams."],
      ["me", "i built its SLAM and voice control, and put the live map in the control room app."],
      ["me", "at the final pitch we said \"posty, come to the stage room\" and it drove into the auditorium, up the ramp, and delivered us energy drinks. the crowd went wild. then it drove itself home 😎"],
    ],
    actions: [["full write-up →", "projects/posty.html"], ["code", "https://github.com/cryojs/posty"]],
  },
  gloves: {
    title: "Keyboard Warrior - Conversation", icon: "🥊", status: "1st place · HackTrent 2026",
    log: [
      ["you", "why are there boxing gloves with wires on the wall?"],
      ["me", "they're game controllers. IMUs in the gloves plus MediaPipe pose tracking on a webcam figure out which punch you threw, and the game throws it."],
      ["me", "won 1st place (general) at HackTrent 2026."],
      ["me", "i did the pose estimation, trained the random forest ML model, and got the gloves streaming IMU data to the laptop over wifi."],
      ["me", "we fried one of our two accelerometers mid-hackathon. almost used a phone as a glove before our mentor found a spare lol"],
    ],
    actions: [["devpost", "https://devpost.com/software/keyboard-warrior-pda5eu"], ["code", "https://github.com/kadiralpay08/hack_trent_submission"]],
  },
  robot: {
    title: "WATonomous - Conversation", icon: "🏸", status: "design team · Waterloo",
    log: [
      ["you", "is that a robot holding a racket??"],
      ["me", "yep. with WATonomous i'm working on a general-purpose humanoid. one of our main goals for the humanoid is to get it to play badminton autonomously and return shuttlecocks."],
      ["me", "i'm a senior engineer on perception. i built the loop closure + iSAM2 backend for our SLAM, and the shuttlecock tracking (TrackNet + an EKF for trajectory prediction)."],
    ],
    actions: [["write-up →", "projects/watonomous.html"]],
  },
  cspace: {
    title: "C-Space - Conversation", icon: "📇", status: "ECE 198 · for CCCare",
    log: [
      ["you", "what's the little black box on the table?"],
      ["me", "C-Space! an exercise station we made for CCCare's patients in ECE 198."],
      ["me", "you tap your RFID card, it shows the exercises your care team prescribed, and you dial in the reps you did. it all goes to a website where staff track progress."],
      ["me", "i designed the case in SolidWorks and 3D-printed it over a few iterations, and wrote the firmware: the buttons, the reps dial, and the screen UI."],
    ],
    actions: [["code", "https://github.com/jchen208208/ECE198-project"]],
  },
  games: {
    title: "roblox games - Conversation", icon: "🎮", status: "making games for years",
    log: [
      ["you", "what's on the computer?"],
      ["me", "my Roblox games. i've been making them for years."],
      ["me", "the big one right now is a procedurally generated pirate/sailing game: perlin-noise islands, a gerstner-wave ocean, and boats with real buoyancy and wind-based sailing."],
      ["me", "415k combined plays and 120k+ robux across my games so far. i'm also a founding dev at WadeV, a game dev group."],
    ],
    actions: [],
  },
  bench: {
    title: "workbench - Conversation", icon: "🔧", status: "on the bench right now",
    log: [
      ["you", "what are you working on?"],
      ["me", "SplatForge: 3D gaussian splatting from scratch in pytorch. phone video → COLMAP → gaussians fit with my own differentiable renderer."],
      ["me", "it reconstructs real scenes now, just blurry. densification and a CUDA rasterizer are next."],
    ],
    actions: [],
  },
  trophies: {
    title: "trophy shelf - Conversation", icon: "🏆", status: "the shiny stuff",
    log: [
      ["you", "nice trophies"],
      ["me", "thanks!! 🏆 1st of 75 teams, Terminal X26 (Posty)."],
      ["me", "🏆 1st place, HackTrent 2026 (Keyboard Warrior, the boxing controllers)."],
    ],
    actions: [],
  },
  links: {
    title: "links - Conversation", icon: "📌", status: "find me elsewhere",
    log: [
      ["you", "where else can i find you?"],
      ["me", 'code: <a href="https://github.com/Andre5123">github.com/Andre5123</a>'],
      ["me", 'linkedin: <a href="https://www.linkedin.com/in/andre-hoe-264125396/">linkedin.com/in/andre-hoe</a>'],
      ["me", 'email: <a href="mailto:alhoe@uwaterloo.ca">alhoe@uwaterloo.ca</a>'],
    ],
    actions: [["github", "https://github.com/Andre5123"], ["résumé", "resume.pdf"]],
  },
  guestbook: {
    title: "guestbook - Conversation", icon: "📖", status: "leave a note!",
    log: [
      ["you", "can i sign the guestbook?"],
      ...(GUESTBOOK ? [["me", "yes!! leave a note, it makes my day."]]
        : [["me", "it's still being set up. email me a note and i'll add you by hand."]]),
    ],
    actions: GUESTBOOK ? [["sign the guestbook →", GUESTBOOK]] : [["email me", "mailto:alhoe@uwaterloo.ca?subject=guestbook"]],
  },
};

const layer = document.getElementById("windows");
let zTop = 100, cascade = 0;
const open = {};

function openWindow(id) {
  const data = WINDOWS[id];
  if (!data) return;
  if (open[id]) { open[id].style.zIndex = ++zTop; open[id].querySelector(".im-x").focus(); return; }
  const w = document.createElement("div");
  w.className = "im";
  w.setAttribute("role", "dialog");
  w.setAttribute("aria-label", data.title);
  w.innerHTML = `
    <div class="im-title"><span>${data.title}</span><button class="im-x" aria-label="Close">✕</button></div>
    <div class="im-inner">
      <div class="im-buddy"><div class="im-icon">${data.icon}</div><div><b>andre</b><small>${data.status}</small></div></div>
      <div class="im-log" aria-live="polite"></div>
      <div class="im-actions">${data.actions.map(([l, h]) => `<a class="pill" href="${h}">${l}</a>`).join("")}</div>
    </div>`;
  layer.appendChild(w);
  const vw = innerWidth, vh = innerHeight, ww = w.offsetWidth;
  const left = Math.max(8, Math.min(vw - ww - 8, vw / 2 - ww / 2 + (cascade % 5) * 28 - 56));
  const top = Math.max(60, Math.min(vh - 360, vh * 0.18 + (cascade % 5) * 26));
  cascade++;
  Object.assign(w.style, { left: left + "px", top: top + "px", zIndex: ++zTop });
  open[id] = w;

  // type the conversation out, one line at a time
  const log = w.querySelector(".im-log");
  const line = ([who, text]) => {
    const p = document.createElement("p");
    p.innerHTML = `<b class="${who}">${who === "me" ? "andre" : "visitor"}:</b> ${text}`;
    log.appendChild(p);
    log.scrollTop = log.scrollHeight;
  };
  if (reduced) data.log.forEach(line);
  else {
    let k = 0;
    const typing = document.createElement("p");
    typing.className = "typing";
    const next = () => {
      if (!w.isConnected || k >= data.log.length) { typing.remove(); return; }
      line(data.log[k]);
      k++;
      if (k < data.log.length) {
        typing.textContent = data.log[k][0] === "me" ? "andre is typing..." : "";
        log.appendChild(typing);
        setTimeout(() => { typing.remove(); next(); }, 380 + Math.min(900, data.log[k][1].length * 8));
      }
    };
    next();
  }

  const close = () => { w.remove(); delete open[id]; };
  w.querySelector(".im-x").addEventListener("click", close);
  w.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  w.addEventListener("pointerdown", () => { w.style.zIndex = ++zTop; });
  drag(w, w.querySelector(".im-title"));
  w.querySelector(".im-x").focus({ preventScroll: true });
  beep([[660, 0], [990, 0.07]], "sine", 0.05);
}

function drag(win, handle) {
  handle.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    const sx = e.clientX - win.offsetLeft, sy = e.clientY - win.offsetTop;
    handle.setPointerCapture(e.pointerId);
    const move = (ev) => {
      win.style.left = Math.max(-win.offsetWidth + 80, Math.min(innerWidth - 80, ev.clientX - sx)) + "px";
      win.style.top = Math.max(0, Math.min(innerHeight - 30, ev.clientY - sy)) + "px";
    };
    const up = () => { handle.removeEventListener("pointermove", move); handle.removeEventListener("pointerup", up); };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
  });
}

// ================= wiring =================
const tip = document.getElementById("tip");
const roomEvents = document.getElementById("roomStack");
function showTip(text, x, y) { tip.textContent = text; tip.hidden = false; tip.style.left = x + 14 + "px"; tip.style.top = y + 16 + "px"; }

// Posty is four drawings, three of them invisible at any moment: only the visible one counts
const hotOf = (e) => {
  const h = e.target.closest(".hot");
  if (h === postyHot) { const d = [...h.children].find((c) => c.contains(e.target)); if (d && +getComputedStyle(d).opacity < 0.5) return null; }
  return h;
};
const visibleRect = (h) => ([...h.children].find((c) => h === postyHot && +getComputedStyle(c).opacity > 0.5) || h).getBoundingClientRect();
roomEvents.addEventListener("pointermove", (e) => {
  const h = hotOf(e);
  if (h) showTip(h.dataset.label, e.clientX, e.clientY); else tip.hidden = true;
});
roomEvents.addEventListener("pointerleave", () => { tip.hidden = true; });
roomEvents.addEventListener("focusin", (e) => {
  const h = e.target.closest(".hot");
  if (!h) return;
  const r = visibleRect(h);
  showTip(h.dataset.label, r.left + r.width / 2, r.top);
});
roomEvents.addEventListener("focusout", () => { tip.hidden = true; });

function activate(h) {
  if (h.dataset.open === "posty") {
    beep([[880, 0], [660, 0.1], [1100, 0.2]]);
    const r = visibleRect(h);
    showTip("beep boop! 📦", r.left + r.width / 2 - 30, r.top - 40);
  }
  openWindow(h.dataset.open);
}
roomEvents.addEventListener("click", (e) => { const h = hotOf(e); if (h) activate(h); });
roomEvents.addEventListener("keydown", (e) => {
  const h = e.target.closest(".hot");
  if (h && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); activate(h); }
});
document.querySelectorAll("[data-open]").forEach((b) => {
  if (!b.closest("svg")) b.addEventListener("click", () => openWindow(b.dataset.open));
});

// ================= aero bubbles =================
{
  const holder = document.createElement("div");
  holder.className = "bubbles";
  holder.setAttribute("aria-hidden", "true");
  const r = rng(11);
  for (let i = 0; i < 16; i++) {
    const b = document.createElement("span");
    const size = 14 + r() * 60;
    Object.assign(b.style, { left: r() * 100 + "%", width: size + "px", height: size + "px", animationDuration: 14 + r() * 18 + "s", animationDelay: -r() * 30 + "s" });
    if (reduced) b.style.bottom = r() * 90 + "%";
    holder.appendChild(b);
  }
  document.body.prepend(holder);
}

// ================= OUTSIDE =================
// The room sits on a snowy plot. Things behind the walls go in outBack,
// things in front of the room go in outFront. Both fade at the edges.
const GZ = -0.45;                                   // ground level, just under the room's floor
const outFront = el("g", { mask: "url(#fade)" }, svg);

function standeeAt(g, x, y, s = 1) {
  const [ax, ay] = P(x, y, GZ);
  return el("g", { transform: `translate(${ax.toFixed(1)} ${ay.toFixed(1)}) scale(${s})` }, g);
}
// rounded 3D pine: each tier is a cone. Its round base shows as an ellipse,
// so the hem and the snowline curve around the tree.
{
  const lin = (id, stops, x2 = 1, y2 = 0) => {
    const g = el("linearGradient", { id, x1: 0, y1: 0, x2, y2 }, defs);
    stops.forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, g));
  };
  lin("pineG", [["0", "#62c9b9"], ["0.38", "#34a097"], ["0.75", "#226f78"], ["1", "#1a5a68"]]);
  lin("pineSnow", [["0", "#ffffff"], ["0.55", "#f3fbff"], ["1", "#bcdcee"]]);
  lin("trunkG", [["0", "#9a755f"], ["0.5", "#7a5a48"], ["1", "#563e32"]]);
}
let pineId = 0;
function pine(g, x, y, s = 1) {
  const t = standeeAt(g, x, y, s);
  let below = null; // the tier underneath, so the next tier's shadow stays on it
  const f = (n) => n.toFixed(2);
  el("ellipse", { cx: 5, cy: 1.5, rx: 21, ry: 8, fill: "rgba(30,90,140,0.16)" }, t);
  // round trunk
  R(t, -2.8, -9, 5.6, 9, "url(#trunkG)");
  el("ellipse", { cx: 0, cy: 0, rx: 2.8, ry: 1.4, fill: "#563e32" }, t);
  const tiers = [[-6, 19, 25, 0.34], [-19, 15.5, 22, 0.34], [-31, 11.5, 19, 0.5]];
  tiers.forEach(([by, a, h, k], i) => {
    const b = a * 0.5, ay = by - h;
    // where the sides of the cone touch the base ellipse
    const st = b / (ay - by), ct = Math.sqrt(1 - st * st), t1 = Math.asin(st);
    const on = (rx, ry, cy, tt) => [rx * Math.cos(tt), cy + ry * Math.sin(tt)];
    if (below) { // this tier shades the one below it
      const id = "pt" + pineId++;
      el("clipPath", { id }, defs).appendChild(el("path", { d: below }));
      el("ellipse", { cx: 2.5, cy: by + b * 0.75, rx: a * 1.05, ry: b * 0.8, fill: "#0b3a55", opacity: 0.18, "clip-path": `url(#${id})` }, t);
    }
    // cone body with a scalloped hem following the curve of the base
    const n = 7;
    let d = `M0 ${ay} L${f(a * ct)} ${f(by + b * st)}`;
    for (let j = 1; j <= n; j++) {
      const ta = t1 + ((Math.PI - 2 * t1) * j) / n, tm = t1 + ((Math.PI - 2 * t1) * (j - 0.5)) / n;
      const [px, py] = on(a, b, by, ta), [cx, cy] = on(a * 1.1, b * 1.32, by, tm);
      d += ` Q${f(cx)} ${f(cy)} ${f(px)} ${f(py)}`;
    }
    el("path", { d: d + "Z", fill: "url(#pineG)" }, t);
    below = d + "Z";
    // a soft highlight on the lit side
    el("path", { d: `M0 ${ay + 2} L${f(-a * ct * 0.8)} ${f(by + b * st + 2)} L${f(-a * ct * 0.35)} ${f(by + b * 0.55)}Z`, fill: "#ffffff", opacity: 0.1 }, t);
    // snow cap: the snowline is a smaller ellipse partway up the cone, with drips
    const sc = by - h * k, sa = a * (1 - k), sb = b * (1 - k), m = 6;
    let sd = `M0 ${ay - 1} L${f(sa * ct)} ${f(sc + sb * st)}`;
    for (let j = 1; j <= m; j++) {
      const ta = t1 + ((Math.PI - 2 * t1) * j) / m, tm = t1 + ((Math.PI - 2 * t1) * (j - 0.5)) / m;
      const [px, py] = on(sa, sb, sc, ta), [cx, cy] = on(sa * 1.04, sb, sc, tm);
      sd += ` Q${f(cx)} ${f(cy + (j % 2 ? 3.6 : 1.4))} ${f(px)} ${f(py)}`;
    }
    el("path", { d: sd + "Z", fill: "url(#pineSnow)" }, t);
    // rim light down the lit edge
    el("line", { x1: 0, y1: ay + 1, x2: f(-a * ct * 0.92), y2: f(by + b * st), stroke: "#c8fff4", "stroke-width": 0.9, opacity: 0.5, "stroke-linecap": "round" }, t);
  });
  el("circle", { cx: 0, cy: -50.4, r: 2, fill: "#ffffff" }, t);
}
function turbine(g, x, y, s, dur) {
  const t = standeeAt(g, x, y, s);
  el("ellipse", { cx: 0, cy: 0, rx: 7, ry: 3, fill: "rgba(40,100,150,0.15)" }, t);
  el("polygon", { points: "-3.2,0 3.2,0 1.3,-122 -1.3,-122", fill: "#f6fbff" }, t);
  el("polygon", { points: "0.4,0 3.2,0 1.3,-122 0.2,-122", fill: "#d4e6f1" }, t);
  R(t, -3.5, -126, 11, 6, "#eef6fb", { rx: 3 });
  const rotor = el("g", { transform: "translate(0 -123)" }, t);
  const blades = el("g", {}, rotor);
  [0, 120, 240].forEach((k) => el("path", { d: "M0 0 C3.4 -10 2.6 -40 0.4 -56 C-1.2 -40 -2.6 -10 0 0Z", fill: "#ffffff", stroke: "#c3d9e7", "stroke-width": 0.5, transform: `rotate(${k})` }, blades));
  el("circle", { r: 2.6, fill: "#dfeef6", stroke: "#b9d2e2", "stroke-width": 0.5 }, rotor);
  animate(blades, { type: "rotate", from: "0", to: "360", dur });
}
function crystals(g, x, y, s = 1) {
  const t = standeeAt(g, x, y, s);
  el("ellipse", { cx: 0, cy: 1, rx: 22, ry: 7, fill: "rgba(60,160,220,0.18)" }, t);
  [[-12, 26, 5, -14], [10, 22, 4.5, 16], [-2, 44, 7, 3], [6, 30, 5, 8], [-8, 18, 4, -24]].forEach(([dx, h, w, lean]) => {
    const c = el("g", { transform: `translate(${dx} 0) rotate(${lean})` }, t);
    el("polygon", { points: `${-w},0 ${-w},${-h} 0,${-h - w * 1.8} 0,0`, fill: "#d2f5ff", opacity: 0.9 }, c);
    el("polygon", { points: `0,0 0,${-h - w * 1.8} ${w},${-h} ${w},0`, fill: "#6cc7ee", opacity: 0.9 }, c);
    el("polygon", { points: `${-w * 0.65},${-h * 0.15} ${-w * 0.65},${-h * 0.92} ${-w * 0.3},${-h}`, fill: "#fff", opacity: 0.75 }, c);
  });
}
// round 3D snowman: shaded snowballs, wrapped scarf, cylinder top hat
{
  const ball = el("radialGradient", { id: "snowBall", cx: 0.36, cy: 0.3, r: 0.75 }, defs);
  [["0", "#ffffff"], ["0.55", "#eef8fd"], ["0.85", "#c6e0ef"], ["1", "#a9cde3"]].forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, ball));
  const hat = el("linearGradient", { id: "hatG", x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
  [["0", "#3a5a7c"], ["0.4", "#1f3a58"], ["1", "#122438"]].forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, hat));
  const scarf = el("linearGradient", { id: "scarfG", x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
  [["0", "#7fd4ff"], ["0.45", "#2fa3e0"], ["1", "#1a6fb0"]].forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, scarf));
}
function snowman(g, x, y) {
  const t = standeeAt(g, x, y, 1);
  el("ellipse", { cx: 5, cy: 1.5, rx: 16, ry: 6, fill: "rgba(30,90,140,0.18)" }, t);   // shadow on the snow
  el("ellipse", { cx: 0, cy: 0.5, rx: 11, ry: 4, fill: "#dceef8" }, t);                // snow piled at the base
  const balls = [[0, -10, 11.5], [0, -27, 8.5], [0, -40, 6.2]];
  balls.forEach(([cx, cy, r], i) => {
    if (i > 0) { // contact shadow, kept on the ball below
      const [, py, pr] = balls[i - 1], id = "sm" + pineId++;
      el("clipPath", { id }, defs).appendChild(el("circle", { cx, cy: py, r: pr }));
      el("ellipse", { cx: cx + 1.5, cy: cy + r * 0.9, rx: r * 1.05, ry: r * 0.38, fill: "#6f9fbf", opacity: 0.35, "clip-path": `url(#${id})` }, t);
    }
    el("circle", { cx, cy, r, fill: "url(#snowBall)" }, t);
    el("path", { d: `M${cx - r * 0.78} ${cy - r * 0.15} A${r} ${r} 0 0 1 ${cx - r * 0.1} ${cy - r * 0.92}`, fill: "none", stroke: "#fff", "stroke-width": 1, opacity: 0.8, "stroke-linecap": "round" }, t); // rim light
  });
  // coal buttons
  [[-0.4, -29.5], [-0.6, -25], [-0.3, -14], [-0.5, -8]].forEach(([bx, by]) => el("circle", { cx: bx, cy: by, r: 1.1, fill: "#1d2a38" }, t));
  // twig arms with little fingers
  el("path", { d: "M-7.5 -28 L-17 -34 M-14 -32 L-16 -37 M-14 -32 L-19 -31", stroke: "#6b4a3a", "stroke-width": 1.3, "stroke-linecap": "round", fill: "none" }, t);
  el("path", { d: "M7.5 -28 L17 -33 M14 -31.5 L15.5 -36.5 M14 -31.5 L19 -30", stroke: "#5a3e31", "stroke-width": 1.3, "stroke-linecap": "round", fill: "none" }, t);
  // face: coal eyes, a cone carrot, and a smile
  el("circle", { cx: -2.4, cy: -41.5, r: 1, fill: "#1d2a38" }, t);
  el("circle", { cx: 2.2, cy: -41.5, r: 1, fill: "#1d2a38" }, t);
  el("circle", { cx: -2.7, cy: -41.9, r: 0.3, fill: "#fff" }, t);
  el("polygon", { points: "-0.3,-39.6 7.5,-38.4 -0.3,-37.6", fill: "#ff8a2a" }, t);
  el("polygon", { points: "-0.3,-38.6 7.5,-38.4 -0.3,-37.6", fill: "#d9661a" }, t);
  [[-2.6, -36], [-1, -35.2], [0.8, -35.2], [2.4, -36]].forEach(([mx, my]) => el("circle", { cx: mx, cy: my, r: 0.45, fill: "#1d2a38" }, t));
  // scarf wrapped around the neck, following the curve, plus a hanging tail
  el("path", { d: "M-7.6 -34.5 Q0 -30.8 7.6 -34.5 L7.4 -31.2 Q0 -27.4 -7.4 -31.2Z", fill: "url(#scarfG)" }, t);
  el("path", { d: "M-7.6 -34.5 Q0 -30.8 7.6 -34.5", fill: "none", stroke: "#bff0ff", "stroke-width": 0.6, opacity: 0.8 }, t);
  el("path", { d: "M3 -31 L6.5 -30.4 L7.6 -22 L4.2 -22.6Z", fill: "#2389cc" }, t);
  [[4.6, -24], [5.3, -23.9], [6, -23.8], [6.8, -23.6]].forEach(([fx, fy]) => el("line", { x1: fx, y1: fy, x2: fx + 0.1, y2: fy + 2, stroke: "#2389cc", "stroke-width": 0.5 }, t)); // fringe
  // top hat as a cylinder: brim ellipse, crown, ribbon, round top
  el("ellipse", { cx: 0, cy: -45.5, rx: 8, ry: 2.4, fill: "#122438" }, t);
  el("path", { d: "M-5 -46 L-5 -54.5 A5 1.5 0 0 0 5 -54.5 L5 -46 A5 1.5 0 0 1 -5 -46Z", fill: "url(#hatG)" }, t);
  el("path", { d: "M-5 -48.2 A5 1.5 0 0 0 5 -48.2 L5 -46.4 A5 1.5 0 0 1 -5 -46.4Z", fill: "#e8433b" }, t);
  el("ellipse", { cx: 0, cy: -54.5, rx: 5, ry: 1.5, fill: "#2c4a6a" }, t);
  el("ellipse", { cx: -1.6, cy: -54.6, rx: 2, ry: 0.5, fill: "#fff", opacity: 0.25 }, t);
  el("path", { d: "M-8 -45.5 A8 2.4 0 0 0 8 -45.5", fill: "none", stroke: "#3c5f84", "stroke-width": 0.6 }, t);
}
function lampPost(g, x, y) {
  box(g, x, y, GZ, 0.12, 0.12, 2.6, "#c9d8e2");
  const [lx, ly] = P(x + 0.06, y + 0.06, GZ + 2.75);
  const glow = el("circle", { cx: lx, cy: ly, r: 26, fill: "url(#lampGlow)" }, g);
  if (!reduced) el("animate", { attributeName: "r", values: "26;29;26", dur: "3s", repeatCount: "indefinite" }, glow);
  el("circle", { cx: lx, cy: ly, r: 4, fill: "#fffbe6", stroke: "#bcd6e6", "stroke-width": 0.8 }, g);
  R(g, lx - 4.5, ly - 6.5, 9, 2.5, "#c9d8e2", { rx: 1 });
  const [gx, gy] = P(x + 0.06, y + 0.06, GZ);
  el("ellipse", { cx: gx, cy: gy, rx: 30, ry: 15, fill: "#fffbe0", opacity: 0.25 }, g);
}

// ---- ground ----
el("polygon", { points: pts([P(-18, -18, GZ), P(28, -18, GZ), P(28, 28, GZ), P(-18, 28, GZ)]), fill: "#e8f6fc" }, outBack);
{
  const g = planeZ(outBack, GZ, -18, -18);
  const r = rng(5);
  for (let i = 0; i < 160; i++) R(g, r() * 46, r() * 46, 0.08, 0.08, r() > 0.3 ? "#ffffff" : "#9fe8ff");
  // soft blue shadow where the room meets the snow
  R(g, 17.4, 17.4, 11.2, 11.2, "rgba(60,130,190,0.16)", { rx: 0.6 });
  // footprints from the room to the mailbox
  for (let k = 0; k < 7; k++) {
    const fx = 28.4 + k * 0.36, fy = 26.6 + k * 0.42;
    el("ellipse", { cx: fx + (k % 2 ? 0.18 : -0.18), cy: fy, rx: 0.09, ry: 0.15, fill: "#a9cfe6" }, g);
  }
}

// ---- frozen pond, sunk into the ground ----
// Layers, from the bottom up: snowbank, the hole's inner wall, the pond floor
// (deep), the koi (mid-depth), then the translucent ice (just below the snow).
{
  const PX = 12.5, PY = 3, CX = 2, CY = 2.6, RX = 2.0, RY = 2.6;
  const ICE = GZ - 0.22, FLOOR = GZ - 0.7;
  // an organic shoreline: the radius wobbles around the pond
  const wob = (a, k = 1) => 1 + k * (0.07 * Math.sin(3 * a + 1.1) + 0.04 * Math.sin(5 * a + 2.3) + 0.015 * Math.sin(7 * a + 0.4));
  const ring = (rx, ry, z, a0 = 0, a1 = Math.PI * 2, n = 72, k = 1) =>
    Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n, w = wob(a, k); return P(PX + CX + rx * w * Math.cos(a), PY + CY + ry * w * Math.sin(a), z); });
  const grad = (tag, id, attrs, stops) => {
    const g = el(tag, { id, ...attrs }, defs);
    stops.forEach(([o, c, a = 1]) => el("stop", { offset: o, "stop-color": c, "stop-opacity": a }, g));
  };
  grad("radialGradient", "bankG", { cx: 0.5, cy: 0.5, r: 0.5 }, [[0.6, "#ffffff"], [0.85, "#f3fbff"], [1, "#e8f6fc"]]); // fades into the snow
  grad("radialGradient", "pondFloor", { cx: 0.5, cy: 0.55, r: 0.6 }, [[0, "#1a5f8a"], [0.7, "#2e86b4"], [1, "#4fa6cf"]]);
  grad("radialGradient", "iceSurf", { cx: 0.38, cy: 0.32, r: 0.8 }, [[0, "#e6fbff", 0.45], [0.6, "#b9ecfb", 0.55], [1, "#9fdcf3", 0.8]]);
  grad("linearGradient", "iceSheen", { x1: 0, y1: 0, x2: 1, y2: 0 }, [[0, "#fff", 0], [0.5, "#fff", 0.55], [1, "#fff", 0]]);
  const pond = el("g", {}, outBack);

  // raised snowbank: a darker band underneath gives the lip some thickness
  // soft snowbank that melts into the ground, uneven so it isn't a ring
  el("polygon", { points: pts(ring(RX + 0.9, RY + 0.9, GZ + 0.02, 0, Math.PI * 2, 72, 1.6)), fill: "url(#bankG)" }, pond);
  // the hole: its far inner wall shows between the bank and the ice
  // the inner wall: a snowy slope, pale at the lip (the shading at the waterline is added below)
  el("polygon", { points: pts(ring(RX, RY, GZ + 0.06)), fill: "#cfe7f3" }, pond);
  const holeId = "pondHole";
  el("clipPath", { id: holeId }, defs).appendChild(el("polygon", { points: pts(ring(RX, RY, GZ + 0.06)) }));
  const inside = el("g", { "clip-path": `url(#${holeId})` }, pond);
  // the wall darkens toward the waterline. A wide band centred on the ice's edge: the ice
  // drawn next covers its inner half, so only the part on the wall shows.
  el("polygon", { points: pts(ring(RX, RY, ICE)), fill: "none", stroke: "#9cc6de", "stroke-width": 7, "stroke-linejoin": "round" }, inside);
  el("polygon", { points: pts(ring(RX, RY, ICE)), fill: "none", stroke: "#78aacb", "stroke-width": 2.6, "stroke-linejoin": "round" }, inside);
  // the water below the surface, then the floor: same shoreline, narrower as it goes down
  el("polygon", { points: pts(ring(RX, RY, ICE)), fill: "#4f93bf" }, inside);
  const floorShape = ring(RX * 0.86, RY * 0.86, FLOOR);
  el("polygon", { points: pts(floorShape), fill: "url(#pondFloor)" }, inside);
  el("clipPath", { id: "pondFloorClip" }, defs).appendChild(el("polygon", { points: pts(floorShape) }));
  el("clipPath", { id: "pondIceClip" }, defs).appendChild(el("polygon", { points: pts(ring(RX, RY, ICE)) }));

  // pond floor, deep down, with pebbles
  const floor = planeZ(el("g", { "clip-path": "url(#pondFloorClip)" }, inside), FLOOR, PX, PY);
  const r = rng(23);
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2, d = 0.35 + r() * 0.55;
    el("ellipse", { cx: CX + Math.cos(a) * RX * d, cy: CY + Math.sin(a) * RY * d, rx: 0.07 + r() * 0.1, ry: 0.05 + r() * 0.07, fill: r() > 0.5 ? "#7fb6d3" : "#5d98bb" }, floor);
  }
  // the koi swims at mid-depth; its shadow moves on the floor below
  const swim = { type: "translate", values: "0 0; 0.9 -0.8; 0.3 -1.6; -0.4 -0.6; 0 0", dur: "14s" };
  const koiShadow = el("g", {}, floor);
  el("ellipse", { cx: 1.75, cy: 3.25, rx: 0.34, ry: 0.15, fill: "#0b3550", opacity: 0.45 }, koiShadow);
  animate(koiShadow, swim);
  const koi = el("g", {}, planeZ(inside, GZ - 0.45, PX, PY));
  el("ellipse", { cx: 1.6, cy: 3.1, rx: 0.32, ry: 0.13, fill: "#ff8a3a" }, koi);
  el("ellipse", { cx: 1.68, cy: 3.06, rx: 0.12, ry: 0.06, fill: "#ffffff", opacity: 0.85 }, koi);
  el("polygon", { points: "1.28,3.1 1.06,2.94 1.06,3.26", fill: "#ff6a1a" }, koi);
  animate(koi, swim);

  // the ice: translucent, a little below the snow
  el("polygon", { points: pts(ring(RX, RY, ICE)), fill: "url(#iceSurf)" }, inside);
  const ice = planeZ(el("g", { "clip-path": "url(#pondIceClip)" }, inside), ICE, PX, PY);
  for (let i = 0; i < 9; i++) { // frost patches, mostly near the edge
    const a = r() * Math.PI * 2, d = 0.65 + r() * 0.3;
    el("ellipse", { cx: CX + Math.cos(a) * RX * d, cy: CY + Math.sin(a) * RY * d, rx: 0.08 + r() * 0.16, ry: 0.05 + r() * 0.1, fill: "#ffffff", opacity: 0.3 + r() * 0.25 }, ice);
  }
  el("path", { d: "M0.55 1.9 L0.9 2.05 L1.05 1.85 L1.45 2.2 L1.6 2.1 L1.95 2.45 M1.05 1.85 L1.0 1.55 M2.55 3.85 L2.8 3.6 L3.05 3.68 L3.3 3.4", stroke: "#ffffff", "stroke-width": 0.035, fill: "none", opacity: 0.75, "stroke-linejoin": "round" }, ice); // hairline cracks
  // a dusting of snow blown onto the ice near the edge
  { const dg = el("radialGradient", { id: "dust" }, defs);
    el("stop", { offset: 0, "stop-color": "#ffffff", "stop-opacity": 0.75 }, dg);
    el("stop", { offset: 1, "stop-color": "#ffffff", "stop-opacity": 0 }, dg); }
  el("ellipse", { cx: 3.3, cy: 1.9, rx: 0.55, ry: 0.32, fill: "url(#dust)" }, ice);
  el("ellipse", { cx: 0.6, cy: 3.5, rx: 0.45, ry: 0.28, fill: "url(#dust)" }, ice);
  const sheen = el("polygon", { points: "0.4,0 1.0,0 -0.6,5.2 -1.2,5.2", fill: "url(#iceSheen)", opacity: 0.6 }, ice);
  animate(sheen, { type: "translate", values: "0 0; 3.6 0; 0 0", dur: "16s" });

  // edges: the lit back rim, and a soft shadow where the near bank overhangs the ice
  // a thin crease right where the wall meets the ice, along the back
  el("polyline", { points: pts(ring(RX, RY, ICE, Math.PI * 1.04, Math.PI * 1.96, 48)), fill: "none", stroke: "#3f7ea8", "stroke-width": 0.7, opacity: 0.5, "stroke-linecap": "round", "clip-path": `url(#${holeId})` }, pond);
  // light catches the far lip only in patches
  [[Math.PI * 1.08, Math.PI * 1.3], [Math.PI * 1.45, Math.PI * 1.62], [Math.PI * 1.75, Math.PI * 1.88]].forEach(([a0, a1]) =>
    el("polyline", { points: pts(ring(RX, RY, GZ + 0.06, a0, a1, 16)), fill: "none", stroke: "#ffffff", "stroke-width": 1.2, opacity: 0.85, "stroke-linecap": "round" }, pond));

  // a little cluster of snowy rocks on one side, and one on its own at the back
  const rock = (wx, wy, sc) => {
    const [rx, ry] = P(wx, wy, GZ + 0.04);
    el("ellipse", { cx: rx + 2 * sc, cy: ry + 1, rx: 7 * sc, ry: 2.6 * sc, fill: "rgba(30,90,140,0.16)" }, pond);
    el("ellipse", { cx: rx, cy: ry - 2 * sc, rx: 6 * sc, ry: 4 * sc, fill: "#8197a8" }, pond);
    el("ellipse", { cx: rx + 1.6 * sc, cy: ry - 1.2 * sc, rx: 4.2 * sc, ry: 2.6 * sc, fill: "#61788a" }, pond);
    el("ellipse", { cx: rx - 0.8 * sc, cy: ry - 4.1 * sc, rx: 4.4 * sc, ry: 2 * sc, fill: "#f6fdff" }, pond);
  };
  rock(12.2, 5.3, 1.5); rock(12.15, 6.2, 1.0); rock(12.6, 4.6, 0.7); rock(15.9, 2.4, 1.1);
  el("ellipse", { cx: P(16.5, 8.2, GZ)[0], cy: P(16.5, 8.2, GZ)[1], rx: 12, ry: 4, fill: "#f6fdff" }, pond); // snow tuft at their base
  // frozen cattails poking out of the snow on the near side
  [[16.5, 8.2, 1.0, -6], [16.8, 7.9, 0.8, 4], [16.25, 8.5, 0.7, -12], [17.0, 7.6, 0.9, 9], [16.0, 8.75, 0.6, 2]].forEach(([wx, wy, sc, lean]) => {
    const [bx, by] = P(wx, wy, GZ);
    const c = el("g", { transform: `translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${lean}) scale(${sc})` }, pond);
    el("path", { d: "M0 0 Q1 -14 0 -26", stroke: "#a98d5a", "stroke-width": 1.1, fill: "none" }, c);
    el("path", { d: "M0 -4 Q-5 -12 -6 -18", stroke: "#9fb07a", "stroke-width": 0.9, fill: "none" }, c);
    R(c, -1.6, -24, 3.2, 8, "#7a5233", { rx: 1.6 });
    R(c, -1.6, -24, 3.2, 2.6, "#f6fdff", { rx: 1.3 }); // snow on the head
  });
}

// ---- behind the room: a glacial-aero village on a snowy lane, running top-left to bottom-right ----
// Same scale as the room. Three cottages with yards, pines between them, a car in the lane.
// Looks: frosted panels / chunky icy cobblestone, glossy aqua roofs under thick snow,
// glassy glowing windows, AO at the bases, rim light, light pooling on the snow, low fog.
const FRONT = -7.0, FENCE = -5.9, LANE0 = -5.3, LANE1 = -3.8;
{
  const pat = (id, w, h, draw) => { const p = el("pattern", { id, patternUnits: "userSpaceOnUse", width: w, height: h }, defs); draw(p); };
  const r = rng(77);
  // frosted board-and-batten panels
  pat("iceSiding", 0.6, 1, (p) => { R(p, 0, 0, 0.6, 1, "#bfe2f6"); R(p, 0, 0, 0.05, 1, "#8fc4e4"); R(p, 0.05, 0, 0.03, 1, "#ffffff", { opacity: 0.8 }); });
  pat("iceSidingMint", 0.6, 1, (p) => { R(p, 0, 0, 0.6, 1, "#b4e8d8"); R(p, 0, 0, 0.05, 1, "#7fcdb6"); R(p, 0.05, 0, 0.03, 1, "#ffffff", { opacity: 0.8 }); });
  // glass blocks for the base
  pat("glassBase", 0.5, 0.3, (p) => {
    R(p, 0, 0, 0.5, 0.3, "#8fc3dc");
    R(p, 0.03, 0.03, 0.44, 0.24, "#bfe6f6", { rx: 0.05 });
    R(p, 0.06, 0.05, 0.2, 0.06, "#ffffff", { opacity: 0.6, rx: 0.03 });
  });
  // thick, pronounced cobblestone: rounded stones with a shadow, an icy glint, snow in the cracks
  pat("cobble", 2.4, 1.2, (p) => {
    R(p, 0, 0, 2.4, 1.2, "#4f6b84");
    let y = 0;
    const rows = [0.38, 0.42, 0.4];
    rows.forEach((rh, ri) => {
      let x = -(ri % 2) * 0.25;
      while (x < 2.4 - 0.05) {
        let sw = 0.42 + r() * 0.34;
        if (x + sw > 2.4 - 0.3) sw = 2.4 - x;          // last stone fills the row so the tile wraps cleanly
        const pad = 0.035, sx = x + pad, sy = y + pad, w = sw - pad * 2, hh = rh - pad * 2;
        const base = shade("#a9c3d6", (r() - 0.5) * 0.22);
        R(p, sx + 0.03, sy + 0.04, w, hh, "#334b62", { rx: 0.13 });             // shadow under the stone
        R(p, sx, sy, w, hh, base, { rx: 0.13 });
        R(p, sx + w * 0.12, sy + hh * 0.55, w * 0.8, hh * 0.4, "#6f8ba3", { rx: 0.1, opacity: 0.5 }); // darker lower half
        el("ellipse", { cx: sx + w * 0.3, cy: sy + hh * 0.28, rx: w * 0.2, ry: hh * 0.13, fill: "#ffffff", opacity: 0.55 }, p); // glint
        if (r() > 0.55) R(p, sx + w * 0.15, sy - 0.02, w * 0.55, 0.06, "#f6fbff", { rx: 0.03 });  // snow on top
        if (x < 0) { R(p, sx + 2.4 + 0.03, sy + 0.04, w, hh, "#334b62", { rx: 0.13 }); R(p, sx + 2.4, sy, w, hh, base, { rx: 0.13 }); }
        x += sw;
      }
      y += rh;
    });
  });
  const lin = (id, stops, x2 = 0, y2 = 1) => { const g = el("linearGradient", { id, x1: 0, y1: 0, x2, y2 }, defs); stops.forEach(([o, c, op = 1]) => el("stop", { offset: o, "stop-color": c, "stop-opacity": op }, g)); };
  lin("aoG", [["0", "#0d2240", 0], ["1", "#0d2240", 0.4]]);
  lin("aoTop", [["0", "#0d2240", 0.35], ["1", "#0d2240", 0]]);
  lin("winAero", [["0", "#ffffff"], ["0.45", "#c9f6ff"], ["1", "#ffe0a0"]]);
  lin("winDark", [["0", "#5d8fb8"], ["1", "#2a4c74"]]);
  lin("fogG", [["0", "#e6f6ff", 0], ["1", "#e6f6ff", 0.6]]);
  lin("roofAqua", [["0", "#7fe0ff"], ["1", "#1c86c6"]]);
  lin("roofTeal", [["0", "#7af0dc"], ["1", "#16968f"]]);
  lin("roofPeri", [["0", "#a9c4ff"], ["1", "#3f63c9"]]);
  lin("doorAqua", [["0", "#8fe6ff"], ["1", "#1f8fc9"]]);
  lin("doorPeri", [["0", "#b9cdff"], ["1", "#4a6fd6"]]);
  lin("chromeG", [["0", "#ffffff"], ["0.5", "#c6d6e2"], ["1", "#8aa0b2"]]);
  lin("snowRoof", [["0", "#ffffff"], ["0.55", "#f2f8fc"], ["0.85", "#e1eef7"], ["1", "#f8fcff"]]);
  {
    const lg = el("radialGradient", { id: "snowLump", cx: 0.38, cy: 0.3, r: 0.75 }, defs);
    [["0", "#ffffff"], ["0.6", "#f4f9fd"], ["1", "#d3e5f1"]].forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, lg));
  }
  lin("snowFace", [["0", "#e4f0f8"], ["1", "#a9c6da"]]);
  lin("frostG", [["0", "#ffffff", 0.75], ["0.45", "#ffffff", 0.35], ["1", "#ffffff", 0.12]]);
  const pool = el("radialGradient", { id: "aquaPool" }, defs);
  el("stop", { offset: 0, "stop-color": "#fff4d0", "stop-opacity": 0.3 }, pool);
  el("stop", { offset: 0.5, "stop-color": "#c8f4ff", "stop-opacity": 0.25 }, pool);
  el("stop", { offset: 1, "stop-color": "#c8f4ff", "stop-opacity": 0 }, pool);
  const beam = el("linearGradient", { id: "beamG", x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
  el("stop", { offset: 0, "stop-color": "#fff8d8", "stop-opacity": 0.6 }, beam);
  el("stop", { offset: 1, "stop-color": "#fff8d8", "stop-opacity": 0 }, beam);
  const glow = el("filter", { id: "tGlow", x: "-60%", y: "-60%", width: "220%", height: "220%" }, defs);
  el("feGaussianBlur", { in: "SourceGraphic", stdDeviation: 0.14, result: "b" }, glow);
  const m = el("feMerge", {}, glow); el("feMergeNode", { in: "b" }, m); el("feMergeNode", { in: "SourceGraphic" }, m);
  const sglow = el("filter", { id: "sGlow", x: "-80%", y: "-80%", width: "260%", height: "260%" }, defs);
  el("feGaussianBlur", { in: "SourceGraphic", stdDeviation: 2.2, result: "b" }, sglow);
  const m2 = el("feMerge", {}, sglow); el("feMergeNode", { in: "b" }, m2); el("feMergeNode", { in: "SourceGraphic" }, m2);
  const sb = el("filter", { id: "softT", x: "-40%", y: "-40%", width: "180%", height: "180%" }, defs);
  el("feGaussianBlur", { in: "SourceGraphic", stdDeviation: 2.2 }, sb);
}

// a frozen bay behind the village: icy water, a few drifting floes, and a snowy shore set back from the houses
{
  const lo = -24, hi = 30, L = hi - lo, WZ = GZ - 0.25, SHORE = (x) => -14.6 - 0.35 * Math.sin(x * 0.7) - 0.2 * Math.sin(x * 1.9 + 1) - 1.3 * Math.exp(-(((x - 10.4) / 1.2) ** 2));
  const wg = el("linearGradient", { id: "bayWater", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  [["0", "#d6edf9"], ["0.6", "#8ccbec"], ["0.9", "#4f9fd0"], ["1", "#3f8fc4"]].forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, wg));
  const w = planeZ(outTown, WZ, 0, 0);
  R(w, lo, -40, L, 27, "url(#bayWater)");
  // floes: a slab of ice with its near edge showing, so it sits on the water instead of being painted on it
  const fr = rng(45);
  [[1.2, -16.9, 1.1], [4.2, -17.6, 0.8], [8.4, -19.0, 1.0], [14.0, -17.6, 1.1], [19, -17.4, 0.9], [-2.5, -17.3, 1.0]].forEach(([fx, fy, sc]) => {
    const pts2 = [];
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, rad = sc * (0.5 + fr() * 0.35); pts2.push([fx + Math.cos(a) * rad, fy + Math.sin(a) * rad * 0.7]); }
    const at = (z) => pts(pts2.map(([x, y]) => P(x, y, z)));
    el("polygon", { points: at(WZ - 0.02), fill: "#2f78a8", opacity: 0.35 }, outTown);              // shadow in the water
    el("polygon", { points: at(WZ + 0.02), fill: "#a9d2ea" }, outTown);                           // the ice's edge
    el("polygon", { points: at(WZ + 0.12), fill: "#eef8fd" }, outTown);                           // its snowy top
  });
  // the shore: the village snow carries on to a soft wavy edge, with a band of shelf ice and a little drop shadow on the water
  const edge = [];
  for (let x = lo; x <= hi; x += 0.25) edge.push([x, SHORE(x)]);
  el("polyline", { points: pts(edge.map(([x, y]) => P(x, y - 0.25, WZ))), fill: "none", stroke: "#1f6a9c", "stroke-width": 3, opacity: 0.22, "stroke-linejoin": "round" }, outTown);
  el("polygon", { points: pts([P(lo, -12.9, WZ), P(hi, -12.9, WZ), ...edge.slice().reverse().map(([x, y]) => P(x, y - 0.18, WZ))]), fill: "#c4e6f6" }, outTown);
  el("polygon", { points: pts([P(lo, -12.9, GZ), P(hi, -12.9, GZ), ...edge.slice().reverse().map(([x, y]) => P(x, y, GZ))]), fill: "#d9eaf5" }, outTown);
  el("polyline", { points: pts(edge.map(([x, y]) => P(x, y + 0.05, GZ))), fill: "none", stroke: "#ffffff", "stroke-width": 1.2, opacity: 0.8, "stroke-linejoin": "round" }, outTown);

  // a little snowy pier running out into the water
  {
    const px = 6.3, pw = 0.9, y0 = -17.6, y1 = SHORE(6.7) + 0.3, dz = GZ - 0.04;
    for (let y = y0; y < y1 - 0.5; y += 1.0) [px - 0.04, px + pw - 0.08].forEach((x) => box(outTown, x, y, WZ - 0.05, 0.12, 0.12, dz - WZ + 0.05, "#7a5a3c"));
    box(outTown, px, y0, dz, pw, y1 - y0, 0.1, "#a97f55");
    const top = planeZ(outTown, dz + 0.1, px, y0);
    for (let v = 0.3; v < y1 - y0; v += 0.3) R(top, 0, v, pw, 0.025, "#8a6644");
    // snow drifted along the middle of the boards
    el("path", { d: `M0.12 0 L${pw - 0.12} 0 Q${pw - 0.02} ${(y1 - y0) / 2} ${pw - 0.18} ${y1 - y0} L0.2 ${y1 - y0} Q0.04 ${(y1 - y0) / 2} 0.12 0 Z`, fill: "#f2f8fc" }, top);
    box(outTown, px + pw / 2 - 0.08, y0 + 0.05, dz + 0.1, 0.16, 0.16, 0.5, "#7a5a3c");     // mooring post
    box(outTown, px + pw / 2 - 0.1, y0 + 0.03, dz + 0.6, 0.2, 0.2, 0.06, "#f4f9fd");       // with a snow cap
  }

  // a glacial lighthouse on the rocky point: aqua and white bands, a warm lantern, snow on its gallery and dome
  {
    const [bx, by] = P(10.5, -16.1, GZ), H = 84, r0 = 11, r1 = 8, rAt = (h) => r0 + (r1 - r0) * h / H;
    const sh = el("linearGradient", { id: "lhShade", x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
    [["0", "#ffffff"], ["0.45", "#eef7fc"], ["1", "#a3c6de"]].forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, sh));
    const st = el("linearGradient", { id: "lhStripe", x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
    [["0", "#8fe6ff"], ["0.45", "#38b4e6"], ["1", "#1b6aa0"]].forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, st));
    const band = (h1, h2, fill) => {
      const a1 = rAt(h1), a2 = rAt(h2);
      return el("path", { d: `M${bx - a1} ${by - h1} L${bx - a2} ${by - h2} A${a2} ${a2 * 0.45} 0 0 0 ${bx + a2} ${by - h2} L${bx + a1} ${by - h1} A${a1} ${a1 * 0.45} 0 0 1 ${bx - a1} ${by - h1} Z`, fill }, outTown);
    };
    // rocks around the foot, snow on their tops
    [[-22, 4, 9], [18, 5, 8], [-8, 9, 7], [27, -2, 6], [6, 10, 6]].forEach(([dx, dy, rr]) => {
      el("ellipse", { cx: bx + dx, cy: by + dy, rx: rr * 1.2, ry: rr * 0.75, fill: "#7f98ad" }, outTown);
      el("ellipse", { cx: bx + dx - rr * 0.2, cy: by + dy - rr * 0.25, rx: rr * 0.85, ry: rr * 0.42, fill: "#f2f8fc" }, outTown);
    });
    el("ellipse", { cx: bx + 3, cy: by + 2, rx: r0 + 6, ry: (r0 + 6) * 0.45, fill: "#1f4f74", opacity: 0.18 }, outTown);
    band(0, H, "url(#lhShade)");
    [[10, 22], [37, 49], [64, 76]].forEach(([h1, h2]) => band(h1, h2, "url(#lhStripe)"));
    R(outTown, bx - 2.5, by - 58, 5, 7, "#2f6f96", { rx: 2 });                                     // a small window
    // gallery, lantern, dome
    const gy = by - H;
    el("ellipse", { cx: bx, cy: gy, rx: r1 + 5, ry: (r1 + 5) * 0.42, fill: "#2c5f82" }, outTown);
    el("ellipse", { cx: bx, cy: gy - 1.5, rx: r1 + 5, ry: (r1 + 5) * 0.42, fill: "#f4f9fd" }, outTown);
    const lan = el("g", { filter: "url(#tGlow)" }, outTown);
    R(lan, bx - 7, gy - 17, 14, 14, "#fff2c2", { rx: 1.5 });
    [bx - 2.5, bx + 2.5].forEach((x) => R(outTown, x - 0.6, gy - 17, 1.2, 14, "#2c5f82"));
    R(outTown, bx - 8, gy - 4, 16, 2, "#2c5f82");
    el("path", { d: `M${bx - 9} ${gy - 17} Q${bx - 8} ${gy - 30} ${bx} ${gy - 31} Q${bx + 8} ${gy - 30} ${bx + 9} ${gy - 17} Z`, fill: "url(#lhStripe)" }, outTown);
    el("path", { d: `M${bx - 7} ${gy - 22} Q${bx - 4} ${gy - 30} ${bx + 1} ${gy - 30.5} Q${bx - 2} ${gy - 26} ${bx - 3} ${gy - 21} Z`, fill: "#f4f9fd" }, outTown);
    R(outTown, bx - 0.8, gy - 36, 1.6, 6, "#2c5f82"); el("circle", { cx: bx, cy: gy - 37, r: 1.6, fill: "#bff4ff" }, outTown);
    // the lantern's glow, breathing slowly
    const halo = el("circle", { cx: bx, cy: gy - 10, r: 34, fill: "url(#lampGlow)", opacity: 0.75 }, outTown);
    if (!reduced) halo.animate([{ opacity: 0.75 }, { opacity: 0.35 }, { opacity: 0.75 }], { duration: 4000, iterations: Infinity });
  }
}

// the lane: packed snow with wheel ruts, soft banks on both sides
{
  const g = planeZ(outTown, GZ, 0, 0), lo = -24, hi = 30, L = hi - lo;
  // snow under the whole village, on the same fade as the houses so the yards don't go dark;
  // its near edge feathers out into the ground around the room
  const sg = el("linearGradient", { id: "villageSnow", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  [["0", 1], ["0.8", 1], ["1", 0]].forEach(([o, op]) => el("stop", { offset: o, "stop-color": "#d9eaf5", "stop-opacity": op }, sg));
  R(g, lo, -13, L, 11, "url(#villageSnow)");
  const sp = rng(12);
  for (let i = 0; i < 70; i++) R(g, lo + sp() * L, -12 + sp() * 8.5, 0.08, 0.08, sp() > 0.3 ? "#ffffff" : "#9fe8ff");
  R(g, lo, LANE0 - 0.35, L, 0.4, "#ffffff", { rx: 0.15 });
  R(g, lo, LANE0, L, LANE1 - LANE0, "#d6e8f3");
  [0.35, 1.15].forEach((k) => {
    R(g, lo, LANE0 + k, L, 0.16, "#b3cfe0", { rx: 0.08 });
    R(g, lo, LANE0 + k + 0.03, L, 0.05, "#9dc0d6");
  });
  const rr = rng(31);
  for (let i = 0; i < 80; i++) R(g, lo + rr() * L, LANE0 + rr() * (LANE1 - LANE0), 0.3 + rr() * 0.9, 0.08 + rr() * 0.1, "#f0f8fc", { rx: 0.05, opacity: 0.9 });
  R(g, lo, LANE1 - 0.05, L, 0.4, "#ffffff", { rx: 0.15 });
  R(g, lo, LANE1 + 0.3, L, 0.06, "#cfe3f0");
}
const townB = el("g", {}, outTown);
const townFx = el("g", {}, outTown);
const townTop = el("g", {}, outTown);

// ---- helpers ----
// a glassy window: white glossy frame, glowing pane, diagonal shine, snow on the sill
function tWin(front, u, v, w, h, o = {}) {
  R(front, u - 0.12, v - 0.12, w + 0.24, h + 0.24, "#ffffff", { rx: 0.08 });
  R(front, u - 0.12, v + h * 0.5, w + 0.24, h * 0.5 + 0.12, "#d9ecf7", { rx: 0.08 });
  const pane = el("g", o.lit ? { filter: "url(#tGlow)" } : {}, front);
  if (o.round) el("circle", { cx: u + w / 2, cy: v + h / 2, r: w / 2, fill: o.lit ? "url(#winAero)" : "url(#winDark)" }, pane);
  else R(pane, u, v, w, h, o.lit ? "url(#winAero)" : "url(#winDark)", { rx: 0.05 });
  if (!o.round) {
    el("polygon", { points: `${u + w * 0.1},${v + h} ${u + w * 0.5},${v} ${u + w * 0.72},${v} ${u + w * 0.32},${v + h}`, fill: "#ffffff", opacity: o.lit ? 0.35 : 0.18 }, front);
    R(front, u + w / 2 - 0.03, v, 0.06, h, "#ffffff"); R(front, u, v + h * 0.5 - 0.03, w, 0.06, "#ffffff");
    if (o.lit && o.candle) { R(front, u + w * 0.25 - 0.04, v + h - 0.38, 0.08, 0.28, "#ffffff"); el("circle", { cx: u + w * 0.25, cy: v + h - 0.44, r: 0.06, fill: "#ffd36b", filter: "url(#tGlow)" }, front); }
    R(front, u - 0.22, v + h + 0.08, w + 0.44, 0.1, "#cfe2ee", { rx: 0.03 });
    R(front, u - 0.24, v + h, w + 0.48, 0.11, "#ffffff", { rx: 0.05 });
  }
}
function icicles(front, u0, u1, v, seed) {
  const r = rng(seed);
  for (let u = u0 + 0.1; u < u1 - 0.05; u += 0.2 + r() * 0.25) {
    const l = 0.12 + r() * 0.32;
    el("polygon", { points: `${u - 0.045},${v} ${u + 0.045},${v} ${u},${v + l}`, fill: "#dff6ff", opacity: 0.95 }, front);
    el("line", { x1: u - 0.015, y1: v, x2: u - 0.005, y2: v + l * 0.7, stroke: "#ffffff", "stroke-width": 0.015 }, front);
  }
}
function tDoor(g, f, x, h, u, w, fill, o = {}) {
  const dh = o.dh || 2.6, v = h - dh;
  R(f, u - 0.15, v - 0.15, w + 0.3, dh + 0.15, "#ffffff", { rx: 0.12 });
  R(f, u, v, w, dh, fill, { rx: 0.1 });
  R(f, u + 0.06, v + 0.06, w * 0.35, dh - 0.12, "#ffffff", { opacity: 0.22, rx: 0.08 });   // gloss
  // round porthole window, glowing
  const pg = el("g", { filter: "url(#tGlow)" }, f);
  el("circle", { cx: u + w / 2, cy: v + 0.6, r: 0.3, fill: "#ffffff" }, f);
  el("circle", { cx: u + w / 2, cy: v + 0.6, r: 0.22, fill: "url(#winAero)" }, pg);
  el("circle", { cx: u + w - 0.18, cy: v + dh * 0.58, r: 0.07, fill: "url(#chromeG)" }, f);
  // wreath with icy baubles
  const cx = u + w / 2, cy = v + dh * 0.62;
  el("circle", { cx, cy, r: 0.27, fill: "none", stroke: "#2d8a66", "stroke-width": 0.13 }, f);
  [0, 72, 144, 216, 288].forEach((a, i) => el("circle", { cx: cx + 0.27 * Math.cos(a * Math.PI / 180), cy: cy + 0.27 * Math.sin(a * Math.PI / 180), r: 0.045, fill: i % 2 ? "#ffffff" : "#5fe6ff" }, f));
  // porch light: a little glowing orb
  const sg = el("g", { filter: "url(#tGlow)" }, f);
  el("circle", { cx: u + w + 0.4, cy: v + 0.45, r: 0.13, fill: "#f2fdff" }, sg);
  R(f, u + w + 0.34, v + 0.58, 0.12, 0.08, "#b9cfdd");
  // step + a shovelled path down to the gate
  const t = planeZ(g, GZ, 0, 0);
  R(t, x + u + 0.1, FRONT, w - 0.2, LANE0 - FRONT, "#d9eaf4", { rx: 0.2 });
  gbox(g, x + u - 0.15, FRONT, GZ, w + 0.3, 0.35, 0.14, "#bfe2f3", 0.3);
  box(g, x + u - 0.17, FRONT + 0.02, GZ + 0.14, w + 0.34, 0.3, 0.04, "#f7fbff", false);
}
function smokeFrom(g, wx, wy, wz) {
  if (reduced) return;
  const [sx, sy] = P(wx, wy, wz);
  for (let k = 0; k < 4; k++) {
    const c = el("circle", { cx: sx, cy: sy, r: 3, fill: "#f2faff", opacity: 0 }, g);
    const b = `${k * 1.4}s`;
    el("animate", { attributeName: "cy", values: `${sy};${sy - 40}`, dur: "5.6s", begin: b, repeatCount: "indefinite" }, c);
    el("animate", { attributeName: "cx", values: `${sx};${sx + 10}`, dur: "5.6s", begin: b, repeatCount: "indefinite" }, c);
    el("animate", { attributeName: "r", values: "3;9", dur: "5.6s", begin: b, repeatCount: "indefinite" }, c);
    el("animate", { attributeName: "opacity", values: "0;0.6;0", dur: "5.6s", begin: b, repeatCount: "indefinite" }, c);
  }
}
function lightPool(g, wx, w) {
  const [cx, cy] = P(wx, FRONT + 0.9, GZ);
  el("ellipse", { cx, cy, rx: w * HX * 1.1, ry: w * HY * 1.1, fill: "url(#aquaPool)" }, g);
}
// short white picket fence either side of a gate
function fence(g, x0, x1, gate0, gate1) {
  x0 = Math.max(x0, gate0 - 1.5); x1 = Math.min(x1, gate1 + 1.5);
  const H = 0.6, f = planeY(g, FENCE, 0, GZ + H);
  const rail = (a, b) => { R(f, a, 0.18, b - a, 0.05, "#d6e9f5"); R(f, a, 0.42, b - a, 0.05, "#d6e9f5"); };
  rail(x0, gate0); rail(gate1, x1);
  for (let u = x0; u <= x1; u += 0.24) {
    if (u > gate0 - 0.05 && u < gate1) continue;
    el("path", { d: `M${u} ${H} L${u} 0.06 L${u + 0.05} 0 L${u + 0.1} 0.06 L${u + 0.1} ${H}Z`, fill: "#f6fbff", stroke: "#b5d3e6", "stroke-width": 0.012 }, f);
    R(f, u - 0.01, -0.02, 0.12, 0.06, "#ffffff", { rx: 0.03 });
  }
  [gate0 - 0.12, gate1].forEach((u) => { R(f, u, -0.12, 0.12, H + 0.12, "#e3f1fa"); el("circle", { cx: u + 0.06, cy: -0.18, r: 0.08, fill: "#bff4ff", filter: "url(#tGlow)" }, f); });
}
// a cottage: walls on a glass-block base, a glossy gable roof (ridge along x) under thick snow
function cottage(g, o) {
  const { x, w, h, d, wall, roof, rh } = o, top = GZ + h, e = 0.32, base = o.base ?? 0.6;
  // the roof follows the gable's pitch exactly, out past the walls to the eaves
  const ex = 0.16, drop = rh * e / (d / 2), ze = top - drop;
  // back roof slope first: mostly hidden behind the gable and front slope, but its overhang
  // shows past the gable's back edge, so it gets tiles under snow like the front
  {
    const Wb = w + 2 * ex;
    const bp = el("g", { transform: mat(HX, HY, -(d / 2 + e) * -HX, (d / 2 + e) * -HY + (rh + drop) * ZH, P(x - ex, FRONT - d / 2, top + rh)) }, g);
    R(bp, 0, 0, Wb, 1, roof);
    R(bp, 0, 0.7, Wb, 0.3, "url(#frostG)");
    R(bp, 0, 0.94, Wb, 0.06, "#0b2a4a", { opacity: 0.3 });
    // the same raised snow slab as the front; only its sliver past the gable shows,
    // and its end face is drawn later, in front of the gable wall
    const T = 0.17, Ob = P(x - ex, FRONT - d / 2, top + rh), VXb = (d / 2 + e) * HX, VYb = -(d / 2 + e) * HY + (rh + drop) * ZH;
    const Sb = (u, v, lift = 0) => [Ob[0] + u * HX + v * VXb, Ob[1] + u * HY + v * VYb - lift * ZH];
    const eb = (u) => 0.75 + 0.04 * Math.sin(u * 0.8 + w) + 0.02 * Math.sin(u * 2.1 + d);
    const Eb = []; for (let i = 0; i <= 40; i++) { const u = Wb * i / 40; Eb.push([u, eb(u)]); }
    el("polygon", { points: pts([Sb(0, 0), Sb(Wb, 0), ...Eb.slice().reverse().map(([u, v]) => Sb(u, v + 0.05))]), fill: "#0b2a4a", opacity: 0.2 }, g);
    el("polygon", { points: pts([Sb(0, 0, T), Sb(Wb, 0, T), ...Eb.slice().reverse().map(([u, v]) => Sb(u, v, T))]), fill: "url(#snowRoof)" }, g);
    o._back = { Sb, eb, Wb, T };
  }
  const s = planeX(g, x + w, FRONT, top);
  R(s, 0, 0, d, h, wall); if (base) R(s, 0, h - base, d, base, "url(#glassBase)");
  el("polygon", { points: `0,0 ${d},0 ${d / 2},${-rh}`, fill: wall }, s);
  R(s, 0, 0, d, h, "#0b2a4a", { opacity: 0.4 });
  el("polygon", { points: `0,0.01 ${d},0.01 ${d / 2},${-rh}`, fill: "#0b2a4a", opacity: 0.4 }, s);
  R(s, 0, h - 1.2, d, 1.2, "url(#aoG)");
  el("circle", { cx: d / 2, cy: -rh * 0.38, r: 0.36, fill: "#ffffff" }, s);
  el("circle", { cx: d / 2, cy: -rh * 0.38, r: 0.27, fill: "url(#winAero)", filter: "url(#tGlow)" }, s);
  if (o.sideWin) tWin(s, d / 2 - 0.45, 0.9, 0.9, 1.1, { lit: true });
  const f = planeY(g, FRONT, x, top);
  R(f, 0, 0, w, h, wall); if (base) R(f, 0, h - base, w, base, "url(#glassBase)");
  R(f, 0, h - 1.0, w, 1.0, "url(#aoG)");
  R(f, 0, 0, w, 0.5, "url(#aoTop)");
  R(f, 0, 0, 0.16, h - base, "#ffffff", { opacity: 0.9 }); R(f, w - 0.16, 0, 0.16, h - base, "#ffffff", { opacity: 0.9 }); // corner trim
  R(f, 0, 0, w, h, "none", { stroke: "#2c5f8a", "stroke-width": 0.04, opacity: 0.6 });
  R(s, 0, 0, d, h, "none", { stroke: "#1d4566", "stroke-width": 0.04, opacity: 0.6 });
  // snow banked up against the foot of the walls: a soft wavy mound with a shaded underside
  const bank = (pl, len, seed) => {
    const r = rng(seed), n = Math.max(4, Math.round(len * 2.2));
    let dd = `M0 ${h}`;
    for (let i = 0; i <= n; i++) dd += ` L${(len * i / n).toFixed(2)} ${(h - 0.22 - r() * 0.22).toFixed(2)}`;
    dd += ` L${len} ${h} Z`;
    el("path", { d: dd, fill: "#f7fcff" }, pl);
    R(pl, 0, h - 0.1, len, 0.1, "#cfe4f1");
  };
  bank(s, d, Math.round(x * 5 + 17));
  bank(f, w, Math.round(x * 5 + 29));
  o.details?.(f, top);
  // roof: glossy tiles, a specular streak, then a thick soft layer of snow
  const W2 = w + 2 * ex;
  const rp = el("g", { transform: mat(HX, HY, -(d / 2 + e) * HX, (d / 2 + e) * HY + (rh + drop) * ZH, P(x - ex, FRONT - d / 2, top + rh)) }, g);
  R(rp, 0, 0, W2, 1, roof);
  for (let v = 0.76; v < 1; v += 0.08) R(rp, 0, v, W2, 0.012, "#ffffff", { opacity: 0.35 });
  for (let u = 0.2; u < W2; u += 0.4) R(rp, u, 0.72, 0.012, 0.28, "#0b2a4a", { opacity: 0.18 });
  R(rp, 0, 0.8, W2, 0.035, "#ffffff", { opacity: 0.6 });
  R(rp, 0, 0.94, W2, 0.06, "#0b2a4a", { opacity: 0.25 });
  // ---- thick snow on the roof ----
  // snow lip over the gable edge (rim light) and icicles along the eave
  const A = P(x + w + ex, FRONT - d / 2, top + rh), B = P(x + w + ex, FRONT + e, ze), C = P(x - ex, FRONT + e, ze);
  const Bb = P(x + w + ex, FRONT - d - e, ze);
  // roof edge on both sides of the gable: a glossy fascia board under a white snow lip
  // the roof's end edge as one slab of real thickness, front and back sharing the same peak
  const xe = x + w + ex, dz = 0.16;
  el("polygon", { points: pts([P(xe, FRONT + e, ze), P(xe, FRONT - d / 2, top + rh), P(xe, FRONT - d - e, ze), P(xe, FRONT - d - e, ze - dz), P(xe, FRONT - d / 2, top + rh - dz), P(xe, FRONT + e, ze - dz)]), fill: "#2f6fa8", "stroke-linejoin": "round" }, g);
  el("polyline", { points: pts([P(xe, FRONT + e, ze - dz * 0.45), P(xe, FRONT - d / 2, top + rh - dz * 0.45), P(xe, FRONT - d - e, ze - dz * 0.45)]), fill: "none", stroke: "#8fd8f6", "stroke-width": 0.6, opacity: 0.9 }, g);
  el("polyline", { points: pts([B, A, Bb]), fill: "none", stroke: "#ffffff", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
  // ---- the exposed tiles aren't bare: snow caught along each tile row, flakes, small patches ----
  {
    const dr = rng(Math.abs(Math.round(x * 19)) + 3);
    R(rp, 0, 0.7, W2, 0.3, "url(#frostG)");      // a soft frost veil, heaviest just under the snow
    const O2 = P(x - ex, FRONT - d / 2, top + rh), VX2 = -(d / 2 + e) * HX, VY2 = (d / 2 + e) * HY + (rh + drop) * ZH;
    for (let i = 0; i < Math.round(W2 * 4); i++) {
      const u = dr() * W2, v = 0.78 + dr() * 0.2;
      el("circle", { cx: O2[0] + u * HX + v * VX2, cy: O2[1] + u * HY + v * VY2, r: 0.35 + dr() * 0.35, fill: "#ffffff", opacity: 0.85 }, g);
    }
  }
  // ---- a slab of snow lying on the roof: a raised top, with a visible edge face below it ----
  {
    const sr = rng(Math.round(x * 37 + 11)), ph = sr() * 6, T = 0.17;
    const edgeAt = (u) => 0.75 + 0.04 * Math.sin(u * 0.9 + ph) + 0.02 * Math.sin(u * 2.4 + ph * 2) + 0.008 * Math.sin(u * 7.3 + ph);
    const O = P(x - ex, FRONT - d / 2, top + rh), VX = -(d / 2 + e) * HX, VY = (d / 2 + e) * HY + (rh + drop) * ZH;
    const S = (u, v, lift = 0) => [O[0] + u * HX + v * VX, O[1] + u * HY + v * VY - lift * ZH];
    const NN = 48, E = [];
    for (let i = 0; i <= NN; i++) { const u = W2 * i / NN; E.push([u, edgeAt(u)]); }
    const back = E.slice().reverse();
    // shadow it casts on the tiles
    el("polygon", { points: pts([S(0, 0), S(W2, 0), ...back.map(([u, v]) => S(u, v + 0.05))]), fill: "#0b2a4a", opacity: 0.2 }, g);
    // the edge face: the snow's thickness, catching less light toward the bottom
    el("polygon", { points: pts([...E.map(([u, v]) => S(u, v, T)), ...back.map(([u, v]) => S(u, v, 0))]), fill: "url(#snowFace)" }, g);
    // the end face on the gable side
    el("polygon", { points: pts([S(W2, 0, T), S(W2, edgeAt(W2), T), S(W2, edgeAt(W2), 0), S(W2, 0, 0)]), fill: "#bfd5e5" }, g);
    // the top surface
    el("polygon", { points: pts([S(0, 0, T), S(W2, 0, T), ...back.map(([u, v]) => S(u, v, T))]), fill: "url(#snowRoof)" }, g);
    // the rounded lip where the top turns down into the face
    el("polyline", { points: pts(E.map(([u, v]) => S(u, v - 0.012, T))), fill: "none", stroke: "#ffffff", "stroke-width": 1.2, opacity: 0.7, "stroke-linejoin": "round" }, g);
    // a little sparkle
    for (let i = 0; i < Math.round(w * 3); i++) { const [gx, gy] = S(sr() * W2, 0.06 + sr() * 0.55, T); el("circle", { cx: gx, cy: gy, r: 0.45, fill: "#ffffff", opacity: 0.9 }, g); }
    o._snow = { S, T };
    // end face of the back slope's snow, along the gable's back edge
    { const { Sb, eb, Wb, T: Tb } = o._back;
      el("polygon", { points: pts([Sb(Wb, 0, Tb), Sb(Wb, eb(Wb), Tb), Sb(Wb, eb(Wb), 0), Sb(Wb, 0, 0)]), fill: "#bfd5e5" }, g); }
  }
  // chimney coming up out of the front slope, with snow heaped where it meets the roof
  if (o.chimney) {
    const [cu, smoke] = o.chimney, cw = 0.6;
    const cy = FRONT - d / 2 + 0.2, kf = (cy + cw - (FRONT - d / 2)) / (d / 2 + e);
    const zb = top + rh - (rh + drop) * kf - 0.05, zt = top + rh + 0.55;
    const zs = zb + 0.05 + o._snow.T;   // rises straight out of the snow surface
    gbox(g, x + cu, cy, zs, cw, cw, zt - zs, o.chimneyCol || "#dcecf6", 0.3);
    box(g, x + cu - 0.06, cy - 0.06, zt, cw + 0.12, cw + 0.12, 0.16, "#f6fbff", false);
    if (smoke) smokeFrom(townFx, x + cu + 0.3, cy + 0.3, zt + 0.2);
  }
  el("line", { x1: C[0], y1: C[1], x2: B[0], y2: B[1], stroke: "#bff0ff", "stroke-width": 1, opacity: 0.9 }, g);
  icicles(planeY(g, FRONT + e, x - ex, ze), 0, W2, 0, Math.round(x * 11 + 91));
  if (o.lights) {
    const cols = ["#5fe6ff", "#ffffff", "#9dffb0", "#7fc8ff", "#fff3b0"], N = Math.round(w * 3.5);
    for (let k = 1; k < N; k++) {
      const t = k / N, [px, py] = P(x - ex + W2 * t, FRONT + e, ze - 0.1), sag = Math.sin(t * Math.PI * (w * 1.2)) ** 2 * 2.2;
      const b = el("circle", { cx: px, cy: py + sag, r: 1.05, fill: cols[k % 5], filter: "url(#sGlow)" }, g);
      if (!reduced) el("animate", { attributeName: "opacity", values: "1;0.45;1", dur: 1.8 + (k % 3) * 0.6 + "s", begin: (k % 4) * 0.35 + "s", repeatCount: "indefinite" }, b);
    }
  }
}
function sled(g, x, y) {
  const [bx, by] = P(x, y, GZ);
  el("path", { d: `M${bx - 9} ${by - 1} Q${bx - 12} ${by - 3} ${bx - 11} ${by - 6}`, stroke: "#9fb6c6", "stroke-width": 1, fill: "none" }, g);
  el("polygon", { points: `${bx - 9},${by - 4} ${bx + 7},${by + 4} ${bx + 7},${by + 1} ${bx - 9},${by - 7}`, fill: "#36b4e5" }, g);
  el("polygon", { points: `${bx - 8},${by - 6.2} ${bx + 6},${by + 0.8} ${bx + 6},${by + 1.8} ${bx - 8},${by - 5.2}`, fill: "#ffffff", opacity: 0.5 }, g);
  el("line", { x1: bx - 9, y1: by - 1, x2: bx + 8, y2: by + 7, stroke: "#9fb6c6", "stroke-width": 1 }, g);
}
// a glossy aqua car sitting in the lane: contact shadows, ruts behind it, headlight beams ahead
function laneCar(g, x) {
  // a vintage snow coach: glossy aero body, caterpillar tracks at the back, skis up front
  const L = 2.4, W = 1.0, y = (LANE0 + LANE1) / 2 - W / 2, z = GZ + 0.34, col = "#3fc0e8";
  const t = planeZ(g, GZ, 0, 0);
  // ribbed tread marks behind it
  [y + 0.04, y + W - 0.34].forEach((ty) => {
    R(t, x - 6, ty, 6.3, 0.3, "#a9c8dc", { rx: 0.1 });
    for (let u = x - 5.9; u < x + 0.1; u += 0.24) R(t, u, ty + 0.04, 0.09, 0.22, "#94b8cf", { rx: 0.03 });
  });
  // headlight beams on the snow
  el("polygon", { points: pts([P(x + L, y + 0.15, GZ), P(x + L + 3.4, y - 0.5, GZ), P(x + L + 3.4, y + W + 0.5, GZ), P(x + L, y + W - 0.15, GZ)]), fill: "url(#beamG)" }, g);
  // soft shadow
  el("polygon", { points: pts([P(x - 0.1, y - 0.05, GZ), P(x + L + 0.5, y - 0.05, GZ), P(x + L + 0.5, y + W + 0.15, GZ), P(x - 0.05, y + W + 0.15, GZ)]), fill: "#0d2240", opacity: 0.4, filter: "url(#softT)" }, g);
  const track = (Y, far) => {
    const tp = planeY(g, Y, 0, GZ);
    R(tp, x + 0.04, -0.44, 1.4, 0.44, far ? "#141d28" : "#1b2633", { rx: 0.2 });
    if (far) return;
    for (let u = x + 0.2; u < x + 1.3; u += 0.12) { R(tp, u, -0.44, 0.06, 0.05, "#3a4a5c"); R(tp, u, -0.05, 0.06, 0.05, "#3a4a5c"); }
    [0.26, 0.58, 0.9, 1.22].forEach((k) => {
      el("circle", { cx: x + k, cy: -0.22, r: 0.13, fill: "url(#chromeG)" }, tp);
      el("circle", { cx: x + k, cy: -0.22, r: 0.04, fill: "#2a3a4a" }, tp);
    });
    el("ellipse", { cx: x + 0.74, cy: 0, rx: 0.8, ry: 0.05, fill: "#0d2240", opacity: 0.5 }, tp);
  };
  const ski = (Y, far) => {
    const sp = planeY(g, Y, 0, GZ);
    R(sp, x + 1.98, -(z - GZ) - 0.02, 0.07, z - GZ - 0.04, far ? "#8fa6b8" : "url(#chromeG)");   // strut
    R(sp, x + 1.86, -0.16, 0.3, 0.05, far ? "#8fa6b8" : "#d9e6ef", { rx: 0.02 });                // leaf spring
    el("path", { d: `M${x + 1.6} 0 L${x + 2.62} 0 Q${x + 2.9} 0 ${x + 2.9} -0.24 L${x + 2.82} -0.24 Q${x + 2.8} -0.07 ${x + 2.6} -0.07 L${x + 1.6} -0.07 Z`,
      fill: far ? "#2a6f96" : "#ffffff", stroke: far ? "none" : "#7fb3d1", "stroke-width": 0.02 }, sp);
    if (!far) el("ellipse", { cx: x + 2.1, cy: 0.01, rx: 0.55, ry: 0.035, fill: "#0d2240", opacity: 0.45 }, sp);
  };
  track(y + 0.05, true); ski(y + 0.14, true);
  box(g, x - 0.08, y + 0.05, z + 0.04, 0.1, W - 0.1, 0.12, "#d9e6ef");                  // rear bumper, behind the body
  gbox(g, x, y, z, L, W, 0.5, col, 0.4);
  R(planeY(g, y + W, x, z + 0.5), 0, 0.22, L, 0.06, "#ffffff", { opacity: 0.75 });      // chrome trim line
  // grille on the nose
  const nose = planeX(g, x + L, y + W, z + 0.5);
  for (let v = 0.2; v < 0.42; v += 0.07) R(nose, 0.3, v, W - 0.6, 0.035, "#d9e6ef", { rx: 0.02 });
  // the cabin, with round porthole windows down the side
  gbox(g, x + 0.3, y + 0.08, z + 0.5, 1.5, W - 0.16, 0.44, "#ffffff", 0.35);
  const sv = planeY(g, y + W - 0.08, x + 0.3, z + 0.94);
  [0.27, 0.6, 0.93, 1.26].forEach((u, i) => {
    el("circle", { cx: u, cy: 0.22, r: 0.15, fill: "#d9e6ef" }, sv);
    el("circle", { cx: u, cy: 0.22, r: 0.115, fill: i ? "#2f6f96" : "#ffe7a8" }, sv);       // a warm light in the back
    el("path", { d: `M${u - 0.08} ${0.2} A0.09 0.09 0 0 1 ${u + 0.02} ${0.13}`, stroke: "#fff", "stroke-width": 0.03, fill: "none", opacity: 0.7 }, sv);
  });
  const fx = planeX(g, x + 1.8, y + W - 0.08, z + 0.94); R(fx, 0.06, 0.06, W - 0.28, 0.3, "#24597d", { rx: 0.08 });
  el("polygon", { points: `0.14,0.34 0.3,0.08 0.4,0.08 0.24,0.34`, fill: "#fff", opacity: 0.3 }, fx);
  box(g, x + 0.28, y + 0.06, z + 0.94, 1.54, W - 0.12, 0.08, "#f6fbff", false);           // snow on the roof
  box(g, x + L - 0.02, y + 0.05, z + 0.04, 0.1, W - 0.1, 0.12, "#d9e6ef");                // front bumper
  track(y + W + 0.01); ski(y + W - 0.1);
  const hl = el("g", { filter: "url(#tGlow)" }, planeX(g, x + L, y + W, z + 0.42));
  R(hl, 0.08, 0.05, 0.18, 0.13, "#fff8d8", { rx: 0.06 }); R(hl, W - 0.26, 0.05, 0.18, 0.13, "#fff8d8", { rx: 0.06 });
}

// ---- the village, far to near ----
const village = [
  // a mint cottage, top left
  [-7.0, (g) => {
    cottage(g, { x: -7.0, w: 4.4, h: 3.8, d: 3.6, rh: 2.4, wall: "url(#iceSidingMint)", roof: "url(#roofTeal)", chimney: [1.2, true],
      details: (f) => { tDoor(g, f, -7.0, 3.8, 1.75, 1.0, "url(#doorAqua)"); tWin(f, 0.5, 1.0, 0.9, 1.1, { lit: true }); tWin(f, 3.0, 1.0, 0.9, 1.1, { lit: true, candle: true }); } });
  }],
  [-2.3, (g) => pine(g, -2.3, -8.6, 1.3)],
  // the bakery: frosted panels, aqua striped awning, glossy aqua roof, string lights
  [-1.2, (g) => {
    const x = -1.2, w = 4.6, h = 4.0;
    cottage(g, { x, w, h, d: 3.6, rh: 2.6, wall: "url(#iceSiding)", roof: "url(#roofAqua)", chimney: [0.7, true], lights: true,
      details: (f) => {
        // shop window full of bread
        R(f, 0.3, h - 2.8, 2.4, 2.0, "#ffffff", { rx: 0.1 });
        const sw = el("g", { filter: "url(#tGlow)" }, f); R(sw, 0.44, h - 2.66, 2.12, 1.72, "url(#winAero)", { rx: 0.06 });
        R(f, 0.44, h - 2.66 + 1.12, 2.12, 0.06, "#9fc6dc");
        [0.8, 1.3, 1.85, 2.25].forEach((u) => el("ellipse", { cx: u, cy: h - 2.66 + 1.02, rx: 0.2, ry: 0.11, fill: "#d9963f" }, f));
        [0.75, 1.15, 1.6, 2.0, 2.35].forEach((u) => el("circle", { cx: u, cy: h - 2.66 + 1.48, r: 0.13, fill: "#e0a552" }, f));
        el("polygon", { points: `0.6,${h - 0.94} 1.3,${h - 2.66} 1.65,${h - 2.66} 0.95,${h - 0.94}`, fill: "#ffffff", opacity: 0.3 }, f);
        R(f, 0.2, h - 0.86, 2.6, 0.12, "#ffffff", { rx: 0.05 });
        tDoor(g, f, x, h, 3.1, 1.0, "url(#doorAqua)", { dh: 2.5 });
        // hanging sign: a glossy aqua bubble with a loaf on it
        R(f, w - 0.25, 0.25, 0.07, 0.4, "#c6d6e2"); R(f, w - 0.25, 0.25, 0.95, 0.07, "#c6d6e2");
        R(f, w + 0.02, 0.4, 0.66, 0.56, "url(#doorAqua)", { stroke: "#ffffff", "stroke-width": 0.05, rx: 0.2 });
        R(f, w + 0.08, 0.44, 0.5, 0.16, "#ffffff", { opacity: 0.4, rx: 0.08 });
        el("ellipse", { cx: w + 0.35, cy: 0.72, rx: 0.2, ry: 0.11, fill: "#ffe2a6" }, f);
        // awning: aqua and white stripes
        const x0 = x + 0.2, len = 2.6, za = GZ + h - 0.45, D = 0.9, S = 0.4;
        R(planeY(g, FRONT, x0, za), 0, 0, len, 0.6, "url(#aoTop)");
        const p = el("g", { transform: mat(HX, HY, -D * HX, D * HY + S * ZH, P(x0, FRONT, za)) }, g);
        for (let u = 0; u < len - 0.01; u += 0.25) R(p, u, 0, 0.25, 1, Math.round(u / 0.25) % 2 ? "#ffffff" : "#38bfe8");
        R(p, 0, 0.55, len, 0.12, "#ffffff", { opacity: 0.45 });
        R(p, 0, 0, len, 0.45, "#ffffff", { opacity: 0.92 });
        const val = planeY(g, FRONT + D, x0, za - S);
        for (let u = 0; u < len - 0.01; u += 0.25) el("path", { d: `M${u} 0 L${u + 0.25} 0 L${u + 0.25} 0.16 Q${u + 0.125} 0.3 ${u} 0.16Z`, fill: Math.round(u / 0.25) % 2 ? "#ffffff" : "#38bfe8" }, val);
        icicles(val, 0, len, 0.2, 55);
      } });
  }],
  [4.9, (g) => pine(g, 4.9, -9.0, 1.15)],
  // the cobblestone cottage: chunky icy stones, periwinkle glossy roof
  [5.6, (g) => {
    cottage(g, { x: 5.6, w: 3.8, h: 3.6, d: 3.4, rh: 2.3, wall: "url(#cobble)", roof: "url(#roofPeri)", base: 0, chimney: [2.9, true], chimneyCol: "#a9c3d6", sideWin: true,
      details: (f) => { tDoor(g, f, 5.6, 3.6, 0.6, 1.0, "url(#doorPeri)"); tWin(f, 2.2, 0.9, 1.0, 1.1, { lit: true, candle: true }); } });
  }],
  [10.3, (g) => pine(g, 10.3, -8.0, 1.25)],
  [11.2, (g) => pine(g, 11.4, -6.4, 0.9)],
];
village.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw(townB));
// light on the snow in front of the lit windows and doors
[[-4.7, 1.6], [0.2, 2.6], [8.3, 1.4]].forEach(([wx, w]) => lightPool(townFx, wx, w));
// glossy globe lamps along the lane, same as the ones in the front yard
[[-2.0, -5.6], [5.2, -5.6]].forEach(([x, y]) => lampPost(townFx, x, y));
// low fog hugging the ground, and a thin haze so the village sits back
R(planeY(townFx, LANE1, -24, GZ + 2.0), 0, 0, 54, 2.0, "url(#fogG)", { opacity: 0.55 });
R(planeY(townFx, FRONT + 0.05, -24, GZ + 10), 0, 0, 54, 10, "url(#fogG)", { opacity: 0.18 });
// a snow coach on its way through
laneCar(townTop, 8.6);

// two turbines left, far off over the snowfield on the left
turbine(outFar, -7.5, 6, 0.75, "8s");
turbine(outFar, -9.5, 2.0, 0.62, "10s");
crystals(outBack, -3.2, 0.6, 1.0);
[[-3, 4.5, 1.0], [-4.5, 8, 1.2], [-2.0, 2.2, 0.75], [-6, 3, 0.9], [-1.6, -1.2, 0.8]]
  .sort((a, b) => a[0] + a[1] - (b[0] + b[1]))
  .forEach(([x, y, sc]) => pine(outBack, x, y, sc));

// ---- in front of and beside the room ----
const front = [
  [12.5, -1.5, (g) => pine(g, 12.5, -1.5, 1.15)],
  [13.5, 1.5, (g) => pine(g, 13.5, 1.5, 0.9)],
  [-1.5, 12.5, (g) => pine(g, -1.5, 12.5, 1.2)],
  [1.5, 13.5, (g) => pine(g, 1.5, 13.5, 0.85)],
  [18.6, 4.4, (g) => crystals(g, 18.6, 4.4, 0.8)],
  [11.6, 9.4, (g) => lampPost(g, 11.6, 9.4)],
  [4.5, 13, (g) => snowman(g, 4.5, 13)],
  [12.6, 11.6, (g) => {
    const h = hot(g, "links", "mailbox: get in touch");
    box(h, 12.6, 11.6, GZ, 0.1, 0.1, 1.3, "#c9d8e2");
    gbox(h, 12.3, 11.4, GZ + 1.3, 0.7, 0.5, 0.42, "#2f7bff", 0.35);
    const face = planeY(h, 11.9, 12.3, GZ + 1.67);
    T(face, 0.06, 0.2, 0.14, "POSTY", "#ffffff");
    box(h, 13.0, 11.55, GZ + 1.5, 0.04, 0.06, 0.45, "#e8433b");
    box(h, 13.0, 11.55, GZ + 1.8, 0.04, 0.3, 0.15, "#e8433b");
  }],
  [9.5, 15, (g) => pine(g, 9.5, 15, 1.1)],
  [19.5, 10.5, (g) => pine(g, 19.5, 10.5, 1.0)],
  [-2, 17, (g) => pine(g, -2, 17, 1.0)],
];
front.sort((a, b) => a[0] + a[1] - (b[0] + b[1])).forEach(([, , draw]) => draw(outFront));

// ---- a snowstorm: whiteout around the edges, clearing over the room ----
// The still parts (the whiteout veil) are drawn in the SVG. Everything that moves (gusts, flakes) lives in
// an HTML layer animated with CSS transforms, which the GPU compositor runs without repainting the picture.
const EYE = { cx: 290, cy: 250, r: 330, sy: 0.72 };
const LAKE = (() => { const [x, y] = P(14.5, 5.6, GZ); return { x, y, rx: 105, ry: 72 }; })();
{
  const gr = el("radialGradient", { id: "stormVeil", gradientUnits: "userSpaceOnUse", cx: EYE.cx, cy: EYE.cy, r: EYE.r, gradientTransform: `translate(${EYE.cx} ${EYE.cy}) scale(1 ${EYE.sy}) translate(${-EYE.cx} ${-EYE.cy})` }, defs);
  [[0, "#dcefff", 0], [0.66, "#dcefff", 0], [0.86, "#cfe6fa", 0.22], [1, "#c4def6", 0.45]].forEach(([o, c, a]) => el("stop", { offset: o, "stop-color": c, "stop-opacity": a }, gr));
  // a second clear pocket over the frozen pond, so the storm never hides it
  const lk = el("radialGradient", { id: "lakeClearG" }, defs);
  [[0, "#000"], [0.6, "#000"], [1, "#fff"]].forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, lk));
  const lm = el("mask", { id: "lakeClear", maskUnits: "userSpaceOnUse", x: -2000, y: -2000, width: 5000, height: 5000 }, defs);
  R(lm, -2000, -2000, 5000, 5000, "#fff");
  el("ellipse", { cx: LAKE.x, cy: LAKE.y, rx: LAKE.rx, ry: LAKE.ry, fill: "url(#lakeClearG)" }, lm);
  const storm = el("g", { "pointer-events": "none", mask: "url(#lakeClear)" }, svg);
  R(storm, -400, -300, 1400, 1100, "url(#stormVeil)");
  // what moves, animated with Web Animations (transform only) so the GPU compositor runs it without repainting.
  // the eye mask: clear over the room, thick out at the edges
  const eg = el("radialGradient", { id: "stormEyeG", gradientUnits: "userSpaceOnUse", cx: EYE.cx, cy: EYE.cy, r: EYE.r, gradientTransform: `translate(${EYE.cx} ${EYE.cy}) scale(1 ${EYE.sy}) translate(${-EYE.cx} ${-EYE.cy})` }, defs);
  [[0, 0.12], [0.5, 0.18], [0.75, 0.8], [1, 1]].forEach(([o, a]) => el("stop", { offset: o, "stop-color": "#fff", "stop-opacity": a }, eg));
  const em = el("mask", { id: "stormEye", maskUnits: "userSpaceOnUse", x: -2000, y: -2000, width: 5000, height: 5000 }, defs);
  R(em, -2000, -2000, 5000, 5000, "url(#stormEyeG)");
  const puff = el("radialGradient", { id: "stormPuff" }, defs);
  [[0, "#eaf6ff", 0.55], [0.6, "#e2f1ff", 0.22], [1, "#e2f1ff", 0]].forEach(([o, c, a]) => el("stop", { offset: o, "stop-color": c, "stop-opacity": a }, puff));
  const outer = el("g", { mask: "url(#stormEye)" }, storm);
  const loop = (node, frames, ms, phase = 0) => { if (!reduced) node.animate(frames, { duration: ms, iterations: Infinity, delay: -phase * ms }); };
  // gusts: soft drifting clouds of snow, only out in the storm
  const rg = rng(31);
  for (let i = 0; i < 16; i++) {
    const cy = -40 + rg() * 560, rx = 90 + rg() * 120, ry = 18 + rg() * 26, dur = 26 + rg() * 22;
    const g = el("ellipse", { cx: 0, cy, rx, ry, fill: "url(#stormPuff)", opacity: 0.6 + rg() * 0.4 }, outer);
    const y0 = -10 + rg() * 20, y1 = 20 + rg() * 30, ph = rg();
    if (reduced) g.setAttribute("cx", -100 + ph * 800);
    loop(g, [{ transform: `translate(-260px, ${y0}px)` }, { transform: `translate(860px, ${y1}px)` }], dur * 1000, ph);
  }
  if (!reduced) {
    // flakes: each sheet is a tile of random flakes filling the view, sliding by exactly whole tiles per loop
    // so it never seams. far ones small and slow, near ones bigger, faster and a little soft
    const sf = el("filter", { id: "softFlake", x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs);
    el("feGaussianBlur", { stdDeviation: 0.9 }, sf);
    let sheets = 0;
    const sheet = (parent, seed, n, tw, th, rmin, rmax, op, dur, slant, blur) => {
      const r = rng(seed), id = "flakes" + sheets++;
      const pat = el("pattern", { id, patternUnits: "userSpaceOnUse", width: tw, height: th }, defs);
      const pg = blur ? el("g", { filter: "url(#softFlake)" }, pat) : pat;
      for (let i = 0; i < n; i++) {
        const cx = r() * tw, cy = r() * th, rr = rmin + r() * (rmax - rmin), o = op * (0.55 + r() * 0.45);
        // a flake near an edge is drawn again on the other side, so one crossing the seam isn't cut in half
        for (const ox of [-tw, 0, tw]) for (const oy of [-th, 0, th])
          if (cx + ox > -rr - 3 && cx + ox < tw + rr + 3 && cy + oy > -rr - 3 && cy + oy < th + rr + 3)
            el("circle", { cx: cx + ox, cy: cy + oy, r: rr, fill: "#fff", opacity: o }, pg);
      }
      const dx = slant * tw, dy = 2 * th;
      const rect = el("rect", { x: -400 - dx, y: -300 - dy, width: 1400 + dx, height: 1100 + dy, fill: `url(#${id})` }, parent);
      loop(rect, [{ transform: "translate(0px, 0px)" }, { transform: `translate(${dx}px, ${dy}px)` }], dur * 1000);
    };
    // the storm proper: dense out at the edges, blowing at a slant
    sheet(outer, 9, 26, 230, 300, 0.6, 1.3, 0.8, 9, 1);
    sheet(outer, 10, 26, 230, 300, 0.6, 1.3, 0.8, 7, 1);
    sheet(outer, 13, 12, 290, 300, 1.3, 2.4, 0.9, 4.2, 1);
    // a few big close soft flakes everywhere, and a gentle near-vertical snowfall over the room
    sheet(storm, 17, 3, 300, 300, 2.4, 3.6, 0.6, 3.8, 1, true);
    sheet(storm, 21, 4, 300, 300, 0.7, 1.5, 0.7, 15, 0);
    sheet(storm, 22, 4, 300, 300, 0.7, 1.5, 0.7, 19, 0);
  }
}

// ================= layers =================
// One big SVG repaints everything under anything that moves. So the picture is split into a stack of SVGs
// in paint order. Still parts stay in the first layer; moving parts go into small layers sized to where they
// move; a still part only gets lifted above a moving one if it actually overlaps it. The browser keeps each
// layer's pixels cached until that layer itself changes.
const stack = document.getElementById("roomStack");
const layers = [{ root: svg, box: null }];
{
  const ANIM = "animate,animateTransform";
  const moving = (n) => n === postyHot || (n.nodeType === 1 && (n.matches(ANIM) || !!n.querySelector(ANIM) || n.getAnimations({ subtree: true }).length > 0));
  // groups we can split without changing the picture: masks, clips and transforms distribute over their
  // children; filters, group opacity and hover effects do not
  const splittable = (n) => n.tagName === "g" && !n.hasAttribute("filter") && !n.hasAttribute("opacity") && !n.classList.contains("hot") && n.children.length > 1 && n !== postyHot;
  const units = [];
  const walk = (n, wraps, depth) => {
    if (n.nodeType !== 1) return;
    if (moving(n) && splittable(n) && depth < 8) [...n.childNodes].forEach((c) => walk(c, [...wraps, n], depth + 1));
    else units.push({ n, wraps, anim: moving(n) });
  };
  [...svg.childNodes].filter((n) => n.tagName !== "defs").forEach((n) => walk(n, [], 0));

  // where each unit paints, in the picture's own units, over the whole of its animation
  const m = svg.getScreenCTM().inverse();
  const toUser = (r) => { const a = new DOMPoint(r.left, r.top).matrixTransform(m), b = new DOMPoint(r.right, r.bottom).matrixTransform(m); return [a.x, a.y, b.x, b.y]; };
  const grow = (b, c) => (b ? [Math.min(b[0], c[0]), Math.min(b[1], c[1]), Math.max(b[2], c[2]), Math.max(b[3], c[3])] : c);
  const pad = (b, p) => [b[0] - p, b[1] - p, b[2] + p, b[3] + p];
  units.forEach((u) => (u.box = toUser(u.n.getBoundingClientRect())));
  svg.pauseAnimations();
  for (let t = 0.5; t <= 48; t += 1.5) {
    svg.setCurrentTime(t);
    units.forEach((u) => { if (u.anim && u.n !== postyHot) u.box = grow(u.box, toUser(u.n.getBoundingClientRect())); });
  }
  svg.setCurrentTime(0); svg.unpauseAnimations();
  units.forEach((u) => (u.box = pad(u.box, u.anim ? 8 : 4)));                       // room for glows and soft edges
  // Posty drives a loop: its layer covers the whole route
  { const pu = units.find((u) => u.n === postyHot);
    if (pu) pu.box = pad([P(3.8, 3.8, 0), P(6.9, 3.8, 0), P(6.9, 6.9, 0), P(3.8, 6.9, 0), P(3.8, 3.8, 2), P(6.9, 6.9, 2), P(6.9, 3.8, 2), P(3.8, 6.9, 2)]
      .reduce((b, [x, y]) => grow(b, [x, y, x, y]), null), 30); }
  const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

  // stack them: each unit goes in the lowest layer of its kind that sits above everything it overlaps
  const plan = [{ anim: false, units: [], box: null }];
  units.forEach((u) => {
    let h = 0;
    plan.forEach((l, i) => { if (l.units.some((v) => hit(v.box, u.box))) h = i; });
    let k = plan.findIndex((l, i) => i >= h && l.anim === u.anim);
    if (k < 0) { plan.push({ anim: u.anim, units: [], box: null }); k = plan.length - 1; }
    plan[k].units.push(u); plan[k].box = grow(plan[k].box, u.box);
  });
  plan.forEach((pl, i) => {
    let root = svg;
    if (i > 0) {
      root = document.createElementNS(NS, "svg");
      root.setAttribute("aria-hidden", "true");
      root.setAttribute("preserveAspectRatio", "none");
      stack.appendChild(root);
      layers.push({ root, box: pl.box });
    }
    const clones = new Map();  // original wrapper -> its copy in this layer
    pl.units.forEach((u) => {
      let parent = root;
      u.wraps.forEach((w) => {
        if (!clones.has(w)) { const c = w.cloneNode(false); parent.appendChild(c); clones.set(w, c); }
        parent = clones.get(w);
      });
      parent.appendChild(u.n);
    });
  });
  // emptied wrappers left behind in the first layer
  const prune = (n) => { [...n.children].forEach(prune); if (n.tagName === "g" && !n.childNodes.length) n.remove(); };
  prune(svg);
}
// ---- SMIL -> Web Animations ----
// SVG's own <animate> runs on the main thread and repaints its layer every frame. The same motion written
// as a CSS transform/opacity animation runs on the GPU compositor instead. So every SMIL animation is
// rewritten as one: cx/cy/r become an equivalent translate + scale about the shape's own centre.
{
  const nums = (v) => v.trim().split(/[\s,]+/).map(Number);
  const list = (a) => (a.getAttribute("values") || `${a.getAttribute("from")};${a.getAttribute("to")}`).split(";").filter((v) => v.trim() !== "");
  const timing = (a) => ({ duration: parseFloat(a.getAttribute("dur")) * 1000, delay: parseFloat(a.getAttribute("begin") || "0") * 1000, iterations: Infinity });
  const sample = (vs, f) => {   // evenly spaced keyframe values, sampled at f in [0, 1]
    const k = (vs.length - 1) * f, i = Math.min(vs.length - 2, Math.floor(k)), u = k - i;
    return vs[i].map((v, j) => v + (vs[i + 1][j] - v) * u);
  };
  const byTarget = new Map();
  stack.querySelectorAll("animate, animateTransform").forEach((a) => { const t = a.parentNode; if (!byTarget.has(t)) byTarget.set(t, []); byTarget.get(t).push(a); });
  byTarget.forEach((as, t) => {
    if (as.some((a) => a.getAttribute("repeatCount") !== "indefinite" || a.hasAttribute("keyTimes") || a.hasAttribute("calcMode"))) return;
    const geo = as.filter((a) => a.tagName === "animateTransform" || ["cx", "cy", "r"].includes(a.getAttribute("attributeName")));
    const op = as.filter((a) => a.getAttribute("attributeName") === "opacity");
    if (geo.length + op.length !== as.length) return;                     // anything else stays SMIL
    if (geo.length) {
      const T0 = timing(geo[0]);
      if (geo.some((a) => { const T = timing(a); return T.duration !== T0.duration || T.delay !== T0.delay; })) return;
      const offs = [...new Set(geo.flatMap((a) => { const n = list(a).length; return Array.from({ length: n }, (_, i) => i / (n - 1)); }))].sort((p, q) => p - q);
      const at = geo.find((a) => a.tagName === "animateTransform");
      const m = t.transform?.baseVal?.consolidate()?.matrix, pre = m ? `matrix(${m.a}, ${m.b}, ${m.c}, ${m.d}, ${m.e}, ${m.f}) ` : "";
      let frames;
      if (at) {
        if (geo.length > 1) return;
        const type = at.getAttribute("type") || "translate", vs = list(at).map(nums);
        frames = offs.map((o) => {
          const v = sample(vs, o);
          const tf = type === "translate" ? `translate(${v[0]}px, ${v[1] || 0}px)`
            : type === "scale" ? `scale(${v[0]}, ${v[1] ?? v[0]})`
            : type === "rotate" ? `translate(${v[1] || 0}px, ${v[2] || 0}px) rotate(${v[0]}deg) translate(${-(v[1] || 0)}px, ${-(v[2] || 0)}px)` : null;
          return { offset: o, transform: (at.getAttribute("additive") === "sum" ? pre : "") + tf };
        });
        if (frames.some((f) => f.transform.includes("null"))) return;
      } else {
        const get = (name) => { const a = geo.find((g) => g.getAttribute("attributeName") === name); return a ? list(a).map(nums) : null; };
        const CX = get("cx"), CY = get("cy"), RR = get("r"), cx0 = +t.getAttribute("cx") || 0, cy0 = +t.getAttribute("cy") || 0;
        let r0 = +t.getAttribute("r");
        if (RR && !(r0 > 0)) { r0 = RR[0][0]; t.setAttribute("r", r0); }
        frames = offs.map((o) => {
          const x = CX ? sample(CX, o)[0] : cx0, y = CY ? sample(CY, o)[0] : cy0, k = RR ? sample(RR, o)[0] / r0 : 1;
          return { offset: o, transform: `${pre}translate(${x}px, ${y}px) scale(${k}) translate(${-cx0}px, ${-cy0}px)` };
        });
      }
      t.animate(frames, T0);
      geo.forEach((a) => a.remove());
    }
    op.forEach((a) => { t.animate(list(a).map((v) => ({ opacity: +v })), timing(a)); a.remove(); });
  });
}

// size and place the small layers to match the first one
function placeLayers() {
  const m = svg.getScreenCTM(), sb = stack.getBoundingClientRect();
  layers.forEach(({ root, box }) => {
    if (!box) return;
    const [x0, y0, x1, y1] = box;
    root.setAttribute("viewBox", `${x0} ${y0} ${x1 - x0} ${y1 - y0}`);
    Object.assign(root.style, { left: x0 * m.a + m.e - sb.left + "px", top: y0 * m.d + m.f - sb.top + "px", width: (x1 - x0) * m.a + "px", height: (y1 - y0) * m.d + "px" });
  });
}

// small screens: zoom in on the room
function fitView() {
  const vb = innerWidth < 700 ? "30 20 520 500" : "-20 -20 620 600";   // extra snowfield at the bottom for the fade
  svg.setAttribute("viewBox", vb);
  placeLayers();
}
let fitT;
addEventListener("resize", () => { clearTimeout(fitT); fitT = setTimeout(fitView, 120); });
fitView();

// looping clips in the panels play like GIFs while on screen (some browsers won't autoplay on their own, so nudge them,
// and hand over controls if they still refuse), except for people who asked their system for less motion
if (matchMedia("(prefers-reduced-motion: reduce)").matches) document.querySelectorAll("video[autoplay]").forEach(v => { v.removeAttribute("autoplay"); v.pause(); v.controls = true; });
else { const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target;
  if (e.isIntersecting) v.play().catch(() => { v.controls = true; }); else v.pause(); }), { threshold: 0.25 });
  document.querySelectorAll("video[autoplay]").forEach(v => io.observe(v)); }

