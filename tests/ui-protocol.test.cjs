const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const PLUGIN_DIR = path.join(ROOT, 'quick-padding-spacing');
const pluginSource = fs.readFileSync(path.join(PLUGIN_DIR, 'main.js'), 'utf8');
const uiSource = (() => {
  const html = fs.readFileSync(path.join(PLUGIN_DIR, 'index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1, 'index.html must contain exactly one inline script');
  return scripts[0][1];
})();

function makeNode(overrides) {
  return Object.assign({
    id: '1:1',
    name: 'Frame',
    type: 'FRAME',
    layoutMode: 'HORIZONTAL',
    paddingLeft: 0,
    paddingRight: 0,
    paddingTop: 0,
    paddingBottom: 0,
    itemSpacing: 0
  }, overrides || {});
}

function loadPluginThread(selection) {
  const posted = [];
  const inbound = [];
  const notified = [];
  const listeners = {};
  const shown = {};
  const state = { closed: false };
  const figma = {
    currentPage: { selection },
    showUI(html, opts) { shown.html = html; shown.opts = opts; },
    ui: { onmessage: null, postMessage(msg) { posted.push(msg); } },
    notify(msg, opts) { notified.push({ msg, opts }); },
    closePlugin() { state.closed = true; },
    on(event, cb) { listeners[event] = cb; }
  };
  const sandbox = { figma, __html__: '<div id="ui"></div>', module: { exports: {} }, console };
  vm.runInNewContext(pluginSource, sandbox, { filename: 'main.js' });
  return {
    figma, posted, inbound, notified, listeners, shown, state,
    send(msg) { inbound.push(msg); figma.ui.onmessage(msg); }
  };
}

function loadUiThread(onOutbound) {
  const el = (value) => ({
    value,
    textContent: '',
    className: '',
    handlers: {},
    addEventListener(type, cb) { this.handlers[type] = cb; }
  });
  const elements = {
    'padding-value': el('20'),
    'gap-value': el(''),
    'apply-btn': el(''),
    'close-btn': el(''),
    status: el('')
  };
  const document = {
    getElementById(id) {
      assert.ok(elements[id], 'index.html references missing element #' + id);
      return elements[id];
    }
  };
  const sandbox = {
    document,
    parent: { postMessage(msg) { onOutbound(msg.pluginMessage); } },
    window: { onmessage: null },
    console
  };
  vm.runInNewContext(uiSource, sandbox, { filename: 'index.html:<script>' });
  return {
    elements,
    receive(msg) { sandbox.window.onmessage({ data: { pluginMessage: msg } }); },
    click(id) { elements[id].handlers.click(); }
  };
}

function wired(selection) {
  const plugin = loadPluginThread(selection);
  let ui;
  ui = loadUiThread((msg) => plugin.send(msg));
  const originalPost = plugin.figma.ui.postMessage.bind(plugin.figma.ui);
  plugin.figma.ui.postMessage = (msg) => {
    originalPost(msg);
    if (ui) ui.receive(msg);
  };
  return { plugin, ui };
}

test('UI advertises itself as ready and receives the initial selection summary', () => {
  const node = makeNode();
  const plugin = loadPluginThread([node]);
  loadUiThread((msg) => plugin.send(msg));

  assert.equal(plugin.inbound[0].type, 'ready', 'UI must send ready on load');
  assert.equal(plugin.posted[0].type, 'selection');
  assert.equal(plugin.posted[0].total, 1);
  assert.equal(plugin.posted[0].autoLayout, 1);
  assert.equal(plugin.shown.html, '<div id="ui"></div>');
  assert.equal(plugin.shown.opts.width, 320);
  assert.equal(plugin.shown.opts.height, 470);
});

test('Apply round trip: UI message mutates the Figma node and result returns to the UI', () => {
  const node = makeNode();
  const { plugin, ui } = wired([node]);

  ui.elements['padding-value'].value = '24';
  ui.elements['gap-value'].value = '8';
  ui.click('apply-btn');

  assert.equal(node.paddingLeft, 24);
  assert.equal(node.paddingRight, 24);
  assert.equal(node.paddingTop, 24);
  assert.equal(node.paddingBottom, 24);
  assert.equal(node.itemSpacing, 8);
  assert.match(ui.elements.status.textContent, /Normalized 1 auto-layout frame/);
  assert.equal(ui.elements.status.className, 'status ok');
  assert.ok(plugin.notified.some((n) => n.msg === 'Normalized 1 frame'));
  assert.equal(plugin.state.closed, false, 'Apply must not close the plugin');
});

test('blank gap leaves itemSpacing unchanged across the full protocol', () => {
  const node = makeNode({ itemSpacing: 33 });
  const { ui } = wired([node]);

  ui.elements['padding-value'].value = '16';
  ui.elements['gap-value'].value = '';
  ui.click('apply-btn');

  assert.equal(node.paddingLeft, 16);
  assert.equal(node.itemSpacing, 33);
});

test('empty inputs are rejected in the UI without sending an apply message', () => {
  const node = makeNode();
  const plugin = loadPluginThread([node]);
  let outbound = 0;
  const ui = loadUiThread(() => { outbound += 1; });
  assert.equal(outbound, 1, 'only the ready message should have been sent');

  ui.elements['padding-value'].value = '';
  ui.elements['gap-value'].value = '';
  ui.click('apply-btn');

  assert.equal(outbound, 1);
  assert.match(ui.elements.status.textContent, /Enter a padding or gap value/);
  assert.equal(ui.elements.status.className, 'status err');
});

test('Close button reaches figma.closePlugin on the plugin thread', () => {
  const { plugin, ui } = wired([makeNode()]);
  ui.click('close-btn');
  assert.equal(plugin.state.closed, true);
});

test('selectionchange pushes a fresh summary to the UI', () => {
  const node = makeNode();
  const { plugin, ui } = wired([node]);
  plugin.listeners.selectionchange();
  assert.match(ui.elements.status.textContent, /1 of 1 selected node\(s\) are auto-layout/);
});

test('shipped bundle contains the exact files the manifest declares', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(PLUGIN_DIR, 'manifest.json'), 'utf8'));
  assert.ok(fs.existsSync(path.join(PLUGIN_DIR, manifest.main)), 'manifest.main missing');
  assert.ok(fs.existsSync(path.join(PLUGIN_DIR, manifest.ui)), 'manifest.ui missing');
  assert.ok(fs.existsSync(path.join(PLUGIN_DIR, manifest.icon)), 'manifest.icon missing');
  assert.deepEqual(manifest.networkAccess.allowedDomains, ['none']);
});
