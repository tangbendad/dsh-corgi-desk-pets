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
  assert.equal(pkg.repository.url, 'git+https://github.com/tangbendad/dsh-corgi-desk-pets.git');
  assert.equal(pkg.version, '1.2.0');
  assert.equal(pkg.engines.dsh, '^0.3.0-rc.4');
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml');
  assert.equal(pkg.dsh.client.platform, 'web');
  assert.equal(pkg.dsh.client.immediately, true);
  assert.equal(pkg.exports['./client'], './client.js');
  assert.equal(pkg.exports['./locale/*.json'], './locale/*.json');
  assert.equal(pkg.exports['./icon'], './icon.png');

  for (const rel of [
    'index.js', 'client.js', 'cordis.patch.yml', 'icon.png', 'preview.jpg',
    'dog_left_2x.png', 'dog_right_2x.png', 'README.md',
    'locale/en.json', 'locale/zh.json',
  ]) {
    assert.ok(existsSync(join(plugin, rel)), `missing plugin/${rel}`);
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
  vm.runInNewContext(source, sandbox, { filename: 'client.js' });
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
});

test('the embedded sprites are byte-identical to the packed transparent PNGs', () => {
  const source = read('plugin/client.js');
  for (const [token, file] of [
    ['DOG_LEFT', 'dog_left_2x.png'],
    ['DOG_RIGHT', 'dog_right_2x.png'],
  ]) {
    const match = source.match(new RegExp(`const ${token} = 'data:image/png;base64,([^']+)'`));
    assert.ok(match, `missing embedded ${token}`);
    const embedded = Buffer.from(match[1], 'base64');
    const onDisk = readFileSync(join(plugin, file));
    assert.deepEqual(embedded, onDisk);
    assert.ok(embedded.length > 20_000, 'sprite unexpectedly tiny');
  }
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
