// Packages the Tidebound Duel entry for make.fun: copies the static game
// and its screenshots into the output directory and writes dossier.json
// using the kit's buildDossier helper. Runs on Node 22+ with no deps.

import { cp, mkdir, readdir, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const rootDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

async function collectFiles(dir: string, prefix: string): Promise<string[]> {
  const found: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      found.push(...(await collectFiles(join(dir, entry.name), relative)));
    } else if (entry.isFile()) {
      found.push(relative);
    }
  }
  return found.sort();
}

async function assertWithinCaps(): Promise<{ gameFiles: string[]; shots: string[] }> {
  const gameFiles = await collectFiles(join(rootDir, "game"), "");
  if (gameFiles.length > CAPS.game_max_files) {
    throw new Error(`game has ${gameFiles.length} files, cap is ${CAPS.game_max_files}`);
  }
  let gameBytes = 0;
  for (const relative of gameFiles) {
    if (Buffer.byteLength(relative, "utf8") > CAPS.game_path_max_bytes) {
      throw new Error(`game path too long: ${relative}`);
    }
    gameBytes += (await stat(join(rootDir, "game", relative))).size;
  }
  if (gameBytes > CAPS.game_max_bytes) {
    throw new Error(`game is ${gameBytes} bytes, cap is ${CAPS.game_max_bytes}`);
  }
  const shots = (await readdir(join(rootDir, "screenshots")))
    .filter((name) => /\.(jpe?g|png)$/i.test(name))
    .sort();
  if (shots.length > CAPS.screenshots.max) {
    throw new Error(`${shots.length} screenshots, cap is ${CAPS.screenshots.max}`);
  }
  for (const shot of shots) {
    const size = (await stat(join(rootDir, "screenshots", shot))).size;
    if (size > CAPS.screenshots.max_bytes) {
      throw new Error(`screenshot ${shot} is ${size} bytes, cap is ${CAPS.screenshots.max_bytes}`);
    }
  }
  return { gameFiles, shots };
}

async function main(): Promise<void> {
  const { gameFiles, shots } = await assertWithinCaps();
  await mkdir(outputDir, { recursive: true });
  await cp(join(rootDir, "game"), join(outputDir, "game"), { recursive: true });
  await cp(join(rootDir, "screenshots"), join(outputDir, "screenshots"), { recursive: true });

  const dossier = await buildDossier(rootDir, CAPS);
  const dossierBytes =
    dossier instanceof Uint8Array
      ? Buffer.from(dossier)
      : Buffer.from(`${JSON.stringify(dossier, null, 2)}\n`, "utf8");
  await writeFile(join(outputDir, "dossier.json"), dossierBytes);
  console.log(
    `Tidebound Duel packaged: ${gameFiles.length} game files, ${shots.length} screenshots -> ${outputDir}`,
  );
}

await main();
