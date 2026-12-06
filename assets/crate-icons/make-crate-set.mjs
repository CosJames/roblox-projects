// Draws the CRATES tab crate set as VectorCraft documents: one 3D toy crate per
// shop category, on a 64x64 artboard, saved as .vectorcraft, exported to SVG
// (editable source) and PNG at 512 px for the Roblox upload.
//
// Same family as crate-premium (Starter Pack tile) and the quest/upgrade icons:
// isometric top/side faces, volume gradients, steel corner plates, a soft vector
// ground shadow and a gloss sweep. Category is carried by the timber tone, the
// band + strap colour and a stamped emblem on the front panel:
//   food  - honey timber, tomato band, red apple
//   decor - birch timber, violet band, paint roller
//   charm - cherry timber, teal band, four-leaf clover
//   premium food / premium decor - the same crate in gold timber with sparkles
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const CLI = "C:/Program Files/VectorCraft/vectorcraft-cli.exe";
const OUT = "C:/Users/James Cos/.t3/projects/roblox/projects/roblox/assets/crate-icons";
const UPLOAD = "C:/Users/James Cos/AppData/Local/Temp/opencode/crate-icons";
mkdirSync(OUT, { recursive: true });
mkdirSync(UPLOAD, { recursive: true });

// ---------------------------------------------------------------- palette ---
const GOLD = ["#FFE79E", "#F7C255", "#D98B22", "#A65B0F"];
const GOLD_EDGE = "#8F5615";
const OUTLINE = "#5A3417";
const STEEL = ["#C7D2DB", "#A9B6C2", "#8493A1", "#5F6E7C"];

const rgbCache = new Map();
function parse(hex) {
  if (rgbCache.has(hex)) return rgbCache.get(hex);
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  rgbCache.set(hex, v);
  return v;
}
function mix(a, b, t) {
  const A = parse(a);
  const B = parse(b);
  return (
    "#" +
    A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("")
  );
}
const dark = (c, t = 0.3) => mix(c, "#2A1508", t);
const light = (c, t = 0.35) => mix(c, "#FFFFFF", t);

class Doc {
  constructor(name) {
    this.name = name;
    this.cmds = [];
    this.idsList = [];
  }
  add(command, params) {
    const ref = `$${this.cmds.length}.id`;
    this.cmds.push({ command, params });
    if (command.startsWith("shape.") || command === "path.create") {
      this.idsList.push(ref);
    }
    return ref;
  }
  ids(v) {
    return [].concat(v);
  }
  solid(id, color) {
    this.add("paint.setFill", { ids: this.ids(id), color });
    this.add("paint.setStroke", { ids: this.ids(id), none: true });
    return id;
  }
  grad(id, stops, a, b, radial = false, aspect) {
    const gradient = { kind: radial ? "radial" : "linear", stops };
    if (radial) {
      if (aspect != null) gradient.aspect = aspect;
    } else {
      gradient.start = a;
      gradient.end = b;
    }
    this.add("paint.setFill", { ids: this.ids(id), gradient });
    this.add("paint.setStroke", { ids: this.ids(id), none: true });
    return id;
  }
  vgrad(id, colors, x, yTop, yBot) {
    return this.grad(
      id,
      colors.map((c, i) => ({ offset: colors.length === 1 ? 0 : i / (colors.length - 1), color: c })),
      [x, yTop],
      [x, yBot],
    );
  }
  hgrad(id, colors, xL, xR, y) {
    return this.grad(
      id,
      colors.map((c, i) => ({ offset: colors.length === 1 ? 0 : i / (colors.length - 1), color: c })),
      [xL, y],
      [xR, y],
    );
  }
  stroke(id, color, weight = 1.2) {
    this.add("stroke.set", {
      ids: this.ids(id),
      weight,
      cap: "round",
      join: "round",
      align: "center",
    });
    this.add("paint.setStroke", { ids: this.ids(id), color });
    return id;
  }
  opacity(id, value) {
    this.add("transparency.set", { ids: this.ids(id), opacity: value, target: "object" });
  }
  rotate(id, angle, origin) {
    this.add("object.rotate", { ids: this.ids(id), angle, origin });
    return id;
  }
  rect(x, y, w, h, r = 0) {
    return this.add("shape.rectangle", { x, y, width: w, height: h, radius: r });
  }
  ellipse(cx, cy, rx, ry) {
    return this.add("shape.ellipse", { x: cx - rx, y: cy - ry, width: rx * 2, height: ry * 2 });
  }
  star(cx, cy, r1, r2, points = 5, rotation = -90) {
    return this.add("shape.star", { cx, cy, radius1: r1, radius2: r2, points, rotation });
  }
  path(d) {
    return this.add("path.create", { d, closed: true });
  }
  line(d) {
    return this.add("path.create", { d, closed: false });
  }
  /** soft vector ground shadow (radial gradient, no blur needed) */
  shadow(cx = 32, cy = 57.2, rx = 20, ry = 4.4) {
    const id = this.ellipse(cx, cy, rx, ry);
    this.grad(
      id,
      [
        { offset: 0, color: "#3A2212", opacity: 0.42 },
        { offset: 0.55, color: "#3A2212", opacity: 0.2 },
        { offset: 1, color: "#3A2212", opacity: 0 },
      ],
      null,
      null,
      true,
      Math.round((ry / rx) * 100),
    );
    return id;
  }
  /** glossy white sweep across the top-left of a box */
  gloss(x, y, w, h) {
    const id = this.path(
      `M${x} ${y + h} C${x + w * 0.1} ${y + h * 0.3} ${x + w * 0.55} ${y} ${x + w} ${y} L${x + w} ${y + h * 0.55} C${x + w * 0.55} ${y + h * 0.45} ${x + w * 0.2} ${y + h * 0.8} ${x + w * 0.1} ${y + h} Z`,
    );
    this.grad(
      id,
      [
        { offset: 0, color: "#FFFFFF", opacity: 0.5 },
        { offset: 1, color: "#FFFFFF", opacity: 0 },
      ],
      [x, y],
      [x + w, y + h],
    );
    return id;
  }
  spec(cx, cy, rx, ry, opacity = 0.85) {
    const id = this.ellipse(cx, cy, rx, ry);
    this.grad(
      id,
      [
        { offset: 0, color: "#FFFFFF", opacity },
        { offset: 1, color: "#FFFFFF", opacity: 0 },
      ],
      null,
      null,
      true,
      Math.round((ry / rx) * 100),
    );
    return id;
  }
}

