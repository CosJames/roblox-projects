// Legibility sheet for the CRATES tab set: every crate at the 48 px read and
// the 112 px card slot, on the same tan card colour the shop uses.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const CLI = "C:/Program Files/VectorCraft/vectorcraft-cli.exe";
const OUT = "C:/Users/James Cos/.t3/projects/roblox/projects/roblox/assets/crate-icons";
const names = ["crate-food", "crate-decor", "crate-charm", "crate-food-premium", "crate-decor-premium"];

const PAD = 16;
const COL = 112 + PAD;
const width = PAD + names.length * COL;
const height = PAD + 48 + 12 + 112 + PAD;

const cmds = [
  { command: "file.new", params: { name: "crate set preview", width, height, units: "Pixels", backgroundContents: "transparent", colorMode: "rgb" } },
  { command: "paint.setFill", params: { color: "#F1D9A6" } },
  { command: "shape.rectangle", params: { x: 0, y: 0, width, height, radius: 8 } },
  { command: "select.none", params: {} },
];
names.forEach((name, i) => {
  const x = PAD + i * COL;
  cmds.push({ command: "file.place", params: { path: `${OUT}/${name}.png`, rect: [x + 32, PAD, 48, 48] } });
  cmds.push({ command: "file.place", params: { path: `${OUT}/${name}.png`, rect: [x, PAD + 60, 112, 112] } });
});
cmds.push({ command: "file.export", params: { path: `${OUT}/crate-set-preview.png`, format: "png", scale: 2, background: "transparent" } });

const file = `${OUT}/preview-set.commands.json`;
writeFileSync(file, JSON.stringify(cmds, null, 1));
execFileSync(CLI, ["run", "--commands", file], { stdio: "pipe" });
console.log(`preview ${width}x${height} -> scale 2`);
