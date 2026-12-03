// Draws the Lukas fortune-teller QUEST tile icons as 3D-looking SVG/PNG art.
// Each icon is a 64x64 artboard built from VectorCraft shapes/paths, saved as
// .vectorcraft, exported to SVG (editable source) and PNG at 512 px for upload.
//
// Style: "3D toy" (same family as make-upgrade-icons.mjs) - isometric extrudes,
// volume gradients, soft radial ground shadows and glossy highlights, so the
// quest tiles read like the game's 3D coin / blueprint icons instead of flat 2D.
// Kinds map 1:1 to LukasConfig.QuestIcons:
//   deliver -> quest-card, serve -> quest-till, catch -> quest-catch,
//   hire -> quest-npc, clean -> quest-mop, stock -> quest-box,
//   stock_food -> quest-food, deliver_food -> quest-delivery.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const CLI = "C:/Program Files/VectorCraft/vectorcraft-cli.exe";
const OUT = "C:/Users/James Cos/.t3/projects/roblox/projects/roblox/assets/quest-icons-3d";
const UPLOAD = "C:/Users/James Cos/AppData/Local/Temp/opencode/quest-icons-3d";
mkdirSync(OUT, { recursive: true });
mkdirSync(UPLOAD, { recursive: true });

// ---------------------------------------------------------------- palette ---
const GOLD = ["#FFE79E", "#F7C255", "#D98B22", "#A65B0F"];
const CREAM = ["#FFFFFF", "#FFF4DE", "#E6D3AC", "#C4A878"];
const GREEN = ["#9BEFB4", "#54CC77", "#2A9448", "#1A6A31"];
const JADE = ["#A6F3E7", "#4AC7B6", "#268E80", "#14635A"];
const SLATE = ["#7B8798", "#57626F", "#3B4453", "#252C38"];
const STEEL = ["#FFFFFF", "#D6DFE8", "#A7B4C2", "#7B8996"];
const WOOD = ["#DBA76A", "#B57C45", "#8B5A2E", "#5F3B19"];
const PURPLE = ["#C79BE6", "#8E5CBE", "#5E3684", "#3B1E56"];
const SKIN = ["#FFE6C4", "#F8C894", "#E0A66C", "#C1824C"];
const INK = "#3F2B24";

