/**
 * Padding & Spacing - Figma Plugin
 * Helps designers apply consistent padding and spacing to selection
 */

figma.showUI('', { width: 300, height: 400 });

const paddingValue = document.getElementById('padding-value');
const hSpacing = document.getElementById('h-spacing');
const vSpacing = document.getElementById('v-spacing');
const uniform = document.getElementById('uniform');
const applyToFills = document.getElementById('apply-to-fills');
const applyBtn = document.getElementById('apply-btn');

applyBtn.addEventListener('click', async () => {
  const padding = parseInt(paddingValue.value) || 0;
  const hSpace = parseInt(hSpacing.value) || 0;
  const vSpace = parseInt(vSpacing.value) || 0;
  const isUniform = uniform.checked;
  const applyFills = applyToFills.checked;

  const selections = figma.currentPage.selection;

  if (selections.length === 0) {
    figma.notify('Please select one or more frames or components.');
    return;
  }

  // Apply padding and spacing to each selected node
  for (const node of selections) {
    if (node.type === 'FRAME' || node.type === 'GROUP' || node.type === 'INSTANCE') {
      applyPaddingAndSpacing(node, padding, hSpace, vSpace, isUniform, applyFills);
    }
  }

  figma.closePlugin();
});

function applyPaddingAndSpacing(node, padding, hSpace, vSpace, uniform, applyFills) {
  // Apply padding as resize
  if (node.type === 'FRAME') {
    if (uniform) {
      node.resize(node.width + padding * 2, node.height + padding * 2);
    } else {
      node.resize(node.width + hSpace * 2, node.height + vSpace * 2);
    }
  }

  // Apply consistent spacing between children
  if (node.type === 'FRAME' || node.type === 'GROUP') {
    if (node.children && node.children.length > 0) {
      for (const child of node.children) {
        if (child.type === 'RECTANGLE' || child.type === 'ELLIPSE' || child.type === 'VECTOR') {
          // Add minimal spacing around children
          if (uniform) {
            child.x += padding / 2;
            child.y += padding / 2;
          }
        }
      }
    }
  }

  // Apply to fills if requested
  if (applyFills && node.fills) {
    for (const fill of node.fills) {
      if (fill.type === 'SOLID') {
        fill.color.r = Math.min(1, fill.color.r + 0.05);
        fill.color.g = Math.min(1, fill.color.g + 0.05);
        fill.color.b = Math.min(1, fill.color.b + 0.05);
      }
    }
  }
}