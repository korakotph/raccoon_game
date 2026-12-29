// Copies the Designer's art into the game, so a new sheet is picked up by dev and build.
import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const from = fileURLToPath(new URL('../../art/', import.meta.url));
const to = fileURLToPath(new URL('../public/art/', import.meta.url));
/** Pictures that the game does not use any more. */
const unused = ['wall_crate.png', 'menu_level_soon.png'];

if (!existsSync(from)) {
  console.log('sync-art: ../art not found, keeping the copies in public/art');
} else {
  mkdirSync(to, { recursive: true });
  const files = readdirSync(from).filter((f) => f.endsWith('.png') && !unused.includes(f));
  for (const f of files) cpSync(from + f, to + f);
  // Folders with other versions of a picture, such as wall/A.
  if (existsSync(`${from}wall`)) cpSync(`${from}wall`, `${to}wall`, { recursive: true });
  console.log(`sync-art: copied ${files.length} images`);
}