// ---------------------------------------------------------------- helpers ---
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
  }
  add(command, params) {
    const ref = `$${this.cmds.length}.id`;
    this.cmds.push({ command, params });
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
  lineOnly(id, color, weight = 1.2, cap = "round") {
    this.add("paint.setFill", { ids: this.ids(id), none: true });
    this.add("stroke.set", { ids: this.ids(id), weight, cap, join: "round", align: "center" });
    this.add("paint.setStroke", { ids: this.ids(id), color });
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
    this.add("stroke.set", { ids: this.ids(id), weight, cap: "round", join: "round", align: "center" });
    this.add("paint.setStroke", { ids: this.ids(id), color });
    return id;
  }
  opacity(id, value) {
    this.add("transparency.set", { ids: this.ids(id), opacity: value, target: "object" });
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
  rotate(ids, angle, origin) {
    this.add("object.rotate", { ids: this.ids(ids), angle, origin });
  }
  shadow(cx = 32, cy = 57.5, rx = 19, ry = 4.2) {
    const id = this.ellipse(cx, cy, rx, ry);
    this.grad(
      id,
      [
        { offset: 0, color: "#3A2212", opacity: 0.45 },
        { offset: 0.55, color: "#3A2212", opacity: 0.22 },
        { offset: 1, color: "#3A2212", opacity: 0 },
      ],
      null,
      null,
      true,
      Math.round((ry / rx) * 100),
    );
    return id;
  }
  /** rounded slab with a top face and a right side face (dx right, dy up) */
  slab(x, y, w, h, r, dx, dy, colors, strokeColor) {
    const top = this.path(`M${x} ${y} L${x + dx} ${y + dy} L${x + w + dx} ${y + dy} L${x + w} ${y} Z`);
    this.solid(top, colors.top || light(colors.front, 0.45));
    if (strokeColor) this.stroke(top, strokeColor, 1);
    const side = this.path(
      `M${x + w} ${y} L${x + w + dx} ${y + dy} L${x + w + dx} ${y + h + dy} L${x + w} ${y + h} Z`,
    );
    this.solid(side, colors.side || dark(colors.front, 0.28));
    if (strokeColor) this.stroke(side, strokeColor, 1);
    const front = this.rect(x, y, w, h, r);
    this.hgrad(front, [light(colors.front, 0.22), colors.front, dark(colors.front, 0.18)], x, x + w, y + h / 2);
    if (strokeColor) this.stroke(front, strokeColor, 1.2);
    return front;
  }
  /** glossy white sweep across the top-left of a shape */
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
  /** small specular cap */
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
  /** cylinder: bottom cap, body, top cap. */
  cylinder(cx, yTop, yBot, rx, ry, colors, strokeColor) {
    const bottom = this.ellipse(cx, yBot, rx, ry);
    this.solid(bottom, colors.deep || dark(colors.mid, 0.25));
    if (strokeColor) this.stroke(bottom, strokeColor, 1.1);
    const body = this.rect(cx - rx, yTop, rx * 2, yBot - yTop);
    this.hgrad(
      body,
      [light(colors.mid, 0.45), colors.light || light(colors.mid, 0.2), colors.mid, dark(colors.mid, 0.2)],
      cx - rx,
      cx + rx,
      (yTop + yBot) / 2,
    );
    if (strokeColor) this.stroke(body, strokeColor, 1.1);
    const top = this.ellipse(cx, yTop, rx, ry);
    this.hgrad(
      top,
      [light(colors.top || colors.light || colors.mid, 0.4), colors.top || light(colors.mid, 0.35), dark(colors.mid, 0.05)],
      cx - rx,
      cx + rx,
      yTop,
    );
    if (strokeColor) this.stroke(top, strokeColor, 1.1);
    return { top, body, bottom };
  }
}

function build(name, draw) {
  const doc = new Doc(name);
  doc.add("file.new", {
    name,
    width: 64,
    height: 64,
    units: "Pixels",
    backgroundContents: "transparent",
    colorMode: "rgb",
  });
  draw(doc);
  doc.add("file.save", { path: `${OUT}/${name}.vectorcraft`, format: "vectorcraft" });
  doc.add("file.export", { path: `${OUT}/${name}.svg`, format: "svg" });
  doc.add("file.export", { path: `${UPLOAD}/${name}.png`, format: "png", scale: 8, background: "transparent" });
  doc.add("file.export", { path: `${OUT}/${name}.png`, format: "png", scale: 8, background: "transparent" });
  writeFileSync(join(OUT, `${name}.commands.json`), JSON.stringify(doc.cmds, null, 1));
  execFileSync(CLI, ["run", "--commands", join(OUT, `${name}.commands.json`)], { stdio: "pipe" });
  console.log(`built ${name}`);
}

// =========================================================== FOOD ==========
// A 3D bamboo steamer with three glossy dumplings and rising steam.
build("quest-food", (d) => {
  d.shadow(32, 57, 18, 4);

  // steam: two tapered wisps behind the basket
  const steamA = d.line("M25 22 C21 18 28 16 24 11");
  d.lineOnly(steamA, "#FFFFFF", 3);
  d.opacity(steamA, 80);
  const steamB = d.line("M40 20 C36 16 43 14 39 9");
  d.lineOnly(steamB, "#FFFFFF", 2.6);
  d.opacity(steamB, 68);

  // basket body: wood cylinder with a lit left side
  d.cylinder(
    32,
    38,
    51,
    17,
    4.6,
    { mid: WOOD[1], light: WOOD[0], top: WOOD[0], deep: WOOD[3] },
    "#6F451B",
  );

  // bamboo slats + a darker binding band
  const slats = d.path("M22 41 L21.4 51 M32 41 L32 52.6 M42 41 L42.6 51");
  d.lineOnly(slats, "#7A4E24", 1.6);
  d.opacity(slats, 70);
  const band = d.path("M15 44.5 A17 4.6 0 0 0 49 44.5 L49 47 A17 4.6 0 0 1 15 47 Z");
  d.hgrad(band, [WOOD[3], "#7A4E24", WOOD[3]], 15, 49, 46);
  d.opacity(band, 75);

  // dark inside of the basket
  const inside = d.ellipse(32, 38.2, 15, 3.8);
  d.vgrad(inside, ["#6B4423", "#4A2E12"], 32, 34.4, 42);
  d.stroke(inside, "#4A2E12", 0.9);

  // three dumplings sitting in the opening
  const dumplings = [
    [32, 35.6, 7.4, 6.6],
    [22.6, 37.2, 6.8, 6.2],
    [41.4, 37.2, 6.8, 6.2],
  ];
  for (const [cx, cy, rx, ry] of dumplings) {
    const body = d.ellipse(cx, cy, rx, ry);
    d.grad(
      body,
      [
        { offset: 0, color: "#FFFCF2" },
        { offset: 0.55, color: "#F6E3BC" },
        { offset: 1, color: "#D9BC8B" },
      ],
      [cx - rx, cy - ry],
      [cx + rx, cy + ry],
      true,
    );
    d.stroke(body, "#C0A06D", 1);
    const pleatL = d.line(`M${cx - 3.4} ${cy - 5} C${cx - 4} ${cy - 1} ${cx - 3.6} ${cy + 3} ${cx - 3} ${cy + 5.4}`);
    const pleatR = d.line(`M${cx + 3.4} ${cy - 5} C${cx + 4} ${cy - 1} ${cx + 3.6} ${cy + 3} ${cx + 3} ${cy + 5.4}`);
    d.lineOnly([pleatL, pleatR], "#CBB07E", 1.1);
    d.opacity([pleatL, pleatR], 85);
    d.spec(cx - rx * 0.34, cy - ry * 0.44, rx * 0.36, ry * 0.3, 0.75);
  }

  // front lip of the basket over the dumplings
  const lip = d.path("M15 38.2 A17 4.6 0 0 0 49 38.2");
  d.lineOnly(lip, "#F2D9A8", 1.8);
  d.opacity(lip, 85);
  const lipEdge = d.path("M15 38.4 A17 4.6 0 0 0 49 38.4");
  d.lineOnly(lipEdge, "#6F451B", 0.9);
  d.opacity(lipEdge, 55);
});

// =========================================================== CARD ==========
// Two fanned parquet floor cards with visible thickness.
build("quest-card", (d) => {
  d.shadow(34, 56, 18, 4);

  // --- back card (tilted left), depth copy first
  const backDepth = d.rect(12.6, 14.4, 26, 33, 4);
  d.solid(backDepth, CREAM[3]);
  const back = d.rect(11, 12, 26, 33, 4);
  d.vgrad(back, [CREAM[0], CREAM[1], CREAM[2]], 24, 12, 45);
  d.stroke(back, "#A98552", 1.1);
  const backBar = d.rect(15, 18, 18, 4.2, 2);
  d.vgrad(backBar, [GOLD[0], GOLD[1], GOLD[2]], 24, 18, 22.2);
  d.stroke(backBar, "#8F5615", 0.8);
  const backTiles = [];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const tile = d.rect(15 + c * 6.4, 25 + r * 6.4, 5.6, 5.6, 1);
      d.vgrad(tile, [WOOD[0], WOOD[2]], 18, 25 + r * 6.4, 30.6 + r * 6.4);
      d.stroke(tile, "#8B5A2E", 0.6);
      backTiles.push(tile);
    }
  }
  d.rotate([backDepth, back, backBar, ...backTiles], -13, [24, 28]);

  // --- front card (tilted right)
  const frontDepth = d.rect(26.6, 19.4, 26, 35, 4);
  d.solid(frontDepth, CREAM[3]);
  const front = d.rect(25, 17, 26, 35, 4);
  d.vgrad(front, ["#FFFFFF", CREAM[1], CREAM[2]], 38, 17, 52);
  d.stroke(front, "#A98552", 1.2);
  const bar = d.rect(29, 22.5, 18, 4.6, 2.2);
  d.vgrad(bar, [GOLD[0], GOLD[1], GOLD[2]], 38, 22.5, 27.1);
  d.stroke(bar, "#8F5615", 0.8);
  const tiles = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 2; c++) {
      const tile = d.rect(29 + c * 9.4, 30 + r * 6.6, 8.4, 5.8, 1.1);
      d.hgrad(tile, [light(WOOD[0], 0.25), WOOD[1], WOOD[2]], 29 + c * 9.4, 37.4 + c * 9.4, 33 + r * 6.6);
      d.stroke(tile, "#7A4E24", 0.7);
      const seam = d.line(`M${29 + c * 9.4 + 1} ${33 + r * 6.6} H${37.4 + c * 9.4 - 1}`);
      d.lineOnly(seam, "#8B5A2E", 0.6);
      d.opacity(seam, 45);
      tiles.push(tile, seam);
    }
  }
  const sheen = d.path("M27 19 C26.5 27 26.5 38 27.5 48 L30 48 C29 38 29 27 29.5 19 Z");
  d.grad(
    sheen,
    [
      { offset: 0, color: "#FFFFFF", opacity: 0.7 },
      { offset: 1, color: "#FFFFFF", opacity: 0 },
    ],
    [28, 19],
    [28, 48],
  );
  d.rotate([frontDepth, front, bar, ...tiles, sheen], 8, [38, 34.5]);
});

