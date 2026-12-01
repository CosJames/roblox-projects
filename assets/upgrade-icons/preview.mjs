import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const CLI = "C:/Program Files/VectorCraft/vectorcraft-cli.exe";
const OUT = "C:/Users/James Cos/.t3/projects/roblox/projects/roblox/assets/upgrade-icons";
const names = [
  "upgrade-tipjar",
  "upgrade-charmslots",
  "upgrade-charmreturn",
  "upgrade-microwave",
  "upgrade-slushie",
  "upgrade-waterboiler",
  "upgrade-thiefdrop",
  "upgrade-delivery",
  "upgrade-tradebonus",
  "upgrade-cashier",
  "upgrade-clerk",
  "upgrade-guard",
  "upgrade-janitor",
];
const cmds = [
  { command: "file.new", params: { name: "upgrade preview", width: 512, height: 216, units: "Pixels", backgroundContents: "transparent", colorMode: "rgb" } },
];
names.forEach((name, i) => {
  const col = i % 7;
  const row = Math.floor(i / 7);
  cmds.push({
    command: "file.place",
    params: { path: `${OUT}/${name}.png`, rect: [4 + col * 72, 4 + row * 72, 64, 64] },
  });
});
cmds.push({ command: "file.export", params: { path: `${OUT}/upgrade-preview.png`, format: "png", scale: 3, background: "transparent" } });
const file = `${OUT}/preview.commands.json`;
writeFileSync(file, JSON.stringify(cmds, null, 1));
execFileSync(CLI, ["run", "--commands", file], { stdio: "pipe" });
console.log("preview written");
