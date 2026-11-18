const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const plugin = require(path.join(__dirname, '..', 'quick-padding-spacing', 'main.js'));

function makeNode(overrides) {
  return Object.assign(
    {
      id: '1:1',
      name: 'Frame',
      type: 'FRAME',
      layoutMode: 'HORIZONTAL',
      paddingLeft: 0,
      paddingRight: 0,
      paddingTop: 0,
      paddingBottom: 0,
      itemSpacing: 0
    },
    overrides || {}
  );
}

test('sets all four paddings and gap on a horizontal auto-layout frame', () => {
  const node = makeNode();
  const result = plugin.normalizeSelection([node], { padding: '20', gap: '12' });

  assert.equal(result.updated, 1);
  assert.equal(result.skipped.length, 0);
  assert.equal(result.error, null);
  assert.equal(node.paddingLeft, 20);
  assert.equal(node.paddingRight, 20);
  assert.equal(node.paddingTop, 20);
  assert.equal(node.paddingBottom, 20);
  assert.equal(node.itemSpacing, 12);
});

test('sets gap on a vertical auto-layout frame', () => {
  const node = makeNode({ layoutMode: 'VERTICAL' });
  const result = plugin.normalizeSelection([node], { padding: 8, gap: 4 });

  assert.equal(result.updated, 1);
  assert.equal(node.itemSpacing, 4);
  assert.equal(node.paddingTop, 8);
});

test('sets counterAxisSpacing on a wrap auto-layout frame', () => {
  const node = makeNode({ layoutMode: 'WRAP' });
  plugin.normalizeSelection([node], { padding: 16, gap: 10 });

  assert.equal(node.itemSpacing, 10);
  assert.equal(node.counterAxisSpacing, 10);
});

test('leaves gap unchanged when gap is blank', () => {
  const node = makeNode({ itemSpacing: 33 });
  const result = plugin.normalizeSelection([node], { padding: 24, gap: '' });

  assert.equal(result.updated, 1);
  assert.equal(node.paddingLeft, 24);
  assert.equal(node.itemSpacing, 33);
});

test('leaves padding unchanged when padding is blank', () => {
  const node = makeNode({ paddingLeft: 5, paddingRight: 5, paddingTop: 5, paddingBottom: 5 });
  const result = plugin.normalizeSelection([node], { padding: '', gap: 7 });

  assert.equal(result.updated, 1);
  assert.equal(node.paddingLeft, 5);
  assert.equal(node.itemSpacing, 7);
});

test('skips frames that are not auto-layout without touching them', () => {
  const node = makeNode({ layoutMode: 'NONE', paddingLeft: 3, itemSpacing: 3 });
  const result = plugin.normalizeSelection([node], { padding: 20, gap: 12 });

  assert.equal(result.updated, 0);
  assert.equal(result.skipped.length, 1);
  assert.equal(result.skipped[0].reason, 'not auto-layout');
  assert.equal(node.paddingLeft, 3);
  assert.equal(node.itemSpacing, 3);
});

test('skips non-layout node types', () => {
  const node = makeNode({ type: 'TEXT', layoutMode: undefined });
  const result = plugin.normalizeSelection([node], { padding: 20, gap: 12 });

  assert.equal(result.updated, 0);
  assert.equal(result.skipped[0].reason, 'not a frame, component, or instance');
});

test('accepts components and instances', () => {
  const component = makeNode({ type: 'COMPONENT', id: '2:1' });
  const instance = makeNode({ type: 'INSTANCE', id: '2:2' });
  const result = plugin.normalizeSelection([component, instance], { padding: 6, gap: 6 });

  assert.equal(result.updated, 2);
  assert.equal(component.paddingLeft, 6);
  assert.equal(instance.itemSpacing, 6);
});

test('clamps negative and fractional values to whole non-negative numbers', () => {
  const node = makeNode();
  plugin.normalizeSelection([node], { padding: '-10', gap: '9.6' });

  assert.equal(node.paddingLeft, 0);
  assert.equal(node.itemSpacing, 10);
});

test('returns an error when both inputs are blank', () => {
  const node = makeNode();
  const result = plugin.normalizeSelection([node], { padding: '', gap: '' });

  assert.equal(result.updated, 0);
  assert.match(result.error, /padding or gap/i);
  assert.equal(node.paddingLeft, 0);
});

test('handles an empty selection', () => {
  const result = plugin.normalizeSelection([], { padding: 12, gap: 8 });

  assert.equal(result.updated, 0);
  assert.equal(result.total, 0);
  assert.equal(result.error, null);
});

test('reports a locked node as skipped instead of throwing', () => {
  const node = makeNode();
  Object.defineProperty(node, 'paddingLeft', {
    set() { throw new Error('locked'); },
    get() { return 0; }
  });
  const result = plugin.normalizeSelection([node], { padding: 10, gap: 10 });

  assert.equal(result.updated, 0);
  assert.equal(result.skipped[0].reason, 'locked or read-only');
});