// ============================================================ MOP ==========
// A 3D mop: turned wood handle, gold ferrule, cream head, droplet.
build("quest-mop", (d) => {
  d.shadow(31, 56.5, 17, 4);

  const handle = d.rect(37.2, 4.5, 6, 33, 3);
  d.hgrad(handle, [WOOD[0], light(WOOD[1], 0.15), WOOD[2], WOOD[3]], 37.2, 43.2, 21);
  d.stroke(handle, "#5F3B19", 1);
  d.rotate(handle, -22, [40.2, 22]);
  const cap = d.ellipse(42.6, 7.1, 3, 1.5);
  d.solid(cap, light(WOOD[0], 0.2));
  d.rotate(cap, -22, [40.2, 22]);

  const band = d.rect(27.6, 35, 15, 6.6, 2.2);
  d.hgrad(band, [GOLD[0], GOLD[1], GOLD[2], GOLD[3]], 27.6, 42.6, 38.3);
  d.stroke(band, "#8F5615", 1);
  d.rotate(band, -18, [35, 38.3]);
  const bandLip = d.rect(28.8, 36.2, 12.6, 1.7, 0.85);
  d.solid(bandLip, light(GOLD[0], 0.45));
  d.rotate(bandLip, -18, [35, 38.3]);

  const headDepth = d.path("M14.6 45.6 C21 40.4 35.4 40.4 41.6 45.6 L36.9 57.6 C29.8 60.8 22.2 60.8 17.4 57.6 Z");
  d.solid(headDepth, "#B79B6C");
  const head = d.path("M15.4 44.4 C21.6 39.4 35.4 39.4 41.4 44.4 L36.8 56.6 C29.9 59.8 22.4 59.8 17.6 56.6 Z");
  d.grad(
    head,
    [
      { offset: 0, color: "#FFFDF4" },
      { offset: 0.5, color: "#F4E6C8" },
      { offset: 1, color: "#D0B887" },
    ],
    [15.4, 39.4],
    [41.4, 59.8],
  );
  d.stroke(head, "#A98552", 1.1);
  d.rotate(head, -6, [28.4, 49]);
  d.rotate(headDepth, -6, [28.4, 49]);

  const strands = d.path("M23 47.5 L21 56.8 M28 46.6 L27 58.6 M33 47 L34 57.4 M38 47.8 L39 56.2");
  d.lineOnly(strands, "#C2AA7A", 1.2);
  d.opacity(strands, 65);
  d.rotate(strands, -6, [28.4, 49]);
  const headLip = d.path("M18.4 46 C24 42 34 42 39 46 L38 48.8 C33 45.2 24 45.2 19.4 48.8 Z");
  d.solid(headLip, "#FFFFFF");
  d.opacity(headLip, 50);
  d.rotate(headLip, -6, [28.4, 49]);

  // droplet with volume + a smaller one
  const dropBack = d.path("M48.8 39.2 C51.8 43.2 52.8 45.5 52.8 47.7 C52.8 50.3 50.8 51.9 48.6 51.9 C46.4 51.9 44.4 50.3 44.4 47.7 C44.4 45.5 45.4 43.2 48.8 39.2 Z");
  d.solid(dropBack, "#2C93B2");
  const drop = d.path("M47.9 38.3 C50.9 42.3 51.9 44.6 51.9 46.8 C51.9 49.4 49.9 51 47.7 51 C45.5 51 43.5 49.4 43.5 46.8 C43.5 44.6 44.5 42.3 47.9 38.3 Z");
  d.grad(drop, [{ offset: 0, color: "#E8FBFF" }, { offset: 0.55, color: "#9BE7F6" }, { offset: 1, color: "#55C2E0" }], [43.5, 38.3], [51.9, 51], true);
  d.stroke(drop, "#2C93B2", 1);
  d.spec(46.3, 44.6, 1.5, 1.1, 0.85);
  const drop2 = d.ellipse(41.4, 54.6, 2, 2.2);
  d.grad(drop2, [{ offset: 0, color: "#E8FBFF" }, { offset: 1, color: "#7FD2E6" }], [39.4, 52.4], [43.4, 56.8], true);
  d.stroke(drop2, "#55C2E0", 0.8);
});

