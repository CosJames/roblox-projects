// Draws the DAILY LOGIN doodle tile used behind the mailbox's reward board.
// A 256x256 seamless tile of thin white line-art motifs (gift, coin, calendar,
// chest, clock, envelope, star, sparkles). Every motif is stamped at its
// position plus the eight 256 px neighbour offsets, so anything crossing an
// edge wraps and the ImageLabel can tile it without seams.
//
// The art is pure white so each surface can tint it: warm brown on the cream
// cell background, cream on the coloured card back.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const CLI = "C:/Program Files/VectorCraft/vectorcraft-cli.exe";
const OUT = "C:/Users/James Cos/.t3/projects/roblox/projects/roblox/assets/daily-doodle";
const UPLOAD = "C:/Users/James Cos/AppData/Local/Temp/opencode/daily-doodle";
const SIZE = 256;
const INK = "#FFFFFF";
const WEIGHT = 1.5;
mkdirSync(OUT, { recursive: true });
mkdirSync(UPLOAD, { recursive: true });

const cmds = [];
const add = (command, params) => {
  const ref = `$${cmds.length}.id`;
  cmds.push({ command, params });
  return ref;
};

function strokePath(d, opacity, weight = WEIGHT) {
  const id = add("path.create", { d, closed: false });
  add("paint.setFill", { ids: [id], none: true });
  add("stroke.set", { ids: [id], weight, cap: "round", join: "round", align: "center" });
  add("paint.setStroke", { ids: [id], color: INK });
  if (opacity != null) add("transparency.set", { ids: [id], opacity, target: "object" });
  return id;
}

function strokeShape(command, params, opacity, weight = WEIGHT) {
  const id = add(command, params);
  add("paint.setFill", { ids: [id], none: true });
  add("stroke.set", { ids: [id], weight, cap: "round", join: "round", align: "center" });
  add("paint.setStroke", { ids: [id], color: INK });
  if (opacity != null) add("transparency.set", { ids: [id], opacity, target: "object" });
  return id;
}

function dot(cx, cy, r, opacity) {
  const id = add("shape.ellipse", { x: cx - r, y: cy - r, width: r * 2, height: r * 2 });
  add("paint.setFill", { ids: [id], color: INK });
  add("paint.setStroke", { ids: [id], none: true });
  if (opacity != null) add("transparency.set", { ids: [id], opacity, target: "object" });
  return id;
}

function sparkle(cx, cy, r, opacity) {
  const q = r * 0.16;
  return strokePath(
    `M ${cx} ${cy - r} Q ${cx + q} ${cy - q} ${cx + r} ${cy} Q ${cx + q} ${cy + q} ${cx} ${cy + r} ` +
      `Q ${cx - q} ${cy + q} ${cx - r} ${cy} Q ${cx - q} ${cy - q} ${cx} ${cy - r} Z`,
    opacity,
    1.3,
  );
}

