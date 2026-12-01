// Legibility sheet: the crate icon at the sizes the game actually draws it
// (50 px in the Starter Pack tile), on the same cream tile background, next to
// larger copies so the 3D detail can be judged.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const CLI = "C:/Program Files/VectorCraft/vectorcraft-cli.exe";
const OUT = "C:/Users/James Cos/.t3/projects/roblox/projects/roblox/assets/crate-icons";
const icon = `${OUT}/crate-premium.png`;

const sizes = [50, 64, 96, 144];
const PAD = 10;
let x = PAD;
const places = sizes.map((s) => {
  const at = { x, y: PAD, s };
  x += s + PAD;
  return at;
});
const width = x;
const height = 144 + PAD * 2;

const cmds = [
  { command: "file.new", params: { name: "crate preview", width, height, units: "Pixels", backgroundContents: "transparent", colorMode: "rgb" } },
  { command: "paint.setFill", params: { color: "#FFF4DE" } },
  { command: "shape.rectangle", params: { x: 0, y: 0, width, height, radius: 8 } },
  { command: "select.none", params: {} },
  ...places.map((p) => ({ command: "file.place", params: { path: icon, rect: [p.x, p.y, p.s, p.s] } })),
  { command: "file.export", params: { path: `${OUT}/crate-preview.png`, format: "png", scale: 2, background: "transparent" } },
];
const file = `${OUT}/preview.commands.json`;
writeFileSync(file, JSON.stringify(cmds, null, 1));
execFileSync(CLI, ["run", "--commands", file], { stdio: "pipe" });
console.log(`preview ${width}x${height} -> scale 2`);