// =========================================================== TILL ==========
// A 3D point-of-sale till: raised screen, keypad, drawer and a coin.
build("quest-till", (d) => {
  d.shadow(32, 57, 20, 4);

  // receipt paper peeking from the head
  const receiptDepth = d.path("M36.4 22.6 L47.6 22.6 L45.4 12.4 L38.6 12.4 Z");
  d.solid(receiptDepth, "#D9C39B");
  const receipt = d.path("M35 21 L46 21 L43.8 10.6 L37 10.6 Z");
  d.vgrad(receipt, ["#FFFFFF", CREAM[1]], 40, 10.6, 21);
  d.stroke(receipt, "#A98552", 0.9);
  const receiptLines = d.line("M38.6 14.4 H42.2 M39.4 17.2 H43");
  d.lineOnly(receiptLines, "#C0A87E", 1);

  // raised screen head
  d.slab(13, 9, 27, 17, 3, 5, -4.2, { front: SLATE[1] }, "#1C222B");
  const screen = d.path("M18 13.4 H35 V20.4 C31.8 18.8 24 18.8 18 21 Z");
  d.grad(screen, [{ offset: 0, color: "#12603A" }, { offset: 1, color: "#0A2212" }], [18, 13.4], [35, 21]);
  d.stroke(screen, "#1C222B", 0.9);
  const digits = d.path("M20.5 16.4 H27.2 M29.6 16.4 H32.4 M20.5 18.8 H25");
  d.lineOnly(digits, "#7CFFAA", 1.5);

  // base
  d.slab(7, 26, 45, 22, 4.5, 5, -5, { front: SLATE[1] }, "#1C222B");

  // keypad: two rows of beveled keys
  const keys = d.rect(11.5, 31.5, 16, 12, 2);
  d.vgrad(keys, ["#8D9AA8", "#5C6773"], 19.5, 31.5, 43.5);
  d.stroke(keys, "#3B4453", 0.8);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const k = d.rect(13 + c * 4.6, 33 + r * 4.6, 3.8, 3.8, 1);
      d.vgrad(k, [STEEL[0], STEEL[1], STEEL[2]], 14.9 + c * 4.6, 33 + r * 4.6, 36.8 + r * 4.6);
      d.stroke(k, "#4C5865", 0.6);
    }
  }
  const green = d.ellipse(35.5, 35.4, 2.6, 2.6);
  d.grad(green, [{ offset: 0, color: GREEN[0] }, { offset: 1, color: GREEN[2] }], [32.9, 32.8], [38.1, 38], true);
  d.stroke(green, "#1A6A31", 0.8);
  d.spec(34.7, 34.4, 0.9, 0.7, 0.8);

  // extruded gold coin
  const coinBack = d.ellipse(45.4, 36.4, 4.6, 4.6);
  d.solid(coinBack, GOLD[3]);
  const coin = d.ellipse(44.4, 35.4, 4.6, 4.6);
  d.grad(coin, [{ offset: 0, color: GOLD[0] }, { offset: 0.55, color: GOLD[1] }, { offset: 1, color: GOLD[2] }], [39.8, 30.8], [49, 40], true);
  d.stroke(coin, "#8F5615", 0.9);
  const coinRim = d.ellipse(44.4, 35.4, 2.7, 2.7);
  d.lineOnly(coinRim, GOLD[3], 0.8);
  d.spec(43.2, 34, 1.2, 0.9, 0.85);

  // drawer + handle
  const drawer = d.rect(10, 45, 40, 7.4, 2.2);
  d.vgrad(drawer, [WOOD[0], WOOD[1], WOOD[2]], 30, 45, 52.4);
  d.stroke(drawer, "#6E4318", 1);
  const handle = d.rect(26, 47.4, 9, 2.4, 1.2);
  d.solid(handle, "#3B2A1C");
  d.opacity(handle, 75);
  const drawerLip = d.rect(11.5, 45.8, 37, 1.6, 0.8);
  d.solid(drawerLip, light(WOOD[0], 0.4));
  d.opacity(drawerLip, 60);
});