// ---------------------------------------------------------------- motifs ---
const motifs = {
  gift(cx, cy, o) {
    strokeShape("shape.rectangle", { x: cx - 17, y: cy - 4, width: 34, height: 21, radius: 2 }, o);
    strokePath(`M ${cx - 19} ${cy - 4} L ${cx + 19} ${cy - 4}`, o, 1.3);
    strokePath(`M ${cx - 3} ${cy - 4} L ${cx - 3} ${cy + 17}`, o, 1.2);
    strokePath(`M ${cx + 3} ${cy - 4} L ${cx + 3} ${cy + 17}`, o, 1.2);
    strokePath(`M ${cx} ${cy + 3} L ${cx} ${cy + 17}`, o, 1.1);
    // bow
    strokePath(
      `M ${cx} ${cy - 4} C ${cx - 12} ${cy - 16} ${cx - 18} ${cy - 6} ${cx - 4} ${cy - 3} Z`,
      o,
      1.2,
    );
    strokePath(
      `M ${cx} ${cy - 4} C ${cx + 12} ${cy - 16} ${cx + 18} ${cy - 6} ${cx + 4} ${cy - 3} Z`,
      o,
      1.2,
    );
  },

  coin(cx, cy, o) {
    strokeShape("shape.ellipse", { x: cx - 14, y: cy - 14, width: 28, height: 28 }, o);
    strokeShape("shape.star", { cx, cy, radius1: 7.5, radius2: 3, points: 5, rotation: -90 }, o, 1.1);
    strokePath(`M ${cx - 19} ${cy + 15} L ${cx + 19} ${cy + 15}`, o, 1.1);
  },

  calendar(cx, cy, o) {
    strokeShape("shape.rectangle", { x: cx - 16, y: cy - 15, width: 32, height: 32, radius: 3 }, o);
    strokePath(`M ${cx - 16} ${cy - 7} L ${cx + 16} ${cy - 7}`, o, 1.3);
    strokePath(`M ${cx - 8} ${cy - 20} L ${cx - 8} ${cy - 13}`, o, 1.2);
    strokePath(`M ${cx + 8} ${cy - 20} L ${cx + 8} ${cy - 13}`, o, 1.2);
    strokeShape("shape.star", { cx, cy: cy + 6, radius1: 8, radius2: 3.2, points: 5, rotation: -90 }, o, 1.1);
  },

  chest(cx, cy, o) {
    strokeShape("shape.rectangle", { x: cx - 18, y: cy - 6, width: 36, height: 22, radius: 3 }, o);
    strokePath(`M ${cx - 18} ${cy + 1} L ${cx + 18} ${cy + 1}`, o, 1.2);
    strokeShape("shape.rectangle", { x: cx - 4, y: cy - 2, width: 8, height: 8, radius: 1 }, o, 1.1);
    strokePath(`M ${cx - 18} ${cy - 6} Q ${cx} ${cy - 18} ${cx + 18} ${cy - 6}`, o, 1.3);
  },

  clock(cx, cy, o) {
    strokeShape("shape.ellipse", { x: cx - 14, y: cy - 15, width: 28, height: 28 }, o);
    strokePath(`M ${cx} ${cy - 1} L ${cx} ${cy - 9}`, o, 1.2);
    strokePath(`M ${cx} ${cy - 1} L ${cx + 6} ${cy + 4}`, o, 1.2);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      strokePath(
        `M ${(cx + Math.cos(a) * 10).toFixed(2)} ${(cy - 1 + Math.sin(a) * 10).toFixed(2)} ` +
          `L ${(cx + Math.cos(a) * 12).toFixed(2)} ${(cy - 1 + Math.sin(a) * 12).toFixed(2)}`,
        o,
        1,
      );
    }
    strokePath(`M ${cx - 5} ${cy - 19} L ${cx + 5} ${cy - 19}`, o, 1.2);
  },

  envelope(cx, cy, o) {
    strokeShape("shape.rectangle", { x: cx - 19, y: cy - 12, width: 38, height: 26, radius: 3 }, o);
    strokePath(`M ${cx - 19} ${cy - 12} L ${cx} ${cy + 2} L ${cx + 19} ${cy - 12}`, o, 1.3);
  },

  star(cx, cy, o) {
    strokeShape("shape.star", { cx, cy, radius1: 15, radius2: 6.5, points: 5, rotation: -90 }, o, 1.3);
  },
};

// --------------------------------------------------------------- layout ---
// Positions cross the edges on purpose (x or y near 0 / SIZE) so the tiled
// copies wrap and the tile has no empty seams.
const stamp = [
  ["gift", 34, 40, 62],
  ["coin", 224, 46, 58],
  ["calendar", 126, 2, 64],
  ["chest", 12, 138, 58],
  ["clock", 198, 128, 54],
  ["envelope", 60, 236, 62],
  ["star", 150, 148, 58],
  ["star", 238, 236, 50],
  ["gift", 128, 250, 50],
];

const sprinkles = [
  [92, 84, 4.4, 44],
  [176, 82, 3.4, 40],
  [44, 104, 3.4, 40],
  [226, 176, 4, 42],
  [26, 214, 3.4, 38],
  [100, 168, 3.2, 36],
  [162, 214, 3.8, 40],
  [252, 120, 3.2, 38],
  [12, 76, 3, 36],
  [206, 12, 3.4, 38],
];

// --------------------------------------------------------------- build ----
add("file.new", {
  name: "Daily login doodle tile",
  width: SIZE,
  height: SIZE,
  units: "Pixels",
  backgroundContents: "transparent",
  colorMode: "rgb",
});

for (const [dx, dy] of [
  [-SIZE, -SIZE],
  [0, -SIZE],
  [SIZE, -SIZE],
  [-SIZE, 0],
  [0, 0],
  [SIZE, 0],
  [-SIZE, SIZE],
  [0, SIZE],
  [SIZE, SIZE],
]) {
  for (const [kind, x, y, op] of stamp) motifs[kind](x + dx, y + dy, op);
  for (const [x, y, r, op] of sprinkles) sparkle(x + dx, y + dy, r, op);
}

add("file.save", { path: `${OUT}/daily-doodle.vectorcraft`, format: "vectorcraft" });
add("file.export", { path: `${OUT}/daily-doodle.svg`, format: "svg", background: "transparent" });
add("file.export", {
  path: `${OUT}/daily-doodle.png`,
  format: "png",
  scale: 1,
  background: "transparent",
});
add("file.export", {
  path: `${OUT}/daily-doodle@2x.png`,
  format: "png",
  scale: 2,
  background: "transparent",
});
add("file.export", {
  path: `${UPLOAD}/daily-doodle.png`,
  format: "png",
  scale: 2,
  background: "transparent",
});

writeFileSync(join(OUT, "daily-doodle.commands.json"), JSON.stringify(cmds, null, 2));
const res = execFileSync(CLI, ["run", "--commands", join(OUT, "daily-doodle.commands.json")], {
  encoding: "utf8",
});
console.log(res);
console.log("wrote", OUT);