// ------------------------------------------------------------- emblems ----
// Stamped on the front panel between the lid and the waist band (~17 px tall).
function appleEmblem(d) {
  const body = d.path(
    "M32 27.6 C30.4 24.7 26.3 24.6 24.7 27.3 C22.9 30.2 23.6 35.4 26.1 38 C27.6 39.5 29.6 39.9 30.9 39 C31.4 38.6 31.8 38.6 32.4 39 C33.7 39.9 35.7 39.5 37.2 38 C39.7 35.4 40.4 30.2 38.6 27.3 C37 24.6 33.6 24.7 32 27.6 Z",
  );
  d.grad(
    body,
    [
      { offset: 0, color: "#FF9A78" },
      { offset: 0.42, color: "#EF5A38" },
      { offset: 1, color: "#B92F1C" },
    ],
    [27, 26],
    [37, 40],
  );
  d.stroke(body, "#6E1A10", 0.7);
  // stem + leaf
  const stem = d.line("M32.1 27.2 C32.3 25.6 32.8 24.4 33.6 23.6");
  d.add("stroke.set", { ids: [stem], weight: 1.3, cap: "round", join: "round", align: "center" });
  d.add("paint.setStroke", { ids: [stem], color: "#6B4423" });
  const leaf = d.path("M33.2 25.2 C34.3 22.8 37.4 22.2 39.2 23.5 C38.2 26.1 35.1 26.9 33.2 25.2 Z");
  d.vgrad(leaf, ["#9BE06A", "#5FB93A", "#3C8423"], 36, 22.5, 27);
  d.stroke(leaf, "#2F6B1F", 0.55);
  // specular + a soft contact shade under the fruit
  d.spec(28.6, 29.4, 1.7, 2.6, 0.6);
  const under = d.ellipse(32, 39.1, 5.6, 1.1);
  d.solid(under, "#6E1A10");
  d.opacity(under, 28);
}

