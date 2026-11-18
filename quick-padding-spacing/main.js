const UI_WIDTH = 320;
const UI_HEIGHT = 470;

const LAYOUT_NODE_TYPES = new Set(['FRAME', 'COMPONENT', 'COMPONENT_SET', 'INSTANCE']);
const AUTO_LAYOUT_MODES = new Set(['HORIZONTAL', 'VERTICAL', 'WRAP']);

function toSpacing(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.round(n));
}

function isLayoutNode(node) {
  return Boolean(node) && LAYOUT_NODE_TYPES.has(node.type);
}

function isAutoLayout(node) {
  return isLayoutNode(node) && AUTO_LAYOUT_MODES.has(node.layoutMode);
}

function normalizeNode(node, padding, gap) {
  if (!isLayoutNode(node)) {
    return { changed: false, reason: 'not a frame, component, or instance' };
  }
  if (!isAutoLayout(node)) {
    return { changed: false, reason: 'not auto-layout' };
  }
  try {
    if (padding !== null) {
      node.paddingLeft = padding;
      node.paddingRight = padding;
      node.paddingTop = padding;
      node.paddingBottom = padding;
    }
    if (gap !== null) {
      node.itemSpacing = gap;
      if (node.layoutMode === 'WRAP') {
        node.counterAxisSpacing = gap;
      }
    }
  } catch (err) {
    return { changed: false, reason: 'locked or read-only' };
  }
  return { changed: true, reason: null };
}

function normalizeSelection(selection, options) {
  const nodes = Array.isArray(selection) ? selection : [];
  const opts = options || {};
  const padding = toSpacing(opts.padding);
  const gap = toSpacing(opts.gap);
  const skipped = [];
  let updated = 0;

  if (padding === null && gap === null) {
    return {
      updated,
      skipped,
      total: nodes.length,
      padding,
      gap,
      error: 'Enter a padding or gap value.'
    };
  }

  for (const node of nodes) {
    const outcome = normalizeNode(node, padding, gap);
    if (outcome.changed) {
      updated += 1;
    } else {
      skipped.push({
        id: (node && node.id) || null,
        name: (node && node.name) || 'Unnamed',
        reason: outcome.reason
      });
    }
  }

  return { updated, skipped, total: nodes.length, padding, gap, error: null };
}

function selectionSummary(selection) {
  const nodes = Array.isArray(selection) ? selection : [];
  const autoLayout = nodes.filter(isAutoLayout).length;
  return { total: nodes.length, autoLayout };
}

if (typeof figma !== 'undefined') {
  figma.showUI(__html__, {
    width: UI_WIDTH,
    height: UI_HEIGHT,
    themeColors: true
  });

  figma.ui.onmessage = (msg) => {
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'ready') {
      figma.ui.postMessage({ type: 'selection', ...selectionSummary(figma.currentPage.selection) });
      return;
    }

    if (msg.type === 'apply') {
      const result = normalizeSelection(figma.currentPage.selection, {
        padding: msg.padding,
        gap: msg.gap
      });
      figma.ui.postMessage({ type: 'result', ...result });
      if (result.error) {
        figma.notify(result.error, { error: true });
      } else if (result.updated > 0) {
        const label = result.updated === 1 ? 'frame' : 'frames';
        figma.notify(`Normalized ${result.updated} ${label}`);
      } else if (result.total === 0) {
        figma.notify('Select at least one auto-layout frame.');
      } else {
        figma.notify('No auto-layout frames in selection.');
      }
      return;
    }

    if (msg.type === 'close') {
      figma.closePlugin();
    }
  };

  figma.on('selectionchange', () => {
    figma.ui.postMessage({ type: 'selection', ...selectionSummary(figma.currentPage.selection) });
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    toSpacing,
    isLayoutNode,
    isAutoLayout,
    normalizeNode,
    normalizeSelection,
    selectionSummary
  };
}