// ========================================================== CATCH ==========
// A 3D bandit mask with real thickness, gloss and seeing eyes.
build("quest-catch", (d) => {
  d.shadow(32, 54, 15.5, 3.2);

  const maskPath =
    "M9.6 32 C18 28 28 30 32 33 C36 30 46 28 54.4 32 C55.4 40 52.4 49 45.4 49 C38.4 49 34.2 43 32 41 C29.8 43 25.6 49 18.6 49 C11.6 49 8.6 40 9.6 32 Z";

  // depth copy behind
  const depth = d.path(maskPath);
  d.add("object.move", { ids: [depth], dx: 2.2, dy: 2.4 });
  d.solid(depth, PURPLE[3]);
  d.stroke(depth, "#241030", 1);

  const mask = d.path(maskPath);
  d.grad(
    mask,
    [
      { offset: 0, color: PURPLE[0] },
      { offset: 0.45, color: PURPLE[1] },
      { offset: 1, color: PURPLE[2] },
    ],
    [10, 23],
    [54, 44],
  );
  d.stroke(mask, "#2C1442", 1.2);

  // top gloss
  const maskGloss = d.path("M11.8 32.6 C19 29.2 28 31 32 33.6 C25 34.4 17 35.4 12.4 38.4 Z");
  d.solid(maskGloss, "#FFFFFF");
  d.opacity(maskGloss, 26);

  // eye openings: cream sclera with a dark pupil and a specular
  for (const [ex, ey] of [[21, 37], [43, 37]]) {
    const rim = d.ellipse(ex, ey + 0.8, 6.4, 5);
    d.solid(rim, "#2C1442");
    const eye = d.ellipse(ex, ey, 5.8, 4.4);
    d.grad(eye, [{ offset: 0, color: "#FFFFFF" }, { offset: 1, color: "#EADFC4" }], [ex - 5.8, ey - 4.4], [ex + 5.8, ey + 4.4], true);
    const pupil = d.ellipse(ex + 0.4, ey + 0.4, 2.2, 2.4);
    d.solid(pupil, "#2A1B2E");
    d.spec(ex - 0.5, ey - 0.5, 0.9, 0.8, 0.9);
  }

  // stitched bottom edge
  const stitch = d.path("M17 46.6 C21 47.6 24 45.4 26 43.6");
  d.lineOnly(stitch, "#E7CFF6", 0.9);
  d.opacity(stitch, 55);

  // gold sparkle
  const spark = d.star(50, 27, 3.4, 1.4, 4, -90);
  d.grad(spark, [{ offset: 0, color: "#FFF4C4", opacity: 0.95 }, { offset: 1, color: "#FFF4C4", opacity: 0 }], [50, 23.6], [50, 30.4]);
});