function rollerEmblem(d, gold = false) {
  const group = [];
  const sleeveCols = gold ? ["#FFF3C4", "#F7C255", "#B9721A"] : ["#D6B5FF", "#A66BE8", "#6E3CA6"];
  const sleeveEdge = gold ? "#6B3A0A" : "#4A2470";
  // paint sleeve: a long cylinder with a lit top edge
  const sleeve = d.rect(22.5, 26.2, 13, 5.4, 2.7);
  d.hgrad(sleeve, sleeveCols, 22.5, 35.5, 28.9);
  d.stroke(sleeve, sleeveEdge, 0.6);
  const cap = d.ellipse(35.5, 28.9, 1.2, 2.7);
  d.vgrad(cap, gold ? ["#FFE79E", "#8F5615"] : ["#8E55C9", "#5C2F8E"], 35.5, 26.2, 31.6);
  d.stroke(cap, gold ? "#6B3A0A" : "#3D1E60", 0.5);
  const shine = d.rect(23.7, 27.1, 9.4, 1.0, 0.5);
  d.solid(shine, gold ? "#FFF6D2" : "#F2E4FF");
  d.opacity(shine, 60);
  // frame: dark under-stroke then the steel wire on top, a clear L
  const frameDark = d.line("M35.6 28.9 L39.6 28.9 L39.6 35.4");
  d.add("stroke.set", { ids: [frameDark], weight: 2.0, cap: "round", join: "round", align: "center" });
  d.add("paint.setStroke", { ids: [frameDark], color: "#4A5864" });
  const frame = d.line("M35.6 28.9 L39.4 28.9 L39.4 35.2");
  d.add("stroke.set", { ids: [frame], weight: 1.0, cap: "round", join: "round", align: "center" });
  d.add("paint.setStroke", { ids: [frame], color: "#D3DCE4" });
  // grip below the frame, ending just above the band
  const handle = d.rect(37.9, 34.2, 3.2, 5.6, 1.6);
  d.hgrad(handle, gold ? ["#FFF3C4", "#D98B22", "#A65B0F"] : ["#D9A76C", "#B57C45", "#8B5A2E"], 37.9, 41.1, 37);
  d.stroke(handle, gold ? "#6B3A0A" : "#5F3B19", 0.6);
  // wet paint drip under the sleeve
  const drip = d.path("M25.2 32.8 C26.6 34.4 26.4 35.6 25.2 36.4 C24 35.6 23.8 34.4 25.2 32.8 Z");
  d.vgrad(drip, gold ? ["#FFE79E", "#D98B22"] : ["#C79BFF", "#8A50CC"], 25.2, 32.8, 36.4);
  d.stroke(drip, gold ? "#8F5615" : "#4A2470", 0.45);

  group.push(sleeve, cap, shine, frameDark, frame, handle, drip);
  // tilt the whole roller so it reads as a tool, not a dumbbell
  d.rotate(group, -16, [32, 33]);
}

function cloverEmblem(d) {
  const leafDefs = [
    [29.2, 29.4, -42],
    [34.8, 29.4, 42],
    [29.2, 35.4, 42],
    [34.8, 35.4, -42],
  ];
  for (const [cx, cy, angle] of leafDefs) {
    const leaf = d.ellipse(cx, cy, 3.2, 4.0);
    d.grad(
      leaf,
      [
        { offset: 0, color: "#A8F0A0" },
        { offset: 0.5, color: "#57C24B" },
        { offset: 1, color: "#2C7A2A" },
      ],
      [cx - 3, cy - 3],
      [cx + 3, cy + 4],
    );
    d.stroke(leaf, "#2F6B1F", 0.6);
    d.rotate(leaf, angle, [cx, cy]);
  }
  // stem: swings left so it clears the leaves and ends on the panel, not the band
  const stem = d.line("M30.9 37.2 C29.8 38.4 28.8 39.2 27.6 39.7");
  d.add("stroke.set", { ids: [stem], weight: 1.35, cap: "round", join: "round", align: "center" });
  d.add("paint.setStroke", { ids: [stem], color: "#2C6B22" });
  // gold bead at the heart of the clover
  const bead = d.ellipse(32, 33, 1.6, 1.6);
  d.grad(bead, [
    { offset: 0, color: GOLD[0] },
    { offset: 0.6, color: GOLD[1] },
    { offset: 1, color: GOLD[2] },
  ], [30.4, 31.4], [33.6, 34.6]);
  d.stroke(bead, GOLD_EDGE, 0.45);
  d.spec(29.9, 29.4, 1.2, 1.6, 0.55);
}

