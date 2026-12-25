// Builds client.js at the repository root from the browser template, the tested state machine,
// and the transparent corgi sprites (photos, outfits, expressions, sleep and
// the kart-racing sheets). The generated browser module is standalone: every
// asset is inlined as a data URL, so the pets never fetch anything.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, '..');
const templatePath = join(here, 'client.template.js');
const statePath = join(here, 'pet-state.js');
const outPath = join(repoRoot, 'client.js');

const template = readFileSync(templatePath, 'utf8');
const state = readFileSync(statePath, 'utf8').replace(/^export\s+/gm, '').trim();

const assets = [
  ['__DOG_LEFT_B64__', 'dog_left_2x.png', 'image/png'],
  ['__DOG_RIGHT_B64__', 'dog_right_2x.png', 'image/png'],
  ['__DOG_LEFT_SMILE_B64__', 'dog_left_smile_2x.png', 'image/png'],
  ['__DOG_RIGHT_SMILE_B64__', 'dog_right_smile_2x.png', 'image/png'],
  ['__DOG_LEFT_SLEEP_B64__', 'dog_left_sleep_2x.png', 'image/png'],
  ['__DOG_RIGHT_SLEEP_B64__', 'dog_right_sleep_2x.png', 'image/png'],
  ['__DOG_LEFT_SKIN1_B64__', 'dog_left_skin1_2x.png', 'image/png'],
  ['__DOG_RIGHT_SKIN1_B64__', 'dog_right_skin1_2x.png', 'image/png'],
  ['__DOG_LEFT_SKIN2_B64__', 'dog_left_skin2_2x.png', 'image/png'],
  ['__DOG_RIGHT_SKIN2_B64__', 'dog_right_skin2_2x.png', 'image/png'],
  ['__RACE_LEFT_B64__', 'race_left_sheet.webp', 'image/webp'],
  ['__RACE_RIGHT_B64__', 'race_right_sheet.webp', 'image/webp'],
];

function replaceOnce(source, token, value) {
  const first = source.indexOf(token);
  if (first < 0) throw new Error('Missing build token: ' + token);
  if (source.indexOf(token, first + token.length) >= 0) throw new Error('Duplicate build token: ' + token);
  return source.slice(0, first) + value + source.slice(first + token.length);
}

let out = replaceOnce(template, '/*__PET_STATE__*/', state);
for (const [token, file, mime] of assets) {
  const buf = readFileSync(join(repoRoot, file));
  out = replaceOnce(out, token, 'data:' + mime + ';base64,' + buf.toString('base64'));
}
writeFileSync(outPath, out);
console.log('client.js written:', Buffer.byteLength(out), 'bytes');
