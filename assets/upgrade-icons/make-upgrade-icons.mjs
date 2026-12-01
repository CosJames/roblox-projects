// Draws the shop UPGRADES page tile icons as real VectorCraft documents.
// Each icon is a 64x64 artboard built from paths/shapes, saved as .vectorcraft,
// exported to SVG (editable source) and PNG at 512 px for the Roblox import.
//
// Style: "3D toy" - isometric extrudes, volume gradients, soft radial ground
// shadows and glossy highlights, matching the game's 3D coin / blueprint icons.
// (The earlier set was flat 2D with an ink outline.)
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const CLI = "C:/Program Files/VectorCraft/vectorcraft-cli.exe";
const OUT = "C:/Users/James Cos/.t3/projects/roblox/projects/roblox/assets/upgrade-icons";
const UPLOAD = "C:/Users/James Cos/AppData/Local/Temp/opencode/upgrade-icons";
mkdirSync(OUT, { recursive: true });
mkdirSync(UPLOAD, { recursive: true });

// ---------------------------------------------------------------- palette ---
// Every family is light / mid / dark / deep so volumes shade consistently.
const GOLD  = ["#FFE79E", "#F7C255", "#D98B22", "#A65B0F"];
const CREAM = ["#FFFFFF", "#FFF4DE", "#E6D3AC", "#C4A878"];
const GREEN = ["#9BEFB4", "#54CC77", "#2A9448", "#1A6A31"];
const JADE  = ["#A6F3E7", "#4AC7B6", "#268E80", "#14635A"];
const BLUE  = ["#9CC8F4", "#5B94D6", "#3568A8", "#22467A"];
const STEEL = ["#FFFFFF", "#D6DFE8", "#A7B4C2", "#7B8996"];
const SLATE = ["#7B8798", "#57626F", "#3B4453", "#252C38"];
const WOOD  = ["#DBA76A", "#B57C45", "#8B5A2E", "#5F3B19"];
const CARD  = ["#F0C07C", "#D19A53", "#AE7634", "#845321"];
const PINK  = ["#FFC1D6", "#F07FA4", "#C84F75", "#943353"];
const ICE   = ["#DFFAFF", "#9BE7F6", "#55C2E0", "#2C93B2"];
const GLASS = ["#FFFFFF", "#DDF2FA", "#A9D8E7", "#7DB6CB"];
const RED   = ["#FF9E8F", "#EF6B58", "#C94835", "#8F2C1E"];
const INK   = "#4A2B1C";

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
  /** flat fill, no stroke */
  solid(id, color) {
    this.add("paint.setFill", { ids: this.ids(id), color });
    this.add("paint.setStroke", { ids: this.ids(id), none: true });
    return id;
  }
  /** gradient fill, no stroke. Radial gradients fit the object's own bounds. */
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
  /** stroke-only object: no fill at all */
  lineOnly(id, color, weight = 1.2, cap = "round") {
    this.add("paint.setFill", { ids: this.ids(id), none: true });
    this.add("stroke.set", {
      ids: this.ids(id),
      weight,
      cap,
      join: "round",
      align: "center",
    });
    this.add("paint.setStroke", { ids: this.ids(id), color });
    return id;
  }
  /** vertical volume gradient (light top -> dark bottom) */
  vgrad(id, colors, x, yTop, yBot) {
    return this.grad(
      id,
      colors.map((c, i) => ({ offset: colors.length === 1 ? 0 : i / (colors.length - 1), color: c })),
      [x, yTop],
      [x, yBot],
    );
  }
  /** horizontal volume gradient (light left -> dark right) */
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
  /** soft vector ground shadow (radial gradient, no blur needed) */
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
    const top = this.path(
      `M${x} ${y} L${x + dx} ${y + dy} L${x + w + dx} ${y + dy} L${x + w} ${y} Z`,
    );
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
  /** glossy white sweep across the top-left of a box */
  gloss(x, y, w, h) {
    const id = this.path(
      `M${x} ${y + h} C${x + w * 0.1} ${y + h * 0.3} ${x + w * 0.55} ${y} ${x + w} ${y} L${x + w} ${y + h * 0.55} C${x + w * 0.55} ${y + h * 0.45} ${x + w * 0.2} ${y + h * 0.8} ${x + w * 0.1} ${y + h} Z`,
    );
    this.grad(
      id,
      [
        { offset: 0, color: "#FFFFFF", opacity: 0.6 },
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
  /** cylinder: bottom cap, body, top cap. Returns {top, body} ids. */
  cylinder(cx, yTop, yBot, rx, ry, colors, strokeColor) {
    const bottom = this.ellipse(cx, yBot, rx, ry);
    this.solid(bottom, colors.deep || dark(colors.mid, 0.25));
    if (strokeColor) this.stroke(bottom, strokeColor, 1.1);
    const body = this.rect(cx - rx, yTop, rx * 2, yBot - yTop);
    this.hgrad(body, [light(colors.mid, 0.45), colors.light || light(colors.mid, 0.2), colors.mid, dark(colors.mid, 0.2)], cx - rx, cx + rx, (yTop + yBot) / 2);
    if (strokeColor) this.stroke(body, strokeColor, 1.1);
    const top = this.ellipse(cx, yTop, rx, ry);
    this.hgrad(top, [light(colors.top || colors.light || colors.mid, 0.4), colors.top || light(colors.mid, 0.35), dark(colors.mid, 0.05)], cx - rx, cx + rx, yTop);
    if (strokeColor) this.stroke(top, strokeColor, 1.1);
    return { top, body, bottom };
  }
  /** 3D extruded star (dark depth copy behind) */
  star3d(cx, cy, r1, r2, colors, strokeColor, depth = 1.6) {
    const back = this.star(cx + depth, cy + depth, r1, r2);
    this.solid(back, colors[3] || dark(colors[2] || colors[1], 0.35));
    if (strokeColor) this.stroke(back, strokeColor, 1);
    const front = this.star(cx, cy, r1, r2);
    this.grad(
      front,
      [
        { offset: 0, color: colors[0] },
        { offset: 0.55, color: colors[1] },
        { offset: 1, color: colors[2] },
      ],
      [cx - r1, cy - r1],
      [cx + r1, cy + r1],
    );
    if (strokeColor) this.stroke(front, strokeColor, 1.1);
    return front;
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

const OUTLINE = "#6B3E1E";

// ============================================================ TIP JAR =======
// A 3D glass jar with a gold lid and a stack of coins seen through the glass.
build("upgrade-tipjar", (d) => {
  d.shadow(32, 57.5, 18, 4);

  // back rim of the jar so the coins sit "inside"
  d.cylinder(32, 21, 50, 13, 3.4, { mid: "#9FD3E5", light: "#CDEFF9", top: "#E9FBFF", deep: "#6FA9BE" }, null);

  // coins: four stacked discs, each with an edge band + top face
  for (let i = 0; i < 4; i++) {
    const cy = 45.5 - i * 3.4;
    const rim = d.ellipse(32, cy + 1.35, 8.2, 2.25);
    d.hgrad(rim, [GOLD[3], GOLD[2], GOLD[3]], 23.8, 40.2, cy);
    const face = d.ellipse(32, cy, 8.2, 2.25);
    d.hgrad(face, [GOLD[0], GOLD[1], GOLD[2]], 23.8, 40.2, cy);
    if (i === 3) {
      const stamp = d.ellipse(32, cy - 0.1, 2.1, 0.7);
      d.solid(stamp, GOLD[2]);
    }
  }

  // glass front - translucent so the coins read through it
  const glass = d.path("M19 21 H45 V46 C45 53 41 56 32 56 C23 56 19 53 19 46 Z");
  d.hgrad(glass, [light(GLASS[1], 0.5), GLASS[1], GLASS[2], GLASS[3]], 19, 45, 38);
  d.opacity(glass, 30);
  d.stroke(glass, "#7FB5C8", 1.1);

  // bright vertical glass highlight + a small sparkle
  const sheen = d.path("M23 24 C22 32 22 40 23.5 48 L26 48 C24.5 40 24.5 32 25.5 24 Z");
  d.grad(
    sheen,
    [
      { offset: 0, color: "#FFFFFF", opacity: 0.85 },
      { offset: 1, color: "#FFFFFF", opacity: 0 },
    ],
    [24, 24],
    [24, 48],
  );
  const spark = d.star(39, 29, 2.6, 1.05, 4, -90);
  d.grad(spark, [{ offset: 0, color: "#FFFFFF", opacity: 0.95 }, { offset: 1, color: "#FFFFFF", opacity: 0 }], [39, 26], [39, 32]);

  // 3D lid: side band + top disc
  const lidSide = d.rect(15.5, 14, 33, 7, 3);
  d.hgrad(lidSide, [GOLD[0], GOLD[1], GOLD[2]], 15.5, 48.5, 17.5);
  d.stroke(lidSide, "#8F5615", 1.2);
  const lidTop = d.ellipse(32, 14, 16.5, 3.6);
  d.hgrad(lidTop, [light(GOLD[0], 0.4), GOLD[1], GOLD[2]], 15.5, 48.5, 14);
  d.stroke(lidTop, "#8F5615", 1.2);
  const lidShine = d.ellipse(26, 13.4, 6, 1.2);
  d.grad(lidShine, [{ offset: 0, color: "#FFFFFF", opacity: 0.8 }, { offset: 1, color: "#FFFFFF", opacity: 0 }], [20, 13.4], [32, 13.4]);
});

// ======================================================= CHARM SLOTS =======
// A 3D wall of six beveled charm pads, the first holding a raised gold charm.
build("upgrade-charmslots", (d) => {
  d.shadow(32, 57.5, 19, 4);

  // backplate with real depth
  d.slab(8, 12, 44, 38, 6, 5, -5, { front: "#F3E1BE", top: "#F8EACD", side: "#D8BE92" }, "#8A6236");
  const plateFace = d.path("M10.5 29 H49.5 V44 C49.5 47.6 46.6 50.5 43 50.5 H17 C13.4 50.5 10.5 47.6 10.5 44 Z");
  d.vgrad(plateFace, ["#FFF6E4", "#F0DCB4"], 32, 29, 50);
  d.opacity(plateFace, 55);

  const pads = [
    [12.5, 16], [27, 16], [41.5, 16],
    [12.5, 33], [27, 33], [41.5, 33],
  ];
  pads.forEach(([x, y], i) => {
    // each pad is a small raised tile: side + top + face
    const raised = i === 0;
    const col = raised ? GOLD : CREAM;
    const pad = d.rect(x, y, 11, 13, 2.6);
    d.vgrad(pad, [light(col[1], 0.5), col[1], dark(col[1], 0.16)], x + 5.5, y, y + 13);
    d.stroke(pad, raised ? "#8F5615" : "#A98552", 1);
    const lip = d.rect(x + 1, y + 1, 9, 2.4, 1.2);
    d.solid(lip, light(col[0], 0.35));
    d.opacity(lip, 80);
    if (!raised) {
      const dot = d.ellipse(x + 5.5, y + 6.5, 1.6, 1.6);
      d.solid(dot, "#D9C39B");
      const dotHi = d.ellipse(x + 5.1, y + 6.1, 0.7, 0.7);
      d.solid(dotHi, "#FFF7E8");
    }
  });

  // raised charm: dark depth star + gradient face + tiny specular
  d.star3d(18, 22.5, 5.2, 2.2, GOLD, "#8F5615", 1.5);
  d.spec(16.4, 20.6, 2.1, 1.5, 0.8);
});

// ====================================================== CHARM RETURN =======
// A 3D green return loop with an arrowhead, wrapped around a gold charm.
build("upgrade-charmreturn", (d) => {
  d.shadow(32, 57.5, 17, 3.8);

  // depth pass of the loop, then the lit loop on top
  const backLoop = d.line("M32 11.5 A20.5 20.5 0 1 1 11.5 32");
  d.lineOnly(backLoop, GREEN[3], 6.4, "butt");

  const loop = d.line("M32 12.5 A19.5 19.5 0 1 1 12.5 32");
  d.lineOnly(loop, GREEN[2], 5.2, "butt");

  // inner highlight follows the same long arc, never the gap
  const loopLit = d.line("M32 15 A17 17 0 1 1 15 32");
  d.lineOnly(loopLit, GREEN[0], 1.3);
  d.opacity(loopLit, 55);

  // arrowhead as an extruded wedge
  const headBack = d.path("M27 7 L41.5 12.5 L27 18 Z");
  d.solid(headBack, GREEN[3]);
  d.stroke(headBack, GREEN[3], 1);
  const head = d.path("M27.5 8.4 L39.8 12.5 L27.5 16.6 Z");
  d.grad(head, [{ offset: 0, color: GREEN[0] }, { offset: 1, color: GREEN[1] }], [27.5, 8.4], [39.8, 16.6]);
  d.stroke(head, "#1F7A38", 1);

  // charm: extruded gold star with volume
  d.star3d(33, 33, 9, 3.9, GOLD, "#8F5615", 2);
  d.spec(31.7, 30.4, 2.6, 1.7, 0.75);
});

// ========================================================== MICROWAVE =======
// A 3D countertop microwave: top + side faces, glass door, keypad and feet.
build("upgrade-microwave", (d) => {
  d.shadow(32, 56.5, 21, 4);

  const body = d.slab(7, 18, 44, 30, 5, 6, -6, { front: "#F4F1E8" }, "#8C8474");

  // recessed door
  const door = d.rect(11, 23, 25, 19, 2.6);
  d.vgrad(door, ["#3D4A5E", "#252D3B"], 23, 23, 42);
  d.stroke(door, "#7C8894", 1.1);
  const glass = d.path("M13.5 24.5 H33.5 V33 C29 31.5 22 31.5 17.5 34 C15.2 32 13.5 29 13.5 24.5 Z");
  d.grad(
    glass,
    [
      { offset: 0, color: "#A9D8E7", opacity: 0.55 },
      { offset: 0.5, color: "#7FB7D6", opacity: 0.25 },
      { offset: 1, color: "#A9D8E7", opacity: 0 },
    ],
    [13.5, 24.5],
    [33.5, 40],
  );
  const glassLine = d.line("M14.5 38 C19 34.5 26 34.5 31.5 37");
  d.lineOnly(glassLine, "#9FC9DC", 1.1);
  d.opacity(glassLine, 40);

  // handle with a 3D edge
  const handle = d.rect(38, 24, 3.2, 16, 1.6);
  d.hgrad(handle, ["#D6DFE8", "#7B8996"], 38, 41.2, 32);
  d.stroke(handle, "#5C6773", 0.9);

  // green display + buttons
  const screen = d.rect(43, 24, 8.5, 7, 1.6);
  d.vgrad(screen, ["#B8FFC8", "#4ED473"], 43, 24, 31);
  d.stroke(screen, "#1E7A3C", 1);
  const keys = d.rect(43, 33, 8.5, 3.4, 1.4);
  d.vgrad(keys, [STEEL[0], STEEL[2]], 43, 33, 36.4);
  d.stroke(keys, "#6F7C89", 0.9);
  const keys2 = d.rect(43, 38, 8.5, 3.4, 1.4);
  d.vgrad(keys2, [STEEL[0], STEEL[2]], 43, 38, 41.4);
  d.stroke(keys2, "#6F7C89", 0.9);

  // feet
  [[12, 48], [45, 48]].forEach(([x, y]) => {
    const foot = d.rect(x, y, 6.5, 3.4, 1.7);
    d.vgrad(foot, [STEEL[1], STEEL[3]], x + 3, y, y + 3.4);
    d.stroke(foot, "#5C6773", 0.8);
  });

});

// ============================================================= SLUSHIE =======
// A 3D cup of slush with a domed lid, glossy syrup surface and a straw.
build("upgrade-slushie", (d) => {
  d.shadow(32, 57.5, 15, 3.8);

  // cup shell
  const cup = d.path("M20 20 H44 L41.6 50.5 C41.3 53.4 39.6 55 37 55 H27 C24.4 55 22.7 53.4 22.4 50.5 Z");
  d.hgrad(cup, ["#FFFFFF", "#EAF8FE", "#CFEAF5", "#AFDCEA"], 20, 44, 36);
  d.stroke(cup, "#7FB5C8", 1.1);

  // slush body + 3D surface
  const slush = d.path("M21.6 33 H42.4 L40.9 50.3 C40.7 52.4 39.3 53.6 37.2 53.6 H26.8 C24.7 53.6 23.3 52.4 23.1 50.3 Z");
  d.vgrad(slush, ["#B9F1FC", ICE[1], ICE[2], "#2FA5C6"], 32, 33, 53);
  d.stroke(slush, "#2C93B2", 1);
  const surface = d.ellipse(32, 33, 10.4, 2.5);
  d.hgrad(surface, ["#FFFFFF", "#CFF5FC", ICE[1]], 21.6, 42.4, 33);
  d.stroke(surface, "#2C93B2", 0.9);
  const syrup = d.ellipse(33, 33.2, 6.2, 1.3);
  d.hgrad(syrup, [PINK[0], PINK[1], PINK[2]], 26.8, 39.2, 33.2);
  d.opacity(syrup, 85);

  // domed lid: band + top
  const lidBand = d.rect(17, 14, 30, 7, 3.5);
  d.hgrad(lidBand, ["#FFFFFF", "#F2F6F6", "#D9E3E3"], 17, 47, 17.5);
  d.stroke(lidBand, "#94A6A6", 1.1);
  const lidTop = d.ellipse(32, 14, 15, 3.4);
  d.hgrad(lidTop, ["#FFFFFF", "#EEF4F4", "#CFDBDB"], 17, 47, 14);
  d.stroke(lidTop, "#94A6A6", 1.1);

  // straw with a 3D edge
  const straw = d.rect(34, 4, 5, 14, 2.5);
  d.hgrad(straw, [PINK[0], PINK[1], PINK[2]], 34, 39, 10);
  d.stroke(straw, "#943353", 1.1);
  d.rotate(straw, 13, [36.5, 12]);
  const strawTop = d.ellipse(37.9, 4.9, 2.5, 1.2);
  d.solid(strawTop, PINK[0]);

  // glass sheen
  const sheen = d.path("M24 24 C23 32 23.4 41 25 49 L27.4 49 C25.8 41 25.4 32 26.4 24 Z");
  d.grad(
    sheen,
    [
      { offset: 0, color: "#FFFFFF", opacity: 0.8 },
      { offset: 1, color: "#FFFFFF", opacity: 0 },
    ],
    [25, 24],
    [25, 49],
  );
});

// ====================================================== WATER BOILER =======
// A 3D thermos: cream cylinder, teal band, steel lid, side handle, heat dot.
build("upgrade-waterboiler", (d) => {
  d.shadow(32, 57.5, 15, 3.8);

  const body = d.cylinder(31, 20, 49, 11, 3, { mid: "#F2E6CB", light: "#FFF8E8", top: "#FFF9EC", deep: "#D3C3A1" }, "#9C8762");
  // teal band wrapping the cylinder: curved front edges, no disc face
  const band = d.rect(20.2, 31, 21.6, 7.5, 0);
  d.hgrad(band, [JADE[2], JADE[1], JADE[2], JADE[2], JADE[3]], 20.2, 41.8, 34);
  d.stroke(band, "#1F7E72", 0.9);
  const bandTop = d.path("M20.2 31 A10.8 2.8 0 0 1 41.8 31");
  d.lineOnly(bandTop, "#1F7E72", 1.1);
  const bandBottom = d.path("M20.2 38.5 A10.8 2.8 0 0 1 41.8 38.5");
  d.lineOnly(bandBottom, "#14635A", 1.1);


  // steel lid + knob
  const lid = d.cylinder(31, 14, 18.5, 8.6, 2.4, { mid: STEEL[1], light: STEEL[0], top: STEEL[0], deep: STEEL[3] }, "#5C6773");
  const knob = d.cylinder(31, 10, 12.4, 3.6, 1.4, { mid: STEEL[2], light: STEEL[0], top: STEEL[0], deep: STEEL[3] }, "#5C6773");

  // side handle: 3D arc
  const handleBack = d.path("M42 27 C50.5 27 50.5 43 42 43 L42 37.5 C45 37.5 45 32.5 42 32.5 Z");
  d.solid(handleBack, "#C9B993");
  d.stroke(handleBack, "#9C8762", 1);
  const handle = d.path("M42 28.5 C49 28.5 49 41.5 42 41.5 L42 37 C44.2 37 44.2 33 42 33 Z");
  d.hgrad(handle, ["#FFF8E8", "#E6D7B8", "#CBB995"], 42, 49, 35);
  d.stroke(handle, "#9C8762", 0.9);

  // heat indicator
  const dot = d.ellipse(31, 46, 3.6, 3.6);
  d.grad(dot, [{ offset: 0, color: RED[0] }, { offset: 0.6, color: RED[1] }, { offset: 1, color: RED[2] }], [27.4, 42.4], [34.6, 49.6], true);
  d.stroke(dot, "#8F2C1E", 0.9);
  d.spec(30, 44.9, 1.2, 0.9, 0.7);

  // highlight
  const sheen = d.path("M23.5 23 C22.8 31 22.8 40 23.8 47 L26 47 C25 40 25 31 25.6 23 Z");
  d.grad(sheen, [{ offset: 0, color: "#FFFFFF", opacity: 0.85 }, { offset: 1, color: "#FFFFFF", opacity: 0 }], [24.6, 23], [24.6, 47]);
});

// ======================================================== THIEF DROP =======
// An isometric blueprint sheet (the plan a caught thief leaves), folded corner.
build("upgrade-thiefdrop", (d) => {
  d.shadow(32, 57.5, 19, 4);

  // sheet behind, darker, offset for depth
  const back = d.path("M13 9 H52 V45 L47 50 H13 Z");
  d.solid(back, BLUE[3]);
  d.stroke(back, "#16335C", 1);

  // front sheet with a folded top-right corner
  const sheet = d.path("M12 10 H49 L55 16 V50 H18 L12 44 Z");
  d.grad(
    sheet,
    [
      { offset: 0, color: BLUE[0] },
      { offset: 0.45, color: BLUE[1] },
      { offset: 1, color: BLUE[2] },
    ],
    [12, 10],
    [55, 50],
  );
  d.stroke(sheet, "#1D4B85", 1.1);

  const fold = d.path("M49 10 L55 16 H49 Z");
  d.grad(fold, [{ offset: 0, color: "#CFE6FF" }, { offset: 1, color: "#9CC8F4" }], [49, 10], [55, 16]);
  d.stroke(fold, "#1D4B85", 0.9);

  // blueprint grid + plan marks
  const grid = [];
  for (let y = 18; y <= 48; y += 10) grid.push(`M18 ${y} H52`);
  for (let x = 22; x <= 52; x += 10) grid.push(`M${x} 14 V50`);
  const g = d.path(grid.join(" "));
  d.lineOnly(g, "#D6EBFF", 1);
  d.opacity(g, 38);

  const plan = d.path("M21 22 H31 V34 H37 V44 H47 V30 H43");
  d.lineOnly(plan, "#EAF4FF", 1.8);
  d.opacity(plan, 85);
  const plan2 = d.path("M24 40 H34 V46");
  d.lineOnly(plan2, "#EAF4FF", 1.5);
  d.opacity(plan2, 65);

  // gold sparkle
  d.star3d(19, 41, 5.2, 2.1, GOLD, "#8F5615", 1.1);
  d.spec(18, 39.6, 1.6, 1.1, 0.8);
});

// =========================================================== DELIVERY =======
// A 3D box truck: cargo volume, jade cab, wheels with hubs.
build("upgrade-delivery", (d) => {
  d.shadow(32, 57, 23, 4.2);

  // cargo box with top + side faces
  d.slab(4, 18, 28, 24, 3, 5, -5, { front: "#FFF1D8" }, "#8A6236");
  const tape = d.rect(4, 27, 28, 4.6, 0);
  d.vgrad(tape, [light(CARD[1], 0.35), CARD[1], CARD[2]], 18, 27, 31.6);
  d.stroke(tape, "#845321", 0.9);
  const badge = d.rect(9, 34, 11, 5, 1.2);
  d.solid(badge, light(CARD[0], 0.3));
  d.stroke(badge, "#845321", 0.8);

  // cab: warm jade volume
  d.slab(32, 24, 22, 18, 3.4, 5, -5, { front: JADE[1] }, "#1A6A5F");
  const windshield = d.path("M36 28 H47 V34.5 L36 34.5 Z");
  d.grad(windshield, [{ offset: 0, color: "#DFFBFF" }, { offset: 0.55, color: "#A6F3E7" }, { offset: 1, color: "#5FC9BD" }], [36, 28], [47, 35]);
  d.stroke(windshield, "#1A6A5F", 0.9);
  const wshine = d.line("M38 29.5 H44");
  d.lineOnly(wshine, "#FFFFFF", 1.4);
  d.opacity(wshine, 55);

  // wheels: dark tyre, lighter rim, hub, plus a side depth sliver
  [[14, 47], [45, 47]].forEach(([x, y]) => {
    const back = d.ellipse(x + 1.2, y + 1, 7, 7);
    d.solid(back, "#1B2028");
    const tyre = d.ellipse(x, y, 6.6, 6.6);
    d.grad(tyre, [{ offset: 0, color: "#4A5462" }, { offset: 0.55, color: "#2D3442" }, { offset: 1, color: "#151A22" }], [x - 6.6, y - 6.6], [x + 6.6, y + 6.6], true);
    d.stroke(tyre, "#10141A", 1);
    const rim = d.ellipse(x, y, 3.4, 3.4);
    d.grad(rim, [{ offset: 0, color: "#FFFFFF" }, { offset: 1, color: STEEL[2] }], [x - 3.4, y - 3.4], [x + 3.4, y + 3.4], true);
    d.stroke(rim, "#6F7C89", 0.8);
    const hub = d.ellipse(x, y, 1.3, 1.3);
    d.solid(hub, "#4A5462");
  });

  // ground contact
  const contact = d.rect(7, 51, 50, 3.5, 1.8);
  d.grad(contact, [{ offset: 0, color: "#3A2212", opacity: 0.28 }, { offset: 1, color: "#3A2212", opacity: 0 }], [7, 51], [57, 54.5]);
});

// ========================================================= TRADE BONUS =======
// Stacked blueprint sheets with a raised 3D gold plus badge.
build("upgrade-tradebonus", (d) => {
  d.shadow(32, 57.5, 19, 4);

  // back sheet
  const back = d.path("M13 11 H47 V43 L42 47 H13 Z");
  d.solid(back, BLUE[3]);
  d.stroke(back, "#16335C", 1);

  // front sheet
  const sheet = d.path("M11 13 H45 V45 L44 46 H11 Z");
  d.grad(sheet, [{ offset: 0, color: BLUE[0] }, { offset: 0.5, color: BLUE[1] }, { offset: 1, color: BLUE[2] }], [11, 13], [45, 46]);
  d.stroke(sheet, "#1D4B85", 1.1);

  const lines = d.path("M16 21 H38 M16 28 H38 M16 35 H33");
  d.lineOnly(lines, "#EAF4FF", 2);
  d.opacity(lines, 70);

  // 3D gold badge
  const badgeBack = d.rect(32, 34, 24, 20, 4.5);
  d.solid(badgeBack, "#8F5615");
  const badge = d.rect(31, 33, 24, 20, 4.5);
  d.vgrad(badge, [GOLD[0], GOLD[1], GOLD[2]], 43, 33, 53);
  d.stroke(badge, "#8F5615", 1.2);
  const badgeLip = d.rect(33.5, 35, 19, 3, 1.5);
  d.solid(badgeLip, light(GOLD[0], 0.4));
  d.opacity(badgeLip, 75);

  // plus: dark depth then green faces
  const plusVBack = d.rect(42, 38, 4, 12, 1.6);
  const plusHBack = d.rect(38, 42, 12, 4, 1.6);
  d.solid([plusVBack, plusHBack], GREEN[3]);
  const plusV = d.rect(42, 37, 4, 12, 1.6);
  d.vgrad(plusV, [GREEN[0], GREEN[1], GREEN[2]], 44, 37, 49);
  d.stroke(plusV, "#1A6A31", 0.9);
  const plusH = d.rect(38, 41, 12, 4, 1.6);
  d.vgrad(plusH, [GREEN[0], GREEN[1], GREEN[2]], 44, 41, 45);
  d.stroke(plusH, "#1A6A31", 0.9);
});

// ============================================================= CASHIER =======
// A 3D point-of-sale till: angled screen, keypad, drawer and coin.
build("upgrade-cashier", (d) => {
  d.shadow(32, 57.5, 19, 4);

  // raised 3D screen head
  d.slab(14, 8, 27, 17, 3, 5, -4.2, { front: SLATE[1] }, "#1C222B");
  const screen = d.path("M19 13 H36 V19.8 C33 18.3 25 18.3 19 20.4 Z");
  d.grad(screen, [{ offset: 0, color: "#0F3A1C" }, { offset: 1, color: "#0A2212" }], [19, 13], [36, 21]);
  d.stroke(screen, "#1C222B", 0.9);
  const digits = d.path("M21.5 16 H28.5 M31 16 H34 M21.5 18.4 H26");
  d.lineOnly(digits, "#6BFF9A", 1.5);

  // base
  d.slab(8, 26, 44, 22, 4.5, 5, -5, { front: SLATE[1] }, "#1C222B");

  // keypad
  const keys = d.rect(13, 32, 15, 6.5, 1.6);
  d.vgrad(keys, ["#AEBDCB", "#7C8894", "#5C6773"], 20, 32, 38.5);
  d.stroke(keys, "#3B4453", 0.8);
  const k = d.path("M15 35.2 H23");
  d.lineOnly(k, "#D6DFE8", 1.2);
  const keyDot = d.ellipse(35, 35.2, 2.2, 2.2);
  d.vgrad(keyDot, [GREEN[0], GREEN[1], GREEN[2]], 35, 33, 37.4);
  d.stroke(keyDot, "#1A6A31", 0.8);

  // gold coin, extruded
  const coinBack = d.ellipse(45.4, 35.4, 4.4, 4.4);
  d.solid(coinBack, GOLD[3]);
  const coin = d.ellipse(44.6, 34.6, 4.4, 4.4);
  d.grad(coin, [{ offset: 0, color: GOLD[0] }, { offset: 0.55, color: GOLD[1] }, { offset: 1, color: GOLD[2] }], [40.2, 30.2], [49, 39], true);
  d.stroke(coin, "#8F5615", 0.9);
  const coinRim = d.ellipse(44.6, 34.6, 2.6, 2.6);
  d.lineOnly(coinRim, GOLD[3], 0.8);
  d.spec(43.4, 33.3, 1.1, 0.8, 0.8);

  // drawer
  const drawer = d.rect(11, 40, 40, 7, 2.2);
  d.vgrad(drawer, [light(CARD[0], 0.25), CARD[1], CARD[2]], 31, 40, 47);
  d.stroke(drawer, "#6E4318", 1);
  const handle = d.rect(27, 42.6, 8, 2.2, 1.1);
  d.solid(handle, "#3B2A1C");
  d.opacity(handle, 75);
});

// =============================================================== CLERK =======
// An open 3D cardboard box with tape, label and flaps.
build("upgrade-clerk", (d) => {
  d.shadow(32, 57.5, 19, 4);

  // box side + face
  d.slab(11, 23, 40, 29, 3, 5, -5, { front: CARD[1] }, "#6E4318");

  // open top: dark interior
  const opening = d.path("M11 23 L16 18 L56 18 L51 23 Z");
  d.solid(opening, "#5A3A1B");

  // flaps folding outward
  const flapL = d.path("M11 23 L4.5 18.5 L21 18.5 L16 18 Z");
  d.grad(flapL, [{ offset: 0, color: CARD[0] }, { offset: 1, color: CARD[2] }], [4.5, 18.5], [21, 23]);
  d.stroke(flapL, "#845321", 0.9);
  const flapR = d.path("M51 23 L56 18 L61 21.5 L56 18 Z");
  d.solid(flapR, CARD[2]);
  d.stroke(flapR, "#845321", 0.9);

  // tape running over the top and down the front
  const tapeTop = d.path("M28 19.4 L33 19.4 L38 23 L33 23 Z");
  d.solid(tapeTop, "#F6E2B4");
  const tape = d.rect(30, 23, 5, 29, 0);
  d.hgrad(tape, ["#FFF0CF", "#F6E2B4", "#E3C890"], 30, 35, 36);
  d.opacity(tape, 85);

  // shipping label
  const label = d.rect(15, 32, 13, 10, 1.6);
  d.vgrad(label, ["#FFFFFF", "#F2E7D0"], 21, 32, 42);
  d.stroke(label, "#A98552", 0.9);
  const l1 = d.line("M17.5 35.5 H25.5");
  const l2 = d.line("M17.5 38.5 H23.5");
  d.lineOnly([l1, l2], "#7A5C33", 1.1);

  // gloss down the left face
  const sheen = d.path("M13 25 H18 V50 H13 Z");
  d.grad(sheen, [{ offset: 0, color: "#FFFFFF", opacity: 0.28 }, { offset: 1, color: "#FFFFFF", opacity: 0 }], [13, 25], [18, 50]);
});

// =============================================================== GUARD =======
// A 3D shield with beveled rim, gloss and a raised gold star.
build("upgrade-guard", (d) => {
  d.shadow(32, 57.5, 16, 3.8);

  // extruded depth copy
  const depth = d.path("M34 10.5 C40 14 45.6 14.8 52 15.6 C52 35 47 49 34 58 C22.5 50.5 16.6 37 16.6 18.4 C23 17.6 28 16.6 34 10.5 Z");
  d.grad(depth, [{ offset: 0, color: "#1B3F70" }, { offset: 1, color: "#122C50" }], [34, 10.5], [34, 58]);

  // rim (dark) then face (lit)
  const rim = d.path("M32 7 C39 11 45 12 52 13 C52 33 46 48 32 57 C18 48 12 33 12 13 C19 12 25 11 32 7 Z");
  d.grad(rim, [{ offset: 0, color: "#173E70" }, { offset: 1, color: "#0F2847" }], [12, 7], [52, 57]);
  d.stroke(rim, "#0C2139", 1.1);

  const face = d.path("M32 11 C37 14 42 14.8 48 15.6 C48 31 42.5 44 32 52 C21.5 44 16 31 16 15.6 C22 14.8 27 14 32 11 Z");
  d.grad(
    face,
    [
      { offset: 0, color: "#8CC2F0" },
      { offset: 0.45, color: BLUE[1] },
      { offset: 1, color: BLUE[2] },
    ],
    [16, 11],
    [48, 52],
  );

  const faceGloss = d.path("M32 13 C36 15.4 39.5 16.2 43.5 16.8 C42.5 26 39 35 32 41 Z");
  d.grad(
    faceGloss,
    [
      { offset: 0, color: "#FFFFFF", opacity: 0.35 },
      { offset: 1, color: "#FFFFFF", opacity: 0 },
    ],
    [32, 13],
    [32, 41],
  );

  const faceLine = d.path("M32 15 C36 17 39.5 17.6 43.5 18.2 C43.5 30 39.5 40.5 32 47.5 C24.5 40.5 20.5 30 20.5 18.2 C24.5 17.6 28 17 32 15 Z");
  d.lineOnly(faceLine, "#2A5A9E", 1.1);
  d.opacity(faceLine, 70);

  // raised star
  d.star3d(32, 30, 9.4, 4, GOLD, "#8F5615", 1.8);
  d.spec(30.8, 27.4, 2.5, 1.6, 0.7);
});

// ============================================================= JANITOR =======
// A 3D mop: wood handle, gold ferrule, cream head and a water droplet.
build("upgrade-janitor", (d) => {
  d.shadow(32, 57.5, 17, 3.8);

  // handle: rounded capsule with volume, tilted
  const handle = d.rect(36, 5, 6, 32, 3);
  d.hgrad(handle, [WOOD[0], WOOD[1], WOOD[2], WOOD[3]], 36, 42, 20);
  d.stroke(handle, "#5F3B19", 1);
  d.rotate(handle, -16, [39, 21]);
  const handleCap = d.ellipse(41.6, 7.2, 3, 1.4);
  d.solid(handleCap, WOOD[0]);
  d.rotate(handleCap, -16, [39, 21]);

  // gold ferrule (3D band) sitting on the mop head
  const band = d.rect(28, 35.5, 14, 6.4, 2);
  d.hgrad(band, [GOLD[0], GOLD[1], GOLD[2]], 28, 42, 38.7);
  d.stroke(band, "#8F5615", 1);
  d.rotate(band, -16, [35, 38.7]);
  const bandLip = d.rect(29, 36.7, 12, 1.6, 0.8);
  d.solid(bandLip, light(GOLD[0], 0.4));
  d.rotate(bandLip, -16, [35, 38.7]);

  // head: mop crown tucked under the ferrule, strands below
  const head = d.path("M16 44 C22 39 35 39 41 44 L36.5 56.5 C30 59.5 23 59.5 18.5 56.5 Z");
  d.grad(head, [{ offset: 0, color: "#FFF7E4" }, { offset: 0.5, color: "#F1E2C4" }, { offset: 1, color: "#D6BF92" }], [16, 39], [41, 57]);
  d.stroke(head, "#A98552", 1.1);
  d.rotate(head, -6, [28.5, 49]);
  const strands = d.path("M23 47 L21 56.5 M28 46 L27 58.5 M33 47 L34 57.5");
  d.lineOnly(strands, "#C2AA7A", 1.2);
  d.opacity(strands, 70);
  d.rotate(strands, -6, [28.5, 49]);
  const headLip = d.path("M18.5 45.5 C24 41.5 34 41.5 39 45.5 L38 48.2 C33 44.7 24 44.7 19.5 48.2 Z");
  d.solid(headLip, "#FFFDF6");
  d.opacity(headLip, 55);
  d.rotate(headLip, -6, [28.5, 49]);

  // droplet with volume
  const dropBack = d.path("M48.7 39.5 C51.7 43.5 52.7 45.8 52.7 48 C52.7 50.6 50.7 52.2 48.5 52.2 C46.3 52.2 44.3 50.6 44.3 48 C44.3 45.8 45.3 43.5 48.7 39.5 Z");
  d.solid(dropBack, ICE[3]);
  const drop = d.path("M47.9 38.8 C50.9 42.8 51.9 45.1 51.9 47.3 C51.9 49.9 49.9 51.5 47.7 51.5 C45.5 51.5 43.5 49.9 43.5 47.3 C43.5 45.1 44.5 42.8 47.9 38.8 Z");
  d.grad(drop, [{ offset: 0, color: ICE[0] }, { offset: 0.55, color: ICE[1] }, { offset: 1, color: ICE[2] }], [43.5, 38.8], [51.9, 51.5], true);
  d.stroke(drop, "#2C93B2", 1);
  d.spec(46.4, 45.2, 1.5, 1.1, 0.85);
});