// Summer Special Food Crate (2026-12-03): the one crate no shop tab sells.
// A watermelon slice carries the summer read; sandy timber + an ocean band keep
// it apart from food (honey/tomato), decor (birch/violet) and charm (cherry/teal).
function watermelonEmblem(d) {
  const rind = d.path(
    "M23.4 28.4 L40.6 28.4 C40.6 37.9 36.8 41.6 32 41.6 C27.2 41.6 23.4 37.9 23.4 28.4 Z",
  );
  d.vgrad(rind, ["#8FE07A", "#4FBF52", "#2A8B3B"], 32, 28.4, 41.6);
  d.stroke(rind, "#1F6B2E", 0.7);
  const pith = d.path(
    "M25.1 29.5 L38.9 29.5 C38.9 36.6 35.8 39.9 32 39.9 C28.2 39.9 25.1 36.6 25.1 29.5 Z",
  );
  d.vgrad(pith, ["#FFFDF3", "#F2E9C9", "#DFD3A6"], 32, 29.5, 39.9);
  d.stroke(pith, "#B9AC7E", 0.35);
  const flesh = d.path(
    "M26.5 30.5 L37.5 30.5 C37.5 35.7 35.1 38.4 32 38.4 C28.9 38.4 26.5 35.7 26.5 30.5 Z",
  );
  d.vgrad(flesh, ["#FF8F86", "#F04A46", "#C2262B"], 32, 30.5, 38.4);
  d.stroke(flesh, "#8E1719", 0.35);
  // seeds sit on the flesh, three reads at icon size
  for (const [sx, sy, rx, ry] of [
    [29.6, 33.2, 0.55, 0.85],
    [34.4, 33.2, 0.55, 0.85],
    [32.0, 36.1, 0.55, 0.85],
  ]) {
    const seed = d.ellipse(sx, sy, rx, ry);
    d.solid(seed, "#3A1414");
    d.opacity(seed, 92);
  }
  d.spec(29.1, 32.0, 1.7, 1.1, 0.45);
}

function sparkle(d, cx, cy, r) {
  const s = d.star(cx, cy, r, r * 0.32, 4, -90);
  d.solid(s, "#FFF6D2");
  d.opacity(s, 90);
}

// Gold apple for the black-and-gold premium food crate: same shape as the food
// apple, recoloured so the emblem stays gold on the dark timber.
function goldAppleEmblem(d) {
  const body = d.path(
    "M32 27.6 C30.4 24.7 26.3 24.6 24.7 27.3 C22.9 30.2 23.6 35.4 26.1 38 C27.6 39.5 29.6 39.9 30.9 39 C31.4 38.6 31.8 38.6 32.4 39 C33.7 39.9 35.7 39.5 37.2 38 C39.7 35.4 40.4 30.2 38.6 27.3 C37 24.6 33.6 24.7 32 27.6 Z",
  );
  d.grad(
    body,
    [
      { offset: 0, color: "#FFF3C4" },
      { offset: 0.42, color: "#F7C255" },
      { offset: 1, color: "#B9721A" },
    ],
    [27, 26],
    [37, 40],
  );
  d.stroke(body, "#6B3A0A", 0.7);
  const stem = d.line("M32.1 27.2 C32.3 25.6 32.8 24.4 33.6 23.6");
  d.add("stroke.set", { ids: [stem], weight: 1.3, cap: "round", join: "round", align: "center" });
  d.add("paint.setStroke", { ids: [stem], color: "#8F5615" });
  const leaf = d.path("M33.2 25.2 C34.3 22.8 37.4 22.2 39.2 23.5 C38.2 26.1 35.1 26.9 33.2 25.2 Z");
  d.vgrad(leaf, ["#FFE79E", "#F7C255", "#C98A22"], 36, 22.5, 27);
  d.stroke(leaf, "#8F5615", 0.55);
  d.spec(28.6, 29.4, 1.7, 2.6, 0.6);
  const under = d.ellipse(32, 39.1, 5.6, 1.1);
  d.solid(under, "#6B3A0A");
  d.opacity(under, 28);
}

// Red shopping basket for the food crates (user request 2026-12-05): replaces
// the apple stamp on the normal / premium / rarity food crates. Same read at
// 64 px: a red tapered basket, lighter rim, arched handle and a weave grid.
function basketEmblem(d) {
  const handle = d.line("M24.6 29.2 C24.8 22.6 27.4 19.6 32 19.6 C36.6 19.6 39.2 22.6 39.4 29.2");
  d.add("stroke.set", { ids: [handle], weight: 2.4, cap: "round", join: "round", align: "center" });
  d.add("paint.setStroke", { ids: [handle], color: "#A02518" });
  const handleHi = d.line("M24.9 29.0 C25.1 23.2 27.6 20.4 32 20.4 C36.4 20.4 38.9 23.2 39.1 29.0");
  d.add("stroke.set", { ids: [handleHi], weight: 0.9, cap: "round", join: "round", align: "center" });
  d.add("paint.setStroke", { ids: [handleHi], color: "#FF8A7A" });

  const body = d.path(
    "M21.8 28.8 L42.2 28.8 L39.3 41.2 C39 42.4 38 43 36.8 43 L27.2 43 C26 43 25 42.4 24.7 41.2 Z",
  );
  d.vgrad(body, ["#FF9A8A", "#E24A3A", "#B92F1C"], 32, 28.8, 43);
  d.stroke(body, "#7E1E12", 0.8);

  const rim = d.rect(21.0, 27.8, 22.0, 2.8, 1.4);
  d.hgrad(rim, ["#FFC0B4", "#FF8A7A", "#D94532"], 21, 43, 29.2);
  d.stroke(rim, "#7E1E12", 0.65);

  for (const x of [27.2, 32, 36.8]) {
    const slat = d.line(`M${x} 31.4 L${x - 0.6} 41.2`);
    d.add("stroke.set", { ids: [slat], weight: 0.8, cap: "round", join: "round", align: "center" });
    d.add("paint.setStroke", { ids: [slat], color: "#8E2418" });
    d.opacity(slat, 65);
  }
  for (const y of [34.2, 37.4]) {
    const weave = d.line(`M23.4 ${y} L40.6 ${y}`);
    d.add("stroke.set", { ids: [weave], weight: 0.7, cap: "round", join: "round", align: "center" });
    d.add("paint.setStroke", { ids: [weave], color: "#8E2418" });
    d.opacity(weave, 60);
  }
  d.spec(27.2, 29.0, 2.4, 0.9, 0.6);
}