// ============================================================ NPC ==========
// A 3D assistant: green shirt, cream apron, headset with a gold earpiece.
build("quest-npc", (d) => {
  d.shadow(32, 57, 18, 4);

  // torso with shoulders
  const bodyDepth = d.path("M15.4 42 C15.4 38 21.2 36 32.6 36 C44 36 50 38 50 42 L50 55 Q32.4 59.4 15.4 55 Z");
  d.solid(bodyDepth, GREEN[3]);
  const body = d.path("M14 40.6 C14 36.4 20 34.4 32 34.4 C44 34.4 50 36.4 50 40.6 L50 53.6 Q32 58 14 53.6 Z");
  d.grad(body, [{ offset: 0, color: GREEN[1] }, { offset: 0.55, color: GREEN[1] }, { offset: 1, color: GREEN[2] }], [14, 34.4], [50, 58]);
  d.stroke(body, "#14603A", 1.1);
  const shirtGloss = d.path("M17 41 C17 38 21 36.6 27 36.2 C22 38.4 19.6 42 19.6 46 L17 46 Z");
  d.solid(shirtGloss, "#FFFFFF");
  d.opacity(shirtGloss, 22);

  // apron
  const apron = d.path("M26 39 H38 L39.4 51.6 Q32 55 24.6 51.6 Z");
  d.vgrad(apron, ["#FFFFFF", CREAM[1], CREAM[2]], 32, 39, 54);
  d.stroke(apron, "#B79B6C", 0.9);
  const pocket = d.line("M27.6 46.4 H36.4");
  d.lineOnly(pocket, "#C4A878", 0.9);

  // neck
  const neck = d.rect(29.4, 32.2, 5.6, 4.4, 1.6);
  d.solid(neck, SKIN[3]);

  // head
  const head = d.ellipse(32, 24, 11.6, 11.2);
  d.grad(head, [{ offset: 0, color: SKIN[0] }, { offset: 0.6, color: SKIN[1] }, { offset: 1, color: SKIN[2] }], [20.4, 12.8], [43.6, 35.2], true);
  d.stroke(head, "#C58A55", 1.1);

  // hair cap with a lit edge
  const hairDepth = d.path("M20.6 24.6 C20.6 13 43.6 13 43.6 24.6 C43.6 18.4 38 13.4 32 13.4 C26 13.4 20.6 18.4 20.6 24.6 Z");
  d.add("object.move", { ids: [hairDepth], dx: 0.8, dy: 1 });
  d.solid(hairDepth, PURPLE[3]);
  const hair = d.path("M20 23.8 C20 12.2 43 12.2 43 23.8 C43 17.6 37.4 12.6 31.4 12.6 C25.4 12.6 20 17.6 20 23.8 Z");
  d.grad(hair, [{ offset: 0, color: PURPLE[0] }, { offset: 0.6, color: PURPLE[1] }, { offset: 1, color: PURPLE[2] }], [20, 12.2], [43, 23.8]);
  d.stroke(hair, "#3B1E56", 1);
  d.spec(25.6, 16.6, 3.4, 1.6, 0.55);

  // headset band (depth then lit) + gold earpiece
  const bandDepth = d.path("M42.6 19.8 C50.2 19.8 50.2 31.6 42.6 31.6");
  d.lineOnly(bandDepth, "#221030", 4.6);
  const band = d.path("M42.4 20.4 C49.2 20.4 49.2 31 42.4 31");
  d.lineOnly(band, PURPLE[2], 3.2);
  const bandLit = d.path("M43 20.8 C48.4 20.8 48.4 30.6 43 30.6");
  d.lineOnly(bandLit, PURPLE[0], 1);
  d.opacity(bandLit, 60);

  const cupBack = d.ellipse(45.6, 26.4, 4.2, 4.2);
  d.solid(cupBack, GOLD[3]);
  const cup = d.ellipse(44.8, 25.6, 4.1, 4.1);
  d.grad(cup, [{ offset: 0, color: GOLD[0] }, { offset: 0.55, color: GOLD[1] }, { offset: 1, color: GOLD[2] }], [40.7, 21.5], [48.9, 29.7], true);
  d.stroke(cup, "#8F5615", 0.9);
  d.spec(43.6, 24.4, 1.2, 0.9, 0.85);

  // boom mic
  const boom = d.path("M44.6 29 C44.6 35.4 39.4 36.6 36.6 36.2");
  d.lineOnly(boom, "#221030", 2.4);
  const mic = d.ellipse(35.6, 36.1, 2.4, 2.4);
  d.grad(mic, [{ offset: 0, color: "#5A5560" }, { offset: 1, color: "#1E1A24" }], [33.2, 33.7], [38, 38.5], true);
  d.stroke(mic, "#221030", 0.8);
  d.spec(34.9, 35.4, 0.7, 0.6, 0.7);

  // face
  const eyeL = d.ellipse(27.8, 25, 1.7, 1.9);
  const eyeR = d.ellipse(35.8, 25, 1.7, 1.9);
  for (const e of [eyeL, eyeR]) d.solid(e, "#3A2438");
  d.spec(27.3, 24.3, 0.6, 0.5, 0.95);
  d.spec(35.3, 24.3, 0.6, 0.5, 0.95);
  const smile = d.path("M29.2 29.6 C30.8 31.4 33.2 31.4 34.8 29.6");
  d.lineOnly(smile, "#8A5A38", 1.4);
  const blushL = d.ellipse(24.8, 28.6, 2, 1.2);
  const blushR = d.ellipse(39.2, 28.6, 2, 1.2);
  for (const b of [blushL, blushR]) {
    d.solid(b, "#F08C7C");
    d.opacity(b, 35);
  }
});

