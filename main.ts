// main.ts — hands Lanterndeep in. It copies this repository's game/ and
// screenshots/ into the output directory (/output in the grader, or
// $MAKEFUN_OUTPUT_DIR outside it) and writes dossier.json there with
// buildDossier from vendor/makefun-game.ts. Two runs write the same bytes:
// files are copied in sorted order and nothing time-based is written.

import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

// This bounty's caps: dossier text 160 KiB, 4 screenshots of 256 KiB,
// game/ at most 993 entries and 48 MiB, paths at most 1000 bytes.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function listFilesSorted(root: string): string[] {
  const found: string[] = [];
  const walk = (dir: string): void => {
    const entries = readdirSync(dir, { withFileTypes: true })
      .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) found.push(relative(root, full).split(sep).join('/'));
    }
  };
  walk(root);
  return found.sort();
}

function copyTree(sourceDir: string, targetDir: string): number {
  let copied = 0;
  for (const relPath of listFilesSorted(sourceDir)) {
    const target = join(targetDir, relPath);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(sourceDir, relPath), target);
    copied++;
  }
  return copied;
}

function clearOutputContents(dir: string): void {
  // Remove only what is inside the output directory, never the directory
  // itself: the grader owns that mount point.
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    return;
  }
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function requireDirectory(path: string, label: string): void {
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    throw new Error('Lanterndeep hand-in: missing ' + label + ' directory at ' + path);
  }
}

function handIn(): void {
  const gameDir = join(repoRoot, 'game');
  const screenshotsDir = join(repoRoot, 'screenshots');
  requireDirectory(gameDir, 'game/');
  requireDirectory(screenshotsDir, 'screenshots/');
  if (!existsSync(join(gameDir, 'index.html'))) {
    throw new Error('Lanterndeep hand-in: game/index.html is missing');
  }

  clearOutputContents(outputDir);
  const gameFiles = copyTree(gameDir, join(outputDir, 'game'));
  const shotFiles = copyTree(screenshotsDir, join(outputDir, 'screenshots'));

  const dossier = buildDossier(outputDir, DOSSIER_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);

  console.log(
    'Lanterndeep handed in: ' + gameFiles + ' game files, ' +
    shotFiles + ' screenshots, dossier.json ' + dossier.length + ' bytes -> ' + outputDir,
  );
}

handIn();