// Gold coin for the currency crate (user request 2026-12-05): a stamped coin
// face on the front panel, with a second coin rim peeking below so it reads as
// a small stack at 64 px.
function coinEmblem(d) {
  const under = d.ellipse(32, 39.7, 6.2, 1.3);
  d.solid(under, "#6B3A0A");
  d.opacity(under, 30);

  const below = d.ellipse(32, 37.7, 6.2, 1.9);
  d.vgrad(below, ["#FFE79E", "#E0A62E", "#9A6614"], 32, 35.7, 39.6);
  d.stroke(below, "#6B3A0A", 0.5);

  const face = d.ellipse(32, 32.6, 5.8, 5.8);
  d.vgrad(face, ["#FFF6D2", "#FFD45E", "#B87A16"], 32, 26.8, 38.4);
  d.stroke(face, "#6B3A0A", 0.7);

  const ring = d.ellipse(32, 32.6, 4.0, 4.0);
  d.stroke(ring, "#C98A22", 0.7);
  d.opacity(ring, 85);

  const star = d.star(32, 32.6, 2.3, 1.0, 5, -90);
  d.solid(star, "#A9711A");
  d.stroke(star, "#6B3A0A", 0.4);

  d.spec(29.8, 30.2, 1.4, 1.0, 0.8);
}

