// Composes a contact sheet: the 7 quest icons at game size (40 px) and detail (64 px).
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const CLI = "C:/Program Files/VectorCraft/vectorcraft-cli.exe";
const OUT = "C:/Users/James Cos/.t3/projects/roblox/projects/roblox/assets/quest-icons-3d";
const names = ["quest-food", "quest-card", "quest-mop", "quest-till", "quest-catch", "quest-npc", "quest-box"];
const cmds = [
  { command: "file.new", params: { name: "quest 3d preview", width: 512, height: 180, units: "Pixels", backgroundContents: "transparent", colorMode: "rgb" } },
];
// game size row: 40 px tiles on the quest card cream
names.forEach((name, i) => {
  cmds.push({
    command: "shape.rectangle",
    params: { x: 8 + i * 68, y: 8, width: 40, height: 40, radius: 8 },
  });
  cmds.push({
    command: "paint.setFill",
    params: { ids: [`$${cmds.length - 1}.id`], color: "#F3DCB0" },
  });
  cmds.push({
    command: "file.place",
    params: { path: `${OUT}/${name}.png`, rect: [4 + i * 68, 4, 48, 48] },
  });
});
// detail row: 64 px
names.forEach((name, i) => {
  cmds.push({
    command: "file.place",
    params: { path: `${OUT}/${name}.png`, rect: [4 + i * 72, 66, 64, 64] },
  });
});
cmds.push({ command: "file.export", params: { path: `${OUT}/quest-3d-preview.png`, format: "png", scale: 3, background: "transparent" } });
const file = `${OUT}/preview.commands.json`;
writeFileSync(file, JSON.stringify(cmds, null, 1));
execFileSync(CLI, ["run", "--commands", file], { stdio: "pipe" });
console.log("preview written");
