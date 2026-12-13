// SHOVE THE SHELTER entry packager.
// Copies the playable game and its screenshots into the output directory and
// writes the make.fun dossier next to them. Node 22+, standard library only,
// deterministic: two runs over the same tree produce a byte-identical dossier.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outDir, { recursive: true });
for (const part of ['game', 'screenshots']) {
  const src = join(root, part);
  if (!existsSync(src)) throw new Error(`missing ${part}/ next to main.ts`);
  const dest = join(outDir, part);
  rmSync(dest, { recursive: true, force: true });
  cpSync(src, dest, { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840, // 160 KiB of dossier text
  screenshots: { max: 4, max_bytes: 262144 }, // 4 shots, 256 KiB each
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`SHOVE THE SHELTER dossier written to ${outDir} (${dossier.length} bytes)`);