// --------------------------------------------------------------- crate ----
function buildCrate(name, opts) {
  const doc = new Doc(name);
  doc.add("file.new", {
    name,
    width: 64,
    height: 64,
    units: "Pixels",
    backgroundContents: "transparent",
    colorMode: "rgb",
  });

  const { wood, band, bandEdge, emblem, premium = false, outline = OUTLINE } = opts;
  const DX = 5; // iso depth: how far the top face leans right
  const DY = -5.6; // iso depth: how far the top face rises

  doc.shadow(32, 57.4, 20, 4.4);

  // ---- body -------------------------------------------------------------
  const BX = 12, BY = 24, BW = 38, BH = 28;
  const bodySide = doc.path(
    `M${BX + BW} ${BY} L${BX + BW + DX} ${BY + DY} L${BX + BW + DX} ${BY + BH + DY} L${BX + BW} ${BY + BH} Z`,
  );
  doc.hgrad(bodySide, [wood[2], wood[2], wood[3]], BX + BW, BX + BW + DX, BY + BH / 2);
  doc.stroke(bodySide, outline, 1.1);

  const bodyFront = doc.rect(BX, BY, BW, BH, 3);
  doc.hgrad(bodyFront, [light(wood[1], 0.26), wood[1], dark(wood[1], 0.16)], BX, BX + BW, BY + BH / 2);
  doc.stroke(bodyFront, outline, 1.2);

  // side planks
  for (const gy of [BY + 8, BY + 17]) {
    const groove = doc.path(
      `M${BX + BW + 0.6} ${gy} L${BX + BW + DX - 0.6} ${gy + DY} L${BX + BW + DX - 0.6} ${gy + DY + 1} L${BX + BW + 0.6} ${gy + 1} Z`,
    );
    doc.solid(groove, wood[3]);
    doc.opacity(groove, 65);
  }
  // front plank grooves (upper panel only; the lower panel is the band + lip)
  for (const gy of [BY + 8, BY + 15]) {
    const groove = doc.rect(BX + 2.2, gy, BW - 4.4, 1.05, 0.4);
    doc.solid(groove, wood[3]);
    doc.opacity(groove, 72);
    const lit = doc.rect(BX + 2.2, gy + 1.05, BW - 4.4, 0.7, 0.3);
    doc.solid(lit, light(wood[1], 0.55));
    doc.opacity(lit, 70);
  }
  // front corner rails
  for (const rx of [BX + 1.1, BX + BW - 5.1]) {
    const rail = doc.rect(rx, BY + 1.2, 4, BH - 2.4, 1.4);
    doc.hgrad(rail, [light(wood[2], 0.18), wood[2], dark(wood[2], 0.2)], rx, rx + 4, BY + BH / 2);
    doc.stroke(rail, outline, 0.9);
  }

  // ---- lid --------------------------------------------------------------
  const LX = 9.8, LY = 16.2, LW = 42.4, LH = 7.4;
  const lidSide = doc.path(
    `M${LX + LW} ${LY} L${LX + LW + DX} ${LY + DY} L${LX + LW + DX} ${LY + LH + DY} L${LX + LW} ${LY + LH} Z`,
  );
  doc.hgrad(lidSide, [wood[2], wood[3]], LX + LW, LX + LW + DX, LY + LH / 2);
  doc.stroke(lidSide, outline, 1.1);

  const lidTop = doc.path(
    `M${LX} ${LY} L${LX + DX} ${LY + DY} L${LX + LW + DX} ${LY + DY} L${LX + LW} ${LY} Z`,
  );
  doc.grad(
    lidTop,
    [
      { offset: 0, color: light(wood[0], 0.5) },
      { offset: 0.55, color: light(wood[1], 0.42) },
      { offset: 1, color: wood[1] },
    ],
    [LX, LY + DY],
    [LX + LW, LY],
  );
  doc.stroke(lidTop, outline, 1.1);

  for (const t of [0.26, 0.55, 0.84]) {
    const x = LX + t * LW;
    const plank = doc.line(`M${x + 0.6} ${LY + 0.25} L${x + DX + 0.6} ${LY + DY + 0.25}`);
    doc.add("paint.setFill", { ids: [plank], none: true });
    doc.add("stroke.set", { ids: [plank], weight: 0.9, cap: "round", join: "round", align: "center" });
    doc.add("paint.setStroke", { ids: [plank], color: wood[3] });
    doc.opacity(plank, 55);
  }

  const lidFront = doc.rect(LX, LY, LW, LH, 2.4);
  doc.hgrad(lidFront, [light(wood[1], 0.34), light(wood[1], 0.12), dark(wood[1], 0.1)], LX, LX + LW, LY + LH / 2);
  doc.stroke(lidFront, outline, 1.2);
  const seam = doc.rect(LX + 1, LY + LH - 1.4, LW - 2, 1.4, 0.5);
  doc.solid(seam, dark(wood[2], 0.45));
  doc.opacity(seam, 55);
  const lidLit = doc.rect(LX + 1.4, LY + 2.4, LW - 2.8, 0.8, 0.35);
  doc.solid(lidLit, light(wood[1], 0.62));
  doc.opacity(lidLit, 55);

  // ---- straps: over the lid, down the front into the band ----------------
  const STRAPS = [0.2, 0.74];
  const SW = 3.0;
  const bandY = BY + 16, bandH = 4.2;
  for (const u of STRAPS) {
    const sx = LX + u * LW;
    const top = doc.path(
      `M${sx} ${LY} L${sx + DX} ${LY + DY} L${sx + DX + SW} ${LY + DY} L${sx + SW} ${LY} Z`,
    );
    doc.hgrad(top, [band[0], band[1], band[2]], sx, sx + SW, LY + DY / 2);
    doc.stroke(top, bandEdge, 0.8);
    const lidStrap = doc.rect(sx, LY + 0.6, SW, LH - 1.2, 0.5);
    doc.hgrad(lidStrap, [band[0], band[1], band[2]], sx, sx + SW, LY + LH / 2);
    doc.stroke(lidStrap, bandEdge, 0.8);
    const bodyStrap = doc.rect(sx + 0.35, BY + 1, SW - 0.7, bandY - BY - 1, 0.4);
    doc.hgrad(bodyStrap, [band[0], band[1], band[2]], sx, sx + SW, BY + BH / 2);
    doc.stroke(bodyStrap, bandEdge, 0.8);
    // steel keeper on the lid front
    const keeper = doc.rect(sx - 0.5, LY + LH - 3.0, SW + 1.0, 2.2, 0.7);
    doc.hgrad(keeper, ["#B4A188", "#8A7760", "#5C4B3A"], sx - 0.5, sx + SW + 0.5, LY + LH - 1.9);
    doc.stroke(keeper, "#382C22", 0.7);
    const nail = doc.ellipse(sx + SW / 2, LY + LH - 1.9, 0.6, 0.6);
    doc.solid(nail, "#2E241B");
  }

  // ---- band around the waist --------------------------------------------
  const bandSide = doc.path(
    `M${BX + BW} ${bandY} L${BX + BW + DX} ${bandY + DY} L${BX + BW + DX} ${bandY + bandH + DY} L${BX + BW} ${bandY + bandH} Z`,
  );
  doc.hgrad(bandSide, [band[2], band[2], band[2]], BX + BW, BX + BW + DX, bandY + bandH / 2);
  doc.stroke(bandSide, bandEdge, 0.9);
  const bandBar = doc.rect(BX + 0.6, bandY, BW - 1.2, bandH, 1.2);
  doc.hgrad(bandBar, [band[0], band[1], band[2]], BX, BX + BW, bandY + bandH / 2);
  doc.stroke(bandBar, bandEdge, 0.9);
  const bandLit = doc.rect(BX + 1.4, bandY + 0.6, BW - 2.8, 0.8, 0.4);
  doc.solid(bandLit, "#FFF3C4");
  doc.opacity(bandLit, 70);
  // lower lip below the band keeps the crate from floating
  const lip = doc.rect(BX + 1.2, bandY + bandH + 1.6, BW - 2.4, 1.6, 0.5);
  doc.solid(lip, dark(wood[2], 0.35));
  doc.opacity(lip, 55);

  // ---- stamped category emblem ------------------------------------------
  emblem(doc);

  // ---- steel corner plates with nails -----------------------------------
  const PLATE = 6.6;
  const plates = [
    [BX + 0.5, BY + 0.5],
    [BX + BW - PLATE - 0.5, BY + 0.5],
    [BX + 0.5, BY + BH - PLATE - 0.5],
    [BX + BW - PLATE - 0.5, BY + BH - PLATE - 0.5],
  ];
  for (const [px, py] of plates) {
    const plate = doc.rect(px, py, PLATE, PLATE, 1.6);
    doc.hgrad(plate, ["#9A8871", "#73634F", "#4E4032"], px, px + PLATE, py + PLATE / 2);
    doc.stroke(plate, "#382C22", 0.85);
    const nail = doc.ellipse(px + PLATE / 2, py + PLATE / 2, 0.9, 0.9);
    doc.solid(nail, "#2E241B");
    const nailHi = doc.ellipse(px + PLATE / 2 - 0.22, py + PLATE / 2 - 0.26, 0.38, 0.38);
    doc.solid(nailHi, "#D3C0A4");
  }

  // ---- gloss + premium sparkles -----------------------------------------
  doc.gloss(LX + 3, LY + DY + 0.6, 19, 2.8);
  doc.spec(LX + 8, LY + DY + 2.2, 3, 1.1, 0.5);
  if (premium) {
    sparkle(doc, 13.6, 13.2, 2.2);
    sparkle(doc, 51.4, 11.6, 1.7);
    sparkle(doc, 48.6, 19.2, 1.1);
  }

  // The 64 px artboard keeps a small margin, but the game draws the icon in a
  // 112 px card slot next to full-bleed art, so scale the drawing up about the
  // artboard centre to fill the plate (same recipe as crate-premium).
  doc.add("object.scale", {
    ids: doc.idsList.slice(),
    sx: 115,
    sy: 115,
    origin: [32, 32],
    strokes: true,
    corners: true,
  });
  doc.add("file.save", { path: `${OUT}/${name}.vectorcraft`, format: "vectorcraft" });
  doc.add("file.export", { path: `${OUT}/${name}.svg`, format: "svg" });
  doc.add("file.export", { path: `${UPLOAD}/${name}.png`, format: "png", scale: 8, background: "transparent" });
  doc.add("file.export", { path: `${OUT}/${name}.png`, format: "png", scale: 8, background: "transparent" });
  writeFileSync(join(OUT, `${name}.commands.json`), JSON.stringify(doc.cmds, null, 1));
  execFileSync(CLI, ["run", "--commands", join(OUT, `${name}.commands.json`)], { stdio: "pipe" });
  console.log(`built ${name}`);
}

