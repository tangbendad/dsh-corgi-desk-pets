import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const plugin = root;
const read = (rel) => readFileSync(join(root, rel.replace(/^plugin\//, '')), 'utf8');
const json = (rel) => JSON.parse(read(rel));

test('bundle manifest exposes one client entry and the documented files exist', () => {
  const pkg = json('plugin/package.json');
  assert.equal(pkg.name, 'dsh-corgi-desk-pets');
  assert.equal(pkg.version, '1.4.0');
  assert.equal(pkg.engines.dsh, '^0.4.0-rc.2');
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml');
  assert.equal(pkg.dsh.client.platform, 'web');
  assert.equal(pkg.dsh.client.immediately, true);
  assert.equal(pkg.exports['./client'], './client.js');
  assert.equal(pkg.exports['./locale/*.json'], './locale/*.json');
  assert.equal(pkg.exports['./icon'], './icon.png');
  assert.ok(pkg.files.includes('race_pair_sheet.webp'));
  assert.ok(!pkg.files.includes('race_left_sheet.webp'));
  assert.ok(!pkg.files.includes('race_right_sheet.webp'));

  for (const rel of [
    'index.js', 'client.js', 'cordis.patch.yml', 'icon.png', 'preview.jpg',
    'dog_left_2x.png', 'dog_right_2x.png', 'README.md',
    'dog_left_smile_2x.png', 'dog_right_smile_2x.png',
    'dog_left_sleep_2x.png', 'dog_right_sleep_2x.png',
    'dog_left_skin1_2x.png', 'dog_right_skin1_2x.png',
    'dog_left_skin2_2x.png', 'dog_right_skin2_2x.png',
    'race_pair_sheet.webp',
    'locale/en.json', 'locale/zh.json',
  ]) {
    assert.ok(existsSync(join(plugin, rel)), `missing plugin/${rel}`);
  }
  for (const stale of ['race_left_sheet.webp', 'race_right_sheet.webp']) {
    assert.ok(!existsSync(join(plugin, stale)), `obsolete sprite still present: ${stale}`);
  }
  assert.match(read('plugin/cordis.patch.yml'), /id: corgi-desk-pets/);
  assert.match(read('plugin/cordis.patch.yml'), /name: 'dsh-corgi-desk-pets'/);
});

test('both locales have a concise localized title and description', () => {
  const zh = json('plugin/locale/zh.json');
  const en = json('plugin/locale/en.json');
  assert.equal(zh.meta.title, '柯基桌面宠物');
  assert.equal(en.meta.title, 'Corgi desk pets');
  for (const locale of [zh, en]) {
    assert.ok(locale.meta.description.length > 40);
    assert.match(locale.meta.description, /3/);
    assert.ok(!('detail' in locale.meta));
  }
});

test('the generated browser module is standalone and registers the floating overlay entry', () => {
  const source = read('plugin/client.js');
  assert.ok(!source.includes('__DOG_LEFT_B64__'));
  assert.ok(!source.includes('/*__PET_STATE__*/'));
  assert.ok(!/https?:\/\//.test(source), 'the runtime must not reference remote URLs');

  let captured = null;
  const sandbox = {
    window: { __ModuleLoader__: { load(def) { captured = def; } } },
  };
  vm.runInNewContext(source, sandbox, { filename: 'plugin/client.js' });
  assert.ok(captured);
  assert.equal(captured.id, 'dsh-corgi-desk-pets');
  assert.equal(typeof captured.factory, 'function');

  const fakeReact = {
    createElement(type, props, ...children) {
      return { type, props, children };
    },
  };
  const definition = captured.factory((name) => {
    assert.equal(name, 'react');
    return fakeReact;
  });
  assert.deepEqual([...definition.inject], ['slots']);
  assert.equal(typeof definition.apply, 'function');

  let registration = null;
  let injectedKey = null;
  const ctx = {
    slots: {
      inject(key, callback) {
        injectedKey = key;
        return callback();
      },
      register(options, component) {
        registration = { options, component };
        return () => {};
      },
    },
  };
  definition.apply(ctx);
  assert.equal(injectedKey, 'shell.overlay');
  assert.equal(registration.options.name, 'shell.overlay');
  assert.equal(registration.options.id, 'corgi-desk-pets');
  assert.equal(registration.options.order, 30);
  assert.equal(typeof registration.component, 'function');
  assert.match(source, /POSITION_STORAGE_KEY/);
  assert.match(source, /data-dragging/);
  assert.doesNotMatch(source, /conversation\.composer\.dock/);
  assert.match(source, /RACE_PAIR_KEYFRAMES = raceKeyframesCss\(RACE_PAIR_LAYOUT, RACE_PAIR_FRAMES\)/);
  assert.match(source, /className: 'corgi-pet__race-pair'/);
  assert.doesNotMatch(source, /corgi-pet-bubble/);
  assert.doesNotMatch(source, /汪汪/);
});

test('the embedded sprites are byte-identical to the packed transparent PNGs', () => {
  const source = read('plugin/client.js');
  for (const [token, file] of [
    ['DOG_LEFT', 'dog_left_2x.png'],
    ['DOG_RIGHT', 'dog_right_2x.png'],
    ['DOG_LEFT_SMILE', 'dog_left_smile_2x.png'],
    ['DOG_RIGHT_SMILE', 'dog_right_smile_2x.png'],
    ['DOG_LEFT_SLEEP', 'dog_left_sleep_2x.png'],
    ['DOG_RIGHT_SLEEP', 'dog_right_sleep_2x.png'],
    ['DOG_LEFT_SKIN1', 'dog_left_skin1_2x.png'],
    ['DOG_RIGHT_SKIN1', 'dog_right_skin1_2x.png'],
    ['DOG_LEFT_SKIN2', 'dog_left_skin2_2x.png'],
    ['DOG_RIGHT_SKIN2', 'dog_right_skin2_2x.png'],
  ]) {
    const match = source.match(new RegExp(`const ${token} = 'data:image/png;base64,([^']+)'`));
    assert.ok(match, `missing embedded ${token}`);
    const embedded = Buffer.from(match[1], 'base64');
    const onDisk = readFileSync(join(plugin, file));
    assert.deepEqual(embedded, onDisk);
    assert.ok(embedded.length > 20_000, 'sprite unexpectedly tiny');
  }
  const match = source.match(/const RACE_PAIR_SHEET = 'data:image\/webp;base64,([^']+)'/);
  assert.ok(match, 'missing embedded RACE_PAIR_SHEET');
  const embedded = Buffer.from(match[1], 'base64');
  const onDisk = readFileSync(join(plugin, 'race_pair_sheet.webp'));
  assert.deepEqual(embedded, onDisk);
  assert.ok(embedded.length > 500_000, 'joint race sheet unexpectedly tiny');
  assert.equal(embedded.toString('ascii', 0, 4), 'RIFF');
  assert.equal(embedded.toString('ascii', 8, 12), 'WEBP');
  assert.equal(embedded.toString('ascii', 12, 16), 'VP8X');
  assert.equal(embedded.readUIntLE(24, 3) + 1, 4816);
  assert.equal(embedded.readUIntLE(27, 3) + 1, 2100);
  assert.match(source, /const RACE_PAIR_FRAME = \[602, 300\]/);
  assert.match(source, /const RACE_PAIR_COLUMNS = 8/);
  assert.match(source, /const RACE_PAIR_FRAMES = 51/);
  assert.doesNotMatch(source, /RACE_(LEFT|RIGHT)_SHEET/);
  assert.doesNotMatch(source, /race_(left|right)_sheet\.webp/);
});

test('the icon is a valid, suitably small 256x256 PNG', () => {
  const icon = readFileSync(join(plugin, 'icon.png'));
  assert.ok(icon.length <= 256 * 1024, 'icon exceeds the 256 KiB limit');
  assert.deepEqual([...icon.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(icon.readUInt32BE(16), 256);
  assert.equal(icon.readUInt32BE(20), 256);
});

test('the preview sheet is present and not unreasonably large', () => {
  const preview = statSync(join(plugin, 'preview.jpg'));
  assert.ok(preview.size > 10_000 && preview.size < 512 * 1024);
});
