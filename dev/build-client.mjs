// Builds the prebuilt browser module at the repository root from the browser
// template, the tested state machine, and the two transparent corgi PNGs.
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
const left = readFileSync(join(repoRoot, 'dog_left_2x.png'));
const right = readFileSync(join(repoRoot, 'dog_right_2x.png'));
const dataUrl = (buf) => 'data:image/png;base64,' + buf.toString('base64');

function replaceOnce(source, token, value) {
  const first = source.indexOf(token);
  if (first < 0) throw new Error('Missing build token: ' + token);
  if (source.indexOf(token, first + token.length) >= 0) throw new Error('Duplicate build token: ' + token);
  return source.slice(0, first) + value + source.slice(first + token.length);
}

let out = replaceOnce(template, '/*__PET_STATE__*/', state);
out = replaceOnce(out, '__DOG_LEFT_B64__', dataUrl(left));
out = replaceOnce(out, '__DOG_RIGHT_B64__', dataUrl(right));
writeFileSync(outPath, out);
console.log('client.js written:', Buffer.byteLength(out), 'bytes');