// =============================================================== SET =======
const HONEY = ["#E7B878", "#C78F51", "#9C6635", "#6B4220"];
const BIRCH = ["#F0DFC2", "#D8BE99", "#B3946C", "#7E6244"];
const CHERRY = ["#E8B79A", "#CE8F6C", "#A56645", "#74422A"];
// Premium FOOD and DECOR crate (2026-12-04): black timber + gold straps, the
// same read as the daily-login crate (assets/daily-crate), so every premium
// crate icon in the game matches. The decor emblem's roller is gold too.
const BLACK_WOOD = ["#3A3A42", "#26262D", "#18181E", "#0D0D11"];
const BLACK_OUTLINE = "#0A0A0D";

const TOMATO = ["#FFB088", "#F06A43", "#B9381D"];
const VIOLET = ["#D8B6FF", "#A66BE8", "#6E3CA6"];
const TEAL = ["#A8F0E4", "#45C7B4", "#1D8B7F"];

buildCrate("crate-food", {
  wood: HONEY,
  band: TOMATO,
  bandEdge: "#7E2412",
  emblem: basketEmblem,
});

buildCrate("crate-decor", {
  wood: BIRCH,
  band: VIOLET,
  bandEdge: "#4A2470",
  emblem: rollerEmblem,
});

buildCrate("crate-charm", {
  wood: CHERRY,
  band: TEAL,
  bandEdge: "#0F5A52",
  emblem: cloverEmblem,
});

