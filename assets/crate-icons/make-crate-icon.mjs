// Draws the premium CRATE icon (Starter Pack "CRATES" tile) as a VectorCraft
// document: a 64x64 artboard, saved as .vectorcraft, exported to SVG (editable
// source) and PNG at 512 px for the Roblox upload.
//
// Style: the same "3D toy" family as the UPGRADES tiles and the quest icons -
// isometric top/side faces, volume gradients, a soft vector ground shadow and a
// glossy highlight - so the crate sits next to the coin / blueprint icons.
// 2026-12-04: black timber + gold straps/star, matching the premium food crate
// and the daily-login crate.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const CLI = "C:/Program Files/VectorCraft/vectorcraft-cli.exe";
const OUT = "C:/Users/James Cos/.t3/projects/roblox/projects/roblox/assets/crate-icons";
const UPLOAD = "C:/Users/James Cos/AppData/Local/Temp/opencode/crate-icons";
mkdirSync(OUT, { recursive: true });
mkdirSync(UPLOAD, { recursive: true });

// ---------------------------------------------------------------- palette ---
const GOLD  = ["#FFE79E", "#F7C255", "#D98B22", "#A65B0F"];
const CREAM = ["#FFFFFF", "#FFF4DE", "#E6D3AC", "#C4A878"];
const STEEL = ["#FFFFFF", "#D6DFE8", "#A7B4C2", "#7B8996"];
const WOOD  = ["#3A3A42", "#26262D", "#18181E", "#0D0D11"];
const OUTLINE = "#0A0A0D";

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
  shadow(cx = 32, cy = 57, rx = 19.5, ry = 4.2) {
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
  // The 64 px artboard keeps a small margin, but the game draws the icon in a
  // 50 px slot next to full-bleed coin / blueprint art, so scale the whole
  // drawing up about the artboard centre to fill the plate.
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

// ================================================================ CRATE =====
// Premium wooden crate, seen from the front-right and slightly above: solid
// body, a lid sitting proud of it, gold straps over the lid and down the front,
// a gold band around the waist, steel corner plates with nails, plank grooves
// and a gloss sweep. Reads at 48 px, still holds up at 512.
build("crate-premium", (d) => {
  const DX = 5;        // iso depth: how far the top face leans right
  const DY = -5.6;     // iso depth: how far the top face rises

  d.shadow(32, 57.2, 20, 4.4);

  // ---- body -------------------------------------------------------------
  const BX = 12, BY = 24, BW = 38, BH = 28;
  // right side face
  const bodySide = d.path(
    `M${BX + BW} ${BY} L${BX + BW + DX} ${BY + DY} L${BX + BW + DX} ${BY + BH + DY} L${BX + BW} ${BY + BH} Z`,
  );
  d.hgrad(bodySide, [WOOD[2], WOOD[2], WOOD[3]], BX + BW, BX + BW + DX, BY + BH / 2);
  d.stroke(bodySide, OUTLINE, 1.1);

  // front face
  const bodyFront = d.rect(BX, BY, BW, BH, 3);
  d.hgrad(bodyFront, [light(WOOD[1], 0.26), WOOD[1], dark(WOOD[1], 0.16)], BX, BX + BW, BY + BH / 2);
  d.stroke(bodyFront, OUTLINE, 1.2);

  // side planks (two grooves, following the side's verticals)
  for (const gy of [BY + 9, BY + 18]) {
    const groove = d.path(
      `M${BX + BW + 0.6} ${gy} L${BX + BW + DX - 0.6} ${gy + DY} L${BX + BW + DX - 0.6} ${gy + DY + 1} L${BX + BW + 0.6} ${gy + 1} Z`,
    );
    d.solid(groove, WOOD[3]);
    d.opacity(groove, 65);
  }

  // front plank grooves + a lit edge under each one
  for (const gy of [BY + 9, BY + 18]) {
    const groove = d.rect(BX + 2.2, gy, BW - 4.4, 1.05, 0.4);
    d.solid(groove, WOOD[3]);
    d.opacity(groove, 72);
    const lit = d.rect(BX + 2.2, gy + 1.05, BW - 4.4, 0.7, 0.3);
    d.solid(lit, light(WOOD[1], 0.55));
    d.opacity(lit, 70);
  }

  // front corner rails (darker timber posts)
  for (const rx of [BX + 1.1, BX + BW - 5.1]) {
    const rail = d.rect(rx, BY + 1.2, 4, BH - 2.4, 1.4);
    d.hgrad(rail, [light(WOOD[2], 0.18), WOOD[2], dark(WOOD[2], 0.2)], rx, rx + 4, BY + BH / 2);
    d.stroke(rail, OUTLINE, 0.9);
  }

  // ---- lid --------------------------------------------------------------
  const LX = 9.8, LY = 16.2, LW = 42.4, LH = 7.4;
  // lid right side
  const lidSide = d.path(
    `M${LX + LW} ${LY} L${LX + LW + DX} ${LY + DY} L${LX + LW + DX} ${LY + LH + DY} L${LX + LW} ${LY + LH} Z`,
  );
  d.hgrad(lidSide, [WOOD[2], WOOD[3]], LX + LW, LX + LW + DX, LY + LH / 2);
  d.stroke(lidSide, OUTLINE, 1.1);

  // lid top face - the brightest plane, it catches the light
  const lidTop = d.path(
    `M${LX} ${LY} L${LX + DX} ${LY + DY} L${LX + LW + DX} ${LY + DY} L${LX + LW} ${LY} Z`,
  );
  d.grad(
    lidTop,
    [
      { offset: 0, color: light(WOOD[0], 0.5) },
      { offset: 0.55, color: light(WOOD[1], 0.42) },
      { offset: 1, color: WOOD[1] },
    ],
    [LX, LY + DY],
    [LX + LW, LY],
  );
  d.stroke(lidTop, OUTLINE, 1.1);

  // lid top planks, parallel to the front edge
  for (const t of [0.26, 0.55, 0.84]) {
    const x = LX + t * LW;
    const plank = d.line(
      `M${x + 0.6} ${LY + 0.25} L${x + DX + 0.6} ${LY + DY + 0.25}`,
    );
    d.add("paint.setFill", { ids: [plank], none: true });
    d.add("stroke.set", { ids: [plank], weight: 0.9, cap: "round", join: "round", align: "center" });
    d.add("paint.setStroke", { ids: [plank], color: WOOD[3] });
    d.opacity(plank, 55);
  }

  // lid front face
  const lidFront = d.rect(LX, LY, LW, LH, 2.4);
  d.hgrad(lidFront, [light(WOOD[1], 0.34), light(WOOD[1], 0.12), dark(WOOD[1], 0.1)], LX, LX + LW, LY + LH / 2);
  d.stroke(lidFront, OUTLINE, 1.2);
  // seam shadow under the lid
  const seam = d.rect(LX + 1, LY + LH - 1.4, LW - 2, 1.4, 0.5);
  d.solid(seam, dark(WOOD[2], 0.45));
  d.opacity(seam, 55);
  // one lit plank edge across the lid front
  const lidLit = d.rect(LX + 1.4, LY + 2.4, LW - 2.8, 0.8, 0.35);
  d.solid(lidLit, light(WOOD[1], 0.62));
  d.opacity(lidLit, 55);

  // ---- gold straps: over the lid, down the front into the band ----------
  const STRAPS = [0.2, 0.74];
  const SW = 3.0;
  for (const u of STRAPS) {
    const sx = LX + u * LW;
    // strap on the lid top (slanted with the top face)
    const top = d.path(
      `M${sx} ${LY} L${sx + DX} ${LY + DY} L${sx + DX + SW} ${LY + DY} L${sx + SW} ${LY} Z`,
    );
    d.hgrad(top, [GOLD[0], GOLD[1], GOLD[2]], sx, sx + SW, LY + DY / 2);
    d.stroke(top, "#8F5615", 0.8);
    // strap down the lid front
    const lidStrap = d.rect(sx, LY + 0.6, SW, LH - 1.2, 0.5);
    d.hgrad(lidStrap, [GOLD[0], GOLD[1], GOLD[2]], sx, sx + SW, LY + LH / 2);
    d.stroke(lidStrap, "#8F5615", 0.8);
    // strap down the body front, ending at the gold band
    const bandTop = BY + 11.8;
    const bodyStrap = d.rect(sx + 0.35, BY + 1, SW - 0.7, bandTop - BY - 1, 0.4);
    d.hgrad(bodyStrap, [GOLD[0], GOLD[1], GOLD[2]], sx, sx + SW, BY + BH / 2);
    d.stroke(bodyStrap, "#8F5615", 0.8);
    // buckle: a small steel keeper on the lid front
    const keeper = d.rect(sx - 0.5, LY + LH - 3.0, SW + 1.0, 2.2, 0.7);
    d.hgrad(keeper, ["#B4A188", "#8A7760", "#5C4B3A"], sx - 0.5, sx + SW + 0.5, LY + LH - 1.9);
    d.stroke(keeper, "#382C22", 0.7);
    const nail = d.ellipse(sx + SW / 2, LY + LH - 1.9, 0.6, 0.6);
    d.solid(nail, "#2E241B");
  }

  // ---- gold band around the waist --------------------------------------
  const bandY = BY + 11.8, bandH = 4.8;
  const bandSide = d.path(
    `M${BX + BW} ${bandY} L${BX + BW + DX} ${bandY + DY} L${BX + BW + DX} ${bandY + bandH + DY} L${BX + BW} ${bandY + bandH} Z`,
  );
  d.hgrad(bandSide, [GOLD[2], GOLD[2], GOLD[3]], BX + BW, BX + BW + DX, bandY + bandH / 2);
  d.stroke(bandSide, "#8F5615", 0.9);
  const band = d.rect(BX + 0.6, bandY, BW - 1.2, bandH, 1.2);
  d.hgrad(band, [GOLD[0], GOLD[1], GOLD[2]], BX, BX + BW, bandY + bandH / 2);
  d.stroke(band, "#8F5615", 0.9);
  const bandLit = d.rect(BX + 1.4, bandY + 0.6, BW - 2.8, 0.8, 0.4);
  d.solid(bandLit, "#FFF3C4");
  d.opacity(bandLit, 70);
  // stamped premium mark: an extruded gold star pressed into the lower panel
  const brandBack = d.star(32.4, 47.4, 4.7, 2.0);
  d.solid(brandBack, "#8A5518");
  d.opacity(brandBack, 80);
  const brand = d.star(32, 47, 4.7, 2.0);
  d.grad(brand, [
    { offset: 0, color: GOLD[0] },
    { offset: 0.55, color: GOLD[1] },
    { offset: 1, color: GOLD[2] },
  ], [27.3, 42.3], [36.7, 51.7]);
  d.stroke(brand, "#8F5615", 0.7);
  d.spec(30.6, 45.6, 1.5, 1.0, 0.6);

  // ---- steel corner plates with nails ----------------------------------
  const PLATE = 6.6;
  const plates = [
    [BX + 0.5, BY + 0.5],
    [BX + BW - PLATE - 0.5, BY + 0.5],
    [BX + 0.5, BY + BH - PLATE - 0.5],
    [BX + BW - PLATE - 0.5, BY + BH - PLATE - 0.5],
  ];
  for (const [px, py] of plates) {
    const plate = d.rect(px, py, PLATE, PLATE, 1.6);
    d.hgrad(plate, ["#9A8871", "#73634F", "#4E4032"], px, px + PLATE, py + PLATE / 2);
    d.stroke(plate, "#382C22", 0.85);
    const nail = d.ellipse(px + PLATE / 2, py + PLATE / 2, 0.9, 0.9);
    d.solid(nail, "#2E241B");
    const nailHi = d.ellipse(px + PLATE / 2 - 0.22, py + PLATE / 2 - 0.26, 0.38, 0.38);
    d.solid(nailHi, "#D3C0A4");
  }

  // ---- gloss + spec ------------------------------------------------------
  d.gloss(LX + 3, LY + DY + 0.6, 19, 2.8);
  d.spec(LX + 8, LY + DY + 2.2, 3, 1.1, 0.5);
});