// ======================================================== DELIVERY =========
// A 3D kraft takeaway bag with a rope handle and a food label: the food the
// player ordered on the telephone, collected from the delivery area.
build("quest-delivery", (d) => {
  d.shadow(32, 58, 19, 4.2);

  // rope handle, drawn first so the bag covers its lower ends
  const handleDepth = d.path("M21 27 C21 12 43 12 43 27");
  d.lineOnly(handleDepth, "#8B5A2E", 4.6);
  const handle = d.path("M21.6 27 C21.6 13.2 42.4 13.2 42.4 27");
  d.lineOnly(handle, "#C99662", 3.2);
  const handleLit = d.path("M22.4 27 C22.4 14.4 41.6 14.4 41.6 27");
  d.lineOnly(handleLit, "#F1D3A6", 1.1);
  d.opacity(handleLit, 60);

  // dark opening inside the bag
  const opening = d.path("M15 25 L49 25 L47.4 31.4 Q32 34.8 16.6 31.4 Z");
  d.vgrad(opening, ["#6B4423", "#3B2310"], 32, 25, 33);
  d.stroke(opening, "#4A2E12", 0.9);

  // right side face
  const side = d.path("M49 25 L53.4 29 L50.2 54.4 Q48.6 56.6 45.6 56.8 Z");
  d.hgrad(side, [WOOD[3], "#5F3B19"], 45, 54, 40);
  d.stroke(side, "#4A2E12", 1);

  // bag front
  const body = d.path("M15 25 L49 25 L46.6 55.6 Q32 59.6 17.4 55.6 Z");
  d.grad(
    body,
    [
      { offset: 0, color: light(WOOD[0], 0.15) },
      { offset: 0.5, color: WOOD[1] },
      { offset: 1, color: WOOD[2] },
    ],
    [15, 25],
    [49, 59],
  );
  d.stroke(body, "#6E4318", 1.2);

  // folded top edge
  const fold = d.path("M15 25 L49 25 L48.2 29.4 Q32 33 15.8 29.4 Z");
  d.hgrad(fold, [light(WOOD[0], 0.45), WOOD[0], WOOD[1]], 15, 49, 27);
  d.stroke(fold, "#6E4318", 0.9);

  // cream food label with a gold band
  const label = d.path("M23 34 H41 L39.8 48.6 Q32 51 24.2 48.6 Z");
  d.vgrad(label, ["#FFFFFF", CREAM[1], CREAM[2]], 32, 34, 49);
  d.stroke(label, "#A98552", 0.9);
  const band = d.path("M23.6 37.4 H40.4 L40 40.2 H24 Z");
  d.hgrad(band, [GOLD[0], GOLD[1], GOLD[2]], 24, 40, 38.8);
  d.opacity(band, 90);

  // little bowl with steam on the label
  const bowl = d.path("M27 42.4 H37 C36.4 45.6 34.6 47 32 47 C29.4 47 27.6 45.6 27 42.4 Z");
  d.vgrad(bowl, ["#F3E5C4", "#C9A66B"], 32, 42.4, 47);
  d.stroke(bowl, "#A98552", 0.8);
  const steam = d.line("M30.4 41.6 C29.4 40 31 39.4 30.2 37.8 M33.6 41.6 C34.6 40 33 39.4 33.8 37.8");
  d.lineOnly(steam, "#FFFFFF", 1.2);
  d.opacity(steam, 70);

  // paper sheen down the left of the bag
  const sheen = d.path("M17 27.4 L21.4 27.6 L19.8 54 L16.6 53.2 Z");
  d.grad(
    sheen,
    [
      { offset: 0, color: "#FFFFFF", opacity: 0.3 },
      { offset: 1, color: "#FFFFFF", opacity: 0 },
    ],
    [17, 27.4],
    [19.8, 54],
  );
});