buildCrate("crate-food-premium", {
  wood: BLACK_WOOD,
  band: GOLD,
  bandEdge: GOLD_EDGE,
  outline: BLACK_OUTLINE,
  emblem: basketEmblem,
  premium: true,
});

buildCrate("crate-decor-premium", {
  wood: BLACK_WOOD,
  band: GOLD,
  bandEdge: GOLD_EDGE,
  outline: BLACK_OUTLINE,
  emblem: (d) => rollerEmblem(d, true),
  premium: true,
});

const SUMMER_WOOD = ["#F6E0AE", "#E3C183", "#BE9657", "#8E6A38"];
const OCEAN = ["#BFE9FF", "#59B6EC", "#1F7FBF"];

buildCrate("crate-summer", {
  wood: SUMMER_WOOD,
  band: OCEAN,
  bandEdge: "#0F5480",
  emblem: watermelonEmblem,
  premium: true,
});

// Currency crate (user request 2026-12-05): honey timber + gold band + a gold
// coin stamp, so the icon reads as the currency/coin crate in the CRATES tab.
buildCrate("crate-currency", {
  wood: HONEY,
  band: GOLD,
  bandEdge: GOLD_EDGE,
  emblem: coinEmblem,
});

// Rarity crates (user request 2026-12-05): a full-colour crate per tier so the
// 2D icon reads green / blue / gold, matching the 3D rarity variants.
const GREEN_WOOD = ["#B7E9AE", "#7FD184", "#4FA65B", "#2F6F3A"];
const GREEN_BAND = ["#D7F7CE", "#8FE39A", "#4FA65B"];
const BLUE_WOOD = ["#B7D6FF", "#7FAEF0", "#4A7DC8", "#2A4F86"];
const BLUE_BAND = ["#D6E8FF", "#93BEFF", "#4A7DC8"];
const GOLD_WOOD = ["#FFE9A8", "#F2C65A", "#C98F1F", "#8A5C12"];
const GOLD_BAND = ["#FFF3C4", "#F7C255", "#C98A22"];
// Legendary reads gold + orange (user request 2026-12-07): keep the gold timber
// and swap the band/straps to a warm orange so it is distinct from the gold
// premium food crate.
const ORANGE_BAND = ["#FFD2A0", "#FF9A3C", "#D96A14"];
// Common tier (user request 2026-12-07): light-gray crate for the normal Food
// Crate, which now pays 100% Common foods.
const GRAY_WOOD = ["#EFF1F4", "#D7DBE1", "#B6BCC5", "#8D949E"];
const GRAY_BAND = ["#F7F8FA", "#DDE1E7", "#B8BEC7"];

buildCrate("crate-common", {
  wood: GRAY_WOOD,
  band: GRAY_BAND,
  bandEdge: "#6E747C",
  emblem: basketEmblem,
});

buildCrate("crate-uncommon", {
  wood: GREEN_WOOD,
  band: GREEN_BAND,
  bandEdge: "#2F6F3A",
  emblem: basketEmblem,
});

buildCrate("crate-rare", {
  wood: BLUE_WOOD,
  band: BLUE_BAND,
  bandEdge: "#2A4F86",
  emblem: basketEmblem,
});

buildCrate("crate-legendary", {
  wood: GOLD_WOOD,
  band: ORANGE_BAND,
  bandEdge: "#8A3F08",
  emblem: basketEmblem,
  premium: true,
});
