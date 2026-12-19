// Cloudpost Courier hand-in program.
// Copies the playable game and its screenshots into the output directory,
// then writes the dossier the judge reads, using the kit's own library.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function requireDir(name: string): string {
  const path = join(here, name);
  if (!existsSync(path)) {
    throw new Error(`missing ${name}/ next to main.ts; the entry cannot be handed in`);
  }
  return path;
}

function copyTree(name: string): void {
  const from = requireDir(name);
  const to = join(outDir, name);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

function checkScreenshots(): void {
  const shots = readdirSync(requireDir('screenshots'))
    .filter((name) => !name.startsWith('.') && /\.(png|jpe?g)$/i.test(name));
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(`screenshots/ must hold 3 or 4 PNG/JPEG images, found ${shots.length}`);
  }
}

mkdirSync(outDir, { recursive: true });
checkScreenshots();
copyTree('game');
copyTree('screenshots');

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`cloudpost: wrote game/, screenshots/ and dossier.json (${dossier.length} bytes) to ${outDir}`);