// =========================================================== BOX ===========
// An open 3D wood crate of stock with two bottles inside.
build("quest-box", (d) => {
  d.shadow(32, 57, 20, 4.2);

  // dark interior of the opening
  const opening = d.path("M12 31 L18.4 23.6 L55 25.6 L49.6 32.8 Z");
  d.vgrad(opening, ["#6B4423", "#3F2710"], 32, 23.6, 32.8);
  d.stroke(opening, "#3F2710", 0.9);

  // two bottles standing inside
  const b1 = d.cylinder(25.4, 15, 31, 4.4, 1.5, { mid: JADE[1], light: JADE[0], top: JADE[0], deep: JADE[3] }, "#0F4F48");
  const b2 = d.cylinder(38.4, 17.6, 32, 4.4, 1.5, { mid: GREEN[1], light: GREEN[0], top: GREEN[0], deep: GREEN[3] }, "#155C31");
  for (const [cx, cy] of [[25.4, 14.4], [38.4, 17]]) {
    const cap = d.rect(cx - 2.6, cy - 3.4, 5.2, 3.6, 1.2);
    d.vgrad(cap, [GOLD[0], GOLD[1], GOLD[2]], cx, cy - 3.4, cy);
    d.stroke(cap, "#8F5615", 0.8);
  }
  // liquid highlight on each bottle
  for (const [cx, yT, yB] of [[25.4, 17, 30], [38.4, 19.6, 31]]) {
    const hi = d.path(`M${cx - 2.6} ${yT + 1} C${cx - 3.4} ${yT + 6} ${cx - 3.4} ${yB - 4} ${cx - 2.8} ${yB - 1} L${cx - 1.6} ${yB - 1} C${cx - 2.2} ${yB - 4} ${cx - 2.2} ${yT + 6} ${cx - 1.6} ${yT + 1} Z`);
    d.solid(hi, "#FFFFFF");
    d.opacity(hi, 45);
  }

  // crate front + right side
  const front = d.path("M12 31 L49.6 32.8 L47 54.4 Q30.6 58.6 15 54.4 Z");
  d.grad(
    front,
    [
      { offset: 0, color: light(WOOD[0], 0.2) },
      { offset: 0.5, color: WOOD[1] },
      { offset: 1, color: WOOD[2] },
    ],
    [12, 31],
    [49.6, 56],
  );
  d.stroke(front, "#6E4318", 1.1);
  const side = d.path("M49.6 32.8 L55 25.6 L52.6 46.4 Q51 50.4 47 54.4 Z");
  d.hgrad(side, [WOOD[3], "#5F3B19"], 47, 55, 39);
  d.stroke(side, "#4A2E12", 1);
  const rim = d.path("M12 31 L49.6 32.8 L48.6 36.6 L12.6 34.8 Z");
  d.hgrad(rim, [light(WOOD[0], 0.4), WOOD[0], WOOD[1]], 12, 49.6, 33);
  d.stroke(rim, "#6E4318", 0.9);

  // slats + bracing
  const slats = d.path("M21 35.4 L19.6 52.6 M30.4 36.2 L29.8 55.4 M39.8 36.6 L39.4 54.2 M45 37 L44.6 53.4");
  d.lineOnly(slats, "#70461C", 1.6);
  d.opacity(slats, 62);
  const brace = d.path("M14.6 45.4 L47.6 46.6");
  d.lineOnly(brace, "#70461C", 1.6);
  d.opacity(brace, 45);

  // gloss down the left of the front face
  const sheen = d.path("M14.6 32.6 L20.4 33.2 L18.8 52.8 L14.4 51.8 Z");
  d.grad(sheen, [{ offset: 0, color: "#FFFFFF", opacity: 0.3 }, { offset: 1, color: "#FFFFFF", opacity: 0 }], [14.6, 32.6], [18.8, 52.8]);
});
